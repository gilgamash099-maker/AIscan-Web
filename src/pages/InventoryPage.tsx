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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            My Inventory
          </h1>
          <p className="text-[14px] text-[#A1A9B7] mt-1">
            {items.length} tracked item{items.length === 1 ? '' : 's'} · Search, filter, edit valuations, record sales, and export CSV.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-[13px] font-medium text-[#F5F7FA] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] text-[13px] font-semibold hover:bg-[#1AD15F] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6E7685] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, brand, serial, or notes..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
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
            className="px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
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
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer transition-colors ${
                statusFilter === t.id
                  ? 'bg-[#22E56B] text-[#06150B] font-semibold'
                  : 'bg-[#171A20] text-[#A1A9B7] hover:text-[#F5F7FA]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table / Cards */}
      {filtered.length === 0 ? (
        <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-12 text-center">
          <div className="font-display text-lg font-semibold text-[#F5F7FA] mb-1">
            No matching inventory items
          </div>
          <p className="text-[13.5px] text-[#8F98A8] mb-5">
            Adjust your filters or add a new item manually.
          </p>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add First Item
          </button>
        </div>
      ) : (
        <div className="bg-[#111317] border border-white/[0.08] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-white/[0.08] text-[12px] text-[#8F98A8]">
                  <th className="py-3.5 px-4 font-medium">Item</th>
                  <th className="py-3.5 px-3 font-medium">Status</th>
                  <th className="py-3.5 px-3 font-medium text-right">Cost</th>
                  <th className="py-3.5 px-3 font-medium text-right">Est. Value</th>
                  <th className="py-3.5 px-3 font-medium text-right">Est. Profit</th>
                  <th className="py-3.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-[13.5px]">
                {filtered.map((item) => {
                  const estProfit = calculateProfit({
                    purchasePrice: item.purchasePrice || 0,
                    expectedSalePrice: item.estimatedAvg || 0,
                    marketplace: (item.marketplace as MarketplaceName) || profile.defaultMarketplace,
                    shippingCost: profile.defaultShippingCost,
                    packagingCost: profile.defaultPackagingCost,
                  }).netProfit;

                  return (
                    <tr key={item.id} className="hover:bg-white/[0.025] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-white/[0.08]">
                            <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium text-[#F5F7FA] truncate max-w-[280px]">
                              {item.name}
                            </div>
                            <div className="text-[12px] text-[#8F98A8] truncate">
                              {item.category} · {item.condition || 'Unrated'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 capitalize text-[12.5px] text-[#C8CED8]">
                        {item.status}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#C8CED8]">
                        {formatCurrency(item.purchasePrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F5F7FA] font-medium">
                        {formatCurrency(item.status === 'sold' ? item.soldPrice ?? item.estimatedAvg : item.estimatedAvg)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono tabular-nums font-medium ${
                          estProfit >= 0 ? 'text-[#22E56B]' : 'text-red-400'
                        }`}
                      >
                        {estProfit >= 0 ? '+' : ''}
                        {formatCurrency(estProfit)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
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
                            className="p-2 rounded-lg text-[#A1A9B7] hover:text-[#22E56B] hover:bg-white/[0.06] cursor-pointer"
                          >
                            <Scale className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openListingForItem(item.id)}
                            title="Generate Listing"
                            className="p-2 rounded-lg text-[#A1A9B7] hover:text-[#22E56B] hover:bg-white/[0.06] cursor-pointer"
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
                              className="p-2 rounded-lg text-[#A1A9B7] hover:text-[#22E56B] hover:bg-white/[0.06] cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => openEdit(item)}
                            title="Edit item"
                            className="p-2 rounded-lg text-[#A1A9B7] hover:text-[#F5F7FA] hover:bg-white/[0.06] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteItem(item.id)}
                            title="Delete item"
                            className="p-2 rounded-lg text-[#A1A9B7] hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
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

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-[#111317] border border-white/12 rounded-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">
                {editing ? 'Edit Inventory Item' : 'Add Inventory Item'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[#8F98A8] hover:text-[#F5F7FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[12px] text-[#8F98A8] mb-1">Item Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as InventoryStatus })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                >
                  <option value="waiting">Waiting to List</option>
                  <option value="listed">Listed</option>
                  <option value="collection">Personal Collection</option>
                  <option value="sold">Sold</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Condition</label>
                <input
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Purchase Price ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Est. Resale Value ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.estimatedAvg}
                  onChange={(e) => setForm({ ...form, estimatedAvg: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Marketplace</label>
                <select
                  value={form.marketplace}
                  onChange={(e) => setForm({ ...form, marketplace: e.target.value as MarketplaceName })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                >
                  {MARKETPLACE_LIST.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Serial / ID</label>
                <input
                  value={form.serialNumber}
                  onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[12px] text-[#8F98A8] mb-1">Personal Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA] resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white/[0.06] text-sm text-[#F5F7FA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] text-sm font-semibold cursor-pointer"
              >
                {editing ? 'Save Changes' : 'Add Item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Sold Modal */}
      {soldTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111317] border border-white/12 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">Record Completed Sale</h2>
            <p className="text-[13px] text-[#A1A9B7]">{soldTarget.name}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Final Sale Price ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={soldPrice}
                  onChange={(e) => setSoldPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#8F98A8] mb-1">Shipping Paid ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={soldShipping}
                  onChange={(e) => setSoldShipping(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] font-mono text-sm text-[#F5F7FA]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Sold On</label>
              <select
                value={soldMarket}
                onChange={(e) => setSoldMarket(e.target.value as MarketplaceName)}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              >
                {MARKETPLACE_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="p-3.5 rounded-xl bg-[#161920] text-[13px] flex justify-between font-mono tabular-nums">
              <span className="text-[#8F98A8]">Est. Fees ({soldMarket})</span>
              <span className="text-[#F5F7FA]">{formatCurrency(calculateMarketplaceFee(soldPrice, soldMarket))}</span>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                onClick={() => setSoldTarget(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] text-sm text-[#F5F7FA] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const fees = calculateMarketplaceFee(soldPrice, soldMarket);
                  await markItemSold(soldTarget.id, soldPrice, soldMarket, fees, soldShipping);
                  setSoldTarget(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#22E56B] text-[#06150B] text-sm font-semibold cursor-pointer"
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
