import React, { useState } from 'react';
import {
  X,
  Phone,
  Mail,
  Calendar,
  Clock,
  FileText,
  Pill,
  UserCheck,
  Trash2,
  MessageCircle,
} from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  CLINIC_SERVICES,
  ConsultationType,
  TIME_SLOTS,
  getTodayISO,
} from './store';

interface NewBookingModalProps {
  initialDate?: string;
  initialTime?: string;
  onClose: () => void;
  onSave: (apt: Omit<Appointment, 'id' | 'createdAt'>) => void;
}

export const NewBookingModal: React.FC<NewBookingModalProps> = ({
  initialDate,
  initialTime,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Male');
  const [consultationType, setConsultationType] = useState<ConsultationType>('In-Clinic');
  const [service, setService] = useState('Type 2 Diabetes');
  const [preferredDate, setPreferredDate] = useState(initialDate || getTodayISO());
  const [preferredTime, setPreferredTime] = useState(initialTime || '10:00 AM');
  const [patientType, setPatientType] = useState<'New Patient' | 'Returning Patient'>('New Patient');
  const [medications, setMedications] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<AppointmentStatus>('confirmed');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !age.trim() || !preferredDate || !preferredTime) {
      setError('Please fill in patient name, mobile number, age, date, and time slot.');
      return;
    }

    onSave({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      age: age.trim(),
      gender,
      consultationType,
      service,
      preferredDate,
      preferredTime,
      patientType,
      medications: medications.trim() || undefined,
      notes: notes.trim() || undefined,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a0709]/60 backdrop-blur-[2px]">
      <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[#3b1419] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-[17px] font-bold">New Patient Appointment</h2>
            <p className="text-[12px] text-[#fed7aa]">
              Register a walk-in, phone desk, or online consultation slot
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#fff1f2] border border-rose-200 text-[13px] text-[#be123c] font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Patient Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412] focus:ring-2 focus:ring-[#fff1ec]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Mobile Number *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412] focus:ring-2 focus:ring-[#fff1ec]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Age *
              </label>
              <input
                type="number"
                min={1}
                max={115}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="45"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] bg-white focus:outline-none focus:border-[#9a3412]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Patient Type
              </label>
              <select
                value={patientType}
                onChange={(e) => setPatientType(e.target.value as 'New Patient' | 'Returning Patient')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] bg-white focus:outline-none focus:border-[#9a3412]"
              >
                <option value="New Patient">New Patient</option>
                <option value="Returning Patient">Returning Patient</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Consultation Mode
              </label>
              <select
                value={consultationType}
                onChange={(e) => setConsultationType(e.target.value as ConsultationType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] bg-white focus:outline-none focus:border-[#9a3412]"
              >
                <option value="In-Clinic">In-Clinic</option>
                <option value="Online Video">Online Video</option>
              </select>
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Service / Medical Concern
              </label>
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] bg-white focus:outline-none focus:border-[#9a3412]"
              >
                {CLINIC_SERVICES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Preferred Date *
              </label>
              <input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Time Slot *
              </label>
              <select
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] bg-white focus:outline-none focus:border-[#9a3412]"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] bg-white focus:outline-none focus:border-[#9a3412]"
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
                Current Medications (Optional)
              </label>
              <input
                type="text"
                value={medications}
                onChange={(e) => setMedications(e.target.value)}
                placeholder="e.g. Metformin 500mg"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-display font-semibold text-[#0f172a] mb-1.5">
              Clinical Notes / Symptoms (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Fasting glucose, HbA1c, symptoms or special instructions..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[14px] focus:outline-none focus:border-[#9a3412]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#f1ece6]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#e2e8f0] text-[13.5px] font-display font-semibold text-[#475569] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#9a3412] to-[#c2410c] text-white text-[13.5px] font-display font-semibold hover:from-[#7f1d1d] hover:to-[#9a3412] shadow-md transition-all cursor-pointer"
            >
              Save Appointment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AppointmentDetailModalProps {
  appointment: Appointment;
  onClose: () => void;
  onUpdateStatus: (id: string, status: AppointmentStatus) => void;
  onDelete: (id: string) => void;
}

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  appointment,
  onClose,
  onUpdateStatus,
  onDelete,
}) => {
  const cleanPhone = appointment.phone.replace(/[^0-9]/g, '');
  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const waText = encodeURIComponent(
    `Hello ${appointment.name}, this is Tree Light Pharma (Dr. Sayanta Thakur's Clinic) regarding your ${appointment.consultationType} appointment on ${appointment.preferredDate} at ${appointment.preferredTime}.`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a0709]/60 backdrop-blur-[2px]">
      <div className="bg-white rounded-2xl border border-[#ece3d9] shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-[#3b1419] text-white flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono-num text-[#fdba74] uppercase tracking-wider">
              {appointment.id} · {appointment.patientType}
            </div>
            <h2 className="font-display text-[18px] font-bold mt-0.5">{appointment.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close detail modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Quick Status Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#faf7f4] border border-[#ece3d9]">
            <span className="text-[12.5px] font-display font-semibold text-[#334155]">
              Appointment Status:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(['pending', 'confirmed', 'completed', 'cancelled'] as AppointmentStatus[]).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(appointment.id, st)}
                    className={`px-3 py-1 rounded-lg text-[12px] font-display font-semibold capitalize transition-colors cursor-pointer ${
                      appointment.status === st
                        ? st === 'confirmed'
                          ? 'bg-[#15803d] text-white'
                          : st === 'pending'
                          ? 'bg-[#e11d48] text-white'
                          : st === 'completed'
                          ? 'bg-[#9a3412] text-white'
                          : 'bg-[#475569] text-white'
                        : 'bg-white border border-[#e2e8f0] text-[#475569] hover:border-[#9a3412]'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          {/* Core Patient Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px]">
            <div className="flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#64748b]">Patient Demographics</div>
                <div className="font-medium text-[#0f172a]">
                  {appointment.age} yrs · {appointment.gender}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#64748b]">Mobile Number</div>
                <a
                  href={`tel:${appointment.phone}`}
                  className="font-mono-num font-medium text-[#0f172a] hover:text-[#9a3412]"
                >
                  {appointment.phone}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#64748b]">Scheduled Slot</div>
                <div className="font-mono-num font-medium text-[#0f172a]">
                  {appointment.preferredDate} · {appointment.preferredTime}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
              <div>
                <div className="text-[11.5px] text-[#64748b]">Concern &amp; Mode</div>
                <div className="font-medium text-[#0f172a]">
                  {appointment.service} ({appointment.consultationType})
                </div>
              </div>
            </div>

            {appointment.email && (
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Mail className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
                <div>
                  <div className="text-[11.5px] text-[#64748b]">Email</div>
                  <div className="font-medium text-[#0f172a]">{appointment.email}</div>
                </div>
              </div>
            )}

            {appointment.medications && (
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Pill className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
                <div>
                  <div className="text-[11.5px] text-[#64748b]">Current Medications</div>
                  <div className="font-medium text-[#0f172a]">{appointment.medications}</div>
                </div>
              </div>
            )}

            {(appointment.notes || appointment.referringDoctor || appointment.reportName) && (
              <div className="flex items-start gap-2.5 sm:col-span-2">
                <FileText className="w-4 h-4 text-[#9a3412] mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <div className="text-[11.5px] text-[#64748b]">Clinical Notes &amp; Attachments</div>
                  {appointment.referringDoctor && (
                    <div className="text-[13px] text-[#334155]">
                      Referred by: <strong>{appointment.referringDoctor}</strong>
                    </div>
                  )}
                  {appointment.reportName && (
                    <div className="text-[13px] text-[#9a3412] font-medium">
                      Attached Report: {appointment.reportName}
                    </div>
                  )}
                  {appointment.notes && (
                    <p className="text-[13.5px] text-[#0f172a] leading-relaxed">{appointment.notes}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions Footer */}
          <div className="pt-4 border-t border-[#f1ece6] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onDelete(appointment.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-display font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Record</span>
            </button>

            <div className="flex items-center gap-2.5">
              {waPhone && (
                <a
                  href={`https://wa.me/${waPhone}?text=${waText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803d] text-white text-[13px] font-display font-semibold hover:bg-[#166534] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Patient</span>
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-[#3b1419] text-white text-[13px] font-display font-semibold hover:bg-[#541f26] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
