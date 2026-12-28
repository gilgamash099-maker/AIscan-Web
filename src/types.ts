export type AppRoute =
  | 'dashboard'
  | 'scanner'
  | 'buy-or-pass'
  | 'inventory'
  | 'market'
  | 'collections'
  | 'listings'
  | 'calculator'
  | 'assistant'
  | 'pricing'
  | 'settings';

export type ScanMode =
  | 'universal'
  | 'sports_card'
  | 'tcg'
  | 'sneakers'
  | 'electronics'
  | 'vintage';

export type MarketplaceName =
  | 'eBay'
  | 'Facebook Marketplace'
  | 'Mercari'
  | 'Poshmark'
  | 'Whatnot'
  | 'Depop';

export type InventoryStatus = 'waiting' | 'listed' | 'sold' | 'collection' | 'archived';
export type ListingStatus = 'draft' | 'ready' | 'active' | 'sold' | 'unsold' | 'archived';
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type DemandLevel = 'high' | 'medium' | 'low';
export type SubscriptionPlan = 'free' | 'pro' | 'premium';
export type VerdictType = 'BUY' | 'MAYBE' | 'PASS';

export interface SportsCardDetails {
  player: string;
  team: string;
  sport: string;
  manufacturer: string;
  year: string;
  setName: string;
  cardNumber: string;
  rookieCard: boolean;
  autograph: boolean;
  memorabiliaPatch: boolean;
  parallel: string;
  refractorOrHolo: string;
  limitedEdition: string;
  numberedTo: string;
}

export interface TcgDetails {
  characterOrPokemon: string;
  game: string;
  setName: string;
  cardNumber: string;
  rarity: string;
  holographicStatus: string;
  edition: string;
  specialVariations: string;
}

export interface ConditionAnalysis {
  overallRating: string;
  summary: string;
  defectsFound: string[];
  completeness: string;
  packagingCondition: string;
  cardMetrics?: {
    centering: string;
    corners: string;
    edges: string;
    surface: string;
    unofficialGradeRange: string;
  };
}

export interface ValuationEstimate {
  lowValue: number;
  averageValue: number;
  highValue: number;
  confidence: ConfidenceLevel;
  demand: DemandLevel;
  estimatedFeesPct: number;
  estimatedShippingCost: number;
  sourceLabel: string;
  verifiedSalesAvailable: boolean;
  marketNotes: string;
  comparableHints: string[];
  researchedAt: string;
}

export interface ScanAnalysisResult {
  identification: {
    name: string;
    brand: string;
    manufacturer: string;
    model: string;
    category: string;
    releaseYear: string;
    edition: string;
    serialNumber: string;
    modelNumber: string;
    rarity: string;
    variations: string;
    collectibleStatus: string;
    identifyingFeatures: string[];
    confidence: ConfidenceLevel;
    summary: string;
  };
  sportsCardDetails?: SportsCardDetails;
  tcgDetails?: TcgDetails;
  conditionAnalysis: ConditionAnalysis;
  valuation: ValuationEstimate;
  pricingTips: string[];
  disclaimers: string[];
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  name: string;
  brand?: string;
  category: string;
  scanMode?: ScanMode;
  description?: string;
  imageUrl?: string;
  status: InventoryStatus;
  condition?: string;
  purchasePrice: number;
  estimatedLow?: number;
  estimatedAvg: number;
  estimatedHigh?: number;
  soldPrice?: number;
  marketplace?: MarketplaceName | string;
  confidence?: ConfidenceLevel;
  demand?: DemandLevel;
  serialNumber?: string;
  modelNumber?: string;
  releaseYear?: string;
  edition?: string;
  rarity?: string;
  notes?: string;
  isGraded?: boolean;
  gradeLabel?: string;
  collectionId?: string;
  playerOrCharacter?: string;
  sportOrGame?: string;
  teamOrSet?: string;
  cardNumber?: string;
  isRookie?: boolean;
  isAutograph?: boolean;
  isDemo?: boolean;
  dateAcquired?: string;
  dateSold?: string;
  researchedAt?: string;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface Collection {
  id: string;
  ownerId: string;
  name: string;
  focusCategory: string;
  description?: string;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface ListingDraft {
  id: string;
  ownerId: string;
  itemId?: string;
  marketplace: MarketplaceName;
  status: ListingStatus;
  title: string;
  description?: string;
  conditionNote?: string;
  shippingNote?: string;
  categoryPath?: string;
  suggestedPrice: number;
  minOfferPrice?: number;
  keywords?: string[];
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface SaleRecord {
  id: string;
  ownerId: string;
  itemId?: string;
  itemName: string;
  category?: string;
  marketplace?: string;
  purchasePrice?: number;
  salePrice: number;
  fees?: number;
  shippingCost?: number;
  netProfit: number;
  soldDate: string;
  createdAt?: string | number;
}

export interface UserProfile {
  uid: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
  plan: SubscriptionPlan;
  defaultMarketplace: MarketplaceName;
  defaultShippingCost: number;
  defaultPackagingCost: number;
  targetMarginPct: number;
  notificationsEnabled: boolean;
}

export interface IntegrationStatus {
  gemini: { configured: boolean; label: string; note: string };
  ebay: { configured: boolean; label: string; note: string; requiredEnv: string[] };
  stripe: { configured: boolean; label: string; note: string; requiredEnv: string[] };
  firebase: { configured: boolean; projectId: string };
}

export interface BuyOrPassBreakdown {
  verdict: VerdictType;
  headline: string;
  expectedSalePrice: number;
  conservativeSalePrice: number;
  upsideSalePrice: number;
  marketplaceFee: number;
  shippingCost: number;
  packagingCost: number;
  purchasePrice: number;
  totalExpenses: number;
  expectedNetProfit: number;
  conservativeNetProfit: number;
  upsideNetProfit: number;
  profitMarginPct: number;
  roiPct: number;
  breakEvenPrice: number;
  maxRecommendedBuyPrice: number;
  riskLevel: 'Low' | 'Moderate' | 'High';
  reasons: string[];
}
