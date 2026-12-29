import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Copy,
  Download,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, MARKETPLACE_LIST } from '../lib/finance';
import { exportToCsv } from '../lib/imageUtils';
import type { ListingStatus, MarketplaceName } from '../types';

const LISTING_STATUSES: Array<{ id: ListingStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'ready', label: 'Ready to publish' },
  { id: 'active', label: 'Active' },
  { id: 'sold', label: 'Sold' },
  { id: 'unsold', label: 'Unsold' },
  { id: 'archived', label: 'Archived' },
];

export const ListingsPage: React.FC = () => {
  const {
    items,
    listings,
    selectedItemId,
    setSelectedItemId,
    profile,
    saveListing,
    updateListing,
    deleteListing,
    toast,
  } = useApp();

  const [itemId, setItemId] = useState<string>(selectedItemId || items[0]?.id || '');
  const [marketplace, setMarketplace] = useState<MarketplaceName>(profile.defaultMarketplace);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [conditionNote, setConditionNote] = useState('');
  const [shippingNote, setShippingNote] = useState('');
  const [categoryPath, setCategoryPath] = useState('');
  const [suggestedPrice, setSuggestedPrice] = useState(0);
  const [minOfferPrice, setMinOfferPrice] = useState(0);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [specs, setSpecs] = useState<string[]>([]);

  const [managerStatus, setManagerStatus] = useState<ListingStatus | 'all'>('all');

  useEffect(() => {
    if (selectedItemId) {
      setItemId(selectedItemId);
    }
  }, [selectedItemId]);

  const activeItem = items.find((i) => i.id === itemId);

  const runGenerator = async (action: 'generate' | 'rewrite' | 'short' | 'detailed') => {
    if (!activeItem) {
      setGenError('Select an inventory item first.');
      return;
    }
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/ai/listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          marketplace,
          action,
          currentDescription: description || undefined,
          item: {
            name: activeItem.name,
            brand: activeItem.brand,
            category: activeItem.category,
            condition: activeItem.condition,
            description: activeItem.description,
            estimatedLow: activeItem.estimatedLow,
            estimatedAvg: activeItem.estimatedAvg,
            estimatedHigh: activeItem.estimatedHigh,
            serialNumber: activeItem.serialNumber,
            modelNumber: activeItem.modelNumber,
            releaseYear: activeItem.releaseYear,
            edition: activeItem.edition,
            rarity: activeItem.rarity,
            playerOrCharacter: activeItem.playerOrCharacter,
            teamOrSet: activeItem.teamOrSet,
            cardNumber: activeItem.cardNumber,
            gradeLabel: activeItem.gradeLabel,
          },
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Could not generate listing.');
      const l = payload.listing;
      setTitle(l.title || '');
      setDescription(l.description || '');
      setConditionNote(l.conditionNote || '');
      setShippingNote(l.shippingRecommendation || '');
      setCategoryPath(l.categoryPath || '');
      setSuggestedPrice(Number(l.suggestedPrice) || activeItem.estimatedAvg || 0);
      setMinOfferPrice(Number(l.minOfferPrice) || Math.round((activeItem.estimatedAvg || 0) * 0.8));
      setKeywords(Array.isArray(l.keywords) ? l.keywords : []);
      setSpecs(Array.isArray(l.specs) ? l.specs : []);
      toast(`Generated ${marketplace} listing draft.`);
    } catch (err: any) {
      setGenError(err?.message || 'Listing generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast(`${label} copied to clipboard.`);
    } catch {
      toast('Copy failed — please select text manually.', 'error');
    }
  };

  const handleSaveDraft = async (status: ListingStatus = 'draft') => {
    if (!title.trim()) {
      toast('Generate or enter a listing title before saving.', 'error');
      return;
    }
    await saveListing({
      itemId: activeItem?.id,
      marketplace,
      status,
      title: title.trim(),
      description,
      conditionNote,
      shippingNote,
      categoryPath,
      suggestedPrice,
      minOfferPrice,
      keywords,
    });
  };

  const filteredListings = listings.filter(
    (l) => managerStatus === 'all' || l.status === managerStatus
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
            AI Listing Generator & Manager
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-1">
            Create marketplace-tailored titles, descriptions, keywords, and offer thresholds. Drafts are saved locally or in your cloud account — never falsely marked as live-published.
          </p>
        </div>
        <button
          onClick={() =>
            exportToCsv(
              'scan2sell-listings.csv',
              ['Marketplace', 'Status', 'Title', 'Suggested Price', 'Min Offer', 'Category', 'Description'],
              listings.map((l) => [l.marketplace, l.status, l.title, l.suggestedPrice, l.minOfferPrice, l.categoryPath, l.description])
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Drafts
        </button>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Select Inventory Item</label>
            <select
              value={itemId}
              onChange={(e) => {
                setItemId(e.target.value);
                setSelectedItemId(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
            >
              <option value="">Choose an item...</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({formatCurrency(i.estimatedAvg)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Target Marketplace</label>
            <select
              value={marketplace}
              onChange={(e) => setMarketplace(e.target.value as MarketplaceName)}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
            >
              {MARKETPLACE_LIST.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => runGenerator('generate')}
            disabled={generating || !activeItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-[#111827] text-white font-medium text-[12.5px] hover:bg-[#1F2937] disabled:opacity-45 cursor-pointer"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-[#22C55E]" />}
            Generate Listing
          </button>
          <button
            onClick={() => runGenerator('rewrite')}
            disabled={generating || !activeItem}
            className="px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] disabled:opacity-45 cursor-pointer"
          >
            Rewrite Description
          </button>
          <button
            onClick={() => runGenerator('short')}
            disabled={generating || !activeItem}
            className="px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] disabled:opacity-45 cursor-pointer"
          >
            Short Description
          </button>
          <button
            onClick={() => runGenerator('detailed')}
            disabled={generating || !activeItem}
            className="px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] disabled:opacity-45 cursor-pointer"
          >
            Detailed Description
          </button>
        </div>

        {genError && (
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-[12.5px] text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{genError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 border-t border-[#F0F2F5]">
          <div className="lg:col-span-8 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11.5px] font-medium text-[#6B7280]">SEO Title</label>
                <button
                  onClick={() => copyText(title, 'Title')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#16A34A] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy title
                </button>
              </div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Generated SEO listing title..."
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11.5px] font-medium text-[#6B7280]">Product Description</label>
                <button
                  onClick={() => copyText(description, 'Description')}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#16A34A] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy description
                </button>
              </div>
              <textarea
                rows={7}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Generated marketplace-ready description will appear here. You can edit every line directly."
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] leading-relaxed"
              />
            </div>

            {specs.length > 0 && (
              <div>
                <div className="text-[11.5px] font-medium text-[#6B7280] mb-1.5">Item Specifications</div>
                <ul className="list-disc list-inside text-[13px] text-[#374151] space-y-1">
                  {specs.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Suggested Price</label>
                <input
                  type="number"
                  min="0"
                  value={suggestedPrice}
                  onChange={(e) => setSuggestedPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm font-semibold text-[#16A34A]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Min Offer</label>
                <input
                  type="number"
                  min="0"
                  value={minOfferPrice}
                  onChange={(e) => setMinOfferPrice(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] font-mono text-sm text-[#111827]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Condition Note</label>
              <input
                value={conditionNote}
                onChange={(e) => setConditionNote(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Shipping Recommendation</label>
              <input
                value={shippingNote}
                onChange={(e) => setShippingNote(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Category Path</label>
              <input
                value={categoryPath}
                onChange={(e) => setCategoryPath(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827]"
              />
            </div>
            {keywords.length > 0 && (
              <div>
                <div className="text-[11px] font-medium text-[#6B7280] mb-1">Keywords</div>
                <div className="text-[12px] text-[#374151]">{keywords.join(' · ')}</div>
              </div>
            )}
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => handleSaveDraft('draft')}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-[6px] bg-[#111827] text-white font-medium text-[12.5px] cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                Save as Draft
              </button>
              <button
                onClick={() => handleSaveDraft('ready')}
                className="w-full py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer"
              >
                Mark Ready to Publish
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-[15px] font-semibold text-[#111827]">
            Saved Listing Manager ({listings.length})
          </h2>
          <div className="flex flex-wrap gap-1">
            {LISTING_STATUSES.map((s) => (
              <button
                key={s.id}
                onClick={() => setManagerStatus(s.id)}
                className={`px-2.5 py-1 rounded-[5px] text-[12px] font-medium cursor-pointer border ${
                  managerStatus === s.id
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F8F9FA] text-[#6B7280] border-[#E5E7EB]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {filteredListings.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#6B7280]">
            No saved listing drafts in this status yet.
          </div>
        ) : (
          <div className="divide-y divide-[#F0F2F5]">
            {filteredListings.map((lst) => (
              <div key={lst.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[11px] text-[#6B7280] mb-0.5">
                    {lst.marketplace} · <span className="capitalize">{lst.status}</span> ·{' '}
                    <span className="text-[#16A34A] font-semibold">{formatCurrency(lst.suggestedPrice)}</span>
                  </div>
                  <div className="text-[13.5px] font-medium text-[#111827] truncate">{lst.title}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={lst.status}
                    onChange={(e) => updateListing(lst.id, { status: e.target.value as ListingStatus })}
                    className="px-2.5 py-1.5 rounded-[5px] bg-white border border-[#E5E7EB] text-[12px] text-[#111827]"
                  >
                    <option value="draft">Draft</option>
                    <option value="ready">Ready</option>
                    <option value="active">Active</option>
                    <option value="sold">Sold</option>
                    <option value="unsold">Unsold</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    onClick={() => copyText(`${lst.title}\n\n${lst.description || ''}`, 'Listing')}
                    className="p-2 rounded-[5px] bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] cursor-pointer"
                    title="Copy full listing"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteListing(lst.id)}
                    className="p-2 rounded-[5px] text-[#6B7280] hover:text-red-600 cursor-pointer"
                    title="Delete listing"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
