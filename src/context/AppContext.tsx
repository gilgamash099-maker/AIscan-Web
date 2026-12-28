import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  DEMO_COLLECTIONS,
  DEMO_ITEMS,
  DEMO_LISTINGS,
  DEMO_SALES,
} from '../lib/demoData';
import { generateSafeId } from '../lib/finance';
import { createStorageThumbnail } from '../lib/imageUtils';
import type {
  AppRoute,
  Collection,
  IntegrationStatus,
  InventoryItem,
  ListingDraft,
  MarketplaceName,
  SaleRecord,
  ScanAnalysisResult,
  UserProfile,
} from '../types';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export interface BuyOrPassHandoff {
  name: string;
  category: string;
  condition?: string;
  purchasePrice?: number;
  estimatedLow: number;
  estimatedAvg: number;
  estimatedHigh: number;
  confidence: 'high' | 'medium' | 'low';
  demand: 'high' | 'medium' | 'low';
  imageUrl?: string;
  itemId?: string;
  notes?: string;
}

const DEFAULT_PROFILE: UserProfile = {
  uid: 'demo',
  displayName: 'Demo Reseller',
  email: '',
  plan: 'free',
  defaultMarketplace: 'eBay',
  defaultShippingCost: 6.5,
  defaultPackagingCost: 1.25,
  targetMarginPct: 30,
  notificationsEnabled: true,
};

const STORAGE_KEY_ITEMS = 's2s_demo_items_v1';
const STORAGE_KEY_COLLECTIONS = 's2s_demo_collections_v1';
const STORAGE_KEY_LISTINGS = 's2s_demo_listings_v1';
const STORAGE_KEY_SALES = 's2s_demo_sales_v1';
const STORAGE_KEY_PROFILE = 's2s_demo_profile_v1';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) continue;
    out[key] = val;
  }
  return out;
}

