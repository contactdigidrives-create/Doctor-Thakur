import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Check,
  X,
  Eye,
  CalendarDays,
  Phone,
} from 'lucide-react';
import {
  Appointment,
  AppointmentStatus,
  ConsultationType,
  exportAppointmentsCSV,
} from './store';
import { DateRange, DateRangePicker } from './DateRangePicker';

interface AppointmentsViewProps {
  appointments: Appointment[];
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  onOpenNewBooking: () => void;
  onUpdateStatus: (id: string, status: AppointmentStatus) => void;
  onSelectAppointment: (apt: Appointment) => void;
}

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  appointments,
  dateRange,
  onDateRangeChange,
  onOpenNewBooking,
  onUpdateStatus,
  onSelectAppointment,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [modeFilter, setModeFilter] = useState<'all' | ConsultationType>('all');

  const dateScopedAppointments = useMemo(() => {
    if (!dateRange.startDate && !dateRange.endDate) return appointments;
    return appointments.filter((a) => {
      const d = a.preferredDate;
      if (!d) return false;
      if (dateRange.startDate && d < dateRange.startDate) return false;
      if (dateRange.endDate && d > dateRange.endDate) return false;
      return true;
    });
  }, [appointments, dateRange]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...dateScopedAppointments]
      .filter((a) => {
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (modeFilter !== 'all' && a.consultationType !== modeFilter) return false;
        if (q) {
          const hay = `${a.id} ${a.name} ${a.phone} ${a.service} ${a.consultationType}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [dateScopedAppointments, search, statusFilter, modeFilter]);

  const counts = useMemo(() => {
    return {
      all: dateScopedAppointments.length,
      pending: dateScopedAppointments.filter((a) => a.status === 'pending').length,
      confirmed: dateScopedAppointments.filter((a) => a.status === 'confirmed').length,
      completed: dateScopedAppointments.filter((a) => a.status === 'completed').length,
      cancelled: dateScopedAppointments.filter((a) => a.status === 'cancelled').length,
    };
  }, [dateScopedAppointments]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0f172a]">
            Patient Appointments
          </h1>
          <p className="text-[14px] text-[#64748b] mt-0.5">
            Review incoming requests, confirm clinic slots, and manage daily consultations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => exportAppointmentsCSV(filtered, dateRange)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#fed7aa] bg-[#fff1ec] text-[#9a3412] text-[13px] font-display font-semibold hover:bg-[#9a3412] hover:text-white hover:border-[#9a3412] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV</span>
            {filtered.length > 0 && (
              <span className="font-mono-num text-[11.5px] opacity-85">({filtered.length})</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenNewBooking}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#9a3412] to-[#c2410c] text-white text-[13.5px] font-display font-semibold hover:from-[#7f1d1d] hover:to-[#9a3412] shadow-[0_6px_18px_rgba(154,52,18,0.25)] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Color-Coded Date Range Filter Bar */}
      <DateRangePicker value={dateRange} onChange={onDateRangeChange} align="right" />

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] p-4 space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.02)]">
        {/* Status Filter Segmented Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#faf5ee] rounded-xl border border-[#ece3d9]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pending', label: 'Pending' },
                { id: 'confirmed', label: 'Confirmed' },
                { id: 'completed', label: 'Completed' },
                { id: 'cancelled', label: 'Cancelled' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-display font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#3b1419] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0f172a]'
                  }`}
                >
                  {tab.label}{' '}
                  <span className={`ml-1 font-mono-num ${active ? 'text-[#fed7aa]' : 'text-[#94a3b8]'}`}>
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'all' | ConsultationType)}
              className="px-3 py-2 rounded-xl border border-[#e2e8f0] text-[13px] bg-white text-[#334155] focus:outline-none focus:border-[#9a3412]"
              aria-label="Filter by consultation mode"
            >
              <option value="all">All Modes</option>
              <option value="In-Clinic">In-Clinic</option>
              <option value="Online Video">Online Video</option>
            </select>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient name, mobile number, booking ID, or medical concern..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#e2e8f0] text-[13.5px] bg-[#faf7f4] focus:bg-white focus:outline-none focus:border-[#9a3412] focus:ring-2 focus:ring-[#fff1ec] transition-all"
          />
        </div>
      </div>

      {/* Data Table / Empty State */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] overflow-hidden shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#fff1ec] text-[#9a3412] flex items-center justify-center mx-auto mb-3">
              <CalendarDays className="w-6 h-6" />
            </div>
            <h3 className="font-display text-[16px] font-bold text-[#0f172a]">
              {appointments.length === 0
                ? 'No patient bookings recorded yet'
                : 'No matching appointments found'}
            </h3>
            <p className="text-[13.5px] text-[#64748b] mt-1 max-w-md mx-auto">
              {appointments.length === 0
                ? 'Patient requests from the website will appear here automatically, or you can log a walk-in booking directly.'
                : 'Try adjusting your search keywords, date filter, or status tabs.'}
            </p>
            {appointments.length === 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenNewBooking}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#9a3412] text-white text-[13px] font-display font-semibold hover:bg-[#7f1d1d] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Log First Booking</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ece3d9] bg-[#faf7f4] text-[11px] font-display font-bold uppercase tracking-[0.06em] text-[#64748b]">
                  <th className="py-3.5 px-5">Patient</th>
                  <th className="py-3.5 px-4">Service &amp; Mode</th>
                  <th className="py-3.5 px-4">Schedule</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1ece6] text-[13.5px]">
                {filtered.map((apt) => (
                  <tr
                    key={apt.id}
                    className="hover:bg-[#faf7f4]/80 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <div className="font-display font-semibold text-[#0f172a]">
                        {apt.name}
                      </div>
                      <div className="text-[12px] text-[#64748b] flex items-center gap-2 mt-0.5 tabular-nums">
                        <span className="font-mono-num">{apt.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {apt.age}y / {apt.gender}
                        </span>
                        <span aria-hidden="true">·</span>
                        <a
                          href={`tel:${apt.phone}`}
                          className="inline-flex items-center gap-1 hover:text-[#9a3412]"
                        >
                          <Phone className="w-3 h-3" />
                          {apt.phone}
                        </a>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0f172a]">{apt.service}</div>
                      <div className="text-[12px] text-[#64748b] mt-0.5">
                        {apt.consultationType} · {apt.patientType}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono-num font-medium text-[#0f172a]">
                        {apt.preferredDate}
                      </div>
                      <div className="font-mono-num text-[12px] text-[#9a3412] font-medium">
                        {apt.preferredTime}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md text-[12px] font-semibold capitalize ${
                          apt.status === 'confirmed'
                            ? 'bg-[#f0fdf4] text-[#15803d]'
                            : apt.status === 'pending'
                            ? 'bg-[#fff1f2] text-[#be123c]'
                            : apt.status === 'completed'
                            ? 'bg-[#fff1ec] text-[#9a3412]'
                            : 'bg-slate-100 text-[#475569]'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {apt.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(apt.id, 'confirmed')}
                            title="Confirm slot"
                            className="p-1.5 rounded-lg bg-[#f0fdf4] text-[#15803d] hover:bg-[#dcfce7] transition-colors cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {apt.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(apt.id, 'completed')}
                            title="Mark completed"
                            className="px-2.5 py-1 rounded-lg bg-[#fff1ec] text-[#9a3412] text-[12px] font-semibold hover:bg-[#ffe4d6] transition-colors cursor-pointer"
                          >
                            Complete
                          </button>
                        )}
                        {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(apt.id, 'cancelled')}
                            title="Cancel appointment"
                            className="p-1.5 rounded-lg bg-slate-100 text-[#64748b] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectAppointment(apt)}
                          title="View patient details"
                          className="p-1.5 rounded-lg border border-[#e2e8f0] text-[#334155] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
