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
          bg: 'bg-[#22E56B]/12 border-[#22E56B]/40',
          badge: 'bg-[#22E56B] text-[#06150B]',
          text: 'text-[#22E56B]',
          Icon: CheckCircle2,
          subtitle: 'Strong resale opportunity',
        }
      : breakdown.verdict === 'MAYBE'
      ? {
          bg: 'bg-amber-500/12 border-amber-500/40',
          badge: 'bg-amber-400 text-[#1F1502]',
          text: 'text-amber-300',
          Icon: AlertTriangle,
          subtitle: 'Verify sold comps first',
        }
      : {
          bg: 'bg-red-500/12 border-red-500/40',
          badge: 'bg-red-500 text-white',
          text: 'text-red-400',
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
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Buy or Pass
          </h1>
          <p className="text-[14px] text-[#A1A9B7] mt-1 max-w-2xl">
            Standing in a thrift store or flea market? Enter the ask price and estimated resale range to get a clear BUY, MAYBE, or PASS verdict with full fee math.
          </p>
        </div>

        <button
          onClick={() => setRoute('scanner')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-[13px] font-medium text-[#F5F7FA] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4 text-[#22E56B]" />
          Scan Item First
        </button>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Input Controls */}
        <div className="xl:col-span-5 bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
          {items.length > 0 && (
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1.5">
                Load from Scanned / Saved Inventory
              </label>
              <select
                defaultValue=""
                onChange={(e) => loadExistingItem(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-[13.5px] text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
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

          <div className="flex items-center gap-3.5 pt-1">
            {imageUrl && (
              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white/10">
                <ItemImage src={imageUrl} alt={itemName} fallbackLabel={category} />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <label className="block text-[12px] text-[#8F98A8] mb-1">Item Name</label>
              <input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-[13px] text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Marketplace</label>
              <select
                value={marketplace}
                onChange={(e) => setMarketplace(e.target.value as MarketplaceName)}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-[13px] text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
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
            <label className="flex items-center gap-2.5 text-[13px] text-[#C8CED8] cursor-pointer">
              <input
                type="checkbox"
                checked={localPickup}
                onChange={(e) => setLocalPickup(e.target.checked)}
                className="accent-[#22E56B] w-4 h-4 rounded"
              />
              Local cash pickup (0% fee, $0 shipping)
            </label>
          )}

          <div className="p-4 rounded-xl bg-[#161920] border border-white/[0.07]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[12.5px] font-medium text-[#F5F7FA]">Purchase / Ask Price</label>
              <span className="font-mono text-lg font-bold text-[#22E56B] tabular-nums">
                {formatCurrency(purchasePrice)}
              </span>
            </div>
            <input
              type="number"
              min="0"
              step="0.5"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-base font-mono font-semibold text-[#F5F7FA] tabular-nums mb-2.5 focus:outline-none focus:border-[#22E56B]"
            />
            <input
              type="range"
              min="0"
              max={Math.max(100, Math.round(estimatedAvg * 1.15))}
              step="1"
              value={Math.min(purchasePrice, Math.max(100, Math.round(estimatedAvg * 1.15)))}
              onChange={(e) => setPurchasePrice(Number(e.target.value))}
              className="w-full accent-[#22E56B]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1">Low Est.</label>
              <input
                type="number"
                min="0"
                value={estimatedLow}
                onChange={(e) => setEstimatedLow(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono tabular-nums text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#22E56B] mb-1 font-medium">Average Est.</label>
              <input
                type="number"
                min="0"
                value={estimatedAvg}
                onChange={(e) => setEstimatedAvg(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-[#22E56B]/40 text-sm font-mono tabular-nums text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1">High Est.</label>
              <input
                type="number"
                min="0"
                value={estimatedHigh}
                onChange={(e) => setEstimatedHigh(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono tabular-nums text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1">Shipping ($)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={shippingCost}
                disabled={localPickup && marketplace === 'Facebook Marketplace'}
                onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono tabular-nums text-[#F5F7FA] disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1">Packaging ($)</label>
              <input
                type="number"
                min="0"
                step="0.25"
                value={packagingCost}
                disabled={localPickup && marketplace === 'Facebook Marketplace'}
                onChange={(e) => setPackagingCost(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono tabular-nums text-[#F5F7FA] disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1">Target Margin %</label>
              <input
                type="number"
                min="5"
                max="80"
                value={targetMarginPct}
                onChange={(e) => setTargetMarginPct(Math.min(80, Math.max(5, Number(e.target.value) || 30)))}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono tabular-nums text-[#F5F7FA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1.5">Valuation Confidence</label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0C0E12] rounded-xl border border-white/[0.08]">
                {(['high', 'medium', 'low'] as ConfidenceLevel[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setConfidence(c)}
                    className={`py-1.5 text-[11.5px] font-medium rounded-lg capitalize cursor-pointer ${
                      confidence === c ? 'bg-white/12 text-[#F5F7FA]' : 'text-[#6E7685]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-[11.5px] text-[#8F98A8] mb-1.5">Market Demand</label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0C0E12] rounded-xl border border-white/[0.08]">
                {(['high', 'medium', 'low'] as DemandLevel[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDemand(d)}
                    className={`py-1.5 text-[11.5px] font-medium rounded-lg capitalize cursor-pointer ${
                      demand === d ? 'bg-white/12 text-[#F5F7FA]' : 'text-[#6E7685]'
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
        <div className="xl:col-span-7 space-y-5">
          {/* Verdict Hero Card */}
          <div className={`rounded-2xl border p-6 sm:p-7 ${verdictStyle.bg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${verdictStyle.badge}`}>
                  <VerdictIcon className="w-7 h-7" strokeWidth={2.4} />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className={`font-display text-3xl sm:text-4xl font-extrabold tracking-tight ${verdictStyle.text}`}>
                      {breakdown.verdict}
                    </span>
                    <span className="text-[13px] text-[#C8CED8]">{verdictStyle.subtitle}</span>
                  </div>
                  <p className="text-[14px] text-[#E5E9F0] mt-1">{breakdown.headline}</p>
                </div>
              </div>

              <div className="sm:text-right shrink-0">
                <div className="text-[11.5px] text-[#C8CED8]">Risk Level</div>
                <div className="text-[15px] font-semibold text-[#F5F7FA]">{breakdown.riskLevel}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/10">
              <div>
                <div className="text-[11.5px] text-[#C8CED8]">Est. Net Profit</div>
                <div className={`font-mono text-xl font-bold tabular-nums ${breakdown.expectedNetProfit >= 0 ? 'text-[#22E56B]' : 'text-red-400'}`}>
                  {breakdown.expectedNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.expectedNetProfit)}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#C8CED8]">ROI</div>
                <div className="font-mono text-xl font-semibold text-[#F5F7FA] tabular-nums">
                  {breakdown.roiPct}%
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#C8CED8]">Profit Margin</div>
                <div className="font-mono text-xl font-semibold text-[#F5F7FA] tabular-nums">
                  {breakdown.profitMarginPct}%
                </div>
              </div>
              <div>
                <div className="text-[11.5px] text-[#C8CED8]">Max Buy Price</div>
                <div className="font-mono text-xl font-semibold text-[#F5F7FA] tabular-nums">
                  {formatCurrency(breakdown.maxRecommendedBuyPrice)}
                </div>
              </div>
            </div>
          </div>

          {/* Calculation Breakdown */}
          <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA] mb-4">
              How This Verdict Was Calculated
            </h2>

            <div className="divide-y divide-white/[0.07] text-[14px]">
              {waterfallRows.map((row) => (
                <div key={row.label} className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#C8CED8]">{row.label}</span>
                  <span
                    className={`font-mono tabular-nums font-medium ${
                      row.type === 'positive' ? 'text-[#F5F7FA]' : 'text-[#A1A9B7]'
                    }`}
                  >
                    {row.amount >= 0 ? '' : '−'}
                    {formatCurrency(Math.abs(row.amount))}
                  </span>
                </div>
              ))}
              <div className="py-3.5 flex items-center justify-between gap-4 text-[15.5px] font-semibold">
                <span className="text-[#F5F7FA]">Expected Net Profit</span>
                <span
                  className={`font-mono tabular-nums ${
                    breakdown.expectedNetProfit >= 0 ? 'text-[#22E56B]' : 'text-red-400'
                  }`}
                >
                  {breakdown.expectedNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.expectedNetProfit)}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#161920]">
                <div className="text-[11.5px] text-[#8F98A8]">Low Case ({formatCurrency(breakdown.conservativeSalePrice)})</div>
                <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${breakdown.conservativeNetProfit >= 0 ? 'text-[#F5F7FA]' : 'text-red-400'}`}>
                  {breakdown.conservativeNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.conservativeNetProfit)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#161920]">
                <div className="text-[11.5px] text-[#8F98A8]">Break-Even Sale Price</div>
                <div className="font-mono text-base font-semibold text-[#F5F7FA] tabular-nums mt-0.5">
                  {formatCurrency(breakdown.breakEvenPrice)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#161920]">
                <div className="text-[11.5px] text-[#8F98A8]">High Case ({formatCurrency(breakdown.upsideSalePrice)})</div>
                <div className={`font-mono text-base font-semibold tabular-nums mt-0.5 ${breakdown.upsideNetProfit >= 0 ? 'text-[#22E56B]' : 'text-red-400'}`}>
                  {breakdown.upsideNetProfit >= 0 ? '+' : ''}
                  {formatCurrency(breakdown.upsideNetProfit)}
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/[0.07]">
              <div className="text-[12.5px] font-medium text-[#F5F7FA] mb-2">Key Factors</div>
              <ul className="space-y-1.5 text-[13.5px] text-[#A1A9B7] list-disc list-inside">
                {breakdown.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
              <p className="text-[11.5px] text-[#6E7685] mt-3">
                Estimates only — verified live sold transactions are unavailable until a marketplace API is connected.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={handleSaveDecision}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] font-semibold text-[13.5px] hover:bg-[#1AD15F] cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                Save Item to Inventory
              </button>
              <button
                onClick={() => setPurchasePrice(Math.floor(breakdown.maxRecommendedBuyPrice))}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-[#F5F7FA] text-[13px] font-medium cursor-pointer"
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
