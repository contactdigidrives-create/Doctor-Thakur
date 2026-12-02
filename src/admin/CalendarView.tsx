import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Clock } from 'lucide-react';
import { Appointment, TIME_SLOTS, getTodayISO } from './store';

interface CalendarViewProps {
  appointments: Appointment[];
  onBookSlot: (dateISO: string, timeSlot?: string) => void;
  onSelectAppointment: (apt: Appointment) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  appointments,
  onBookSlot,
  onSelectAppointment,
}) => {
  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const apt of appointments) {
      if (apt.status === 'cancelled') continue;
      const list = map.get(apt.preferredDate) ?? [];
      list.push(apt);
      map.set(apt.preferredDate, list);
    }
    return map;
  }, [appointments]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; iso: string | null }[] = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [year, month]);

  const selectedDayAppointments = useMemo(() => {
    return appointmentsByDate.get(selectedDate) ?? [];
  }, [appointmentsByDate, selectedDate]);

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
  const jumpToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(todayISO);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0f172a]">
            Clinic Schedule Calendar
          </h1>
          <p className="text-[14px] text-[#64748b] mt-0.5">
            Mon–Sun consultation slots (10:00 AM – 7:00 PM) across In-Clinic and Online Video consultations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onBookSlot(selectedDate)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#9a3412] to-[#c2410c] text-white text-[13.5px] font-display font-semibold hover:from-[#7f1d1d] hover:to-[#9a3412] shadow-[0_6px_18px_rgba(154,52,18,0.25)] transition-all cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Book on {selectedDate}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Month Grid */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-[17px] font-bold text-[#0f172a]">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={jumpToday}
                className="px-3 py-1.5 rounded-lg border border-[#e2e8f0] text-[12px] font-display font-semibold text-[#334155] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-lg border border-[#e2e8f0] text-[#334155] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-lg border border-[#e2e8f0] text-[#334155] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-display font-bold uppercase tracking-wider text-[#64748b] py-1.5"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || !cell.day) {
                return <div key={`empty-${idx}`} className="h-20 rounded-xl bg-[#faf7f4]/50" />;
              }

              const dayBookings = appointmentsByDate.get(cell.iso) ?? [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayISO;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso!)}
                  className={`h-20 rounded-xl border p-2 text-left flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#3b1419] border-[#3b1419] text-white shadow-md'
                      : isToday
                      ? 'bg-[#fff1ec] border-[#fed7aa] text-[#0f172a]'
                      : 'bg-white border-[#ece3d9] text-[#0f172a] hover:border-[#9a3412]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`font-mono-num text-[13px] font-bold ${
                        isSelected ? 'text-white' : isToday ? 'text-[#9a3412]' : 'text-[#0f172a]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {dayBookings.length > 0 && (
                      <span
                        className={`text-[10.5px] font-mono-num font-bold px-1.5 py-0.5 rounded ${
                          isSelected
                            ? 'bg-[#c2410c] text-white'
                            : 'bg-[#fff1ec] text-[#9a3412]'
                        }`}
                      >
                        {dayBookings.length}
                      </span>
                    )}
                  </div>

                  {dayBookings.length > 0 && (
                    <div
                      className={`text-[10.5px] truncate w-full ${
                        isSelected ? 'text-[#fed7aa]' : 'text-[#64748b]'
                      }`}
                    >
                      {dayBookings[0].name}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Hourly Slot Breakdown */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#ece3d9]">
            <div>
              <h2 className="font-display text-[16px] font-bold text-[#0f172a]">
                Slots for <span className="font-mono-num text-[#9a3412]">{selectedDate}</span>
              </h2>
              <p className="text-[12.5px] text-[#64748b] mt-0.5">
                {selectedDayAppointments.length} active{' '}
                {selectedDayAppointments.length === 1 ? 'appointment' : 'appointments'}
              </p>
            </div>
            <Clock className="w-5 h-5 text-[#9a3412]" />
          </div>

          <div className="divide-y divide-[#f1ece6] mt-2 max-h-[520px] overflow-y-auto pr-1">
            {TIME_SLOTS.map((slot) => {
              const slotBookings = selectedDayAppointments.filter(
                (a) => a.preferredTime === slot
              );
              return (
                <div key={slot} className="py-3 flex items-start justify-between gap-3">
                  <div className="w-20 shrink-0 font-mono-num text-[12.5px] font-semibold text-[#334155] pt-1">
                    {slot}
                  </div>

                  <div className="flex-1 min-w-0">
                    {slotBookings.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => onBookSlot(selectedDate, slot)}
                        className="w-full text-left px-3 py-1.5 rounded-lg border border-dashed border-[#e2e8f0] text-[12px] text-[#64748b] hover:border-[#9a3412] hover:text-[#9a3412] hover:bg-[#fff1ec]/40 transition-colors cursor-pointer"
                      >
                        + Available — Click to assign slot
                      </button>
                    ) : (
                      <div className="space-y-1.5">
                        {slotBookings.map((apt) => (
                          <button
                            key={apt.id}
                            type="button"
                            onClick={() => onSelectAppointment(apt)}
                            className="w-full text-left px-3 py-2 rounded-xl bg-[#faf7f4] border border-[#ece3d9] hover:border-[#9a3412] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display font-semibold text-[13px] text-[#0f172a] truncate">
                                {apt.name}
                              </span>
                              <span
                                className={`text-[11px] font-semibold capitalize shrink-0 ${
                                  apt.status === 'confirmed'
                                    ? 'text-[#15803d]'
                                    : apt.status === 'pending'
                                    ? 'text-[#e11d48]'
                                    : 'text-[#9a3412]'
                                }`}
                              >
                                {apt.status}
                              </span>
                            </div>
                            <div className="text-[11.5px] text-[#64748b] mt-0.5 truncate">
                              {apt.service} · {apt.consultationType}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
