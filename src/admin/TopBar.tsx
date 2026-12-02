import React from 'react';
import { Menu } from 'lucide-react';
import { ClinicSettings } from './store';

interface TopBarProps {
  settings: ClinicSettings;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ settings, onOpenMobileMenu }) => {
  const initials = settings.doctorName
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'ST';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#ece3d9] px-4 sm:px-7 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Mobile toggle + Workspace context */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-1 rounded-lg text-[#3b1419] hover:bg-[#fff1ec] transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <p className="text-[13px] font-medium text-[#64748b] truncate">
          <span className="text-[#475569]">Clinical Workspace</span>
          <span className="mx-2 text-[#cbd5e1]" aria-hidden="true">•</span>
          <span className="text-[#334155]">{settings.clinicName}</span>
        </p>
      </div>

      {/* Right: Active Clinic status + Doctor profile */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="hidden sm:flex items-center gap-2 text-[13px] font-semibold text-[#15803d] whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-[#16a34a]" aria-hidden="true" />
          <span>Active Clinic</span>
        </div>

        <div className="hidden sm:block h-5 w-px bg-[#e2e8f0]" aria-hidden="true" />

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-full bg-[#fff1ec] border border-[#fed7aa] text-[#9a3412] font-display font-bold text-[12.5px] flex items-center justify-center shrink-0">
            {initials}
          </div>
          <span className="hidden md:inline font-display font-semibold text-[13.5px] text-[#0f172a] whitespace-nowrap">
            {settings.doctorName}
          </span>
        </div>
      </div>
    </header>
  );
};
