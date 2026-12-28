import type {
  BuyOrPassBreakdown,
  ConfidenceLevel,
  DemandLevel,
  MarketplaceName,
  VerdictType,
} from '../types';

export interface MarketplaceFeeSchedule {
  name: MarketplaceName;
  feePercent: number;
  fixedFee: number;
  minimumFee?: number;
  note: string;
  shortDesc: string;
}

export const MARKETPLACE_FEES: Record<MarketplaceName, MarketplaceFeeSchedule> = {
  eBay: {
    name: 'eBay',
    feePercent: 13.25,
    fixedFee: 0.4,
    note: 'Standard final value fee estimate (varies slightly by category).',
    shortDesc: '13.25% + $0.40',
  },
  'Facebook Marketplace': {
    name: 'Facebook Marketplace',
    feePercent: 10,
    fixedFee: 0,
    note: '10% shipped order estimate (0% for cash local pickup).',
    shortDesc: '10% shipped / 0% local',
  },
  Mercari: {
    name: 'Mercari',
    feePercent: 10,
    fixedFee: 0,
    note: 'Estimated 10% seller fee baseline; verify current category terms.',
    shortDesc: '10% est.',
  },
  Poshmark: {
    name: 'Poshmark',
    feePercent: 20,
    fixedFee: 0,
    minimumFee: 2.95,
    note: 'Flat $2.95 under $15, or 20% for sales $15 and above.',
    shortDesc: '20% ($2.95 < $15)',
  },
  Whatnot: {
    name: 'Whatnot',
    feePercent: 10.9,
    fixedFee: 0.3,
    note: '8% commission + 2.9% processing + $0.30 per order estimate.',
    shortDesc: '10.9% + $0.30',
  },
  Depop: {
    name: 'Depop',
    feePercent: 3.3,
    fixedFee: 0.45,
    note: 'Estimated payment processing fee (3.3% + $0.45); verify region rules.',
    shortDesc: '3.3% + $0.45',
  },
};

export const MARKETPLACE_LIST: MarketplaceName[] = [
  'eBay',
  'Facebook Marketplace',
  'Mercari',
  'Poshmark',
  'Whatnot',
  'Depop',
];

export const CATEGORIES = [
  'Sports Cards',
  'Pokémon & TCG',
  'Sneakers',
  'Clothing & Designer',
  'Electronics & Gaming',
  'Vintage Toys & Hot Wheels',
  'Action Figures',
  'Handbags & Accessories',
  'Watches & Jewelry',
  'Antiques & Vintage',
  'Thrift Finds',
  'Collectibles',
];

export function calculateMarketplaceFee(
  salePrice: number,
  marketplace: MarketplaceName,
  customFeePct?: number,
  customFixedFee?: number,
  localPickup = false
): number {
  const safePrice = Math.max(0, Number.isFinite(salePrice) ? salePrice : 0);
  if (safePrice === 0) return 0;

  if (marketplace === 'Facebook Marketplace' && localPickup && customFeePct === undefined) {
    return 0;
  }

  const preset = MARKETPLACE_FEES[marketplace];
  if (customFeePct !== undefined) {
    return roundCurrency(safePrice * (Math.max(0, customFeePct) / 100) + Math.max(0, customFixedFee ?? 0));
  }

  if (marketplace === 'Poshmark' && safePrice < 15) {
    return roundCurrency(Math.min(safePrice, preset.minimumFee ?? 2.95));
  }

  return roundCurrency(safePrice * (preset.feePercent / 100) + preset.fixedFee);
}

export interface ProfitCalcInput {
  purchasePrice: number;
  expectedSalePrice: number;
  marketplace: MarketplaceName;
  shippingCost: number;
  packagingCost: number;
  customFeePct?: number;
  customFixedFee?: number;
  localPickup?: boolean;
}

export interface ProfitCalcOutput {
  grossRevenue: number;
  marketplaceFees: number;
  shippingCost: number;
  packagingCost: number;
  totalExpenses: number;
  netProfit: number;
  profitMarginPct: number;
  roiPct: number;
  breakEvenPrice: number;
}

