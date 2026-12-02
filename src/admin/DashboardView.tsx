import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  TrendingUp,
  Plus,
  MessageSquare,
} from 'lucide-react';
import { Appointment, AppointmentStatus, PatientMessage, getTodayISO } from './store';
import { AdminTab } from './Sidebar';
import { DateRange, DateRangePicker } from './DateRangePicker';

interface DashboardViewProps {
  appointments: Appointment[];
  messages: PatientMessage[];
  dateRange: DateRange;
  onDateRangeChange: (range: DateRange) => void;
  onNavigate: (tab: AdminTab) => void;
  onOpenNewBooking: () => void;
  onUpdateStatus: (id: string, status: AppointmentStatus) => void;
  onSelectAppointment: (apt: Appointment) => void;
}

interface DayPoint {
  iso: string;
  label: string;
  count: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  appointments,
  messages,
  dateRange,
  onDateRangeChange,
  onNavigate,
  onOpenNewBooking,
  onUpdateStatus,
  onSelectAppointment,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const todayISO = getTodayISO();

  const hasRange = Boolean(dateRange.startDate || dateRange.endDate);

  const filteredAppointments = useMemo(() => {
    if (!hasRange) return appointments;
    return appointments.filter((a) => {
      const d = a.preferredDate;
      if (!d) return false;
      if (dateRange.startDate && d < dateRange.startDate) return false;
      if (dateRange.endDate && d > dateRange.endDate) return false;
      return true;
    });
  }, [appointments, dateRange, hasRange]);

  const stats = useMemo(() => {
    const total = filteredAppointments.length;
    const todayCount = filteredAppointments.filter(
      (a) => a.preferredDate === todayISO && a.status !== 'cancelled'
    ).length;
    const pending = filteredAppointments.filter((a) => a.status === 'pending').length;
    const confirmed = filteredAppointments.filter((a) => a.status === 'confirmed').length;
    const completed = filteredAppointments.filter((a) => a.status === 'completed').length;
    const cancelled = filteredAppointments.filter((a) => a.status === 'cancelled').length;

    return { total, todayCount, pending, confirmed, completed, cancelled };
  }, [filteredAppointments, todayISO]);

