import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--port' && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const envPort = Number(process.env.PORT || 3000);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

const PORT = resolvePort();
const DATA_DIR = path.resolve(__dirname, '.data');
const DATA_FILE = path.resolve(DATA_DIR, 'clinic-data.json');
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface StoredAppointment {
  id: string;
  name: string;
  phone: string;
  email: string;
  age: string;
  gender: string;
  consultationType: 'In-Clinic' | 'Online Video';
  service: string;
  preferredDate: string;
  preferredTime: string;
  patientType: 'New Patient' | 'Returning Patient';
  referringDoctor?: string;
  medications?: string;
  reportName?: string;
  notes?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

interface StoredMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  status: 'unread' | 'replied' | 'archived';
  staffNote?: string;
  createdAt: string;
}

interface StoredSettings {
  doctorName: string;
  qualifications: string;
  clinicName: string;
  workspaceSubtitle: string;
  address: string;
  phone: string;
  email: string;
  hoursLabel: string;
  consultationFee: string;
  slotDurationMinutes: number;
  allowInClinic: boolean;
  allowOnlineVideo: boolean;
  autoConfirmNew: boolean;
}

interface AdminCredentialHash {
  salt: string;
  hash: string;
}

interface ClinicDataStore {
  appointments: StoredAppointment[];
  messages: StoredMessage[];
  settings: StoredSettings;
  adminCredential?: AdminCredentialHash;
}

