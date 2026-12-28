import React, { useRef, useState } from 'react';
import { Bot, Loader2, Send, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/finance';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  'Is this item worth grading?',
  'What should I list this for?',
  'Is this a good deal at $15?',
  'Which items in my inventory should I sell first?',
  'What collectibles are currently in strong demand?',
];

export const AssistantPage: React.FC = () => {
  const { items, selectedItemId, setSelectedItemId } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Ask me about pricing strategy, grading ROI, rarity variations, negotiation targets, or which items in your inventory to list first. Select an item above to give me focused context.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const focusedItem = items.find((i) => i.id === selectedItemId);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }));

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.slice(-14),
          selectedItem: focusedItem
            ? {
                name: focusedItem.name,
                category: focusedItem.category,
                condition: focusedItem.condition,
                purchasePrice: focusedItem.purchasePrice,
                estimatedLow: focusedItem.estimatedLow,
                estimatedAvg: focusedItem.estimatedAvg,
                estimatedHigh: focusedItem.estimatedHigh,
                confidence: focusedItem.confidence,
                demand: focusedItem.demand,
                isGraded: focusedItem.isGraded,
                gradeLabel: focusedItem.gradeLabel,
                rarity: focusedItem.rarity,
              }
            : undefined,
          inventorySummary: items.slice(0, 20).map((i) => ({
            name: i.name,
            category: i.category,
            status: i.status,
            purchasePrice: i.purchasePrice || 0,
            estimatedAvg: i.estimatedAvg || 0,
          })),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Could not reach AI assistant.');
      setMessages((prev) => [...prev, { role: 'assistant', content: payload.reply }]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Unable to answer right now: ${err?.message || 'Please check GEMINI_API_KEY in Settings > Secrets.'}`,
        },
      ]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }));
    }
  };

  return (
    <div className="space-y-5 flex flex-col min-h-[calc(100vh-12rem)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            AI Research Assistant
          </h1>
          <p className="text-[14px] text-[#A1A9B7] mt-1">
            Ask resale questions informed by your focused item and inventory snapshot.
          </p>
        </div>

        <div className="sm:w-72">
          <label className="block text-[11.5px] text-[#8F98A8] mb-1">Focused Item Context</label>
          <select
            value={selectedItemId || ''}
            onChange={(e) => setSelectedItemId(e.target.value || null)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#111317] border border-white/[0.1] text-[13px] text-[#F5F7FA]"
          >
            <option value="">General inventory context</option>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name} ({formatCurrency(i.estimatedAvg)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            className="px-3.5 py-2 rounded-xl bg-[#111317] hover:bg-[#191D24] border border-white/[0.08] text-[12.5px] text-[#C8CED8] cursor-pointer transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="flex-1 bg-[#111317] border border-white/[0.08] rounded-2xl flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[520px]">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-[#22E56B]/15 text-[#22E56B] flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#22E56B] text-[#06150B] font-medium'
                    : 'bg-[#171B22] text-[#E5E9F0] border border-white/[0.06]'
                }`}
              >
                {m.content}
              </div>
              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-white/10 text-[#F5F7FA] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2.5 text-[13px] text-[#8F98A8]">
              <Loader2 className="w-4 h-4 animate-spin text-[#22E56B]" />
              Researching...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3.5 border-t border-white/[0.08] flex gap-2.5"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about grading, comps, pricing, or deals..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] font-semibold text-sm disabled:opacity-45 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
};
