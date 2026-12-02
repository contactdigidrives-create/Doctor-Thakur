/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Sidebar, AdminTab } from './admin/Sidebar';
import { TopBar } from './admin/TopBar';
import { DashboardView } from './admin/DashboardView';
import { AppointmentsView } from './admin/AppointmentsView';
import { CalendarView } from './admin/CalendarView';
import { MessagesView } from './admin/MessagesView';
import { SettingsView } from './admin/SettingsView';
import { NewBookingModal, AppointmentDetailModal } from './admin/BookingModal';
import { LoginScreen, AuthMode } from './admin/LoginScreen';
import { DateRange } from './admin/DateRangePicker';
import { ErrorBoundary } from './admin/ErrorBoundary';
import {
  APPOINTMENTS_KEY,
  Appointment,
  AppointmentStatus,
  AUTH_KEY,
  ClinicSettings,
  DEFAULT_SETTINGS,
  MESSAGES_KEY,
  PatientMessage,
  SETTINGS_KEY,
  SYNC_CHANNEL,
  broadcastSync,
  loadAppointments,
  loadMessages,
  loadSettings,
} from './admin/store';

function parseTabFromHash(): AdminTab {
  const hash = window.location.hash.toLowerCase();
  if (hash.includes('appointments')) return 'appointments';
  if (hash.includes('calendar')) return 'calendar';
  if (hash.includes('messages')) return 'messages';
  if (hash.includes('settings')) return 'settings';
  return 'dashboard';
}