const DEFAULT_SETTINGS: StoredSettings = {
  doctorName: 'Dr. Sayanta Thakur',
  qualifications: 'MBBS, MD, ACMDC (PHFI)',
  clinicName: 'Dr. Sayanta Thakur Diabetes & Metabolic Care Clinic',
  workspaceSubtitle: 'Tree Light Pharma • City Center, Durgapur',
  address:
    'Tree Light Pharma, Bengal Ambuja Complex, City Center, Durgapur, WB 713216',
  phone: '+91-7602894527',
  email: 'info.sayantathakur@gmail.com',
  hoursLabel: 'Mon–Sun: 10:00 AM – 7:00 PM',
  consultationFee: '₹600',
  slotDurationMinutes: 20,
  allowInClinic: true,
  allowOnlineVideo: true,
  autoConfirmNew: false,
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): ClinicDataStore {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    return {
      appointments: [],
      messages: [],
      settings: { ...DEFAULT_SETTINGS },
    };
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ClinicDataStore>;
    return {
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      adminCredential: parsed.adminCredential,
    };
  } catch {
    return {
      appointments: [],
      messages: [],
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

function writeStore(store: ClinicDataStore): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `clinic-data.${process.pid}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function hashPassword(password: string): AdminCredentialHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScryptPassword(password: string, cred: AdminCredentialHash): boolean {
  const derived = crypto.scryptSync(password, cred.salt, 64);
  const stored = Buffer.from(cred.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function verifyEnvPasscode(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function issueSessionToken(): string {
  const payload = JSON.stringify({
    role: 'staff',
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'staff' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireStaffAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim() || '';
  if (!token || !verifySessionToken(token)) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  next();
}

const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 15;
const authAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(fwd)
    ? fwd[0]
    : typeof fwd === 'string'
      ? fwd.split(',')[0]
      : req.ip || req.socket.remoteAddress || 'unknown';
  return String(rawIp).trim() || 'unknown';
}

function isAuthRateLimited(req: Request): boolean {
  const key = getClientKey(req);
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > AUTH_MAX_ATTEMPTS;
}

function clearAuthRateLimit(req: Request): void {
  authAttempts.delete(getClientKey(req));
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Auth status (never exposes secrets or hashes)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPasscode = process.env.STAFF_PASSCODE?.trim();
    const store = readStore();
    const hasEnv = Boolean(envPasscode);
    const hasClaimed = Boolean(store.adminCredential?.hash);
    res.json({
      configured: hasEnv || hasClaimed,
      needsSetup: !hasEnv && !hasClaimed,
      source: hasEnv ? 'env' : hasClaimed ? 'claimed' : 'none',
    });
  });

  // First-run atomic password setup when env STAFF_PASSCODE is unset and no hash exists yet
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (isAuthRateLimited(req)) {
      res.status(429).json({ error: 'Too many setup attempts. Please wait 15 minutes and try again.' });
      return;
    }
    const envPasscode = process.env.STAFF_PASSCODE?.trim();
    const store = readStore();
    if (envPasscode || store.adminCredential?.hash) {
      res.status(409).json({ error: 'Staff passcode is already configured.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    store.adminCredential = hashPassword(password);
    writeStore(store);
    clearAuthRateLimit(req);
    const token = issueSessionToken();
    res.status(201).json({ token });
  });

  // Staff sign-in
  app.post('/api/auth/login', (req: Request, res: Response) => {
    if (isAuthRateLimited(req)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    const envPasscode = process.env.STAFF_PASSCODE?.trim();
    const store = readStore();

    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        res.status(401).json({ error: 'Incorrect password. Please try again.' });
        return;
      }
      clearAuthRateLimit(req);
      res.json({ token: issueSessionToken() });
      return;
    }

    if (!store.adminCredential?.hash) {
      res.status(409).json({ error: 'Initial staff password setup is required.' });
      return;
    }

    if (!verifyScryptPassword(password, store.adminCredential)) {
      res.status(401).json({ error: 'Incorrect password. Please try again.' });
      return;
    }

    clearAuthRateLimit(req);
    res.json({ token: issueSessionToken() });
  });

  // Public: Submit Contact Us message -> persists for Admin Panel
  app.post('/api/messages', (req: Request, res: Response) => {
    const name = cleanText(req.body?.name, 120);
    const phone = cleanText(req.body?.phone, 30);
    const email = cleanText(req.body?.email, 160);
    const message = cleanText(req.body?.message, 3000);

    if (!name || !phone || !email || !message) {
      res.status(400).json({ error: 'Please complete your name, phone, email, and message.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please provide a valid mobile number.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const store = readStore();
    const record: StoredMessage = {
      id: `MSG-${crypto.randomInt(1000, 9999)}`,
      name,
      phone,
      email,
      message,
      status: 'unread',
      createdAt: new Date().toISOString(),
    };
    store.messages.unshift(record);
    writeStore(store);

    res.status(201).json({
      ok: true,
      message: record,
    });
  });

  // Public: Submit Appointment Request -> persists for Admin Panel
  app.post('/api/appointments', (req: Request, res: Response) => {
    const name = cleanText(req.body?.name, 120);
    const phone = cleanText(req.body?.phone, 30);
    const email = cleanText(req.body?.email, 160);
    const age = cleanText(req.body?.age, 10);
    const gender = cleanText(req.body?.gender, 30) || 'Male';
    const rawType = cleanText(req.body?.consultationType, 30);
    const consultationType: 'In-Clinic' | 'Online Video' =
      rawType === 'Online Video' ? 'Online Video' : 'In-Clinic';
    const service = cleanText(req.body?.service, 120) || 'General Diabetology Checkup';
    const preferredDate = cleanText(req.body?.preferredDate, 20);
    const preferredTime = cleanText(req.body?.preferredTime, 20);
    const rawPatientType = cleanText(req.body?.patientType, 30);
    const patientType: 'New Patient' | 'Returning Patient' =
      rawPatientType === 'Returning Patient' ? 'Returning Patient' : 'New Patient';
    const referringDoctor = cleanText(req.body?.referringDoctor, 160) || undefined;
    const medications = cleanText(req.body?.medications, 1000) || undefined;
    const reportName = cleanText(req.body?.reportName, 200) || undefined;
    const notes = cleanText(req.body?.notes, 2000) || undefined;

    if (!name || !phone || !age || !preferredDate || !preferredTime) {
      res.status(400).json({ error: 'Please complete all required booking fields.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please provide a valid mobile number.' });
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const store = readStore();
    const record: StoredAppointment = {
      id: `APT-${crypto.randomInt(1000, 9999)}`,
      name,
      phone,
      email,
      age,
      gender,
      consultationType,
      service,
      preferredDate,
      preferredTime,
      patientType,
      referringDoctor,
      medications,
      reportName,
      notes,
      status: store.settings.autoConfirmNew ? 'confirmed' : 'pending',
      createdAt: new Date().toISOString(),
    };
    store.appointments.unshift(record);
    writeStore(store);

    res.status(201).json({
      ok: true,
      appointment: record,
    });
  });

  // Protected Admin Routes
  app.get('/api/admin/data', requireStaffAuth, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      appointments: store.appointments,
      messages: store.messages,
      settings: store.settings,
    });
  });

  app.post('/api/admin/appointments', requireStaffAuth, (req: Request, res: Response) => {
    const name = cleanText(req.body?.name, 120);
    const phone = cleanText(req.body?.phone, 30);
    const email = cleanText(req.body?.email, 160);
    const age = cleanText(req.body?.age, 10);
    const gender = cleanText(req.body?.gender, 30) || 'Male';
    const consultationType: 'In-Clinic' | 'Online Video' =
      req.body?.consultationType === 'Online Video' ? 'Online Video' : 'In-Clinic';
    const service = cleanText(req.body?.service, 120) || 'Type 2 Diabetes';
    const preferredDate = cleanText(req.body?.preferredDate, 20);
    const preferredTime = cleanText(req.body?.preferredTime, 20);
    const patientType: 'New Patient' | 'Returning Patient' =
      req.body?.patientType === 'Returning Patient' ? 'Returning Patient' : 'New Patient';
    const allowedStatuses = new Set(['pending', 'confirmed', 'completed', 'cancelled']);
    const status = allowedStatuses.has(req.body?.status) ? req.body.status : 'confirmed';

    if (!name || !phone || !age || !preferredDate || !preferredTime) {
      res.status(400).json({ error: 'Missing required appointment fields.' });
      return;
    }

    const store = readStore();
    const created: StoredAppointment = {
      id: `APT-${crypto.randomInt(1000, 9999)}`,
      name,
      phone,
      email,
      age,
      gender,
      consultationType,
      service,
      preferredDate,
      preferredTime,
      patientType,
      medications: cleanText(req.body?.medications, 1000) || undefined,
      notes: cleanText(req.body?.notes, 2000) || undefined,
      status,
      createdAt: new Date().toISOString(),
    };
    store.appointments.unshift(created);
    writeStore(store);
    res.status(201).json({ appointment: created });
  });

  app.patch('/api/admin/appointments/:id', requireStaffAuth, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const allowed = new Set(['pending', 'confirmed', 'completed', 'cancelled']);
    const status = req.body?.status;
    if (!allowed.has(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const store = readStore();
    const target = store.appointments.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }
    target.status = status;
    writeStore(store);
    res.json({ appointment: target });
  });

  app.delete('/api/admin/appointments/:id', requireStaffAuth, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const store = readStore();
    store.appointments = store.appointments.filter((a) => a.id !== id);
    writeStore(store);
    res.json({ ok: true });
  });

  app.patch('/api/admin/messages/:id', requireStaffAuth, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const store = readStore();
    const target = store.messages.find((m) => m.id === id);
    if (!target) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    const allowedStatuses = new Set(['unread', 'replied', 'archived']);
    if (typeof req.body?.status === 'string' && allowedStatuses.has(req.body.status)) {
      target.status = req.body.status as 'unread' | 'replied' | 'archived';
    }
    if (typeof req.body?.staffNote === 'string') {
      target.staffNote = cleanText(req.body.staffNote, 2000);
    }
    writeStore(store);
    res.json({ message: target });
  });

  app.delete('/api/admin/messages/:id', requireStaffAuth, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const store = readStore();
    store.messages = store.messages.filter((m) => m.id !== id);
    writeStore(store);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireStaffAuth, (req: Request, res: Response) => {
    const store = readStore();
    const next: StoredSettings = {
      doctorName: cleanText(req.body?.doctorName, 120) || store.settings.doctorName,
      qualifications: cleanText(req.body?.qualifications, 120) || store.settings.qualifications,
      clinicName: cleanText(req.body?.clinicName, 180) || store.settings.clinicName,
      workspaceSubtitle: cleanText(req.body?.workspaceSubtitle, 180) || store.settings.workspaceSubtitle,
      address: cleanText(req.body?.address, 240) || store.settings.address,
      phone: cleanText(req.body?.phone, 40) || store.settings.phone,
      email: cleanText(req.body?.email, 160) || store.settings.email,
      hoursLabel: cleanText(req.body?.hoursLabel, 120) || store.settings.hoursLabel,
      consultationFee: cleanText(req.body?.consultationFee, 40) || store.settings.consultationFee,
      slotDurationMinutes:
        typeof req.body?.slotDurationMinutes === 'number' &&
        req.body.slotDurationMinutes >= 5 &&
        req.body.slotDurationMinutes <= 120
          ? Math.round(req.body.slotDurationMinutes)
          : store.settings.slotDurationMinutes,
      allowInClinic:
        typeof req.body?.allowInClinic === 'boolean'
          ? req.body.allowInClinic
          : store.settings.allowInClinic,
      allowOnlineVideo:
        typeof req.body?.allowOnlineVideo === 'boolean'
          ? req.body.allowOnlineVideo
          : store.settings.allowOnlineVideo,
      autoConfirmNew:
        typeof req.body?.autoConfirmNew === 'boolean'
          ? req.body.autoConfirmNew
          : store.settings.autoConfirmNew,
    };
    store.settings = next;
    writeStore(store);
    res.json({ settings: next });
  });

  app.post('/api/admin/password', requireStaffAuth, (req: Request, res: Response) => {
    const envPasscode = process.env.STAFF_PASSCODE?.trim();
    if (envPasscode) {
      res.status(409).json({
        error: 'Staff password is managed via the STAFF_PASSCODE environment secret.',
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Current password and new password are required.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      return;
    }

    const store = readStore();
    if (!store.adminCredential?.hash || !verifyScryptPassword(currentPassword, store.adminCredential)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    store.adminCredential = hashPassword(newPassword);
    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/admin/clear', requireStaffAuth, (_req: Request, res: Response) => {
    const store = readStore();
    store.appointments = [];
    store.messages = [];
    writeStore(store);
    res.json({ ok: true });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 400;
      const message =
        err instanceof SyntaxError ? 'Invalid JSON request body.' : 'Server request error.';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      if (req.path === '/admin' || req.path === '/admin/') {
        res.sendFile(path.resolve(distDir, 'admin.html'));
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
