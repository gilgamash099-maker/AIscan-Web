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
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
          Profit & Max Buy Calculator
        </h1>
        <p className="text-[13.5px] text-[#6B7280] mt-1">
          Model exact marketplace fees, shipping, packaging, margin, ROI, and compare net profit across six resale platforms.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Purchase Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Expected Sale Price ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={expectedSalePrice}
                onChange={(e) => setExpectedSalePrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Marketplace</label>
            <select
              value={marketplace}
              onChange={(e) => setMarketplace(e.target.value as MarketplaceName)}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
            >
              {MARKETPLACE_LIST.map((m) => (
                <option key={m} value={m}>
                  {m} ({MARKETPLACE_FEES[m].shortDesc})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#9CA3AF] mt-1">{MARKETPLACE_FEES[marketplace].note}</p>
          </div>

          {marketplace === 'Facebook Marketplace' && (
            <label className="flex items-center gap-2 text-[12.5px] text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={localPickup}
                onChange={(e) => setLocalPickup(e.target.checked)}
                className="accent-[#16A34A]"
              />
              Local pickup (0% fee, $0 shipping)
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Shipping Cost ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={shippingCost}
                onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Packaging Cost ($)</label>
              <input
                type="number"
                min="0"
                step="0.25"
                value={packagingCost}
                onChange={(e) => setPackagingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827] tabular-nums"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#F0F2F5]">
            <label className="flex items-center gap-2 text-[12.5px] text-[#374151] cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={useCustomFee}
                onChange={(e) => setUseCustomFee(e.target.checked)}
                className="accent-[#16A34A]"
              />
              Override with custom selling fee
            </label>
            {useCustomFee && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Fee %</label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.25"
                    value={customFeePct}
                    onChange={(e) => setCustomFeePct(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Fixed Fee ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.05"
                    value={customFixedFee}
                    onChange={(e) => setCustomFixedFee(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
              <div key={m.label} className="bg-white border border-[#E5E7EB] rounded-lg p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#6B7280] mb-1">
                  {m.label}
                </div>
                <div
                  className={`font-mono text-xl font-semibold tabular-nums ${
                    m.highlight === 'green'
                      ? 'text-[#16A34A]'
                      : m.highlight === 'red'
                      ? 'text-red-600'
                      : 'text-[#111827]'
                  }`}
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
            <h2 className="font-display text-[15px] font-semibold text-[#111827] mb-0.5">
              Maximum Purchase Price Calculator
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mb-4">
              Know the exact ceiling you should pay to preserve your target profit margin on {marketplace}.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Target Sale Price ($)</label>
                <input
                  type="number"
                  min="0"
                  value={targetSalePrice}
                  onChange={(e) => setTargetSalePrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Desired Margin (%)</label>
                <input
                  type="number"
                  min="5"
                  max="85"
                  value={targetMarginPct}
                  onChange={(e) => setTargetMarginPct(Math.min(85, Math.max(5, Number(e.target.value) || 30)))}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                />
              </div>
              <div className="p-3 rounded-lg bg-[#DCFCE7]/50 border border-[#16A34A]/35">
                <div className="font-mono text-[10px] uppercase text-[#15803D]">Max Recommended Buy</div>
                <div className="font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                  {formatCurrency(maxBuy)}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
            <h2 className="font-display text-[15px] font-semibold text-[#111827] mb-4">
              Net Profit by Marketplace
            </h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={marketplaceComparison} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" stroke="#6B7280" fontSize={11.5} tickLine={false} axisLine={false} />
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
                    formatter={(val) => formatCurrency(Number(val))}
                  />
                  <Bar dataKey="netProfit" name="Net Profit" radius={[4, 4, 0, 0]} barSize={30}>
                    {marketplaceComparison.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.fullName === marketplace ? '#16A34A' : entry.netProfit >= 0 ? '#111827' : '#DC2626'}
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
