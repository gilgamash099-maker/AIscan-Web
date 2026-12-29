import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Camera,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CATEGORIES,
  evaluateBuyOrPass,
  formatCurrency,
  MARKETPLACE_FEES,
  MARKETPLACE_LIST,
} from '../lib/finance';
import { ItemImage } from '../components/ItemImage';
import type { ConfidenceLevel, DemandLevel, MarketplaceName } from '../types';

export const BuyOrPassPage: React.FC = () => {
  const {
    items,
    profile,
    buyOrPassHandoff,
    clearBuyOrPassHandoff,
    saveItem,
    setRoute,
  } = useApp();

  const [itemName, setItemName] = useState('Thrift Store Find');
  const [category, setCategory] = useState('Thrift Finds');
  const [condition, setCondition] = useState('Good Pre-Owned');
  const [imageUrl, setImageUrl] = useState('');
  const [purchasePrice, setPurchasePrice] = useState<number>(20);
  const [estimatedLow, setEstimatedLow] = useState<number>(65);
  const [estimatedAvg, setEstimatedAvg] = useState<number>(95);
  const [estimatedHigh, setEstimatedHigh] = useState<number>(130);
  const [confidence, setConfidence] = useState<ConfidenceLevel>('medium');
  const [demand, setDemand] = useState<DemandLevel>('high');
  const [marketplace, setMarketplace] = useState<MarketplaceName>(profile.defaultMarketplace);
  const [shippingCost, setShippingCost] = useState<number>(profile.defaultShippingCost);
  const [packagingCost, setPackagingCost] = useState<number>(profile.defaultPackagingCost);
  const [targetMarginPct, setTargetMarginPct] = useState<number>(profile.targetMarginPct);
  const [localPickup, setLocalPickup] = useState(false);

  useEffect(() => {
    if (buyOrPassHandoff) {
      setItemName(buyOrPassHandoff.name);
      setCategory(buyOrPassHandoff.category || 'Thrift Finds');
      setCondition(buyOrPassHandoff.condition || 'Good Pre-Owned');
      setImageUrl(buyOrPassHandoff.imageUrl || '');
      if (buyOrPassHandoff.purchasePrice !== undefined) {
        setPurchasePrice(buyOrPassHandoff.purchasePrice);
      }
      setEstimatedLow(Math.round(buyOrPassHandoff.estimatedLow * 100) / 100);
      setEstimatedAvg(Math.round(buyOrPassHandoff.estimatedAvg * 100) / 100);
      setEstimatedHigh(Math.round(buyOrPassHandoff.estimatedHigh * 100) / 100);
      setConfidence(buyOrPassHandoff.confidence);
      setDemand(buyOrPassHandoff.demand);
      clearBuyOrPassHandoff();
    }
  }, [buyOrPassHandoff, clearBuyOrPassHandoff]);

  const loadExistingItem = (id: string) => {
    const found = items.find((i) => i.id === id);
    if (!found) return;
    setItemName(found.name);
    setCategory(found.category);
    setCondition(found.condition || 'Good Pre-Owned');
    setImageUrl(found.imageUrl || '');
    setPurchasePrice(found.purchasePrice || 0);
    setEstimatedLow(found.estimatedLow ?? Math.round((found.estimatedAvg || 0) * 0.78));
    setEstimatedAvg(found.estimatedAvg || 0);
    setEstimatedHigh(found.estimatedHigh ?? Math.round((found.estimatedAvg || 0) * 1.2));
    setConfidence(found.confidence || 'medium');
    setDemand(found.demand || 'medium');
  };

  const breakdown = useMemo(
    () =>
      evaluateBuyOrPass({
        purchasePrice,
        estimatedLow,
        estimatedAvg,
        estimatedHigh,
        confidence,
        demand,
        marketplace,
        shippingCost: localPickup && marketplace === 'Facebook Marketplace' ? 0 : shippingCost,
        packagingCost: localPickup && marketplace === 'Facebook Marketplace' ? 0 : packagingCost,
        targetMarginPct,
        localPickup,
      }),
    [
      purchasePrice,
      estimatedLow,
      estimatedAvg,
      estimatedHigh,
      confidence,
      demand,
      marketplace,
      shippingCost,
      packagingCost,
      targetMarginPct,
      localPickup,
    ]
  );

  const verdictStyle =
    breakdown.verdict === 'BUY'
      ? {
          bg: 'bg-[#DCFCE7]/60 border-[#16A34A]/35',
          badge: 'bg-[#16A34A] text-white',
          text: 'text-[#15803D]',
          Icon: CheckCircle2,
          subtitle: 'Strong resale opportunity',
        }
      : breakdown.verdict === 'MAYBE'
      ? {
          bg: 'bg-amber-50 border-amber-300',
          badge: 'bg-amber-500 text-white',
          text: 'text-amber-700',
          Icon: AlertTriangle,
          subtitle: 'Verify sold comps first',
        }
      : {
          bg: 'bg-red-50 border-red-200',
          badge: 'bg-red-600 text-white',
          text: 'text-red-700',
          Icon: XCircle,
          subtitle: 'Low profit or excessive risk',
        };

  const VerdictIcon = verdictStyle.Icon;

  const waterfallRows = [
    { label: 'Expected Resale Price (AI Est.)', amount: breakdown.expectedSalePrice, type: 'positive' },
    {
      label: `${marketplace} Fee (${
        marketplace === 'Facebook Marketplace' && localPickup
          ? 'Local pickup 0%'
          : MARKETPLACE_FEES[marketplace].shortDesc
      })`,
      amount: -breakdown.marketplaceFee,
      type: 'deduct',
    },
    { label: 'Shipping & Packaging', amount: -(breakdown.shippingCost + breakdown.packagingCost), type: 'deduct' },
    { label: 'Your Purchase Price', amount: -breakdown.purchasePrice, type: 'deduct' },
  ];

  const handleSaveDecision = async () => {
    await saveItem({
      name: itemName.trim() || 'Thrift Store Find',
      category,
      condition,
      imageUrl,
      status: 'waiting',
      purchasePrice,
      estimatedLow,
      estimatedAvg,
      estimatedHigh,
      marketplace,
      confidence,
      demand,
      notes: `Buy or Pass verdict: ${breakdown.verdict}. Est. net profit ${formatCurrency(
        breakdown.expectedNetProfit
      )} (${breakdown.roiPct}% ROI).`,
      researchedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
            Buy or Pass
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-1 max-w-2xl">
            Standing in a thrift store or flea market? Enter the ask price and estimated resale range to get a clear BUY, MAYBE, or PASS verdict with full fee math.
          </p>
        </div>

        <button
          onClick={() => setRoute('scanner')}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Camera className="w-3.5 h-3.5 text-[#16A34A]" />
          Scan Item First
        </button>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Input Controls */}
        <div className="xl:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
          {items.length > 0 && (
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">
                Load from Scanned / Saved Inventory
              </label>
              <select
                defaultValue=""
                onChange={(e) => loadExistingItem(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827]"
              >
                <option value="">Choose an item to evaluate...</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — Est. {formatCurrency(item.estimatedAvg)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            {imageUrl && (
              <div className="w-14 h-14 rounded-md overflow-hidden shrink-0 border border-[#E5E7EB] bg-[#F3F4F6]">
                <ItemImage src={imageUrl} alt={itemName} fallbackLabel={category} />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Item Name</label>
              <input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Marketplace</label>
              <select
                value={marketplace}
                onChange={(e) => setMarketplace(e.target.value as MarketplaceName)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827]"
              >
                {MARKETPLACE_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {marketplace === 'Facebook Marketplace' && (
            <label className="flex items-center gap-2 text-[12.5px] text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={localPickup}
                onChange={(e) => setLocalPickup(e.target.checked)}
                className="accent-[#16A34A] w-4 h-4 rounded"
              />
              Local cash pickup (0% fee, $0 shipping)
            </label>
          )}

          <div className="p-4 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[12.5px] font-medium text-[#111827]">Purchase / Ask Price</label>
              <span className="font-mono text-lg font-bold text-[#16A34A] tabular-nums">
                {formatCurrency(purchasePrice)}
              </span>
            </div>
            <input
              type="number"
              min="0"
              step="0.5"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-base font-mono font-semibold text-[#111827] tabular-nums mb-2.5"
            />
            <input
              type="range"
              min="0"
              max={Math.max(100, Math.round(estimatedAvg * 1.15))}
              step="1"
              value={Math.min(purchasePrice, Math.max(100, Math.round(estimatedAvg * 1.15)))}
              onChange={(e) => setPurchasePrice(Number(e.target.value))}
              className="w-full accent-[#16A34A]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Low Est.</label>
              <input
                type="number"
                min="0"
                value={estimatedLow}
                onChange={(e) => setEstimatedLow(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono tabular-nums text-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#16A34A] mb-1">Average Est.</label>
              <input
                type="number"
                min="0"
                value={estimatedAvg}
                onChange={(e) => setEstimatedAvg(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#16A34A]/50 text-sm font-mono tabular-nums text-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">High Est.</label>
              <input
                type="number"
                min="0"
                value={estimatedHigh}
                onChange={(e) => setEstimatedHigh(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono tabular-nums text-[#111827]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Shipping ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={shippingCost}
                disabled={localPickup && marketplace === 'Facebook Marketplace'}
                onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono tabular-nums text-[#111827] disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Packaging ($)</label>
              <input
                type="number"
                min="0"
                step="0.25"
                value={packagingCost}
                disabled={localPickup && marketplace === 'Facebook Marketplace'}
                onChange={(e) => setPackagingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono tabular-nums text-[#111827] disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Target Margin %</label>
              <input
                type="number"
                min="5"
                max="80"
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(Math.min(80, Math.max(5, Number(e.target.value) || 30)))}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono tabular-nums text-[#111827]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1.5">Valuation Confidence</label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F3F4F6] rounded-md border border-[#E5E7EB]">
                {(['high', 'medium', 'low'] as ConfidenceLevel[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setConfidence(c)}
                    className={`py-1 text-[11.5px] font-medium rounded capitalize cursor-pointer ${
                      confidence === c ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1.5">Market Demand</label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F3F4F6] rounded-md border border-[#E5E7EB]">
                {(['high', 'medium', 'low'] as DemandLevel[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDemand(d)}
                    className={`py-1 text-[11.5px] font-medium rounded capitalize cursor-pointer ${
                      demand === d ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Verdict & Financial Breakdown */}
        <div className="xl:col-span-7 space-y-4">
          <div className={`rounded-lg border p-6 ${verdictStyle.bg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${verdictStyle.badge}`}>
                  <VerdictIcon className="w-6 h-6" strokeWidth={2.2} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className={`font-display text-3xl font-bold tracking-tight ${verdictStyle.text}`}>
                      {breakdown.verdict}
                    </span>
                    <span className="text-[13px] text-[#374151] font-medium">{verdictStyle.subtitle}</span>
                  </div>
                  <p className="text-[13.5px] text-[#374151] mt-0.5">{breakdown.headline}</p>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">Risk Level</div>
                <div className="text-[15px] font-semibold text-[#111827]">{breakdown.riskLevel}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-black/10">
              <div>
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">Est. Net Profit</div>
                <div className={`font-mono text-xl font-bold tabular-nums ${breakdown.expectedNetProfit >= 0 ? 'text-[#15803D]' : 'text-red-700'}`}>
                  {breakdown.expectedNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.expectedNetProfit)}
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">ROI</div>
                <div className="font-mono text-xl font-semibold text-[#111827] tabular-nums">
                  {breakdown.roiPct}%
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">Profit Margin</div>
                <div className="font-mono text-xl font-semibold text-[#111827] tabular-nums">
                  {breakdown.profitMarginPct}%
                </div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">Max Buy Price</div>
                <div className="font-mono text-xl font-semibold text-[#111827] tabular-nums">
                  {formatCurrency(breakdown.maxRecommendedBuyPrice)}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
            <h2 className="font-display text-[15px] font-semibold text-[#111827] mb-3.5 pb-2.5 border-b border-[#F0F2F5]">
              How This Verdict Was Calculated
            </h2>

            <div className="divide-y divide-[#F0F2F5] text-[13.5px]">
              {waterfallRows.map((row) => (
                <div key={row.label} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#374151]">{row.label}</span>
                  <span
                    className={`font-mono tabular-nums font-medium ${
                      row.type === 'positive' ? 'text-[#111827]' : 'text-[#6B7280]'
                    }`}
                  >
                    {row.amount >= 0 ? '' : '−'}
                    {formatCurrency(Math.abs(row.amount))}
                  </span>
                </div>
              ))}
              <div className="py-3 flex items-center justify-between gap-4 text-[15px] font-semibold">
                <span className="text-[#111827]">Expected Net Profit</span>
                <span
                  className={`font-mono tabular-nums ${
                    breakdown.expectedNetProfit >= 0 ? 'text-[#16A34A]' : 'text-red-600'
                  }`}
                >
                  {breakdown.expectedNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.expectedNetProfit)}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">Low Case ({formatCurrency(breakdown.conservativeSalePrice)})</div>
                <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${breakdown.conservativeNetProfit >= 0 ? 'text-[#111827]' : 'text-red-600'}`}>
                  {breakdown.conservativeNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.conservativeNetProfit)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">Break-Even Sale Price</div>
                <div className="font-mono text-base font-semibold text-[#111827] tabular-nums mt-0.5">
                  {formatCurrency(breakdown.breakEvenPrice)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                <div className="font-mono text-[10px] uppercase text-[#6B7280]">High Case ({formatCurrency(breakdown.upsideSalePrice)})</div>
                <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${breakdown.upsideNetProfit >= 0 ? 'text-[#16A34A]' : 'text-red-600'}`}>
                  {breakdown.upsideNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.upsideNetProfit)}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#F0F2F5]">
              <div className="text-[12px] font-semibold text-[#111827] mb-1.5">Key Factors</div>
              <ul className="space-y-1 text-[13px] text-[#6B7280] list-disc list-inside">
                {breakdown.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
              <p className="text-[11.5px] text-[#9CA3AF] mt-3">
                Estimates only — verified live sold transactions are unavailable until a marketplace API is connected.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                onClick={handleSaveDecision}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-[#111827] text-white font-medium text-[13px] hover:bg-[#1F2937] cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                Save Item to Inventory
              </button>
              <button
                onClick={() => setPurchasePrice(Math.floor(breakdown.maxRecommendedBuyPrice))}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] text-[12.5px] font-medium cursor-pointer"
              >
                Test Max Buy ({formatCurrency(Math.floor(breakdown.maxRecommendedBuyPrice))})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