interface AppContextValue {
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  user: User | null;
  authReady: boolean;
  isDemoMode: boolean;
  profile: UserProfile;
  loadingData: boolean;
  items: InventoryItem[];
  collections: Collection[];
  listings: ListingDraft[];
  sales: SaleRecord[];
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  lastScanResult: ScanAnalysisResult | null;
  lastScanImage: string | null;
  setLastScan: (result: ScanAnalysisResult | null, image?: string | null) => void;
  buyOrPassHandoff: BuyOrPassHandoff | null;
  openBuyOrPassWith: (handoff: BuyOrPassHandoff) => void;
  clearBuyOrPassHandoff: () => void;
  openListingForItem: (itemId: string) => void;
  openAssistantForItem: (itemId: string) => void;
  integrations: IntegrationStatus | null;
  refreshIntegrations: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  saveItem: (item: Omit<InventoryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<InventoryItem>;
  updateItem: (id: string, patch: Partial<InventoryItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  markItemSold: (id: string, salePrice: number, marketplace: MarketplaceName, fees: number, shippingCost: number) => Promise<void>;
  saveCollection: (data: Omit<Collection, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<Collection>;
  deleteCollection: (id: string) => Promise<void>;
  saveListing: (data: Omit<ListingDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<ListingDraft>;
  updateListing: (id: string, patch: Partial<ListingDraft>) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  resetDemoData: () => void;
  clearDemoItems: () => void;
  toast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  scanCountThisMonth: number;
  incrementScanCount: () => void;
  mobileMoreOpen: boolean;
  setMobileMoreOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() =>
    readLocal(STORAGE_KEY_PROFILE, DEFAULT_PROFILE)
  );
  const [items, setItems] = useState<InventoryItem[]>(() =>
    readLocal(STORAGE_KEY_ITEMS, DEMO_ITEMS)
  );
  const [collections, setCollections] = useState<Collection[]>(() =>
    readLocal(STORAGE_KEY_COLLECTIONS, DEMO_COLLECTIONS)
  );
  const [listings, setListings] = useState<ListingDraft[]>(() =>
    readLocal(STORAGE_KEY_LISTINGS, DEMO_LISTINGS)
  );
  const [sales, setSales] = useState<SaleRecord[]>(() =>
    readLocal(STORAGE_KEY_SALES, DEMO_SALES)
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [lastScanResult, setLastScanResult] = useState<ScanAnalysisResult | null>(null);
  const [lastScanImage, setLastScanImage] = useState<string | null>(null);
  const [buyOrPassHandoff, setBuyOrPassHandoff] = useState<BuyOrPassHandoff | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [scanCountThisMonth, setScanCountThisMonth] = useState<number>(() =>
    readLocal('s2s_scan_count', 0)
  );

  const isDemoMode = !user;

  const toast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = generateSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshIntegrations = useCallback(async () => {
    try {
      const res = await fetch('/api/integrations/status');
      if (res.ok) {
        const data = (await res.json()) as IntegrationStatus;
        setIntegrations(data);
      }
    } catch {
      // Leave null when offline
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshIntegrations();
  }, [refreshIntegrations]);

  // Load user cloud data when authenticated
  const loadCloudData = useCallback(async (currentUser: User) => {
    setLoadingData(true);
    const uid = currentUser.uid;
    try {
      // Load or create profile
      const profileRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(profileRef);
        if (snap.exists()) {
          const data = snap.data();
          setProfile({
            uid,
            displayName: data.displayName || currentUser.displayName || 'Reseller',
            email: data.email || currentUser.email || '',
            photoURL: data.photoURL || currentUser.photoURL || '',
            plan: data.plan || 'free',
            defaultMarketplace: data.defaultMarketplace || 'eBay',
            defaultShippingCost: Number(data.defaultShippingCost ?? 6.5),
            defaultPackagingCost: Number(data.defaultPackagingCost ?? 1.25),
            targetMarginPct: Number(data.targetMarginPct ?? 30),
            notificationsEnabled: Boolean(data.notificationsEnabled ?? true),
          });
        } else {
          const newProfile: UserProfile = {
            uid,
            displayName: (currentUser.displayName || 'Reseller').slice(0, 100),
            email: (currentUser.email || '').slice(0, 160),
            photoURL: (currentUser.photoURL || '').slice(0, 500),
            plan: 'free',
            defaultMarketplace: 'eBay',
            defaultShippingCost: 6.5,
            defaultPackagingCost: 1.25,
            targetMarginPct: 30,
            notificationsEnabled: true,
          };
          await setDoc(profileRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(newProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      const [itemsSnap, colsSnap, listSnap, salesSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', uid, 'items'), limit(120))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/items`);
        }),
        getDocs(query(collection(db, 'users', uid, 'collections'), limit(50))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/collections`);
        }),
        getDocs(query(collection(db, 'users', uid, 'listings'), limit(100))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/listings`);
        }),
        getDocs(query(collection(db, 'users', uid, 'sales'), limit(100))).catch((err) => {
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/sales`);
        }),
      ]);

      const loadedItems: InventoryItem[] = itemsSnap.docs.map((d) => ({
        ...(d.data() as InventoryItem),
        id: d.id,
      }));
      loadedItems.sort((a, b) => String(b.dateAcquired || '').localeCompare(String(a.dateAcquired || '')));
      setItems(loadedItems);

      setCollections(colsSnap.docs.map((d) => ({ ...(d.data() as Collection), id: d.id })));
      setListings(listSnap.docs.map((d) => ({ ...(d.data() as ListingDraft), id: d.id })));
      setSales(salesSnap.docs.map((d) => ({ ...(d.data() as SaleRecord), id: d.id })));
    } catch (err) {
      toast('Could not load cloud data. Please check permissions.', 'error');
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  }, [toast]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        loadCloudData(currentUser);
      } else {
        setProfile(readLocal(STORAGE_KEY_PROFILE, DEFAULT_PROFILE));
        setItems(readLocal(STORAGE_KEY_ITEMS, DEMO_ITEMS));
        setCollections(readLocal(STORAGE_KEY_COLLECTIONS, DEMO_COLLECTIONS));
        setListings(readLocal(STORAGE_KEY_LISTINGS, DEMO_LISTINGS));
        setSales(readLocal(STORAGE_KEY_SALES, DEMO_SALES));
      }
    });
    return unsub;
  }, [loadCloudData]);

  // Persist demo workspace locally when signed out
  useEffect(() => {
    if (isDemoMode && authReady) {
      writeLocal(STORAGE_KEY_ITEMS, items);
    }
  }, [items, isDemoMode, authReady]);

  useEffect(() => {
    if (isDemoMode && authReady) {
      writeLocal(STORAGE_KEY_COLLECTIONS, collections);
    }
  }, [collections, isDemoMode, authReady]);

  useEffect(() => {
    if (isDemoMode && authReady) {
      writeLocal(STORAGE_KEY_LISTINGS, listings);
    }
  }, [listings, isDemoMode, authReady]);

  useEffect(() => {
    if (isDemoMode && authReady) {
      writeLocal(STORAGE_KEY_SALES, sales);
    }
  }, [sales, isDemoMode, authReady]);

  useEffect(() => {
    if (isDemoMode && authReady) {
      writeLocal(STORAGE_KEY_PROFILE, profile);
    }
  }, [profile, isDemoMode, authReady]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast('Signed in with Google. Syncing your private workspace.');
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') return;
      toast(err?.message || 'Google sign-in failed.', 'error');
    }
  }, [toast]);

  const signOut = useCallback(async () => {
    try {
      await firebaseSignOut(auth);
      toast('Signed out. Returned to Demo Workspace.', 'info');
    } catch (err: any) {
      toast(err?.message || 'Sign-out failed.', 'error');
    }
  }, [toast]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const next = { ...profile, ...patch };
      setProfile(next);
      if (user) {
        try {
          const allowed = sanitizeForFirestore({
            displayName: next.displayName?.slice(0, 100),
            email: next.email?.slice(0, 160),
            photoURL: next.photoURL?.slice(0, 500),
            defaultMarketplace: next.defaultMarketplace,
            defaultShippingCost: Number(next.defaultShippingCost ?? 0),
            defaultPackagingCost: Number(next.defaultPackagingCost ?? 0),
            targetMarginPct: Number(next.targetMarginPct ?? 30),
            notificationsEnabled: Boolean(next.notificationsEnabled),
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', user.uid), allowed);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
      toast('Preferences saved.');
    },
    [profile, user, toast]
  );

  const saveItem = useCallback(
    async (
      raw: Omit<InventoryItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<InventoryItem> => {
      const id = raw.id || generateSafeId('item');
      const ownerId = user ? user.uid : 'demo';
      let imageUrl = raw.imageUrl || '';
      if (imageUrl.startsWith('data:image/')) {
        imageUrl = await createStorageThumbnail(imageUrl);
      }

      const item: InventoryItem = {
        ...raw,
        id,
        ownerId,
        name: (raw.name || 'Untitled Item').slice(0, 160),
        brand: raw.brand?.slice(0, 100),
        category: (raw.category || 'Collectibles').slice(0, 60),
        description: raw.description?.slice(0, 2000),
        imageUrl: imageUrl.slice(0, 65000),
        purchasePrice: Math.max(0, Number(raw.purchasePrice) || 0),
        estimatedLow: raw.estimatedLow !== undefined ? Math.max(0, Number(raw.estimatedLow) || 0) : undefined,
        estimatedAvg: Math.max(0, Number(raw.estimatedAvg) || 0),
        estimatedHigh: raw.estimatedHigh !== undefined ? Math.max(0, Number(raw.estimatedHigh) || 0) : undefined,
        soldPrice: raw.soldPrice !== undefined ? Math.max(0, Number(raw.soldPrice) || 0) : undefined,
        dateAcquired: raw.dateAcquired || new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (user) {
        const path = `users/${user.uid}/items/${id}`;
        try {
          const payload = sanitizeForFirestore({
            ...item,
            isDemo: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'users', user.uid, 'items', id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }

      setItems((prev) => [item, ...prev.filter((i) => i.id !== id)]);
      setSelectedItemId(id);
      toast('Item saved to inventory.');
      return item;
    },
    [user, toast]
  );

  const updateItem = useCallback(
    async (id: string, patch: Partial<InventoryItem>) => {
      if (user) {
        const path = `users/${user.uid}/items/${id}`;
        try {
          let imageUrl = patch.imageUrl;
          if (imageUrl && imageUrl.startsWith('data:image/')) {
            imageUrl = await createStorageThumbnail(imageUrl);
          }
          const cleaned = sanitizeForFirestore({
            ...patch,
            ...(imageUrl !== undefined ? { imageUrl: imageUrl.slice(0, 65000) } : {}),
            updatedAt: serverTimestamp(),
          });
          delete cleaned.id;
          delete cleaned.ownerId;
          delete cleaned.createdAt;
          delete cleaned.isDemo;
          await updateDoc(doc(db, 'users', user.uid, 'items', id), cleaned);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
        )
      );
      toast('Item updated.');
    },
    [user, toast]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/items/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'items', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedItemId === id) setSelectedItemId(null);
      toast('Item removed from inventory.', 'info');
    },
    [user, selectedItemId, toast]
  );

  const markItemSold = useCallback(
    async (
      id: string,
      salePrice: number,
      marketplace: MarketplaceName,
      fees: number,
      shippingCost: number
    ) => {
      const target = items.find((i) => i.id === id);
      if (!target) return;
      const soldDate = new Date().toISOString().slice(0, 10);
      const netProfit = Math.round((salePrice - target.purchasePrice - fees - shippingCost) * 100) / 100;

      await updateItem(id, {
        status: 'sold',
        soldPrice: salePrice,
        marketplace,
        dateSold: soldDate,
      });

      const saleId = generateSafeId('sale');
      const sale: SaleRecord = {
        id: saleId,
        ownerId: user ? user.uid : 'demo',
        itemId: id,
        itemName: target.name,
        category: target.category,
        marketplace,
        purchasePrice: target.purchasePrice,
        salePrice,
        fees,
        shippingCost,
        netProfit,
        soldDate,
        createdAt: new Date().toISOString(),
      };

      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'sales', saleId), {
            ...sanitizeForFirestore(sale),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/sales/${saleId}`);
        }
      }

      setSales((prev) => [sale, ...prev]);
      toast(`Marked sold — net profit ${netProfit >= 0 ? '+' : ''}$${netProfit.toFixed(2)}`);
    },
    [items, updateItem, user, toast]
  );

  const saveCollection = useCallback(
    async (data: Omit<Collection, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<Collection> => {
      const id = generateSafeId('col');
      const ownerId = user ? user.uid : 'demo';
      const col: Collection = {
        id,
        ownerId,
        name: data.name.slice(0, 120),
        focusCategory: data.focusCategory.slice(0, 60),
        description: data.description?.slice(0, 600),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'collections', id), {
            ...sanitizeForFirestore(col),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/collections/${id}`);
        }
      }
      setCollections((prev) => [col, ...prev]);
      toast('Collection created.');
      return col;
    },
    [user, toast]
  );

  const deleteCollection = useCallback(
    async (id: string) => {
      if (user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'collections', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/collections/${id}`);
        }
      }
      setCollections((prev) => prev.filter((c) => c.id !== id));
      toast('Collection deleted.', 'info');
    },
    [user, toast]
  );

  const saveListing = useCallback(
    async (
      data: Omit<ListingDraft, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<ListingDraft> => {
      const id = data.id || generateSafeId('lst');
      const ownerId = user ? user.uid : 'demo';
      const draft: ListingDraft = {
        ...data,
        id,
        ownerId,
        title: data.title.slice(0, 160),
        description: data.description?.slice(0, 5000),
        conditionNote: data.conditionNote?.slice(0, 500),
        shippingNote: data.shippingNote?.slice(0, 400),
        categoryPath: data.categoryPath?.slice(0, 160),
        suggestedPrice: Math.max(0, Number(data.suggestedPrice) || 0),
        minOfferPrice: data.minOfferPrice !== undefined ? Math.max(0, Number(data.minOfferPrice) || 0) : undefined,
        keywords: (data.keywords || []).slice(0, 20),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'listings', id), {
            ...sanitizeForFirestore(draft),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/listings/${id}`);
        }
      }
      setListings((prev) => [draft, ...prev.filter((l) => l.id !== id)]);
      toast('Listing draft saved.');
      return draft;
    },
    [user, toast]
  );

  const updateListing = useCallback(
    async (id: string, patch: Partial<ListingDraft>) => {
      if (user) {
        try {
          const cleaned = sanitizeForFirestore({
            ...patch,
            updatedAt: serverTimestamp(),
          });
          delete cleaned.id;
          delete cleaned.ownerId;
          delete cleaned.createdAt;
          await updateDoc(doc(db, 'users', user.uid, 'listings', id), cleaned);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/listings/${id}`);
        }
      }
      setListings((prev) =>
        prev.map((l) => (l.id === id ? { ...l, ...patch, updatedAt: new Date().toISOString() } : l))
      );
      toast('Listing updated.');
    },
    [user, toast]
  );

  const deleteListing = useCallback(
    async (id: string) => {
      if (user) {
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'listings', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/listings/${id}`);
        }
      }
      setListings((prev) => prev.filter((l) => l.id !== id));
      toast('Listing deleted.', 'info');
    },
    [user, toast]
  );

  const setLastScan = useCallback((result: ScanAnalysisResult | null, image?: string | null) => {
    setLastScanResult(result);
    if (image !== undefined) setLastScanImage(image);
  }, []);

  const openBuyOrPassWith = useCallback((handoff: BuyOrPassHandoff) => {
    setBuyOrPassHandoff(handoff);
    setRoute('buy-or-pass');
  }, []);

  const clearBuyOrPassHandoff = useCallback(() => setBuyOrPassHandoff(null), []);

  const openListingForItem = useCallback((itemId: string) => {
    setSelectedItemId(itemId);
    setRoute('listings');
  }, []);

  const openAssistantForItem = useCallback((itemId: string) => {
    setSelectedItemId(itemId);
    setRoute('assistant');
  }, []);

  const incrementScanCount = useCallback(() => {
    setScanCountThisMonth((prev) => {
      const next = prev + 1;
      writeLocal('s2s_scan_count', next);
      return next;
    });
  }, []);

  const resetDemoData = useCallback(() => {
    if (!isDemoMode) return;
    setItems(DEMO_ITEMS);
    setCollections(DEMO_COLLECTIONS);
    setListings(DEMO_LISTINGS);
    setSales(DEMO_SALES);
    toast('Demo workspace restored.');
  }, [isDemoMode, toast]);

  const clearDemoItems = useCallback(() => {
    if (!isDemoMode) return;
    setItems([]);
    setCollections([]);
    setListings([]);
    setSales([]);
    toast('Demo workspace cleared.', 'info');
  }, [isDemoMode, toast]);

  return (
    <AppContext.Provider
      value={{
        route,
        setRoute,
        user,
        authReady,
        isDemoMode,
        profile,
        loadingData,
        items,
        collections,
        listings,
        sales,
        selectedItemId,
        setSelectedItemId,
        lastScanResult,
        lastScanImage,
        setLastScan,
        buyOrPassHandoff,
        openBuyOrPassWith,
        clearBuyOrPassHandoff,
        openListingForItem,
        openAssistantForItem,
        integrations,
        refreshIntegrations,
        signInWithGoogle,
        signOut,
        updateProfile,
        saveItem,
        updateItem,
        deleteItem,
        markItemSold,
        saveCollection,
        deleteCollection,
        saveListing,
        updateListing,
        deleteListing,
        resetDemoData,
        clearDemoItems,
        toast,
        toasts,
        dismissToast,
        scanCountThisMonth,
        incrementScanCount,
        mobileMoreOpen,
        setMobileMoreOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
