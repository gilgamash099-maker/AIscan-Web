import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORIES, formatCurrency } from '../lib/finance';
import { ItemImage } from '../components/ItemImage';

export const CollectionsPage: React.FC = () => {
  const { collections, items, saveCollection, deleteCollection, saveItem } = useApp();
  const [selectedColId, setSelectedColId] = useState<string>('all');
  const [gradedFilter, setGradedFilter] = useState<'all' | 'graded' | 'ungraded'>('all');
  const [search, setSearch] = useState('');

  const [newColOpen, setNewColOpen] = useState(false);
  const [colName, setColName] = useState('');
  const [colCategory, setColCategory] = useState('Sports Cards');
  const [colDesc, setColDesc] = useState('');

  const [newEntryOpen, setNewEntryOpen] = useState(false);
  const [entry, setEntry] = useState({
    name: '',
    category: 'Sports Cards',
    playerOrCharacter: '',
    sportOrGame: '',
    teamOrSet: '',
    cardNumber: '',
    releaseYear: '',
    isGraded: false,
    gradeLabel: '',
    isRookie: false,
    isAutograph: false,
    purchasePrice: 0,
    estimatedAvg: 0,
    collectionId: '',
  });

  const collectionItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      const isCollectible =
        i.status === 'collection' ||
        Boolean(i.collectionId) ||
        ['Sports Cards', 'Pokémon & TCG', 'Vintage Toys & Hot Wheels', 'Watches & Jewelry', 'Collectibles'].includes(i.category);
      if (!isCollectible) return false;
      if (selectedColId !== 'all' && i.collectionId !== selectedColId) return false;
      if (gradedFilter === 'graded' && !i.isGraded) return false;
      if (gradedFilter === 'ungraded' && i.isGraded) return false;
      if (q) {
        const hay = `${i.name} ${i.playerOrCharacter || ''} ${i.teamOrSet || ''} ${i.sportOrGame || ''} ${i.releaseYear || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedColId, gradedFilter, search]);

  const totalValue = useMemo(
    () => collectionItems.reduce((sum, i) => sum + (i.estimatedAvg || 0), 0),
    [collectionItems]
  );

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    await saveCollection({ name: colName.trim(), focusCategory: colCategory, description: colDesc.trim() });
    setColName('');
    setColDesc('');
    setNewColOpen(false);
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry.name.trim()) return;
    await saveItem({
      name: entry.name.trim(),
      category: entry.category,
      status: 'collection',
      condition: entry.isGraded ? entry.gradeLabel || 'Graded' : 'Ungraded',
      purchasePrice: entry.purchasePrice,
      estimatedAvg: entry.estimatedAvg,
      isGraded: entry.isGraded,
      gradeLabel: entry.gradeLabel,
      isRookie: entry.isRookie,
      isAutograph: entry.isAutograph,
      playerOrCharacter: entry.playerOrCharacter,
      sportOrGame: entry.sportOrGame,
      teamOrSet: entry.teamOrSet,
      cardNumber: entry.cardNumber,
      releaseYear: entry.releaseYear,
      collectionId: entry.collectionId || (selectedColId !== 'all' ? selectedColId : undefined),
      confidence: 'medium',
      demand: 'medium',
    });
    setNewEntryOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
            Collection Tracker
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-1">
            Organize sports cards, Pokémon, vintage toys, and timepieces by set, player, team, year, or graded status.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setNewColOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Collection
          </button>
          <button
            onClick={() => setNewEntryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => setSelectedColId('all')}
          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
            selectedColId === 'all'
              ? 'bg-[#DCFCE7]/40 border-[#16A34A]/40'
              : 'bg-white border-[#E5E7EB] hover:bg-[#F8F9FA]'
          }`}
        >
          <div className="font-mono text-[10px] uppercase tracking-[0.05em] text-[#6B7280] mb-1">All Collections</div>
          <div className="font-mono text-xl font-semibold text-[#111827] tabular-nums">
            {formatCurrency(totalValue)}
          </div>
          <div className="text-[11px] text-[#9CA3AF] mt-1">{collectionItems.length} item(s) shown</div>
        </button>

        {collections.map((col) => {
          const colItems = items.filter((i) => i.collectionId === col.id);
          const colVal = colItems.reduce((s, i) => s + (i.estimatedAvg || 0), 0);
          return (
            <div
              key={col.id}
              onClick={() => setSelectedColId(col.id)}
              className={`p-4 rounded-lg border transition-colors cursor-pointer relative ${
                selectedColId === col.id
                  ? 'bg-[#DCFCE7]/40 border-[#16A34A]/40'
                  : 'bg-white border-[#E5E7EB] hover:bg-[#F8F9FA]'
              }`}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteCollection(col.id);
                  if (selectedColId === col.id) setSelectedColId('all');
                }}
                title="Delete collection"
                className="absolute top-3 right-3 p-1.5 rounded-md text-[#9CA3AF] hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <div className="font-mono text-[10px] uppercase text-[#9CA3AF] pr-7 truncate">{col.focusCategory}</div>
              <div className="font-display text-[14px] font-semibold text-[#111827] truncate mt-0.5">
                {col.name}
              </div>
              <div className="flex items-center justify-between mt-2 text-[12px] font-mono tabular-nums">
                <span className="text-[#16A34A] font-semibold">{formatCurrency(colVal)}</span>
                <span className="text-[#6B7280] font-sans">{colItems.length} items</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by player, team, Pokémon, set, or year..."
          className="flex-1 px-3.5 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
        />
        <div className="flex items-center gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg">
          {(['all', 'graded', 'ungraded'] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGradedFilter(g)}
              className={`px-3 py-1 rounded-[5px] text-[12px] font-medium capitalize cursor-pointer ${
                gradedFilter === g ? 'bg-[#111827] text-white' : 'text-[#6B7280]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {collectionItems.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center text-sm text-[#6B7280]">
          No collection entries match your filter. Add a manual card/collectible or scan one with the AI Scanner.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {collectionItems.map((item) => (
            <div key={item.id} className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
              <div className="aspect-[16/10] bg-[#F3F4F6] border-b border-[#F0F2F5]">
                <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
              </div>
              <div className="p-4">
                <div className="font-mono text-[10.5px] text-[#9CA3AF] truncate mb-1">
                  {item.category} · {item.isGraded ? item.gradeLabel || 'Graded' : 'Ungraded'}
                  {item.isRookie ? ' · Rookie' : ''}
                  {item.isAutograph ? ' · Auto' : ''}
                </div>
                <div className="font-display text-[14px] font-semibold text-[#111827] truncate">
                  {item.name}
                </div>
                {(item.playerOrCharacter || item.teamOrSet || item.releaseYear) && (
                  <div className="text-[12px] text-[#6B7280] truncate mt-1">
                    {[item.playerOrCharacter, item.teamOrSet, item.releaseYear].filter(Boolean).join(' · ')}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-[#F0F2F5] flex items-center justify-between font-mono tabular-nums text-[12.5px]">
                  <span className="text-[#6B7280]">Cost {formatCurrency(item.purchasePrice)}</span>
                  <span className="text-[#16A34A] font-semibold">Est. {formatCurrency(item.estimatedAvg)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {newColOpen && (
        <div className="fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCollection}
            className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#111827]">New Collection</h2>
              <button type="button" onClick={() => setNewColOpen(false)} className="text-[#6B7280] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Collection Name</label>
              <input
                required
                value={colName}
                onChange={(e) => setColName(e.target.value)}
                placeholder="e.g., 1990s Basketball Rookies"
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Focus Category</label>
              <select
                value={colCategory}
                onChange={(e) => setColCategory(e.target.value)}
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
              <label className="block text-[11.5px] font-medium text-[#6B7280] mb-1">Description</label>
              <textarea
                rows={2}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNewColOpen(false)} className="px-3.5 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-[6px] bg-[#111827] text-white text-sm font-medium cursor-pointer">
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {newEntryOpen && (
        <div className="fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateEntry}
            className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-lg p-6 max-h-[90vh] overflow-y-auto space-y-3.5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#111827]">Add Collection Entry</h2>
              <button type="button" onClick={() => setNewEntryOpen(false)} className="text-[#6B7280] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Card or collectible title"
              value={entry.name}
              onChange={(e) => setEntry({ ...entry, name: e.target.value })}
              className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={entry.category}
                onChange={(e) => setEntry({ ...entry, category: e.target.value })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={entry.collectionId}
                onChange={(e) => setEntry({ ...entry, collectionId: e.target.value })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              >
                <option value="">No specific collection</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                placeholder="Player / Character"
                value={entry.playerOrCharacter}
                onChange={(e) => setEntry({ ...entry, playerOrCharacter: e.target.value })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
              <input
                placeholder="Team / Set"
                value={entry.teamOrSet}
                onChange={(e) => setEntry({ ...entry, teamOrSet: e.target.value })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
              <input
                placeholder="Year"
                value={entry.releaseYear}
                onChange={(e) => setEntry({ ...entry, releaseYear: e.target.value })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
              <input
                placeholder="Card #"
                value={entry.cardNumber}
                onChange={(e) => setEntry({ ...entry, cardNumber: e.target.value })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
              <input
                type="number"
                min="0"
                placeholder="Purchase Price ($)"
                value={entry.purchasePrice || ''}
                onChange={(e) => setEntry({ ...entry, purchasePrice: Math.max(0, Number(e.target.value) || 0) })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono text-[#111827]"
              />
              <input
                type="number"
                min="0"
                placeholder="Est. Value ($)"
                value={entry.estimatedAvg || ''}
                onChange={(e) => setEntry({ ...entry, estimatedAvg: Math.max(0, Number(e.target.value) || 0) })}
                className="px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm font-mono text-[#111827]"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-[12.5px] text-[#374151] pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={entry.isGraded} onChange={(e) => setEntry({ ...entry, isGraded: e.target.checked })} className="accent-[#16A34A]" />
                Graded
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={entry.isRookie} onChange={(e) => setEntry({ ...entry, isRookie: e.target.checked })} className="accent-[#16A34A]" />
                Rookie Card
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={entry.isAutograph} onChange={(e) => setEntry({ ...entry, isAutograph: e.target.checked })} className="accent-[#16A34A]" />
                Autograph
              </label>
            </div>
            {entry.isGraded && (
              <input
                placeholder="Grade label (e.g., PSA 9, BGS 9.5)"
                value={entry.gradeLabel}
                onChange={(e) => setEntry({ ...entry, gradeLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827]"
              />
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setNewEntryOpen(false)} className="px-3.5 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-[6px] bg-[#111827] text-white text-sm font-medium cursor-pointer">
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
