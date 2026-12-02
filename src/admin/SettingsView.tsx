import React, { useEffect, useState } from 'react';
import { Save, Trash2, Download, CheckCircle2, ShieldCheck, KeyRound } from 'lucide-react';
import { Appointment, ClinicSettings, PatientMessage } from './store';
import type { AuthMode } from './LoginScreen';
import { updateStaticPassword } from './staticAuth';

interface SettingsViewProps {
  settings: ClinicSettings;
  appointments: Appointment[];
  messages: PatientMessage[];
  staffEmail?: string | null;
  authToken: string;
  authMode: AuthMode;
  onSaveSettings: (next: ClinicSettings) => void;
  onClearAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  appointments,
  messages,
  staffEmail,
  authToken,
  authMode,
  onSaveSettings,
  onClearAllData,
}) => {
  const [form, setForm] = useState<ClinicSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [pwdStatus, setPwdStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingPwd) return;
    setPwdStatus(null);

    if (!currentPassword || !newPassword) {
      setPwdStatus({ type: 'err', text: 'Please fill in both current and new password.' });
      return;
    }
    if (newPassword.length < 6) {
      setPwdStatus({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdStatus({ type: 'err', text: 'New passwords do not match.' });
      return;
    }

    setChangingPwd(true);
    try {
      if (authMode === 'static') {
        const result = await updateStaticPassword(currentPassword, newPassword);
        if (!result.ok) {
          setPwdStatus({
            type: 'err',
            text: result.error || 'Could not update staff password.',
          });
          return;
        }
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setPwdStatus({ type: 'ok', text: 'Staff Portal password updated successfully.' });
        return;
      }

      const res = await fetch('/api/admin/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setPwdStatus({
          type: 'err',
          text: data.error || 'Could not update staff password.',
        });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwdStatus({ type: 'ok', text: 'Staff Portal password updated successfully.' });
    } catch {
      setPwdStatus({ type: 'err', text: 'Network error while updating password.' });
    } finally {
      setChangingPwd(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: form,
      appointments,
      messages,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dr-sayanta-thakur-clinic-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0f172a]">
          Clinic Workspace Settings
        </h1>
        <p className="text-[14px] text-[#64748b] mt-0.5">
          Configure practice profile, consultation channels, staff access, and clinical data utilities.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#ece3d9] p-6 space-y-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ece3d9]">
          <h2 className="font-display text-[16px] font-bold text-[#0f172a]">
            Practice Profile &amp; Schedule
          </h2>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#15803d]">
              <CheckCircle2 className="w-4 h-4" />
              Settings saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
              Doctor Display Name
            </label>
            <input
              type="text"
              value={form.doctorName}
              onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
              Qualifications
            </label>
            <input
              type="text"
              value={form.qualifications}
              onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
            Workspace Clinic Title
          </label>
          <input
            type="text"
            value={form.clinicName}
            onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
            Clinic Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
              Clinic Desk Phone
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] font-mono-num focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
              Clinic Hours
            </label>
            <input
              type="text"
              value={form.hoursLabel}
              onChange={(e) => setForm({ ...form, hoursLabel: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
              Consultation Fee
            </label>
            <input
              type="text"
              value={form.consultationFee}
              onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] font-mono-num focus:outline-none focus:border-[#9a3412]"
            />
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-5">
          <label className="inline-flex items-center gap-2 text-[13.5px] text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={form.allowInClinic}
              onChange={(e) => setForm({ ...form, allowInClinic: e.target.checked })}
              className="accent-[#9a3412] w-4 h-4"
            />
            <span>In-Clinic Visits</span>
          </label>
          <label className="inline-flex items-center gap-2 text-[13.5px] text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={form.allowOnlineVideo}
              onChange={(e) => setForm({ ...form, allowOnlineVideo: e.target.checked })}
              className="accent-[#9a3412] w-4 h-4"
            />
            <span>Online Video Consultations</span>
          </label>
        </div>

        <div className="pt-3 border-t border-[#f1ece6] flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#9a3412] to-[#c2410c] text-white text-[13.5px] font-display font-semibold hover:from-[#7f1d1d] hover:to-[#9a3412] shadow-md transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Staff Portal Access & Password */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] p-6 space-y-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <h2 className="font-display text-[16px] font-bold text-[#0f172a]">
          Staff Portal Password &amp; Access
        </h2>
        <div className="p-4 rounded-xl bg-[#fff7ed] border border-[#fed7aa] text-[13px] text-[#7c2d12] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#9a3412] shrink-0 mt-0.5" />
          <span>
            Signed in as clinic staff{' '}
            {staffEmail ? <strong className="font-mono-num">{staffEmail}</strong> : 'session'}.{' '}
            {authMode === 'server'
              ? 'All Contact Us messages and Appointment requests sync securely with your clinic server.'
              : 'Running in standalone website mode — records and settings are saved in this browser workspace.'}
          </span>
        </div>

        <form onSubmit={(e) => void handlePasswordChange(e)} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {pwdStatus ? (
              <span
                className={`text-[12.5px] font-medium ${
                  pwdStatus.type === 'ok' ? 'text-[#15803d]' : 'text-[#be123c]'
                }`}
              >
                {pwdStatus.text}
              </span>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={changingPwd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#e2e8f0] text-[#334155] text-[13px] font-display font-semibold hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              <span>{changingPwd ? 'Updating...' : 'Update Staff Password'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Practice Data Management */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] p-6 space-y-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        <div>
          <h2 className="font-display text-[16px] font-bold text-[#0f172a]">
            Practice Records &amp; Backup
          </h2>
          <p className="text-[13px] text-[#64748b] mt-0.5">
            Currently storing <strong className="font-mono-num text-[#0f172a]">{appointments.length}</strong> appointments and{' '}
            <strong className="font-mono-num text-[#0f172a]">{messages.length}</strong> patient messages{' '}
            {authMode === 'server' ? 'on the clinic server.' : 'in this browser workspace.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#e2e8f0] text-[#334155] text-[13px] font-display font-semibold hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={onClearAllData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 text-rose-700 text-[13px] font-display font-semibold hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset All Records to Zero</span>
          </button>
        </div>
      </div>
    </div>
  );
};