export function calculateProfit(input: ProfitCalcInput): ProfitCalcOutput {
  const grossRevenue = Math.max(0, input.expectedSalePrice || 0);
  const purchasePrice = Math.max(0, input.purchasePrice || 0);
  const shippingCost = Math.max(0, input.shippingCost || 0);
  const packagingCost = Math.max(0, input.packagingCost || 0);
  const marketplaceFees = calculateMarketplaceFee(
    grossRevenue,
    input.marketplace,
    input.customFeePct,
    input.customFixedFee,
    input.localPickup
  );
  const totalExpenses = roundCurrency(purchasePrice + marketplaceFees + shippingCost + packagingCost);
  const netProfit = roundCurrency(grossRevenue - totalExpenses);
  const profitMarginPct = grossRevenue > 0 ? round1((netProfit / grossRevenue) * 100) : 0;
  const costBasis = purchasePrice + shippingCost + packagingCost;
  const roiPct = costBasis > 0 ? round1((netProfit / costBasis) * 100) : 0;

  const feeRate =
    input.customFeePct !== undefined
      ? Math.max(0, input.customFeePct) / 100
      : input.marketplace === 'Facebook Marketplace' && input.localPickup
      ? 0
      : MARKETPLACE_FEES[input.marketplace].feePercent / 100;
  const fixedFee =
    input.customFixedFee !== undefined
      ? Math.max(0, input.customFixedFee)
      : input.marketplace === 'Facebook Marketplace' && input.localPickup
      ? 0
      : MARKETPLACE_FEES[input.marketplace].fixedFee;

  const denom = Math.max(0.05, 1 - feeRate);
  const breakEvenPrice = roundCurrency((purchasePrice + shippingCost + packagingCost + fixedFee) / denom);

  return {
    grossRevenue: roundCurrency(grossRevenue),
    marketplaceFees,
    shippingCost: roundCurrency(shippingCost),
    packagingCost: roundCurrency(packagingCost),
    totalExpenses,
    netProfit,
    profitMarginPct,
    roiPct,
    breakEvenPrice,
  };
}

export function calculateMaxPurchasePrice(
  expectedSalePrice: number,
  targetMarginPct: number,
  marketplace: MarketplaceName,
  shippingCost: number,
  packagingCost: number,
  customFeePct?: number,
  customFixedFee?: number,
  localPickup = false
): number {
  const sale = Math.max(0, expectedSalePrice || 0);
  const targetMargin = Math.min(90, Math.max(0, targetMarginPct || 0)) / 100;
  const fee = calculateMarketplaceFee(sale, marketplace, customFeePct, customFixedFee, localPickup);
  const desiredProfit = sale * targetMargin;
  const maxBuy = sale - fee - Math.max(0, shippingCost || 0) - Math.max(0, packagingCost || 0) - desiredProfit;
  return roundCurrency(Math.max(0, maxBuy));
}

export interface BuyOrPassInput {
  purchasePrice: number;
  estimatedLow: number;
  estimatedAvg: number;
  estimatedHigh: number;
  confidence: ConfidenceLevel;
  demand: DemandLevel;
  marketplace: MarketplaceName;
  shippingCost: number;
  packagingCost: number;
  targetMarginPct?: number;
  localPickup?: boolean;
}

