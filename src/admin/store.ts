export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type ConsultationType = 'In-Clinic' | 'Online Video';

export interface Appointment {
  id: string;
  name: string;
  phone: string;
  email: string;
  age: string;
  gender: string;
  consultationType: ConsultationType;
  service: string;
  preferredDate: string; // YYYY-MM-DD
  preferredTime: string; // e.g., "10:00 AM"
  patientType: 'New Patient' | 'Returning Patient';
  referringDoctor?: string;
  medications?: string;
  reportName?: string;
  notes?: string;
  status: AppointmentStatus;
  createdAt: string; // ISO string
}

export type MessageStatus = 'unread' | 'replied' | 'archived';

export interface PatientMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  status: MessageStatus;
  staffNote?: string;
  createdAt: string; // ISO string
}

export interface ClinicSettings {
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

export const APPOINTMENTS_KEY = 'st_clinic_appointments_v1';
export const MESSAGES_KEY = 'st_clinic_messages_v1';
export const SETTINGS_KEY = 'st_clinic_settings_v1';
export const AUTH_KEY = 'st_clinic_admin_auth_v1';
export const SYNC_CHANNEL = 'dr_thakur_clinic_sync';

export const DEFAULT_SETTINGS: ClinicSettings = {
  doctorName: 'Dr. Sayanta Thakur',
  qualifications: 'MBBS, MD, ACMDC (PHFI)',
  clinicName: 'Dr. Sayanta Thakur Diabetes & Metabolic Care Clinic',
  workspaceSubtitle: 'Tree Light Pharma • City Center, Durgapur',
  address: 'Tree Light Pharma, Bengal Ambuja Housing Complex, City Center, Durgapur, West Bengal 713216',
  phone: '+91-7602894527',
  email: 'info.sayantathakur@gmail.com',
  hoursLabel: 'Mon–Sun: 10:00 AM – 7:00 PM',
  consultationFee: '₹600',
  slotDurationMinutes: 20,
  allowInClinic: true,
  allowOnlineVideo: true,
  autoConfirmNew: false,
};

export const CLINIC_SERVICES = [
  'Type 1 Diabetes',
  'Type 2 Diabetes',
  'Prediabetes',
  'CGM Setup',
  'Insulin Pump',
  'Obesity & Metabolic Syndrome',
  'Thyroid Disorder',
  'PCOS & Hormonal Health',
  'Gestational Diabetes',
  'General Diabetology Checkup',
  'Other',
];

export const TIME_SLOTS = [
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
  '4:00 PM',
  '5:00 PM',
  '6:00 PM',
  '7:00 PM',
];

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const DEMO_APT_IDS = new Set([
  'APT-1041',
  'APT-1042',
  'APT-1043',
  'APT-1044',
  'APT-1045',
  'APT-1046',
  'APT-1047',
  'APT-1048',
]);
const DEMO_MSG_IDS = new Set(['MSG-201', 'MSG-202']);

export function loadAppointments(): Appointment[] {
  try {
    const raw = localStorage.getItem(APPOINTMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((item) => item && !DEMO_APT_IDS.has(item.id));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveAppointments(items: Appointment[]): void {
  localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(items));
  broadcastSync('appointments');
}

export function loadMessages(): PatientMessage[] {
  try {
    const raw = localStorage.getItem(MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter((item) => item && !DEMO_MSG_IDS.has(item.id));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
}

export function saveMessages(items: PatientMessage[]): void {
  localStorage.setItem(MESSAGES_KEY, JSON.stringify(items));
  broadcastSync('messages');
}

export function loadSettings(): ClinicSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ClinicSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  broadcastSync('settings');
}

export function broadcastSync(kind: string): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL);
      ch.postMessage({ kind, ts: Date.now() });
      ch.close();
    }
  } catch {
    // ignore if unsupported
  }
}


export function exportAppointmentsCSV(
  appointments: Appointment[],
  range?: { startDate?: string; endDate?: string }
): void {
  const headers = [
    'Booking ID',
    'Patient Name',
    'Phone',
    'Email',
    'Age',
    'Gender',
    'Consultation Type',
    'Service',
    'Preferred Date',
    'Preferred Time',
    'Patient Type',
    'Status',
    'Referring Doctor',
    'Medications',
    'Notes',
    'Created At',
  ];
  const escape = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const rows = appointments.map((a) => [
    a.id,
    a.name,
    a.phone,
    a.email,
    a.age,
    a.gender,
    a.consultationType,
    a.service,
    a.preferredDate,
    a.preferredTime,
    a.patientType,
    a.status,
    a.referringDoctor ?? '',
    a.medications ?? '',
    a.notes ?? '',
    a.createdAt,
  ]);
  const csvContent =
    '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;

  let rangeSuffix = getTodayISO();
  if (range?.startDate && range?.endDate) {
    rangeSuffix =
      range.startDate === range.endDate
        ? range.startDate
        : `${range.startDate}-to-${range.endDate}`;
  }
  a.download = `dr-sayanta-thakur-appointments-${rangeSuffix}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
