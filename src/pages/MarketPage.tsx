import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Scale } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/finance';
import { ItemImage } from '../components/ItemImage';
import type { ConfidenceLevel, DemandLevel } from '../types';

export const MarketPage: React.FC = () => {
  const { items, integrations, openBuyOrPassWith } = useApp();
  const [confidenceFilter, setConfidenceFilter] = useState<'all' | ConfidenceLevel>('all');
  const [demandFilter, setDemandFilter] = useState<'all' | DemandLevel>('all');

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (confidenceFilter !== 'all' && (i.confidence || 'medium') !== confidenceFilter) return false;
      if (demandFilter !== 'all' && (i.demand || 'medium') !== demandFilter) return false;
      return true;
    });
  }, [items, confidenceFilter, demandFilter]);

  const chartData = useMemo(() => {
    return filtered.slice(0, 8).map((i) => ({
      name: i.name.length > 18 ? i.name.slice(0, 18) + '…' : i.name,
      low: i.estimatedLow ?? Math.round((i.estimatedAvg || 0) * 0.78),
      avg: i.estimatedAvg || 0,
      high: i.estimatedHigh ?? Math.round((i.estimatedAvg || 0) * 1.2),
    }));
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
          Market Valuations
        </h1>
        <p className="text-[13.5px] text-[#6B7280] mt-1">
          Compare low, average, and high resale estimates, market demand, and valuation confidence across your items.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex items-start gap-3">
        <Info className="w-4.5 h-4.5 text-[#16A34A] shrink-0 mt-0.5" />
        <div className="text-[13px] leading-relaxed">
          <div className="font-semibold text-[#111827] mb-0.5">
            Live Marketplace Feed: {integrations?.ebay.label || 'Not configured'}
          </div>
          <p className="text-[#6B7280]">
            Verified eBay completed/sold listings are unavailable until official API credentials (<span className="font-mono text-[#111827]">EBAY_CLIENT_ID</span>, <span className="font-mono text-[#111827]">EBAY_CLIENT_SECRET</span>) are connected on the server. All current numbers are honestly labeled AI estimates or manual entries — no fabricated sales dates or URLs are shown.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg">
          <span className="font-mono text-[11px] text-[#6B7280] px-2">Confidence:</span>
          {(['all', 'high', 'medium', 'low'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setConfidenceFilter(c)}
              className={`px-3 py-1 rounded-[5px] text-[12px] font-medium capitalize cursor-pointer ${
                confidenceFilter === c ? 'bg-[#111827] text-white' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg">
          <span className="font-mono text-[11px] text-[#6B7280] px-2">Demand:</span>
          {(['all', 'high', 'medium', 'low'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDemandFilter(d)}
              className={`px-3 py-1 rounded-[5px] text-[12px] font-medium capitalize cursor-pointer ${
                demandFilter === d ? 'bg-[#111827] text-white' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
        <h2 className="font-display text-[15px] font-semibold text-[#111827] mb-4">
          Estimated Low / Average / High Spread
        </h2>
        {chartData.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center text-sm text-[#6B7280]">
            No items match the selected valuation filters.
          </div>
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" stroke="#6B7280" fontSize={11} angle={-12} textAnchor="end" tickLine={false} axisLine={false} />
                <YAxis stroke="#6B7280" fontSize={11.5} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                    color: '#111827',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  }}
                  formatter={(v) => formatCurrency(Number(v))}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                <Bar dataKey="low" name="Low Est." fill="#9CA3AF" radius={[3, 3, 0, 0]} />
                <Bar dataKey="avg" name="Average Est." fill="#16A34A" radius={[3, 3, 0, 0]} />
                <Bar dataKey="high" name="High Est." fill="#111827" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex gap-4"
          >
            <div className="w-20 h-20 rounded-md overflow-hidden shrink-0 border border-[#E5E7EB] bg-[#F3F4F6]">
              <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#111827] truncate">
                    {item.name}
                  </div>
                  <div className="text-[11.5px] text-[#6B7280] mt-0.5 capitalize">
                    {item.confidence || 'medium'} confidence · {item.demand || 'medium'} demand · AI est.
                  </div>
                </div>
                <button
                  onClick={() =>
                    openBuyOrPassWith({
                      name: item.name,
                      category: item.category,
                      condition: item.condition,
                      purchasePrice: item.purchasePrice,
                      estimatedLow: item.estimatedLow || item.estimatedAvg * 0.78,
                      estimatedAvg: item.estimatedAvg,
                      estimatedHigh: item.estimatedHigh || item.estimatedAvg * 1.2,
                      confidence: item.confidence || 'medium',
                      demand: item.demand || 'medium',
                      imageUrl: item.imageUrl,
                      itemId: item.id,
                    })
                  }
                  className="p-2 rounded-[6px] bg-[#F3F4F6] hover:bg-[#111827] hover:text-white border border-[#E5E7EB] text-[#111827] cursor-pointer shrink-0 transition-colors"
                  title="Evaluate Buy or Pass"
                >
                  <Scale className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 font-mono tabular-nums text-[12.5px]">
                <div>
                  <div className="text-[10px] uppercase text-[#9CA3AF]">Low</div>
                  <div className="text-[#374151]">{formatCurrency(item.estimatedLow ?? item.estimatedAvg * 0.78)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#16A34A]">Average</div>
                  <div className="text-[#16A34A] font-semibold">{formatCurrency(item.estimatedAvg)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#9CA3AF]">High</div>
                  <div className="text-[#374151]">{formatCurrency(item.estimatedHigh ?? item.estimatedAvg * 1.2)}</div>
                </div>
              </div>
              {item.researchedAt && (
                <div className="text-[11px] text-[#9CA3AF] mt-2 font-mono">
                  Latest estimate: {new Date(item.researchedAt).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