function mirrorLocalCache(
  appointments: Appointment[],
  messages: PatientMessage[],
  settings: ClinicSettings
): void {
  try {
    localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(appointments));
    localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

function AdminPortalContent() {
  const [activeTab, setActiveTab] = useState<AdminTab>(() => parseTabFromHash());
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Hold session token and mode strictly in React memory (never persisted in Web Storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('server');
  const [staffEmail, setStaffEmail] = useState<string>('info.sayantathakur@gmail.com');
  const [refreshing, setRefreshing] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>(() => loadAppointments());
  const [messages, setMessages] = useState<PatientMessage[]>(() => loadMessages());
  const [settings, setSettings] = useState<ClinicSettings>(() => loadSettings());

  const [newBookingModal, setNewBookingModal] = useState<{
    open: boolean;
    date?: string;
    time?: string;
  }>({ open: false });

  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: '',
    endDate: '',
    label: 'All Dates',
  });

  const navigateTab = (tab: AdminTab) => {
    setActiveTab(tab);
    const nextHash = `#/admin/${tab}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  };

  useEffect(() => {
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
    if (!window.location.hash || !window.location.hash.startsWith('#/admin')) {
      window.location.hash = '#/admin/dashboard';
    }
    const onHashChange = () => {
      setActiveTab(parseTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    mirrorLocalCache(appointments, messages, settings);
  }, [appointments, messages, settings]);

  const loadFromLocal = useCallback(() => {
    setAppointments(loadAppointments());
    setMessages(loadMessages());
    setSettings(loadSettings());
    setRefreshing(false);
  }, []);

  const fetchAdminData = useCallback(
    async (token: string, mode: AuthMode) => {
      if (mode === 'static') {
        loadFromLocal();
        return;
      }
      try {
        const res = await fetch('/api/admin/data', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (res.status === 401) {
          setAuthToken(null);
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return;
        const data = (await res.json()) as {
          appointments?: Appointment[];
          messages?: PatientMessage[];
          settings?: Partial<ClinicSettings>;
        };
        if (Array.isArray(data.appointments)) setAppointments(data.appointments);
        if (Array.isArray(data.messages)) setMessages(data.messages);
        if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      } catch {
        // retain current view on transient network glitch
      } finally {
        setRefreshing(false);
      }
    },
    [loadFromLocal]
  );

  useEffect(() => {
    if (!authToken) return;
    void fetchAdminData(authToken, authMode);

    const interval = window.setInterval(() => {
      void fetchAdminData(authToken, authMode);
    }, 20000);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL);
      channel.onmessage = () => {
        void fetchAdminData(authToken, authMode);
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === APPOINTMENTS_KEY || e.key === MESSAGES_KEY || e.key === SETTINGS_KEY) {
        loadFromLocal();
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.clearInterval(interval);
      if (channel) channel.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [authToken, authMode, fetchAdminData, loadFromLocal]);

  const handleRefresh = useCallback(() => {
    if (!authToken) return;
    setRefreshing(true);
    void fetchAdminData(authToken, authMode);
  }, [authToken, authMode, fetchAdminData]);

  const handleUpdateStatus = async (id: string, status: AppointmentStatus) => {
    if (!authToken) return;
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    if (selectedAppointment?.id === id) {
      setSelectedAppointment({ ...selectedAppointment, status });
    }
    if (authMode === 'static') {
      broadcastSync('appointments');
      return;
    }
    try {
      const res = await fetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) setAuthToken(null);
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    if (!authToken) return;
    setAppointments((prev) => prev.filter((a) => a.id !== id));
    if (authMode === 'static') {
      broadcastSync('appointments');
      return;
    }
    try {
      const res = await fetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) setAuthToken(null);
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleCreateAppointment = async (data: Omit<Appointment, 'id' | 'createdAt'>) => {
    if (!authToken) return;
    if (authMode === 'static') {
      const created: Appointment = {
        ...data,
        id: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
        createdAt: new Date().toISOString(),
      };
      setAppointments((prev) => [created, ...prev]);
      broadcastSync('appointments');
      return;
    }
    try {
      const res = await fetch('/api/admin/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(data),
      });
      if (res.status === 401) {
        setAuthToken(null);
        return;
      }
      if (res.ok) {
        const payload = (await res.json()) as { appointment?: Appointment };
        if (payload.appointment) {
          setAppointments((prev) => [payload.appointment!, ...prev]);
        }
      }
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleUpdateMessage = async (id: string, patch: Partial<PatientMessage>) => {
    if (!authToken) return;
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    if (authMode === 'static') {
      broadcastSync('messages');
      return;
    }
    try {
      const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) setAuthToken(null);
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!authToken) return;
    setMessages((prev) => prev.filter((m) => m.id !== id));
    if (authMode === 'static') {
      broadcastSync('messages');
      return;
    }
    try {
      const res = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) setAuthToken(null);
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleSaveSettings = async (next: ClinicSettings) => {
    if (!authToken) return;
    setSettings(next);
    if (authMode === 'static') {
      broadcastSync('settings');
      return;
    }
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(next),
      });
      if (res.status === 401) setAuthToken(null);
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleClearAllData = async () => {
    if (!authToken) return;
    setAppointments([]);
    setMessages([]);
    mirrorLocalCache([], [], settings);
    if (authMode === 'static') {
      broadcastSync('appointments');
      return;
    }
    try {
      const res = await fetch('/api/admin/clear', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) setAuthToken(null);
    } catch {
      void fetchAdminData(authToken, authMode);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
  };

  if (!authToken) {
    return (
      <LoginScreen
        doctorName={settings.doctorName}
        clinicName={settings.clinicName}
        onAuthenticated={(token, email, mode) => {
          setAuthMode(mode);
          setStaffEmail(email);
          setAuthToken(token);
        }}
      />
    );
  }

  const unreadMessagesCount = messages.filter((m) => m.status === 'unread').length;
  const pendingAppointmentsCount = appointments.filter((a) => a.status === 'pending').length;

  return (
    <div className="min-h-screen flex bg-[#faf7f4] text-[#0f172a]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={navigateTab}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadMessagesCount={unreadMessagesCount}
        pendingAppointmentsCount={pendingAppointmentsCount}
        doctorName={settings.doctorName}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <TopBar settings={settings} onOpenMobileMenu={() => setMobileOpen(true)} />

        <main className="flex-1 p-5 sm:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              appointments={appointments}
              messages={messages}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              onNavigate={navigateTab}
              onOpenNewBooking={() => setNewBookingModal({ open: true })}
              onUpdateStatus={(id, status) => void handleUpdateStatus(id, status)}
              onSelectAppointment={(apt) => setSelectedAppointment(apt)}
            />
          )}

          {activeTab === 'appointments' && (
            <AppointmentsView
              appointments={appointments}
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              onOpenNewBooking={() => setNewBookingModal({ open: true })}
              onUpdateStatus={(id, status) => void handleUpdateStatus(id, status)}
              onSelectAppointment={(apt) => setSelectedAppointment(apt)}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarView
              appointments={appointments}
              onBookSlot={(dateISO, timeSlot) =>
                setNewBookingModal({ open: true, date: dateISO, time: timeSlot })
              }
              onSelectAppointment={(apt) => setSelectedAppointment(apt)}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesView
              messages={messages}
              onUpdateMessage={(id, patch) => void handleUpdateMessage(id, patch)}
              onDeleteMessage={(id) => void handleDeleteMessage(id)}
              onRefresh={handleRefresh}
              refreshing={refreshing}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              appointments={appointments}
              messages={messages}
              staffEmail={staffEmail}
              authToken={authToken}
              authMode={authMode}
              onSaveSettings={(next) => void handleSaveSettings(next)}
              onClearAllData={() => void handleClearAllData()}
            />
          )}
        </main>
      </div>

      {newBookingModal.open && (
        <NewBookingModal
          initialDate={newBookingModal.date}
          initialTime={newBookingModal.time}
          onClose={() => setNewBookingModal({ open: false })}
          onSave={(data) => void handleCreateAppointment(data)}
        />
      )}

      {selectedAppointment && (
        <AppointmentDetailModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onUpdateStatus={(id, status) => void handleUpdateStatus(id, status)}
          onDelete={(id) => void handleDeleteAppointment(id)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AdminPortalContent />
    </ErrorBoundary>
  );
}
