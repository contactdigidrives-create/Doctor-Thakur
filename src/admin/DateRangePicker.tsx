import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { getTodayISO } from './store';

export interface DateRange {
  startDate: string; // YYYY-MM-DD or ''
  endDate: string;   // YYYY-MM-DD or ''
  label?: string;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  align?: 'left' | 'right';
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toISO(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatShort(iso: string): string {
  if (!iso) return '';
  return parseISO(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function formatFull(iso: string): string {
  if (!iso) return 'Not set';
  return parseISO(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function countDaysInclusive(startISO: string, endISO: string): number {
  if (!startISO || !endISO) return 0;
  const s = parseISO(startISO);
  const e = parseISO(endISO);
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return Math.abs(diff) + 1;
}

function getPresets(): { id: string; label: string; quickBar?: boolean; range: DateRange }[] {
  const today = new Date();
  const todayISO = getTodayISO();

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  // Current week (Mon - Sun)
  const dayOfWeek = today.getDay();
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() + diffToMon);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  // Next 7 days (today through +6)
  const next7End = new Date(today);
  next7End.setDate(today.getDate() + 6);

  // Last 7 days (-6 through today)
  const last7Start = new Date(today);
  last7Start.setDate(today.getDate() - 6);

  // Last 14 days
  const last14Start = new Date(today);
  last14Start.setDate(today.getDate() - 13);

  // This Month
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  return [
    {
      id: 'all',
      label: 'All Dates',
      quickBar: true,
      range: { startDate: '', endDate: '', label: 'All Dates' },
    },
    {
      id: 'today',
      label: 'Today',
      quickBar: true,
      range: { startDate: todayISO, endDate: todayISO, label: 'Today' },
    },
    {
      id: 'yesterday',
      label: 'Yesterday',
      range: { startDate: toISO(yesterday), endDate: toISO(yesterday), label: 'Yesterday' },
    },
    {
      id: 'this_week',
      label: 'This Week',
      quickBar: true,
      range: { startDate: toISO(weekStart), endDate: toISO(weekEnd), label: 'This Week' },
    },
    {
      id: 'last_7',
      label: 'Last 7 Days',
      range: { startDate: toISO(last7Start), endDate: todayISO, label: 'Last 7 Days' },
    },
    {
      id: 'next_7',
      label: 'Next 7 Days',
      quickBar: true,
      range: { startDate: todayISO, endDate: toISO(next7End), label: 'Next 7 Days' },
    },
    {
      id: 'last_14',
      label: 'Last 14 Days',
      range: { startDate: toISO(last14Start), endDate: todayISO, label: 'Last 14 Days' },
    },
    {
      id: 'this_month',
      label: 'This Month',
      quickBar: true,
      range: { startDate: toISO(monthStart), endDate: toISO(monthEnd), label: 'This Month' },
    },
  ];
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  align = 'right',
}) => {
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(value.startDate);
  const [draftEnd, setDraftEnd] = useState(value.endDate);
  const [hoverIso, setHoverIso] = useState<string | null>(null);
  const [selectingEnd, setSelectingEnd] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    if (value.startDate) {
      const d = parseISO(value.startDate);
      return new Date(d.getFullYear(), d.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const presets = useMemo(() => getPresets(), []);
  const quickBarPresets = useMemo(() => presets.filter((p) => p.quickBar), [presets]);

  useEffect(() => {
    setDraftStart(value.startDate);
    setDraftEnd(value.endDate);
  }, [value.startDate, value.endDate]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSelectingEnd(false);
        setHoverIso(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [year, month]);

  const handleDayClick = (iso: string) => {
    if (!selectingEnd || !draftStart) {
      setDraftStart(iso);
      setDraftEnd(iso);
      setSelectingEnd(true);
    } else {
      if (iso < draftStart) {
        setDraftStart(iso);
        setDraftEnd(draftStart);
      } else {
        setDraftEnd(iso);
      }
      setSelectingEnd(false);
      setHoverIso(null);
    }
  };

  const handlePresetClick = (preset: { label: string; range: DateRange }) => {
    onChange(preset.range);
    if (preset.range.startDate) {
      const d = parseISO(preset.range.startDate);
      setViewMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
    setSelectingEnd(false);
    setHoverIso(null);
    setOpen(false);
  };

  const handleApply = () => {
    if (!draftStart && !draftEnd) {
      onChange({ startDate: '', endDate: '', label: 'All Dates' });
    } else {
      const s = draftStart || draftEnd;
      const e = draftEnd || draftStart;
      const [startDate, endDate] = s <= e ? [s, e] : [e, s];
      onChange({ startDate, endDate });
    }
    setSelectingEnd(false);
    setHoverIso(null);
    setOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDraftStart('');
    setDraftEnd('');
    setSelectingEnd(false);
    setHoverIso(null);
    onChange({ startDate: '', endDate: '', label: 'All Dates' });
    setOpen(false);
  };

  const hasActiveRange = Boolean(value.startDate || value.endDate);

  const activeDaySpan = useMemo(() => {
    if (!value.startDate || !value.endDate) return 0;
    return countDaysInclusive(value.startDate, value.endDate);
  }, [value.startDate, value.endDate]);

  const dropdownButtonLabel = useMemo(() => {
    if (!value.startDate && !value.endDate) return 'Custom Calendar';
    if (value.startDate === value.endDate) {
      return formatShort(value.startDate);
    }
    return `${formatShort(value.startDate)} – ${formatShort(value.endDate)}`;
  }, [value]);

  // Visual preview bounds inside the calendar
  const previewBounds = useMemo(() => {
    const endCandidate = selectingEnd && hoverIso ? hoverIso : draftEnd;
    if (!draftStart && !endCandidate) return { start: '', end: '' };
    const s = draftStart || endCandidate;
    const e = endCandidate || draftStart;
    return s <= e ? { start: s, end: e } : { start: e, end: s };
  }, [draftStart, draftEnd, selectingEnd, hoverIso]);

  const draftSpanCount = useMemo(() => {
    if (!previewBounds.start || !previewBounds.end) return 0;
    return countDaysInclusive(previewBounds.start, previewBounds.end);
  }, [previewBounds]);

  const todayISO = getTodayISO();

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-white rounded-2xl border border-[#ece3d9] px-4 py-3 shadow-[0_2px_12px_rgba(59,20,25,0.04)] flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3"
    >
      {/* Left: Color-coded Active Range Status */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[#3b1419] text-[#fed7aa] flex items-center justify-center shrink-0 shadow-sm">
          <CalendarRange className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <div className="text-[11px] font-display font-bold uppercase tracking-[0.06em] text-[#64748b]">
            Date Filter Window
          </div>
          {hasActiveRange ? (
            <div className="flex items-center gap-1.5 flex-wrap text-[13px] font-display font-semibold text-[#0f172a] mt-0.5">
              <span className="inline-flex items-center gap-1.5 text-[#7f1d1d]">
                <span className="w-2 h-2 rounded-sm bg-[#7f1d1d]" aria-hidden="true" />
                <span className="font-mono-num">{formatShort(value.startDate)}</span>
              </span>
              {value.endDate !== value.startDate && (
                <>
                  <span className="text-[#94a3b8]" aria-hidden="true">→</span>
                  <span className="inline-flex items-center gap-1.5 text-[#9a3412]">
                    <span className="w-2 h-2 rounded-sm bg-[#9a3412]" aria-hidden="true" />
                    <span className="font-mono-num">{formatShort(value.endDate)}</span>
                  </span>
                </>
              )}
              <span className="text-[#cbd5e1]" aria-hidden="true">·</span>
              <span className="text-[12px] font-mono-num text-[#64748b]">
                {activeDaySpan} {activeDaySpan === 1 ? 'day' : 'days'}
              </span>
            </div>
          ) : (
            <div className="text-[13px] font-display font-semibold text-[#334155] mt-0.5">
              Showing all practice dates
            </div>
          )}
        </div>
      </div>

      {/* Middle + Right: Quick Day/Week Presets & Dropdown Calendar Trigger */}
      <div className="flex flex-wrap items-center justify-between xl:justify-end gap-2.5">
        {/* Quick Day / Week / Month Tray */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#faf5ee] border border-[#ece3d9]">
          {quickBarPresets.map((preset) => {
            const isSelected =
              preset.range.startDate === value.startDate &&
              preset.range.endDate === value.endDate;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetClick(preset)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-display font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#3b1419] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#9a3412] hover:bg-[#fff1ec]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Dropdown Calendar Trigger */}
        <div className="relative flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label="Open calendar date range dropdown"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-[12.5px] font-display font-semibold transition-all cursor-pointer whitespace-nowrap ${
              open || hasActiveRange
                ? 'bg-[#fff1ec] border-[#9a3412] text-[#9a3412] shadow-[0_2px_10px_rgba(154,52,18,0.12)]'
                : 'bg-white border-[#e2e8f0] text-[#334155] hover:border-[#9a3412] hover:text-[#9a3412]'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span className="font-mono-num">{dropdownButtonLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>

          {hasActiveRange && (
            <button
              type="button"
              onClick={handleClear}
              title="Reset date filter"
              aria-label="Reset date filter"
              className="p-2 rounded-xl border border-[#fed7aa] bg-[#fff1ec] text-[#7f1d1d] hover:bg-[#ffe4d6] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Dropdown Calendar Popover */}
          {open && (
            <div
              className={`absolute top-full z-50 mt-2 w-[330px] sm:w-[510px] bg-white rounded-2xl border border-[#ece3d9] shadow-[0_20px_50px_rgba(59,20,25,0.22)] overflow-hidden ${
                align === 'right' ? 'right-0' : 'left-0'
              }`}
            >
              {/* Maroon Branded Header */}
              <div className="bg-[#3b1419] px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[12px]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#dc2626] ring-1 ring-white/40" />
                    <span className="text-white/75">Start:</span>
                    <span className="font-mono-num font-semibold text-[#fed7aa]">
                      {previewBounds.start ? formatFull(previewBounds.start) : 'Pick date'}
                    </span>
                  </div>
                  <span className="text-white/35" aria-hidden="true">/</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#ea580c] ring-1 ring-white/40" />
                    <span className="text-white/75">End:</span>
                    <span className="font-mono-num font-semibold text-[#fed7aa]">
                      {previewBounds.end ? formatFull(previewBounds.end) : 'Pick date'}
                    </span>
                  </div>
                </div>

                {draftSpanCount > 0 && (
                  <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded bg-[#9a3412] text-[#fff1ec]">
                    {draftSpanCount} {draftSpanCount === 1 ? 'day' : 'days'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12">
                {/* Presets Column */}
                <div className="sm:col-span-5 bg-[#faf7f4] border-b sm:border-b-0 sm:border-r border-[#ece3d9] p-3 flex sm:flex-col flex-wrap gap-1">
                  <div className="w-full px-2 py-1 text-[10.5px] font-display font-bold uppercase tracking-[0.06em] text-[#64748b]">
                    Preset Ranges
                  </div>
                  {presets.map((preset) => {
                    const isSelected =
                      preset.range.startDate === value.startDate &&
                      preset.range.endDate === value.endDate;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handlePresetClick(preset)}
                        className={`px-3 py-1.5 rounded-lg text-left text-[12.5px] font-display font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#3b1419] text-white font-semibold'
                            : 'text-[#334155] hover:bg-[#fff1ec] hover:text-[#9a3412]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Calendar Column */}
                <div className="sm:col-span-7 p-4 space-y-3">
                  {/* Month Controls */}
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                      className="p-1.5 rounded-lg hover:bg-[#fff1ec] text-[#3b1419] cursor-pointer transition-colors"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-display font-bold text-[13.5px] text-[#0f172a]">
                      {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                      className="p-1.5 rounded-lg hover:bg-[#fff1ec] text-[#3b1419] cursor-pointer transition-colors"
                      aria-label="Next month"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Weekday Labels */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS.map((w) => (
                      <span
                        key={w}
                        className="text-[10.5px] font-display font-bold text-[#94a3b8] py-1"
                      >
                        {w}
                      </span>
                    ))}
                  </div>

                  {/* Days Grid */}
                  <div
                    className="grid grid-cols-7 gap-1"
                    onMouseLeave={() => setHoverIso(null)}
                  >
                    {calendarCells.map((cell, i) => {
                      if (!cell.iso || !cell.day) {
                        return <div key={`e-${i}`} className="h-8" />;
                      }
                      const iso = cell.iso;
                      const isStart = previewBounds.start === iso;
                      const isEnd = previewBounds.end === iso;
                      const inRange = Boolean(
                        previewBounds.start &&
                          previewBounds.end &&
                          iso > previewBounds.start &&
                          iso < previewBounds.end
                      );
                      const isToday = iso === todayISO;

                      let cellClass = 'text-[#334155] hover:bg-[#faf7f4]';
                      if (isStart && isEnd) {
                        cellClass =
                          'bg-[#7f1d1d] text-white font-bold shadow-sm ring-1 ring-[#7f1d1d]';
                      } else if (isStart) {
                        cellClass =
                          'bg-[#7f1d1d] text-white font-bold shadow-sm rounded-r-sm';
                      } else if (isEnd) {
                        cellClass =
                          'bg-[#9a3412] text-white font-bold shadow-sm rounded-l-sm';
                      } else if (inRange) {
                        cellClass =
                          'bg-[#fff1ec] text-[#9a3412] font-semibold rounded-sm';
                      } else if (isToday) {
                        cellClass =
                          'border border-[#d97706] bg-[#fffbeb] text-[#9a3412] font-bold hover:bg-[#fff1ec]';
                      }

                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => handleDayClick(iso)}
                          onMouseEnter={() => {
                            if (selectingEnd) setHoverIso(iso);
                          }}
                          className={`h-8 rounded-lg text-[12px] font-mono-num transition-colors cursor-pointer ${cellClass}`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>

                  {/* Color-Coded Legend */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 text-[10.5px] text-[#64748b]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#7f1d1d]" />
                      Start
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#fff1ec] border border-[#fed7aa]" />
                      In Range
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#9a3412]" />
                      End
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#fffbeb] border border-[#d97706]" />
                      Today
                    </span>
                  </div>

                  {/* Manual From / To Inputs */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#f1ece6]">
                    <div>
                      <label className="block text-[10.5px] font-display font-semibold text-[#7f1d1d] mb-1">
                        From Date
                      </label>
                      <input
                        type="date"
                        value={draftStart}
                        onChange={(e) => {
                          setDraftStart(e.target.value);
                          if (!draftEnd) setDraftEnd(e.target.value);
                          setSelectingEnd(false);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#e2e8f0] text-[12px] font-mono-num focus:outline-none focus:border-[#7f1d1d]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-display font-semibold text-[#9a3412] mb-1">
                        To Date
                      </label>
                      <input
                        type="date"
                        value={draftEnd}
                        onChange={(e) => {
                          setDraftEnd(e.target.value);
                          if (!draftStart) setDraftStart(e.target.value);
                          setSelectingEnd(false);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-[#e2e8f0] text-[12px] font-mono-num focus:outline-none focus:border-[#9a3412]"
                      />
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleClear()}
                      className="text-[12px] font-display font-semibold text-[#64748b] hover:text-[#7f1d1d] cursor-pointer"
                    >
                      Reset
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          setSelectingEnd(false);
                          setHoverIso(null);
                        }}
                        className="px-3 py-1.5 rounded-lg text-[12px] font-display font-semibold text-[#475569] hover:bg-slate-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleApply}
                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#7f1d1d] to-[#9a3412] text-white text-[12px] font-display font-semibold hover:from-[#3b1419] hover:to-[#7f1d1d] cursor-pointer shadow-sm"
                      >
                        Apply Range
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
