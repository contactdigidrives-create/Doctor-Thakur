import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Search,
  Phone,
  Mail,
  CheckCheck,
  Archive,
  MessageCircle,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { MessageStatus, PatientMessage } from './store';

interface MessagesViewProps {
  messages: PatientMessage[];
  onUpdateMessage: (id: string, patch: Partial<PatientMessage>) => void;
  onDeleteMessage: (id: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  messages,
  onUpdateMessage,
  onDeleteMessage,
  onRefresh,
  refreshing = false,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | MessageStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(messages[0]?.id ?? null);
  const [noteDraft, setNoteDraft] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...messages]
      .filter((m) => {
        if (filter !== 'all' && m.status !== filter) return false;
        if (q) {
          const hay = `${m.name} ${m.phone} ${m.email} ${m.message}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [messages, search, filter]);

  const activeMessage = useMemo(
    () => filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  useEffect(() => {
    setNoteDraft(activeMessage?.staffNote ?? '');
  }, [activeMessage?.id, activeMessage?.staffNote]);

  const handleSelect = (msg: PatientMessage) => {
    setSelectedId(msg.id);
    setNoteDraft(msg.staffNote ?? '');
  };

  const unreadCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0f172a]">
            Patient Inquiries &amp; Messages
          </h1>
          <p className="text-[14px] text-[#64748b] mt-0.5">
            Direct inquiries submitted through the clinic Contact page and patient helpdesk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#ece3d9] text-[12.5px] font-display font-semibold text-[#334155] hover:border-[#9a3412] hover:text-[#9a3412] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-[#ece3d9]">
            {(['all', 'unread', 'replied', 'archived'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-display font-semibold capitalize transition-colors cursor-pointer ${
                  filter === tab
                    ? 'bg-[#3b1419] text-white'
                    : 'text-[#475569] hover:text-[#0f172a]'
                }`}
              >
                {tab}
                {tab === 'unread' && unreadCount > 0 && (
                  <span className="ml-1.5 font-mono-num text-[#fdba74]">{unreadCount}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#ece3d9] py-16 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#fff1ec] text-[#9a3412] flex items-center justify-center mx-auto mb-3">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="font-display text-[16px] font-bold text-[#0f172a]">
            No patient messages yet
          </h3>
          <p className="text-[13.5px] text-[#64748b] mt-1 max-w-md mx-auto">
            Inquiries submitted on the Contact Us page will appear here immediately for staff follow-up.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Message List */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#ece3d9] overflow-hidden flex flex-col">
            <div className="p-3.5 border-b border-[#ece3d9]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search messages..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#e2e8f0] text-[13px] bg-[#faf7f4] focus:bg-white focus:outline-none focus:border-[#9a3412]"
                />
              </div>
            </div>

            <div className="divide-y divide-[#f1ece6] max-h-[500px] overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-[#64748b]">
                  No messages match the current filter.
                </div>
              ) : (
                filtered.map((msg) => {
                  const isActive = activeMessage?.id === msg.id;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => handleSelect(msg)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#fff1ec]/70' : 'hover:bg-[#faf7f4]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-semibold text-[14px] text-[#0f172a] truncate">
                          {msg.name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold capitalize px-2 py-0.5 rounded ${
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
                      <div className="text-[12px] text-[#64748b] mt-0.5 font-mono-num">
                        {msg.phone}
                      </div>
                      <p className="text-[12.5px] text-[#475569] mt-1.5 line-clamp-2">
                        {msg.message}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Message Reader */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#ece3d9] p-6 flex flex-col justify-between">
            {activeMessage ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#ece3d9]">
                  <div>
                    <div className="text-[11.5px] font-mono-num text-[#9a3412] font-semibold">
                      {activeMessage.id} ·{' '}
                      {new Date(activeMessage.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                    <h2 className="font-display text-[19px] font-bold text-[#0f172a] mt-1">
                      {activeMessage.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#64748b] mt-1.5">
                      <a
                        href={`tel:${activeMessage.phone.replace(/[^0-9+]/g, '')}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#9a3412] font-mono-num"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {activeMessage.phone}
                      </a>
                      {activeMessage.email && (
                        <a
                          href={`mailto:${encodeURIComponent(activeMessage.email)}`}
                          className="inline-flex items-center gap-1.5 hover:text-[#9a3412]"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {activeMessage.email}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateMessage(activeMessage.id, { status: 'replied' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f0fdf4] text-[#15803d] text-[12px] font-display font-semibold hover:bg-[#dcfce7] transition-colors cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark Replied</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateMessage(activeMessage.id, { status: 'archived' })}
                      className="p-1.5 rounded-lg border border-[#e2e8f0] text-[#64748b] hover:text-[#0f172a] transition-colors cursor-pointer"
                      title="Archive message"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMessage(activeMessage.id)}
                      className="p-1.5 rounded-lg border border-[#e2e8f0] text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete message"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#faf7f4] border border-[#ece3d9] text-[14.5px] text-[#0f172a] leading-relaxed whitespace-pre-wrap">
                  {activeMessage.message}
                </div>

                <div className="space-y-2">
                  <label className="block text-[12.5px] font-display font-semibold text-[#334155]">
                    Internal Staff Follow-up Note
                  </label>
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Record call summary, slot offered, or clinical instruction..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e2e8f0] text-[13.5px] focus:outline-none focus:border-[#9a3412]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`https://wa.me/${activeMessage.phone.replace(/[^0-9]/g, '').replace(/^(\d{10})$/, '91$1')}?text=${encodeURIComponent(
                          `Hello ${activeMessage.name}, thank you for contacting Dr. Sayanta Thakur's Clinic (Tree Light Pharma, Durgapur).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803d] text-white text-[12.5px] font-display font-semibold hover:bg-[#166534] transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Reply via WhatsApp</span>
                      </a>
                      {activeMessage.email && (
                        <a
                          href={`mailto:${encodeURIComponent(activeMessage.email)}?subject=${encodeURIComponent(
                            'Response from Dr. Sayanta Thakur Clinic, Durgapur'
                          )}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#e2e8f0] text-[#334155] text-[12.5px] font-display font-semibold hover:border-[#9a3412] hover:text-[#9a3412] transition-colors"
                        >
                          <Mail className="w-4 h-4" />
                          <span>Send Email</span>
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMessage(activeMessage.id, {
                          staffNote: noteDraft,
                          status: 'replied',
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-[#9a3412] text-white text-[12.5px] font-display font-semibold hover:bg-[#7f1d1d] transition-colors cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-[13.5px] text-[#64748b]">
                Select a message from the inbox to view details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
