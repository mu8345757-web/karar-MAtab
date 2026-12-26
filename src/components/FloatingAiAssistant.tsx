import React, { useState } from 'react';
import { Bot, Loader2, Send, Sparkles, X } from 'lucide-react';
import type { CurrencyRateConfig, SupportedCurrency, SupportedLanguage } from '../services/advanced2026Math';
import { translateUi } from '../services/advanced2026Math';
import type { OrderReceipt, Product } from '../types';
import { ResilientImage } from './ResilientImage';

interface SuggestedProduct {
  id: string;
  title: string;
  price: number;
  formattedPrice: string;
  image: string;
  stock: string;
}

interface AssistantMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
  products?: SuggestedProduct[];
}

interface FloatingAiAssistantProps {
  products: Product[];
  orders: OrderReceipt[];
  currency: SupportedCurrency;
  rates: CurrencyRateConfig[];
  language: SupportedLanguage;
  onOpenProduct: (productId: string) => void;
}

export const FloatingAiAssistant: React.FC<FloatingAiAssistantProps> = ({
  products,
  orders,
  currency,
  rates,
  language,
  onOpenProduct,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<AssistantMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Assalam-o-Alaikum! I am the Karar Matab AI Shopping Assistant. Ask me to find remedies, compare products, check prices/stock, explain shipping, or check your order status (e.g. KM-5952).',
    },
  ]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: AssistantMsg = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/shopping-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          currency,
          rates,
          products: products.slice(0, 60),
          orders: orders.slice(0, 30),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Assistant unavailable');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          provider: data.provider,
          products: Array.isArray(data.suggestedProducts) ? data.suggestedProducts : [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Unable to reach assistant right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#054223] hover:bg-[#04321a] text-white shadow-xl border border-[#f6c431]/60 text-xs font-extrabold transition-transform active:scale-95"
        aria-label="Open AI Shopping Assistant"
      >
        <Sparkles className="w-4 h-4 text-[#f6c431]" />
        <span className="hidden sm:inline">{translateUi('askAi', language)}</span>
      </button>

      {open ? (
        <div className="fixed bottom-20 right-4 sm:right-5 z-50 w-[92vw] sm:w-96 max-h-[75vh] bg-white rounded-2xl shadow-2xl border border-[#cbe5d5] flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#054223] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#f6c431]" />
              <div>
                <div className="text-xs font-extrabold">AI Shopping Assistant</div>
                <div className="text-[10px] text-emerald-200">Catalog search · Orders · FAQs</div>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">
              <X className="w-4 h-4 text-white/80 hover:text-white" />
            </button>
          </div>

          <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-3 bg-[#f8fcfa]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col gap-1.5 ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#054223] text-white rounded-br-sm'
                      : 'bg-white border border-[#dcece3] text-[#101f16] rounded-bl-sm'
                  }`}
                >
                  {m.text}
                  {m.provider ? (
                    <div className="text-[9px] mt-1 opacity-60">via {m.provider}</div>
                  ) : null}
                </div>
                {m.products && m.products.length > 0 ? (
                  <div className="w-full grid grid-cols-1 gap-1.5">
                    {m.products.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onOpenProduct(p.id);
                          setOpen(false);
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-white border border-[#dcece3] hover:border-[#054223] text-left transition-colors"
                      >
                        <ResilientImage
                          src={p.image}
                          alt={p.title}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                          fallbackLabel="KM"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold truncate text-[#101f16]">{p.title}</div>
                          <div className="text-[10px] text-[#054223] font-extrabold">
                            {p.formattedPrice} · <span className="text-[#526558] font-medium">{p.stock}</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {loading ? (
              <div className="flex items-center gap-2 text-xs text-[#526558]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Thinking...</span>
              </div>
            ) : null}
          </div>

          <div className="px-3 py-2 border-t border-[#e6f0ea] bg-white flex flex-wrap gap-1.5">
            {['Digestion remedies', 'Shipping rates', 'Immunity support'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSend(chip)}
                className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#eff8f3] text-[#054223] hover:bg-[#dff0e6]"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 border-t border-[#e6f0ea] bg-white flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about products or orders..."
              className="flex-1 px-3 py-2 rounded-xl border border-[#cbe5d5] text-xs focus:outline-none focus:border-[#054223]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-[#054223] text-white disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : null}
    </>
  );
};
