import React, { useEffect, useState } from 'react';
import { MessageSquare, Paperclip, Send, X } from 'lucide-react';
import {
  loadChatConversations,
  loadChatMessages,
  sendChatMessage,
  subscribeRealtimeEvents,
  updateChatConversationStatus,
  type ChatMessage,
} from '../services/advanced2026Service';
import type { SupportedLanguage } from '../services/advanced2026Math';
import { translateUi } from '../services/advanced2026Math';

interface FloatingLiveChatProps {
  customerName: string;
  customerEmail: string;
  language: SupportedLanguage;
}

export const FloatingLiveChat: React.FC<FloatingLiveChatProps> = ({
  customerName,
  customerEmail,
  language,
}) => {
  const convId = `conv-${(customerEmail || 'guest').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatMessages(convId));
  const [attachment, setAttachment] = useState<{ name: string; mime: string; size: number; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);

  const refresh = () => {
    setMessages(loadChatMessages(convId));
    const conv = loadChatConversations().find((c) => c.id === convId);
    setUnread(open ? 0 : conv?.unreadCustomerCount ?? 0);
  };

  useEffect(() => {
    refresh();
    const unsub = subscribeRealtimeEvents((ev) => {
      if (ev.type === 'chat_message' || ev.type === 'chat_updated') {
        refresh();
      }
    });
    return unsub;
  }, [convId, open]);

  const handleOpen = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      updateChatConversationStatus(convId, { unreadCustomerCount: 0 });
      setUnread(0);
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setError('Only PNG, JPG, WEBP, and PDF files are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Attachment must be 2MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        mime: file.type,
        size: file.size,
        url: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !attachment) return;
    setError(null);

    const text = input.trim() || `Sent attachment: ${attachment?.name}`;
    sendChatMessage({
      conversationId: convId,
      customerName: customerName || 'Guest Customer',
      customerEmail,
      senderRole: 'customer',
      senderName: customerName || 'Guest',
      body: text,
      attachmentName: attachment?.name,
      attachmentUrl: attachment?.url,
    });

    fetch('/api/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: convId,
        senderRole: 'customer',
        senderName: customerName || 'Guest',
        body: text,
        attachmentName: attachment?.name,
        attachmentMime: attachment?.mime,
        attachmentSizeBytes: attachment?.size,
      }),
    }).catch(() => {});

    setInput('');
    setAttachment(null);
    refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-white hover:bg-[#eff8f3] text-[#054223] shadow-lg border border-[#cbe5d5] text-xs font-extrabold"
        aria-label="Open Live Chat Support"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <MessageSquare className="w-4 h-4" />
        <span className="hidden sm:inline">{translateUi('liveChat', language)}</span>
        {unread > 0 ? (
          <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
            {unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="fixed bottom-20 left-4 sm:left-5 z-50 w-[92vw] sm:w-88 max-h-[70vh] bg-white rounded-2xl shadow-2xl border border-[#cbe5d5] flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#0d6e3d] text-white flex items-center justify-between">
            <div>
              <div className="text-xs font-extrabold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#f6c431]" />
                Live Support Desk
              </div>
              <div className="text-[10px] text-emerald-100">Connected to Admin Chat (Real-Time)</div>
            </div>
            <button type="button" onClick={() => setOpen(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-2 bg-[#f8fcfa] min-h-[200px]">
            {messages.length === 0 ? (
              <p className="text-xs text-center text-[#526558] py-8">
                Start a conversation with our support team. Replies sync in real time from the Admin Dashboard.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.senderRole === 'customer' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs ${
                      m.senderRole === 'customer'
                        ? 'bg-[#054223] text-white rounded-br-sm'
                        : 'bg-white border border-[#dcece3] text-[#101f16] rounded-bl-sm'
                    }`}
                  >
                    <div className="text-[9px] font-bold opacity-75 mb-0.5">{m.senderName}</div>
                    <div>{m.body}</div>
                    {m.attachmentName ? (
                      <div className="text-[10px] mt-1 underline">Attachment: {m.attachmentName}</div>
                    ) : null}
                    <div className="text-[9px] mt-1 opacity-60">
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {error ? <div className="px-3 py-1.5 bg-rose-50 text-rose-700 text-[10px] font-bold">{error}</div> : null}
          {attachment ? (
            <div className="px-3 py-1.5 bg-emerald-50 text-emerald-800 text-[10px] font-bold flex items-center justify-between">
              <span className="truncate">Attached: {attachment.name}</span>
              <button type="button" onClick={() => setAttachment(null)}>
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSend} className="p-2.5 border-t border-[#e6f0ea] bg-white flex items-center gap-2">
            <label className="p-2 rounded-lg border border-[#cbe5d5] text-[#054223] cursor-pointer hover:bg-[#eff8f3]" title="Attach file">
              <Paperclip className="w-3.5 h-3.5" />
              <input type="file" className="hidden" accept=".png,.jpg,.jpeg,.webp,.pdf" onChange={handleFile} />
            </label>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 px-3 py-1.5 rounded-xl border border-[#cbe5d5] text-xs focus:outline-none focus:border-[#054223]"
            />
            <button type="submit" className="p-2 rounded-xl bg-[#054223] text-white" aria-label="Send live chat">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
};
