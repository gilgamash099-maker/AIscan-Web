import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Plus,
  Scale,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateMarketplaceFee,
  calculateProfit,
  CATEGORIES,
  formatCurrency,
  MARKETPLACE_LIST,
} from '../lib/finance';
import { exportToCsv } from '../lib/imageUtils';
import { ItemImage } from '../components/ItemImage';
import type { InventoryItem, InventoryStatus, MarketplaceName } from '../types';

const STATUS_TABS: Array<{ id: InventoryStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'waiting', label: 'Waiting' },
  { id: 'listed', label: 'Listed' },
  { id: 'sold', label: 'Sold' },
  { id: 'collection', label: 'Collection' },
  { id: 'archived', label: 'Archived' },
];

export const InventoryPage: React.FC = () => {
  const {
    items,
    profile,
    saveItem,
    updateItem,
    deleteItem,
    markItemSold,
    openBuyOrPassWith,
    openListingForItem,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InventoryStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'value' | 'profit'>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState({
    name: '',
    brand: '',
    category: 'Collectibles',
    status: 'waiting' as InventoryStatus,
    condition: 'Good Pre-Owned',
    purchasePrice: 0,
    estimatedAvg: 0,
    estimatedLow: 0,
    estimatedHigh: 0,
    marketplace: profile.defaultMarketplace as MarketplaceName,
    serialNumber: '',
    notes: '',
  });

  const [soldTarget, setSoldTarget] = useState<InventoryItem | null>(null);
  const [soldPrice, setSoldPrice] = useState(0);
  const [soldMarket, setSoldMarket] = useState<MarketplaceName>(profile.defaultMarketplace);
  const [soldShipping, setSoldShipping] = useState(profile.defaultShippingCost);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.brand || ''} ${item.category} ${item.serialNumber || ''} ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'value') return (b.estimatedAvg || 0) - (a.estimatedAvg || 0);
      if (sortBy === 'profit') {
        const pa = calculateProfit({
          purchasePrice: a.purchasePrice || 0,
          expectedSalePrice: a.estimatedAvg || 0,
          marketplace: (a.marketplace as MarketplaceName) || profile.defaultMarketplace,
          shippingCost: profile.defaultShippingCost,
          packagingCost: profile.defaultPackagingCost,
        }).netProfit;
        const pb = calculateProfit({
          purchasePrice: b.purchasePrice || 0,
          expectedSalePrice: b.estimatedAvg || 0,
          marketplace: (b.marketplace as MarketplaceName) || profile.defaultMarketplace,
          shippingCost: profile.defaultShippingCost,
          packagingCost: profile.defaultPackagingCost,
        }).netProfit;
        return pb - pa;
      }
      return String(b.dateAcquired || '').localeCompare(String(a.dateAcquired || ''));
    });
  }, [items, search, statusFilter, categoryFilter, sortBy, profile]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      brand: '',
      category: 'Collectibles',
      status: 'waiting',
      condition: 'Good Pre-Owned',
      purchasePrice: 0,
      estimatedAvg: 0,
      estimatedLow: 0,
      estimatedHigh: 0,
      marketplace: profile.defaultMarketplace,
      serialNumber: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      brand: item.brand || '',
      category: item.category,
      status: item.status,
      condition: item.condition || 'Good Pre-Owned',
      purchasePrice: item.purchasePrice || 0,
      estimatedAvg: item.estimatedAvg || 0,
      estimatedLow: item.estimatedLow || 0,
      estimatedHigh: item.estimatedHigh || 0,
      marketplace: (item.marketplace as MarketplaceName) || profile.defaultMarketplace,
      serialNumber: item.serialNumber || '',
      notes: item.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      await updateItem(editing.id, form);
    } else {
      await saveItem(form);
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    exportToCsv(
      'scan2sell-inventory.csv',
      ['Name', 'Brand', 'Category', 'Status', 'Condition', 'Cost', 'Est Value', 'Sold Price', 'Marketplace', 'Serial', 'Acquired', 'Notes'],
      filtered.map((i) => [
        i.name,
        i.brand,
        i.category,
        i.status,
        i.condition,
        i.purchasePrice,
        i.estimatedAvg,
        i.soldPrice,
        i.marketplace,
        i.serialNumber,
        i.dateAcquired,
        i.notes,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
            My Inventory
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-1">
            {items.length} tracked item{items.length === 1 ? '' : 's'} · Search, filter, edit valuations, record sales, and export CSV.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, brand, serial, or notes..."
              className="w-full pl-9 pr-3.5 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'value' | 'profit')}
            className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="value">Sort: Highest Value</option>
            <option value="profit">Sort: Highest Profit</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setStatusFilter(t.id)}
              className={`px-3 py-1.5 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors border ${
                statusFilter === t.id
                  ? 'bg-[#111827] text-white border-[#111827]'
                  : 'bg-[#F8F9FA] text-[#6B7280] border-[#E5E7EB] hover:text-[#111827]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-12 text-center">
          <div className="font-display text-base font-semibold text-[#111827] mb-1">
            No matching inventory items
          </div>
          <p className="text-[13px] text-[#6B7280] mb-5">
            Adjust your filters or add a new item manually.
          </p>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-[#111827] text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add First Item
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F9FA] font-mono text-[10.5px] uppercase tracking-[0.04em] text-[#6B7280]">
                  <th className="py-3 px-4 font-medium">Item</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Cost</th>
                  <th className="py-3 px-3 font-medium text-right">Est. Value</th>
                  <th className="py-3 px-3 font-medium text-right">Est. Profit</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F2F5] text-[13px]">
                {filtered.map((item) => {
                  const estProfit = calculateProfit({
                    purchasePrice: item.purchasePrice || 0,
                    expectedSalePrice: item.estimatedAvg || 0,
                    marketplace: (item.marketplace as MarketplaceName) || profile.defaultMarketplace,
                    shippingCost: profile.defaultShippingCost,
                    packagingCost: profile.defaultPackagingCost,
                  }).netProfit;

                  return (
                    <tr key={item.id} className="hover:bg-[#F8F9FA] transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-[5px] overflow-hidden shrink-0 border border-[#E5E7EB] bg-[#F3F4F6]">
                            <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-[#111827] truncate max-w-[280px]">
                              {item.name}
                            </div>
                            <div className="text-[11.5px] text-[#6B7280] truncate">
                              {item.category} · {item.condition || 'Unrated'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 capitalize text-[12.5px] text-[#374151]">
                        {item.status}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#6B7280]">
                        {formatCurrency(item.purchasePrice)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#111827] font-medium">
                        {formatCurrency(item.status === 'sold' ? item.soldPrice ?? item.estimatedAvg : item.estimatedAvg)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                          estProfit >= 0 ? 'text-[#16A34A]' : 'text-red-600'
                        }`}
                      >
                        {estProfit >= 0 ? '+' : ''}
                        {formatCurrency(estProfit)}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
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
                            title="Run Buy or Pass"
                            className="p-2 rounded-md text-[#6B7280] hover:text-[#16A34A] hover:bg-[#F3F4F6] cursor-pointer"
                          >
                            <Scale className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openListingForItem(item.id)}
                            title="Generate Listing"
                            className="p-2 rounded-md text-[#6B7280] hover:text-[#16A34A] hover:bg-[#F3F4F6] cursor-pointer"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                          {item.status !== 'sold' && (
                            <button
                              onClick={() => {
                                setSoldTarget(item);
                                setSoldPrice(item.estimatedAvg || 0);
                                setSoldMarket((item.marketplace as MarketplaceName) || profile.defaultMarketplace);
                                setSoldShipping(profile.defaultShippingCost);
                              }}
                              title="Mark as Sold"
                              className="p-2 rounded-md text-[#6B7280] hover:text-[#16A34A] hover:bg-[#F3F4F6] cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => openEdit(item)}
                            title="Edit item"
                            className="p-2 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteItem(item.id)}
                            title="Delete item"
                            className="p-2 rounded-md text-[#6B7280] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                {editing ? 'Edit Inventory Item' : 'Add Inventory Item'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Item Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as InventoryStatus })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                >
                  <option value="waiting">Waiting to List</option>
                  <option value="listed">Listed</option>
                  <option value="collection">Personal Collection</option>
                  <option value="sold">Sold</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Condition</label>
                <input
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Purchase Price ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Est. Resale Value ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.estimatedAvg}
                  onChange={(e) => setForm({ ...form, estimatedAvg: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Marketplace</label>
                <select
                  value={form.marketplace}
                  onChange={(e) => setForm({ ...form, marketplace: e.target.value as MarketplaceName })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                >
                  {MARKETPLACE_LIST.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Serial / ID</label>
                <input
                  value={form.serialNumber}
                  onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Personal Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[6px] bg-[#111827] text-white text-sm font-medium cursor-pointer"
              >
                {editing ? 'Save Changes' : 'Add Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {soldTarget && (
        <div className="fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-4 shadow-xl">
            <h2 className="font-display text-base font-semibold text-[#111827]">Record Completed Sale</h2>
            <p className="text-[13px] text-[#6B7280]">{soldTarget.name}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Final Sale Price ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={soldPrice}
                  onChange={(e) => setSoldPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Shipping Paid ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={soldShipping}
                  onChange={(e) => setSoldShipping(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Sold On</label>
              <select
                value={soldMarket}
                onChange={(e) => setSoldMarket(e.target.value as MarketplaceName)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              >
                {MARKETPLACE_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#E5E7EB] text-[13px] flex justify-between font-mono tabular-nums">
              <span className="text-[#6B7280]">Est. Fees ({soldMarket})</span>
              <span className="text-[#111827] font-medium">{formatCurrency(calculateMarketplaceFee(soldPrice, soldMarket))}</span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setSoldTarget(null)}
                className="px-3.5 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const fees = calculateMarketplaceFee(soldPrice, soldMarket);
                  await markItemSold(soldTarget.id, soldPrice, soldMarket, fees, soldShipping);
                  setSoldTarget(null);
                }}
                className="px-4 py-2 rounded-[6px] bg-[#16A34A] text-white text-sm font-medium cursor-pointer"
              >
                Confirm Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
