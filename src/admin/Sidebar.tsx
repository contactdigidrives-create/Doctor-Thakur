import React from 'react';
import {
  LayoutGrid,
  CalendarDays,
  CalendarRange,
  MessageSquare,
  Settings,
  ExternalLink,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  X,
} from 'lucide-react';

export type AdminTab = 'dashboard' | 'appointments' | 'calendar' | 'messages' | 'settings';

interface SidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadMessagesCount: number;
  pendingAppointmentsCount: number;
  doctorName: string;
  onLogout: () => void;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'appointments', label: 'Appointments', icon: CalendarDays },
  { id: 'calendar', label: 'Calendar', icon: CalendarRange },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadMessagesCount,
  pendingAppointmentsCount,
  doctorName,
  onLogout,
}) => {
  const handleNavClick = (tab: AdminTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1a0709]/55 backdrop-blur-[1px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#3b1419] text-white border-r border-[#541f26] transition-all duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-[78px]' : 'w-[252px]'} shrink-0 select-none`}
      >
        {/* Top Brand Block */}
        <div className={`flex items-center justify-between border-b border-[#541f26]/80 ${collapsed ? 'px-3 py-5 justify-center' : 'px-5 py-5'}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#572027] border border-[#fed7aa]/20 flex items-center justify-center shrink-0 shadow-inner">
              <Stethoscope className="w-5 h-5 text-[#fed7aa]" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display font-bold text-[15px] leading-tight text-white truncate">
                  {doctorName}
                </div>
                <div className="text-[11px] font-semibold tracking-[0.08em] text-[#fdba74] uppercase mt-0.5">
                  STAFF SUITE
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto" aria-label="Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badge =
              item.id === 'messages' && unreadMessagesCount > 0
                ? unreadMessagesCount
                : item.id === 'appointments' && pendingAppointmentsCount > 0
                ? pendingAppointmentsCount
                : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center ${
                  collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
                } py-2.5 rounded-xl text-[14px] font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-[#c2410c] via-[#9a3412] to-[#7f1d1d] text-white shadow-[0_4px_16px_rgba(154,52,18,0.42)] font-semibold'
                    : 'text-white/80 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-white' : 'text-white/75'}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && badge > 0 && (
                  <span
                    className={`ml-2 text-[11px] font-mono-num font-semibold px-1.5 py-0.5 rounded-md ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#9a3412]/70 text-[#fed7aa]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Utility Links */}
        <div className="border-t border-[#541f26]/80 px-3 pt-4 pb-3 space-y-1">
          <a
            href="/index.html"
            title={collapsed ? 'View Public Site' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
            } py-2.5 rounded-xl text-[13.5px] font-medium text-[#fed7aa] hover:bg-white/[0.07] hover:text-white transition-colors whitespace-nowrap`}
          >
            <ExternalLink className="w-[17px] h-[17px] shrink-0" />
            {!collapsed && <span>View Public Site</span>}
          </a>

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Log Out' : undefined}
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
            } py-2.5 rounded-xl text-[13.5px] font-medium text-[#fda4af] hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <LogOut className="w-[17px] h-[17px] shrink-0" />
            {!collapsed && <span>Log Out</span>}
          </button>

          {/* Collapse Toggle (Desktop) */}
          <div className="hidden lg:flex justify-center pt-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
