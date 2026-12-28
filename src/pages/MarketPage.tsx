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
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
          Market Valuations
        </h1>
        <p className="text-[14px] text-[#A1A9B7] mt-1">
          Compare low, average, and high resale estimates, market demand, and valuation confidence across your items.
        </p>
      </div>

      {/* Honest Marketplace Data Connection Banner */}
      <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 flex items-start gap-3.5">
        <Info className="w-5 h-5 text-[#22E56B] shrink-0 mt-0.5" />
        <div className="text-[13.5px] leading-relaxed">
          <div className="font-semibold text-[#F5F7FA] mb-0.5">
            Live Marketplace Feed: {integrations?.ebay.label || 'Not configured'}
          </div>
          <p className="text-[#A1A9B7]">
            Verified eBay completed/sold listings are unavailable until official API credentials (<span className="font-mono text-[#E5E9F0]">EBAY_CLIENT_ID</span>, <span className="font-mono text-[#E5E9F0]">EBAY_CLIENT_SECRET</span>) are connected on the server. All current numbers are honestly labeled AI estimates or manual entries — no fabricated sales dates or URLs are shown.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#111317] border border-white/[0.08] rounded-xl">
          <span className="text-[12px] text-[#6E7685] px-2">Confidence:</span>
          {(['all', 'high', 'medium', 'low'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setConfidenceFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium capitalize cursor-pointer ${
                confidenceFilter === c ? 'bg-[#22E56B] text-[#06150B] font-semibold' : 'text-[#A1A9B7]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#111317] border border-white/[0.08] rounded-xl">
          <span className="text-[12px] text-[#6E7685] px-2">Demand:</span>
          {(['all', 'high', 'medium', 'low'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDemandFilter(d)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium capitalize cursor-pointer ${
                demandFilter === d ? 'bg-white/15 text-[#F5F7FA] font-semibold' : 'text-[#A1A9B7]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Range Chart */}
      <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA] mb-4">
          Estimated Low / Average / High Spread
        </h2>
        {chartData.length === 0 ? (
          <div className="h-[240px] flex items-center justify-center text-sm text-[#8F98A8]">
            No items match the selected valuation filters.
          </div>
        ) : (
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#8F98A8" fontSize={11.5} angle={-12} textAnchor="end" tickLine={false} axisLine={false} />
                <YAxis stroke="#6E7685" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161A20',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F5F7FA',
                    fontSize: '12.5px',
                  }}
                  formatter={(v) => formatCurrency(Number(v))}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                <Bar dataKey="low" name="Low Est." fill="#475569" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avg" name="Average Est." fill="#22E56B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="high" name="High Est." fill="#60A5FA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Valuation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-[#111317] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex gap-4"
          >
            <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-white/[0.08]">
              <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#F5F7FA] truncate">
                    {item.name}
                  </div>
                  <div className="text-[12px] text-[#8F98A8] mt-0.5 capitalize">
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
                  className="p-2 rounded-lg bg-white/[0.06] hover:bg-[#22E56B] hover:text-[#06150B] text-[#F5F7FA] cursor-pointer shrink-0"
                  title="Evaluate Buy or Pass"
                >
                  <Scale className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 font-mono tabular-nums text-[12.5px]">
                <div>
                  <div className="text-[10.5px] text-[#6E7685] font-sans">Low</div>
                  <div className="text-[#C8CED8]">{formatCurrency(item.estimatedLow ?? item.estimatedAvg * 0.78)}</div>
                </div>
                <div>
                  <div className="text-[10.5px] text-[#22E56B] font-sans">Average</div>
                  <div className="text-[#22E56B] font-semibold">{formatCurrency(item.estimatedAvg)}</div>
                </div>
                <div>
                  <div className="text-[10.5px] text-[#6E7685] font-sans">High</div>
                  <div className="text-[#C8CED8]">{formatCurrency(item.estimatedHigh ?? item.estimatedAvg * 1.2)}</div>
                </div>
              </div>
              {item.researchedAt && (
                <div className="text-[11px] text-[#6E7685] mt-2">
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
