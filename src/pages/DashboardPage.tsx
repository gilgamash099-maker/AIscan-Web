import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Camera, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateProfit, formatCurrency, formatCompactCurrency } from '../lib/finance';
import { ItemImage } from '../components/ItemImage';
import type { MarketplaceName } from '../types';

const CHART_COLORS = ['#16A34A', '#111827', '#2563EB', '#6B7280', '#D97706', '#9CA3AF'];

export const DashboardPage: React.FC = () => {
  const {
    user,
    profile,
    isDemoMode,
    items,
    sales,
    setRoute,
    openBuyOrPassWith,
    openListingForItem,
  } = useApp();

  const metrics = useMemo(() => {
    const activeItems = items.filter((i) => i.status !== 'sold' && i.status !== 'archived');
    const inventoryValue = activeItems.reduce((sum, i) => sum + (i.estimatedAvg || 0), 0);
    const totalCost = activeItems.reduce((sum, i) => sum + (i.purchasePrice || 0), 0);
    const potentialProfit = activeItems.reduce((sum, i) => {
      const res = calculateProfit({
        purchasePrice: i.purchasePrice || 0,
        expectedSalePrice: i.estimatedAvg || 0,
        marketplace: (i.marketplace as MarketplaceName) || profile.defaultMarketplace,
        shippingCost: profile.defaultShippingCost,
        packagingCost: profile.defaultPackagingCost,
      });
      return sum + res.netProfit;
    }, 0);
    const listedCount = items.filter((i) => i.status === 'listed').length;
    const waitingCount = items.filter((i) => i.status === 'waiting').length;
    const soldCount = sales.length;
    const realizedProfit = sales.reduce((sum, s) => sum + (s.netProfit || 0), 0);

    return {
      totalScanned: items.length,
      inventoryValue,
      totalCost,
      potentialProfit,
      listedCount,
      waitingCount,
      soldCount,
      realizedProfit,
    };
  }, [items, sales, profile]);

  const categoryData = useMemo(() => {
    const map = new Map<string, { name: string; value: number; count: number }>();
    for (const item of items) {
      if (item.status === 'archived') continue;
      const key = item.category || 'Collectibles';
      const current = map.get(key) || { name: key, value: 0, count: 0 };
      current.value += item.estimatedAvg || 0;
      current.count += 1;
      map.set(key, current);
    }
    return Array.from(map.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [items]);

  const monthlySalesData = useMemo(() => {
    const monthBuckets = new Map<string, { month: string; revenue: number; profit: number }>();
    for (const sale of sales) {
      const ym = (sale.soldDate || '').slice(0, 7) || '2026-12';
      const current = monthBuckets.get(ym) || {
        month: ym.slice(5) + '/' + ym.slice(2, 4),
        revenue: 0,
        profit: 0,
      };
      current.revenue += sale.salePrice || 0;
      current.profit += sale.netProfit || 0;
      monthBuckets.set(ym, current);
    }
    return Array.from(monthBuckets.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, val]) => ({
        month: val.month,
        revenue: Math.round(val.revenue),
        profit: Math.round(val.profit),
      }));
  }, [sales]);

  const topDiscoveries = useMemo(() => {
    return [...items]
      .filter((i) => i.status !== 'archived')
      .sort((a, b) => (b.estimatedAvg || 0) - (a.estimatedAvg || 0))
      .slice(0, 4);
  }, [items]);

  const waitingItems = useMemo(() => {
    return items.filter((i) => i.status === 'waiting').slice(0, 6);
  }, [items]);

  const greetingName = user?.displayName?.split(' ')[0] || profile.displayName?.split(' ')[0] || 'Reseller';

  return (
    <div className="space-y-4">
      {/* Crisp Hero Strip (Variation 3) */}
      <section className="bg-white border border-[#E5E7EB] rounded-lg px-5 py-5 lg:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="max-w-[680px]">
          <div className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-[#16A34A] font-semibold mb-1.5">
            Welcome back, {greetingName}
            {isDemoMode && <span className="text-[#9CA3AF] font-normal"> · Demo sample data</span>}
          </div>
          <h1 className="font-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.03em] text-[#111827] leading-[1.2] mb-1">
            Spot underpriced finds before anyone else.
          </h1>
          <p className="text-[13px] text-[#6B7280] leading-[1.5]">
            Snap a photo of sports cards, Pokémon, sneakers, watches, electronics, or thrift finds to identify details, estimate condition and value, decide Buy or Pass, and draft listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => setRoute('buy-or-pass')}
            className="inline-flex items-center justify-center px-3 py-[7px] rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12px] font-medium text-[#111827] transition-colors cursor-pointer whitespace-nowrap"
          >
            Buy or Pass
          </button>
          <button
            onClick={() => setRoute('assistant')}
            className="inline-flex items-center justify-center px-3 py-[7px] rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12px] font-medium text-[#111827] transition-colors cursor-pointer whitespace-nowrap"
          >
            Research AI
          </button>
          <button
            onClick={() => setRoute('scanner')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-[7px] rounded-[6px] bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap border border-[#111827]"
          >
            <Camera className="w-3.5 h-3.5" strokeWidth={2} />
            Scan Item Now
          </button>
        </div>
      </section>

      {/* 5-Column Technical Metrics Bar */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Scanned', value: String(metrics.totalScanned), sub: `${metrics.waitingCount} waiting to list` },
          { label: 'Inventory Value', value: formatCurrency(metrics.inventoryValue), sub: `Cost basis ${formatCurrency(metrics.totalCost)}` },
          {
            label: 'Est. Potential Profit',
            value: `${metrics.potentialProfit >= 0 ? '+' : ''}${formatCurrency(metrics.potentialProfit)}`,
            sub: 'After fees & shipping',
            accent: metrics.potentialProfit >= 0,
          },
          { label: 'Items Listed', value: String(metrics.listedCount), sub: 'Active drafts tracked' },
          { label: 'Items Sold', value: String(metrics.soldCount), sub: `${formatCurrency(metrics.realizedProfit)} realized` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-[#E5E7EB] rounded-lg px-4 py-3.5 flex flex-col justify-between"
          >
            <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#6B7280] mb-2">
              {kpi.label}
            </div>
            <div
              className={`font-mono text-[22px] font-semibold tracking-[-0.04em] tabular-nums leading-tight ${
                kpi.accent ? 'text-[#16A34A]' : 'text-[#111827]'
              }`}
            >
              {kpi.value}
            </div>
            <div className="text-[11px] text-[#9CA3AF] mt-1">{kpi.sub}</div>
          </div>
        ))}
      </section>

      {/* Primary Split: Most Valuable Discoveries & Waiting to Be Listed */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col">
          <div className="flex items-baseline justify-between mb-3.5 pb-2.5 border-b border-[#F0F2F5]">
            <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#111827]">
              Most Valuable Discoveries
            </h2>
            <button
              onClick={() => setRoute('inventory')}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#16A34A] hover:text-[#15803D] cursor-pointer whitespace-nowrap"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topDiscoveries.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[#6B7280]">
              No items yet. Tap Scan Item to appraise your first discovery.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {topDiscoveries.map((item) => {
                const profit = calculateProfit({
                  purchasePrice: item.purchasePrice || 0,
                  expectedSalePrice: item.estimatedAvg || 0,
                  marketplace: (item.marketplace as MarketplaceName) || profile.defaultMarketplace,
                  shippingCost: profile.defaultShippingCost,
                  packagingCost: profile.defaultPackagingCost,
                }).netProfit;

                return (
                  <button
                    key={item.id}
                    onClick={() =>
                      openBuyOrPassWith({
                        name: item.name,
                        category: item.category,
                        condition: item.condition,
                        purchasePrice: item.purchasePrice,
                        estimatedLow: item.estimatedLow || item.estimatedAvg * 0.8,
                        estimatedAvg: item.estimatedAvg,
                        estimatedHigh: item.estimatedHigh || item.estimatedAvg * 1.2,
                        confidence: item.confidence || 'medium',
                        demand: item.demand || 'medium',
                        imageUrl: item.imageUrl,
                        itemId: item.id,
                      })
                    }
                    className="group text-left bg-white hover:bg-[#F8F9FA] border border-[#E5E7EB] rounded-[6px] overflow-hidden transition-colors cursor-pointer flex flex-col"
                  >
                    <div className="h-[112px] w-full overflow-hidden bg-[#F3F4F6] border-b border-[#F0F2F5]">
                      <ItemImage
                        src={item.imageUrl}
                        alt={item.name}
                        fallbackLabel={item.category}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3 flex flex-col gap-0.5">
                      <div className="font-mono text-[10px] text-[#9CA3AF] truncate">
                        {item.category} · {item.condition || 'Unrated'}
                      </div>
                      <div className="text-[12.5px] font-medium text-[#111827] truncate">
                        {item.name}
                      </div>
                      <div className="flex items-center justify-between font-mono text-[11.5px] tabular-nums mt-1.5">
                        <span className="text-[#111827] font-semibold">
                          {formatCurrency(item.estimatedAvg)}
                        </span>
                        <span className={profit >= 0 ? 'text-[#16A34A] text-[11px]' : 'text-red-600 text-[11px]'}>
                          {profit >= 0 ? '+' : ''}
                          {formatCurrency(profit)} est.
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col">
          <div className="flex items-baseline justify-between mb-3.5 pb-2.5 border-b border-[#F0F2F5]">
            <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#111827]">
              Waiting to Be Listed
            </h2>
            <button
              onClick={() => setRoute('listings')}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[#16A34A] hover:text-[#15803D] cursor-pointer whitespace-nowrap"
            >
              Listing Studio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {waitingItems.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[#6B7280]">
              All caught up — no unlisted items waiting in queue.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {waitingItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-[6px] border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-[4px] overflow-hidden shrink-0 border border-[#E5E7EB] bg-[#F3F4F6]">
                      <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-medium text-[#111827] truncate">
                        {item.name}
                      </div>
                      <div className="font-mono text-[11px] text-[#6B7280] tabular-nums mt-0.5">
                        Paid {formatCurrency(item.purchasePrice)} · Est. {formatCurrency(item.estimatedAvg)}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => openListingForItem(item.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] bg-[#F3F4F6] hover:bg-[#111827] hover:text-white border border-[#E5E7EB] hover:border-[#111827] text-[11.5px] font-medium text-[#111827] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3 h-3" />
                    Draft
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Analytics Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-5">
          <div className="mb-4 pb-2.5 border-b border-[#F0F2F5]">
            <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#111827]">
              Sales Revenue & Realized Profit
            </h2>
            <p className="text-[12px] text-[#6B7280] mt-0.5">
              {isDemoMode ? 'Sample demo monthly performance' : 'Recorded completed sales by month'}
            </p>
          </div>

          {monthlySalesData.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center text-[#6B7280] text-[13px]">
              No completed sales recorded yet. Mark an inventory item as sold to populate trends.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySalesData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFillLight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#111827" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#111827" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="profFillLight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="month" stroke="#6B7280" fontSize={11.5} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#6B7280"
                    fontSize={11.5}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactCurrency(v)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#111827',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    }}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#111827" strokeWidth={1.8} fill="url(#revFillLight)" />
                  <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#16A34A" strokeWidth={2} fill="url(#profFillLight)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5">
          <div className="mb-4 pb-2.5 border-b border-[#F0F2F5]">
            <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#111827]">
              Estimated Value by Category
            </h2>
            <p className="text-[12px] text-[#6B7280] mt-0.5">Distribution across active and saved inventory</p>
          </div>

          {categoryData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-[13px] text-[#6B7280]">
              Scan or add items to view category distribution.
            </div>
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                  <XAxis
                    type="number"
                    stroke="#6B7280"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactCurrency(v)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    stroke="#374151"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#111827',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    }}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Bar dataKey="value" name="Est. Value" radius={[0, 4, 4, 0]} barSize={16}>
                    {categoryData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
