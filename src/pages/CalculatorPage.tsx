import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  calculateMaxPurchasePrice,
  calculateProfit,
  formatCurrency,
  MARKETPLACE_FEES,
  MARKETPLACE_LIST,
} from '../lib/finance';
import type { MarketplaceName } from '../types';

export const CalculatorPage: React.FC = () => {
  const { profile } = useApp();
  const [purchasePrice, setPurchasePrice] = useState(30);
  const [expectedSalePrice, setExpectedSalePrice] = useState(110);
  const [marketplace, setMarketplace] = useState<MarketplaceName>(profile.defaultMarketplace);
  const [useCustomFee, setUseCustomFee] = useState(false);
  const [customFeePct, setCustomFeePct] = useState(12);
  const [customFixedFee, setCustomFixedFee] = useState(0.3);
  const [shippingCost, setShippingCost] = useState(profile.defaultShippingCost);
  const [packagingCost, setPackagingCost] = useState(profile.defaultPackagingCost);
  const [localPickup, setLocalPickup] = useState(false);

  // Max purchase price target
  const [targetSalePrice, setTargetSalePrice] = useState(125);
  const [targetMarginPct, setTargetMarginPct] = useState(profile.targetMarginPct);

  const profit = useMemo(
    () =>
      calculateProfit({
        purchasePrice,
        expectedSalePrice,
        marketplace,
        shippingCost: localPickup && marketplace === 'Facebook Marketplace' ? 0 : shippingCost,
        packagingCost: localPickup && marketplace === 'Facebook Marketplace' ? 0 : packagingCost,
        customFeePct: useCustomFee ? customFeePct : undefined,
        customFixedFee: useCustomFee ? customFixedFee : undefined,
        localPickup,
      }),
    [purchasePrice, expectedSalePrice, marketplace, shippingCost, packagingCost, useCustomFee, customFeePct, customFixedFee, localPickup]
  );

  const maxBuy = useMemo(
    () =>
      calculateMaxPurchasePrice(
        targetSalePrice,
        targetMarginPct,
        marketplace,
        localPickup && marketplace === 'Facebook Marketplace' ? 0 : shippingCost,
        localPickup && marketplace === 'Facebook Marketplace' ? 0 : packagingCost,
        useCustomFee ? customFeePct : undefined,
        useCustomFee ? customFixedFee : undefined,
        localPickup
      ),
    [targetSalePrice, targetMarginPct, marketplace, shippingCost, packagingCost, useCustomFee, customFeePct, customFixedFee, localPickup]
  );

  const marketplaceComparison = useMemo(
    () =>
      MARKETPLACE_LIST.map((m) => {
        const res = calculateProfit({
          purchasePrice,
          expectedSalePrice,
          marketplace: m,
          shippingCost: m === 'Facebook Marketplace' && localPickup ? 0 : shippingCost,
          packagingCost: m === 'Facebook Marketplace' && localPickup ? 0 : packagingCost,
          localPickup: m === 'Facebook Marketplace' && localPickup,
        });
        return {
          name: m === 'Facebook Marketplace' ? 'FB Market' : m,
          fullName: m,
          netProfit: res.netProfit,
          fees: res.marketplaceFees,
          margin: res.profitMarginPct,
        };
      }),
    [purchasePrice, expectedSalePrice, shippingCost, packagingCost, localPickup]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
          Profit & Max Buy Calculator
        </h1>
        <p className="text-[14px] text-[#A1A9B7] mt-1">
          Model exact marketplace fees, shipping, packaging, margin, ROI, and compare net profit across six resale platforms.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="xl:col-span-5 bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Purchase Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Expected Sale Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={expectedSalePrice}
                onChange={(e) => setExpectedSalePrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] text-[#8F98A8] mb-1">Marketplace</label>
            <select
              value={marketplace}
              onChange={(e) => setMarketplace(e.target.value as MarketplaceName)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
            >
              {MARKETPLACE_LIST.map((m) => (
                <option key={m} value={m}>
                  {m} ({MARKETPLACE_FEES[m].shortDesc})
                </option>
              ))}
            </select>
            <p className="text-[11.5px] text-[#6E7685] mt-1">{MARKETPLACE_FEES[marketplace].note}</p>
          </div>

          {marketplace === 'Facebook Marketplace' && (
            <label className="flex items-center gap-2 text-[13px] text-[#C8CED8] cursor-pointer">
              <input
                type="checkbox"
                checked={localPickup}
                onChange={(e) => setLocalPickup(e.target.checked)}
                className="accent-[#22E56B]"
              />
              Local pickup (0% fee, $0 shipping)
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Shipping Cost ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={shippingCost}
                onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Packaging Cost ($)</label>
              <input
                type="number"
                min="0"
                step="0.25"
                value={packagingCost}
                onChange={(e) => setPackagingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA] tabular-nums"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.07]">
            <label className="flex items-center gap-2 text-[13px] text-[#C8CED8] cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={useCustomFee}
                onChange={(e) => setUseCustomFee(e.target.checked)}
                className="accent-[#22E56B]"
              />
              Override with custom selling fee
            </label>
            {useCustomFee && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] text-[#8F98A8] mb-1">Fee %</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.25"
                    value={customFeePct}
                    onChange={(e) => setCustomFeePct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] text-[#8F98A8] mb-1">Fixed Fee ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.05"
                    value={customFixedFee}
                    onChange={(e) => setCustomFixedFee(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Outputs & Max Buy */}
        <div className="xl:col-span-7 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {[
              { label: 'Gross Revenue', value: formatCurrency(profit.grossRevenue) },
              { label: 'Marketplace Fees', value: formatCurrency(profit.marketplaceFees) },
              { label: 'Total Expenses', value: formatCurrency(profit.totalExpenses) },
              {
                label: 'Net Profit',
                value: `${profit.netProfit >= 0 ? '+' : ''}${formatCurrency(profit.netProfit)}`,
                highlight: profit.netProfit >= 0 ? 'green' : 'red',
              },
              { label: 'Profit Margin', value: `${profit.profitMarginPct}%` },
              { label: 'Return on Investment', value: `${profit.roiPct}%` },
            ].map((m) => (
              <div key={m.label} className="bg-[#111317] border border-white/[0.08] rounded-2xl p-4">
                <div className="text-[12px] text-[#8F98A8] mb-1">{m.label}</div>
                <div
                  className={`font-mono text-xl font-bold tabular-nums ${
                    m.highlight === 'green'
                      ? 'text-[#22E56B]'
                      : m.highlight === 'red'
                      ? 'text-red-400'
                      : 'text-[#F5F7FA]'
                  }`}
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          {/* Max Purchase Price Calculator */}
          <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA] mb-1">
              Maximum Purchase Price Calculator
            </h2>
            <p className="text-[12.5px] text-[#8F98A8] mb-4">
              Know the exact ceiling you should pay to preserve your target profit margin on {marketplace}.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Target Sale Price ($)</label>
                <input
                  type="number"
                  min="0"
                  value={targetSalePrice}
                  onChange={(e) => setTargetSalePrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Desired Margin (%)</label>
                <input
                  type="number"
                  min="5"
                  max="85"
                  value={targetMarginPct}
                  onChange={(e) => setTargetMarginPct(Math.min(85, Math.max(5, Number(e.target.value) || 30)))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-[#22E56B]/12 border border-[#22E56B]/35">
                <div className="text-[11.5px] text-[#22E56B]">Max Recommended Buy</div>
                <div className="font-mono text-2xl font-bold text-[#22E56B] tabular-nums">
                  {formatCurrency(maxBuy)}
                </div>
              </div>
            </div>
          </div>

          {/* Marketplace Comparison Chart */}
          <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA] mb-4">
              Net Profit by Marketplace
            </h2>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marketplaceComparison} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="name" stroke="#A1A9B7" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6E7685" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161A20',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '12px',
                      color: '#F5F7FA',
                      fontSize: '12.5px',
                    }}
                    formatter={(val) => formatCurrency(Number(val))}
                  />
                  <Bar dataKey="netProfit" name="Net Profit" radius={[6, 6, 0, 0]} barSize={32}>
                    {marketplaceComparison.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.fullName === marketplace ? '#22E56B' : entry.netProfit >= 0 ? '#374151' : '#EF4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