export function evaluateBuyOrPass(input: BuyOrPassInput): BuyOrPassBreakdown {
  const avgSale = Math.max(0, input.estimatedAvg || 0);
  const lowSale = Math.max(0, input.estimatedLow > 0 ? input.estimatedLow : avgSale * 0.78);
  const highSale = Math.max(lowSale, input.estimatedHigh > 0 ? input.estimatedHigh : avgSale * 1.2);
  const targetMargin = input.targetMarginPct ?? 30;

  const expected = calculateProfit({
    purchasePrice: input.purchasePrice,
    expectedSalePrice: avgSale,
    marketplace: input.marketplace,
    shippingCost: input.shippingCost,
    packagingCost: input.packagingCost,
    localPickup: input.localPickup,
  });

  const conservative = calculateProfit({
    purchasePrice: input.purchasePrice,
    expectedSalePrice: lowSale,
    marketplace: input.marketplace,
    shippingCost: input.shippingCost,
    packagingCost: input.packagingCost,
    localPickup: input.localPickup,
  });

  const upside = calculateProfit({
    purchasePrice: input.purchasePrice,
    expectedSalePrice: highSale,
    marketplace: input.marketplace,
    shippingCost: input.shippingCost,
    packagingCost: input.packagingCost,
    localPickup: input.localPickup,
  });

  const maxRecommendedBuyPrice = calculateMaxPurchasePrice(
    avgSale,
    targetMargin,
    input.marketplace,
    input.shippingCost,
    input.packagingCost,
    undefined,
    undefined,
    input.localPickup
  );

  // Risk calculation combines valuation confidence, market demand, and downside margin
  let riskScore = 0;
  if (input.confidence === 'low') riskScore += 2;
  else if (input.confidence === 'medium') riskScore += 1;

  if (input.demand === 'low') riskScore += 2;
  else if (input.demand === 'medium') riskScore += 1;

  if (conservative.netProfit < 0) riskScore += 1;

  const riskLevel: 'Low' | 'Moderate' | 'High' =
    riskScore <= 1 ? 'Low' : riskScore <= 3 ? 'Moderate' : 'High';

  const reasons: string[] = [];
  let verdict: VerdictType;
  let headline: string;

  const strongProfit =
    expected.netProfit >= 20 &&
    expected.roiPct >= 50 &&
    expected.profitMarginPct >= 28;
  const moderateProfit =
    expected.netProfit >= 8 &&
    expected.roiPct >= 20 &&
    expected.profitMarginPct >= 15;

  if (avgSale <= 0) {
    verdict = 'PASS';
    headline = 'Insufficient valuation data to recommend buying.';
    reasons.push('Add an estimated resale value before making a buying decision.');
  } else if (expected.netProfit <= 0) {
    verdict = 'PASS';
    headline = 'Projected loss after fees, shipping, and purchase cost.';
    reasons.push(
      `Estimated net return is ${formatCurrency(expected.netProfit)} at the average value of ${formatCurrency(avgSale)}.`
    );
    reasons.push(
      `You would need to buy at or below ${formatCurrency(maxRecommendedBuyPrice)} to hit a ${targetMargin}% margin.`
    );
  } else if (strongProfit && riskLevel !== 'High' && conservative.netProfit >= 0) {
    verdict = 'BUY';
    headline = 'Strong resale spread with manageable downside risk.';
    reasons.push(
      `Projected net profit of ${formatCurrency(expected.netProfit)} (${expected.roiPct}% ROI, ${expected.profitMarginPct}% margin).`
    );
    reasons.push(
      `Even at the low estimate (${formatCurrency(lowSale)}), you clear ${formatCurrency(conservative.netProfit)}.`
    );
    if (input.demand === 'high') {
      reasons.push('Strong estimated demand supports faster sell-through.');
    }
  } else if (moderateProfit || (strongProfit && (riskLevel === 'High' || conservative.netProfit < 0))) {
    verdict = 'MAYBE';
    headline = 'Potential profit exists, verify recent sold comps before buying.';
    reasons.push(
      `Expected net profit is ${formatCurrency(expected.netProfit)} (${expected.roiPct}% ROI, ${expected.profitMarginPct}% margin).`
    );
    if (conservative.netProfit < 0) {
      reasons.push(
        `Low-end estimate (${formatCurrency(lowSale)}) drops net return to ${formatCurrency(conservative.netProfit)}.`
      );
    }
    if (input.confidence === 'low') {
      reasons.push('Valuation confidence is low — inspect condition, authenticity, and sold listings first.');
    }
    if (input.demand === 'low') {
      reasons.push('Demand appears slower, so capital could stay tied up longer.');
    }
  } else {
    verdict = 'PASS';
    headline = 'Thin margin relative to fees, effort, and downside risk.';
    reasons.push(
      `Projected net profit is only ${formatCurrency(expected.netProfit)} (${expected.profitMarginPct}% margin) on ${input.marketplace}.`
    );
    reasons.push(
      `Try negotiating down to ${formatCurrency(maxRecommendedBuyPrice)} or less for a healthier margin.`
    );
  }

  return {
    verdict,
    headline,
    expectedSalePrice: roundCurrency(avgSale),
    conservativeSalePrice: roundCurrency(lowSale),
    upsideSalePrice: roundCurrency(highSale),
    marketplaceFee: expected.marketplaceFees,
    shippingCost: expected.shippingCost,
    packagingCost: expected.packagingCost,
    purchasePrice: roundCurrency(Math.max(0, input.purchasePrice || 0)),
    totalExpenses: expected.totalExpenses,
    expectedNetProfit: expected.netProfit,
    conservativeNetProfit: conservative.netProfit,
    upsideNetProfit: upside.netProfit,
    profitMarginPct: expected.profitMarginPct,
    roiPct: expected.roiPct,
    breakEvenPrice: expected.breakEvenPrice,
    maxRecommendedBuyPrice,
    riskLevel,
    reasons,
  };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function formatCurrency(value: number | undefined | null): string {
  const num = Number.isFinite(value as number) ? (value as number) : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(num) >= 1000 ? 0 : 2,
  }).format(num);
}

export function formatCompactCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: Math.abs(value) >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: 0,
  }).format(value);
}

export function generateSafeId(prefix = 'item'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}