  // Build trend window: selected date range (if set, capped cleanly to 45 days) or rolling 14 days
  const trendData: DayPoint[] = useMemo(() => {
    const days: DayPoint[] = [];
    const countsByDate = new Map<string, number>();

    for (const apt of filteredAppointments) {
      const dateKey = apt.preferredDate || apt.createdAt.slice(0, 10);
      countsByDate.set(dateKey, (countsByDate.get(dateKey) ?? 0) + 1);
    }

    if (dateRange.startDate && dateRange.endDate) {
      const [sy, sm, sd] = dateRange.startDate.split('-').map(Number);
      const [ey, em, ed] = dateRange.endDate.split('-').map(Number);
      const start = new Date(sy, (sm || 1) - 1, sd || 1);
      const end = new Date(ey, (em || 1) - 1, ed || 1);
      const cursor = new Date(start);
      let guard = 0;
      while (cursor <= end && guard < 45) {
        const yyyy = cursor.getFullYear();
        const mm = String(cursor.getMonth() + 1).padStart(2, '0');
        const dd = String(cursor.getDate()).padStart(2, '0');
        const iso = `${yyyy}-${mm}-${dd}`;
        const label = cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        days.push({ iso, label, count: countsByDate.get(iso) ?? 0 });
        cursor.setDate(cursor.getDate() + 1);
        guard++;
      }
      return days;
    }

    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const iso = `${yyyy}-${mm}-${dd}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      days.push({
        iso,
        label,
        count: countsByDate.get(iso) ?? 0,
      });
    }
    return days;
  }, [filteredAppointments, dateRange]);

  // SVG Chart geometry
  const chartWidth = 720;
  const chartHeight = 240;
  const padLeft = 34;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const maxCount = Math.max(4, ...trendData.map((d) => d.count));
  const yTicks = useMemo(() => {
    const step = Math.max(1, Math.ceil(maxCount / 4));
    const top = step * 4;
    return [0, step, step * 2, step * 3, top];
  }, [maxCount]);

  const yMax = yTicks[yTicks.length - 1];

  const points = trendData.map((d, idx) => {
    const x =
      trendData.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (trendData.length - 1)) * innerW;
    const y = padTop + innerH - (d.count / yMax) * innerH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const breakdownItems = [
    {
      key: 'confirmed' as const,
      label: 'Confirmed',
      count: stats.confirmed,
      color: '#15803d',
      bg: 'bg-[#f0fdf4]',
    },
    {
      key: 'pending' as const,
      label: 'Pending',
      count: stats.pending,
      color: '#e11d48',
      bg: 'bg-[#fff1f2]',
    },
    {
      key: 'completed' as const,
      label: 'Completed',
      count: stats.completed,
      color: '#9a3412',
      bg: 'bg-[#fff1ec]',
    },
    {
      key: 'cancelled' as const,
      label: 'Cancelled',
      count: stats.cancelled,
      color: '#64748b',
      bg: 'bg-slate-100',
    },
  ];

  // SVG Donut segments
  const donutSegments = useMemo(() => {
    if (stats.total === 0) return [];
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;
    return breakdownItems
      .filter((item) => item.count > 0)
      .map((item) => {
        const fraction = item.count / stats.total;
        const dash = fraction * circumference;
        const offset = -cumulative * circumference;
        cumulative += fraction;
        return {
          ...item,
          dash,
          offset,
          circumference,
          pct: Math.round(fraction * 100),
        };
      });
  }, [breakdownItems, stats.total]);

  const upcomingQueue = useMemo(() => {
    return [...filteredAppointments]
      .filter((a) => a.status === 'pending' || a.status === 'confirmed')
      .sort((a, b) => a.preferredDate.localeCompare(b.preferredDate))
      .slice(0, 5);
  }, [filteredAppointments]);

  const recentMessages = useMemo(() => {
    return [...messages]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
  }, [messages]);

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => m.status === 'unread').length,
    [messages]
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0f172a] leading-tight">
            Clinical Practice Dashboard
          </h1>
          <p className="text-[14px] text-[#64748b] mt-1">
            Real-time patient bookings, procedure queues, and schedule management.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('appointments')}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-[13.5px] font-display font-semibold text-white bg-gradient-to-r from-[#9a3412] via-[#b45309] to-[#c2410c] hover:from-[#7f1d1d] hover:to-[#9a3412] shadow-[0_6px_20px_rgba(154,52,18,0.28)] hover:shadow-[0_10px_24px_rgba(154,52,18,0.36)] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Manage Appointments</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Color-Coded Date Range Filter Bar */}
      <DateRangePicker value={dateRange} onChange={onDateRangeChange} align="right" />

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. Total Bookings */}
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(154,52,18,0.08)] transition-shadow">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-display font-bold tracking-[0.06em] uppercase text-[#475569]">
              TOTAL BOOKINGS
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#fff1ec] text-[#9a3412] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[28px] font-display font-bold text-[#0f172a] tabular-nums leading-none mb-2">
            {stats.total}
          </div>
          <div className="text-[12px] text-[#64748b]">Practice records</div>
        </div>

        {/* 2. Today's Visits */}
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(154,52,18,0.08)] transition-shadow">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-display font-bold tracking-[0.06em] uppercase text-[#9a3412]">
              TODAY&apos;S VISITS
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#fff1ec] text-[#9a3412] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[28px] font-display font-bold text-[#9a3412] tabular-nums leading-none mb-2">
            {stats.todayCount}
          </div>
          <div className="text-[12px] text-[#64748b]">Scheduled today</div>
        </div>

        {/* 3. Pending */}
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(154,52,18,0.08)] transition-shadow">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-display font-bold tracking-[0.06em] uppercase text-[#e11d48]">
              PENDING
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#fff1f2] text-[#e11d48] flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[28px] font-display font-bold text-[#e11d48] tabular-nums leading-none mb-2">
            {stats.pending}
          </div>
          <div className="text-[12px] text-[#64748b]">Requires triage</div>
        </div>

        {/* 4. Confirmed */}
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(154,52,18,0.08)] transition-shadow">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-display font-bold tracking-[0.06em] uppercase text-[#15803d]">
              CONFIRMED
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#f0fdf4] text-[#16a34a] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[28px] font-display font-bold text-[#15803d] tabular-nums leading-none mb-2">
            {stats.confirmed}
          </div>
          <div className="text-[12px] text-[#64748b]">Slot locked</div>
        </div>

        {/* 5. Completed */}
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(154,52,18,0.08)] transition-shadow">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-display font-bold tracking-[0.06em] uppercase text-[#7f1d1d]">
              COMPLETED
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#fff1ec] text-[#7f1d1d] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[28px] font-display font-bold text-[#0f172a] tabular-nums leading-none mb-2">
            {stats.completed}
          </div>
          <div className="text-[12px] text-[#64748b]">Visits finished</div>
        </div>

        {/* 6. Cancelled */}
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(154,52,18,0.08)] transition-shadow">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-display font-bold tracking-[0.06em] uppercase text-[#64748b]">
              CANCELLED
            </span>
            <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#64748b] flex items-center justify-center shrink-0">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[28px] font-display font-bold text-[#475569] tabular-nums leading-none mb-2">
            {stats.cancelled}
          </div>
          <div className="text-[12px] text-[#64748b]">Freed slots</div>
        </div>
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Appointment Activity Trends */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#ece3d9] p-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-[17px] font-bold text-[#0f172a]">
                Appointment Activity Trends
              </h2>
              <p className="text-[13px] text-[#64748b] mt-0.5">
                {hasRange
                  ? `Daily patient registrations from ${dateRange.startDate} to ${dateRange.endDate}`
                  : 'Daily patient registrations across the last 14 days'}
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 text-[12.5px] font-display font-semibold text-[#9a3412] shrink-0">
              <TrendingUp className="w-4 h-4" />
              <span>Live Sync</span>
            </div>
          </div>

          {/* Responsive SVG Chart */}
          <div className="relative flex-1 min-h-[240px] w-full">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-full overflow-visible"
              role="img"
              aria-label="Appointment activity trends over the last 14 days"
            >
              <defs>
                <linearGradient id="maroonTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9a3412" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#9a3412" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Y-Axis Gridlines & Labels */}
              {yTicks.map((tick) => {
                const y = padTop + innerH - (tick / yMax) * innerH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke={tick === 0 ? '#cbd5e1' : '#e8dfd5'}
                      strokeDasharray={tick === 0 ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[#64748b] text-[11px] tabular-nums"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}
              {areaPath && <path d={areaPath} fill="url(#maroonTrendFill)" />}

              {/* Line Stroke */}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#9a3412"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* X-Axis Labels & Hover Targets */}
              {points.map((pt, idx) => {
                const isHovered = hoveredIndex === idx;
                const labelStep = points.length > 20 ? 3 : points.length > 14 ? 2 : 1;
                const showLabel = idx % labelStep === 0 || idx === points.length - 1;
                const hitW = innerW / Math.max(1, points.length);
                return (
                  <g key={pt.iso}>
                    {showLabel && (
                      <text
                        x={pt.x}
                        y={chartHeight - 10}
                        textAnchor="middle"
                        className="fill-[#64748b] text-[10.5px] tabular-nums"
                      >
                        {pt.label}
                      </text>
                    )}

                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={padTop + innerH}
                        stroke="#fed7aa"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                    )}

                    {(pt.count > 0 || isHovered) && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 5.5 : 3.5}
                        fill="#ffffff"
                        stroke="#9a3412"
                        strokeWidth="2.5"
                      />
                    )}

                    {/* Invisible hit zone */}
                    <rect
                      x={pt.x - hitW / 2}
                      y={padTop}
                      width={hitW}
                      height={innerH + 20}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Hover Tooltip */}
            {hoveredIndex !== null && points[hoveredIndex] && (
              <div
                className="pointer-events-none absolute top-2 right-2 bg-[#3b1419] text-white px-3 py-1.5 rounded-lg text-[12px] shadow-md flex items-center gap-2"
              >
                <span className="text-[#fed7aa] font-medium">{points[hoveredIndex].label}:</span>
                <span className="font-mono-num font-bold">
                  {points[hoveredIndex].count} {points[hoveredIndex].count === 1 ? 'booking' : 'bookings'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Status Breakdown */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#ece3d9] p-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="mb-5">
            <h2 className="font-display text-[17px] font-bold text-[#0f172a]">Status Breakdown</h2>
            <p className="text-[13px] text-[#64748b] mt-0.5">
              Distribution of patient booking states
            </p>
          </div>

          {stats.total === 0 ? (
            <div className="flex-1 min-h-[220px] rounded-xl bg-[#faf7f4] border border-dashed border-[#e5d9cc] flex flex-col items-center justify-center text-center p-6">
              <div className="w-11 h-11 rounded-full bg-slate-200/70 text-[#94a3b8] flex items-center justify-center mb-3">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <p className="font-display font-semibold text-[14px] text-[#334155]">
                No bookings recorded yet
              </p>
              <p className="text-[12.5px] text-[#64748b] mt-1 max-w-[240px] leading-relaxed">
                Status breakdown will display as patients book appointments.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-5">
              {/* Donut Visual */}
              <div className="flex items-center justify-center py-2">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                    <circle
                      cx="64"
                      cy="64"
                      r="52"
                      fill="none"
                      stroke="#f1ece6"
                      strokeWidth="14"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.key}
                        cx="64"
                        cy="64"
                        r="52"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${seg.dash} ${seg.circumference}`}
                        strokeDashoffset={seg.offset}
                        strokeLinecap="butt"
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[22px] font-bold text-[#0f172a] tabular-nums leading-none">
                      {stats.total}
                    </span>
                    <span className="text-[11px] text-[#64748b] mt-1">Total</span>
                  </div>
                </div>
              </div>

              {/* Legend Rows */}
              <div className="space-y-2.5">
                {breakdownItems.map((item) => {
                  const pct = stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between text-[13px] px-3 py-2 rounded-lg bg-[#faf7f4]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-medium text-[#334155]">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2.5 font-mono-num">
                        <span className="font-semibold text-[#0f172a]">{item.count}</span>
                        <span className="text-[11.5px] text-[#64748b] w-9 text-right">{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Below-the-fold Queue or Quick Setup Bar */}
      {appointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#ece3d9] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-display text-[15px] font-bold text-[#0f172a]">
              Ready for Patient Registrations
            </h3>
            <p className="text-[13px] text-[#64748b] mt-0.5">
              Bookings submitted on the public Appointments page sync here automatically, or you can log a walk-in patient directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNewBooking}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3b1419] text-white text-[13px] font-display font-semibold hover:bg-[#521d24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Walk-In Booking</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#ece3d9] overflow-hidden shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
          <div className="px-6 py-4 border-b border-[#ece3d9] flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-[16px] font-bold text-[#0f172a]">
                Active Triage &amp; Upcoming Queue
              </h3>
              <p className="text-[12.5px] text-[#64748b]">
                Pending confirmations and locked upcoming consultation slots
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="text-[13px] font-display font-semibold text-[#9a3412] hover:text-[#7f1d1d] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingQueue.length === 0 ? (
            <div className="p-6 text-center text-[13.5px] text-[#64748b]">
              All scheduled appointments have been completed or archived.
            </div>
          ) : (
            <div className="divide-y divide-[#f1ece6]">
              {upcomingQueue.map((apt) => (
                <div
                  key={apt.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#faf7f4] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectAppointment(apt)}
                    className="text-left min-w-0 flex-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-display font-semibold text-[14px] text-[#0f172a]">
                        {apt.name}
                      </span>
                      <span className="text-[12px] text-[#64748b] tabular-nums">
                        {apt.age}y · {apt.gender} · {apt.phone}
                      </span>
                    </div>
                    <div className="text-[12.5px] text-[#64748b] mt-0.5 flex items-center gap-2 flex-wrap">
                      <span className="text-[#9a3412] font-medium">{apt.service}</span>
                      <span aria-hidden="true">·</span>
                      <span>{apt.consultationType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-[#334155]">
                        {apt.preferredDate} at {apt.preferredTime}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[12px] font-semibold px-2.5 py-1 rounded-md capitalize ${
                        apt.status === 'pending'
                          ? 'bg-[#fff1f2] text-[#be123c]'
                          : 'bg-[#f0fdf4] text-[#15803d]'
                      }`}
                    >
                      {apt.status}
                    </span>

                    {apt.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(apt.id, 'confirmed')}
                        className="px-3 py-1.5 rounded-lg bg-[#9a3412] text-white text-[12px] font-display font-semibold hover:bg-[#7f1d1d] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Confirm
                      </button>
                    )}

                    {apt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(apt.id, 'completed')}
                        className="px-3 py-1.5 rounded-lg bg-[#3b1419] text-white text-[12px] font-display font-semibold hover:bg-[#541f26] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Mark Done
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recent Contact Us Inquiries */}
      <div className="bg-white rounded-2xl border border-[#ece3d9] overflow-hidden shadow-[0_2px_14px_rgba(15,23,42,0.03)]">
        <div className="px-6 py-4 border-b border-[#ece3d9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#fff1ec] text-[#9a3412] flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="font-display text-[16px] font-bold text-[#0f172a]">
                  Recent Contact Us Inquiries
                </h3>
                {unreadMessagesCount > 0 && (
                  <span className="text-[11px] font-display font-bold px-2 py-0.5 rounded bg-[#fff1f2] text-[#be123c] tabular-nums">
                    {unreadMessagesCount} unread
                  </span>
                )}
              </div>
              <p className="text-[12.5px] text-[#64748b] truncate">
                Patient questions sent from the Contact Us page synced directly here
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('messages')}
            className="text-[13px] font-display font-semibold text-[#9a3412] hover:text-[#7f1d1d] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Inbox</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentMessages.length === 0 ? (
          <div className="p-6 text-center text-[13.5px] text-[#64748b]">
            No Contact Us inquiries received yet. Messages submitted by visitors will appear here automatically.
          </div>
        ) : (
          <div className="divide-y divide-[#f1ece6]">
            {recentMessages.map((msg) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => onNavigate('messages')}
                className="w-full text-left px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#faf7f4] transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-display font-semibold text-[14px] text-[#0f172a]">
                      {msg.name}
                    </span>
                    <span className="text-[12px] font-mono-num text-[#64748b]">
                      {msg.phone}
                    </span>
                    {msg.email && (
                      <span className="text-[12px] text-[#64748b] truncate max-w-[220px]">
                        · {msg.email}
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#475569] mt-1 line-clamp-1">
                    {msg.message}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[11.5px] font-mono-num text-[#64748b]">
                    {new Date(msg.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                  <span
                    className={`text-[11.5px] font-semibold capitalize px-2.5 py-0.5 rounded-md ${
                      msg.status === 'unread'
                        ? 'bg-[#fff1f2] text-[#be123c]'
                        : msg.status === 'replied'
                        ? 'bg-[#f0fdf4] text-[#15803d]'
                        : 'bg-slate-100 text-[#475569]'
                    }`}
                  >
                    {msg.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
