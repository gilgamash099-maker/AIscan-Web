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
import { ArrowRight, Camera, Scale, FileText, Bot } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateProfit, formatCurrency, formatCompactCurrency } from '../lib/finance';
import { HERO_BACKDROP_IMG } from '../lib/demoData';
import { ItemImage } from '../components/ItemImage';
import type { MarketplaceName } from '../types';

const CHART_COLORS = ['#22E56B', '#14B8A6', '#60A5FA', '#A78BFA', '#F59E0B', '#9CA3AF'];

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
      const current = monthBuckets.get(ym) || { month: ym.slice(5) + '/' + ym.slice(2, 4), revenue: 0, profit: 0 };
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
    return items.filter((i) => i.status === 'waiting').slice(0, 4);
  }, [items]);

  const greetingName = user?.displayName?.split(' ')[0] || profile.displayName?.split(' ')[0] || 'Reseller';

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Hero Banner with Central Scan Item CTA */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111317] min-h-[240px] flex items-center">
        <img
          src={HERO_BACKDROP_IMG}
          alt="Curated collectibles arranged on dark carbon surface"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0B0D]/95 via-[#0A0B0D]/80 to-[#0A0B0D]/35" />

        <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl">
            <div className="text-[12.5px] text-[#22E56B] font-medium mb-2">
              Welcome back, {greetingName}
              {isDemoMode && <span className="text-[#A1A9B7] font-normal"> · Viewing demo sample data</span>}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-bold tracking-tight text-[#F5F7FA] leading-[1.15] mb-3">
              Spot underpriced finds before anyone else.
            </h1>
            <p className="text-[14.5px] text-[#A1A9B7] leading-relaxed">
              Snap a photo of sports cards, Pokémon, sneakers, watches, electronics, or thrift finds to identify details, estimate condition and value, decide Buy or Pass, and draft listings.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              onClick={() => setRoute('scanner')}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-[#22E56B] text-[#06150B] font-display font-bold text-[15px] hover:bg-[#1AD15F] active:scale-[0.99] transition-all shadow-lg shadow-[#22E56B]/15 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-5 h-5" strokeWidth={2.3} />
              Scan Item Now
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setRoute('buy-or-pass')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.09] text-[12.5px] font-medium text-[#F5F7FA] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5 text-[#22E56B]" />
                Buy or Pass
              </button>
              <button
                onClick={() => setRoute('assistant')}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.09] text-[12.5px] font-medium text-[#F5F7FA] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Bot className="w-3.5 h-3.5 text-[#22E56B]" />
                Research AI
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {[
          { label: 'Total Scanned', value: String(metrics.totalScanned), sub: `${metrics.waitingCount} waiting to list` },
          { label: 'Inventory Value', value: formatCurrency(metrics.inventoryValue), sub: `Cost basis ${formatCurrency(metrics.totalCost)}` },
          { label: 'Est. Potential Profit', value: formatCurrency(metrics.potentialProfit), sub: 'After fees & shipping', accent: true },
          { label: 'Items Listed', value: String(metrics.listedCount), sub: 'Active drafts tracked' },
          { label: 'Items Sold', value: String(metrics.soldCount), sub: `${formatCurrency(metrics.realizedProfit)} realized` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#111317] border border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
          >
            <div className="text-[12px] text-[#8F98A8] mb-2">{kpi.label}</div>
            <div
              className={`font-mono text-xl sm:text-2xl font-semibold tracking-tight tabular-nums ${
                kpi.accent ? 'text-[#22E56B]' : 'text-[#F5F7FA]'
              }`}
            >
              {kpi.value}
            </div>
            <div className="text-[11.5px] text-[#6E7685] mt-1.5">{kpi.sub}</div>
          </div>
        ))}
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
        <div className="lg:col-span-7 bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-[#F5F7FA]">
                Sales Revenue & Realized Profit
              </h2>
              <p className="text-[12px] text-[#8F98A8]">
                {isDemoMode ? 'Sample demo monthly performance' : 'Recorded completed sales by month'}
              </p>
            </div>
          </div>

          {monthlySalesData.length === 0 ? (
            <div className="h-[240px] flex flex-col items-center justify-center text-center text-[#8F98A8] text-sm">
              No completed sales recorded yet. Mark an inventory item as sold to populate trends.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySalesData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#60A5FA" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="profFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22E56B" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#22E56B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="month" stroke="#6E7685" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis
                    stroke="#6E7685"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactCurrency(v)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161A20',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12.5px',
                      color: '#F5F7FA',
                    }}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#60A5FA" strokeWidth={2} fill="url(#revFill)" />
                  <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#22E56B" strokeWidth={2.2} fill="url(#profFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <div className="mb-5">
            <h2 className="font-display text-[16px] font-semibold text-[#F5F7FA]">
              Estimated Value by Category
            </h2>
            <p className="text-[12px] text-[#8F98A8]">Distribution across active and saved inventory</p>
          </div>

          {categoryData.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-[#8F98A8]">
              Scan or add items to view category distribution.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                  <XAxis
                    type="number"
                    stroke="#6E7685"
                    fontSize={11.5}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactCurrency(v)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    stroke="#A1A9B7"
                    fontSize={11.5}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161A20',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      fontSize: '12.5px',
                      color: '#F5F7FA',
                    }}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Bar dataKey="value" name="Est. Value" radius={[0, 6, 6, 0]} barSize={18}>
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

      {/* Most Valuable Discoveries & Waiting to List */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[16px] font-semibold text-[#F5F7FA]">
              Most Valuable Discoveries
            </h2>
            <button
              onClick={() => setRoute('inventory')}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#22E56B] hover:text-[#1AD15F] cursor-pointer whitespace-nowrap"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topDiscoveries.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#8F98A8]">
              No items yet. Tap Scan Item to appraise your first discovery.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                    className="group text-left bg-[#161920] hover:bg-[#1A1E26] border border-white/[0.06] rounded-xl overflow-hidden transition-colors cursor-pointer"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E1014]">
                      <ItemImage
                        src={item.imageUrl}
                        alt={item.name}
                        fallbackLabel={item.category}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3.5">
                      <div className="text-[11.5px] text-[#8F98A8] truncate mb-1">
                        {item.category} · {item.condition || 'Unrated'}
                      </div>
                      <div className="text-[13.5px] font-medium text-[#F5F7FA] truncate mb-2">
                        {item.name}
                      </div>
                      <div className="flex items-center justify-between text-[12.5px] font-mono tabular-nums">
                        <span className="text-[#F5F7FA] font-semibold">
                          {formatCurrency(item.estimatedAvg)}
                        </span>
                        <span className={profit >= 0 ? 'text-[#22E56B]' : 'text-red-400'}>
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

        <div className="lg:col-span-5 bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[16px] font-semibold text-[#F5F7FA]">
              Waiting to Be Listed
            </h2>
            <button
              onClick={() => setRoute('listings')}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#22E56B] hover:text-[#1AD15F] cursor-pointer whitespace-nowrap"
            >
              Listing Studio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {waitingItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#8F98A8]">
              All caught up — no unlisted items waiting in queue.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {waitingItems.map((item) => (
                <div key={item.id} className="py-3.5 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/[0.08]">
                    <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-medium text-[#F5F7FA] truncate">
                      {item.name}
                    </div>
                    <div className="text-[12px] text-[#8F98A8] font-mono tabular-nums">
                      Paid {formatCurrency(item.purchasePrice)} · Est. {formatCurrency(item.estimatedAvg)}
                    </div>
                  </div>
                  <button
                    onClick={() => openListingForItem(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-[#22E56B] hover:text-[#06150B] text-[12px] font-medium text-[#F5F7FA] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Draft
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
