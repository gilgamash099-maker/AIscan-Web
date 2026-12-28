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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Collection Tracker
          </h1>
          <p className="text-[14px] text-[#A1A9B7] mt-1">
            Organize sports cards, Pokémon, vintage toys, and timepieces by set, player, team, year, or graded status.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setNewColOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-[13px] font-medium text-[#F5F7FA] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Collection
          </button>
          <button
            onClick={() => setNewEntryOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] text-[13px] font-semibold hover:bg-[#1AD15F] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Collection Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          onClick={() => setSelectedColId('all')}
          className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
            selectedColId === 'all'
              ? 'bg-[#22E56B]/12 border-[#22E56B]/40'
              : 'bg-[#111317] border-white/[0.08] hover:bg-[#161920]'
          }`}
        >
          <div className="text-[12px] text-[#8F98A8] mb-1">All Collections</div>
          <div className="font-mono text-xl font-bold text-[#F5F7FA] tabular-nums">
            {formatCurrency(totalValue)}
          </div>
          <div className="text-[11.5px] text-[#6E7685] mt-1">{collectionItems.length} item(s) shown</div>
        </button>

        {collections.map((col) => {
          const colItems = items.filter((i) => i.collectionId === col.id);
          const colVal = colItems.reduce((s, i) => s + (i.estimatedAvg || 0), 0);
          return (
            <div
              key={col.id}
              onClick={() => setSelectedColId(col.id)}
              className={`p-4 rounded-2xl border transition-colors cursor-pointer relative group ${
                selectedColId === col.id
                  ? 'bg-[#22E56B]/12 border-[#22E56B]/40'
                  : 'bg-[#111317] border-white/[0.08] hover:bg-[#161920]'
              }`}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteCollection(col.id);
                  if (selectedColId === col.id) setSelectedColId('all');
                }}
                title="Delete collection"
                className="absolute top-3 right-3 p-1.5 rounded-lg text-[#6E7685] hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <div className="text-[12px] text-[#8F98A8] pr-7 truncate">{col.focusCategory}</div>
              <div className="font-display text-[15px] font-semibold text-[#F5F7FA] truncate mt-0.5">
                {col.name}
              </div>
              <div className="flex items-center justify-between mt-2 text-[12.5px] font-mono tabular-nums">
                <span className="text-[#22E56B] font-semibold">{formatCurrency(colVal)}</span>
                <span className="text-[#6E7685] font-sans">{colItems.length} items</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by player, team, Pokémon, set, or year..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#111317] border border-white/[0.1] text-sm text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
        />
        <div className="flex items-center gap-1 p-1 bg-[#111317] border border-white/[0.08] rounded-xl">
          {(['all', 'graded', 'ungraded'] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGradedFilter(g)}
              className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium capitalize cursor-pointer ${
                gradedFilter === g ? 'bg-[#22E56B] text-[#06150B] font-semibold' : 'text-[#A1A9B7]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Entries Grid */}
      {collectionItems.length === 0 ? (
        <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-10 text-center text-sm text-[#8F98A8]">
          No collection entries match your filter. Add a manual card/collectible or scan one with the AI Scanner.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {collectionItems.map((item) => (
            <div key={item.id} className="bg-[#111317] border border-white/[0.08] rounded-2xl overflow-hidden">
              <div className="aspect-[16/10] bg-[#0C0E12]">
                <ItemImage src={item.imageUrl} alt={item.name} fallbackLabel={item.category} />
              </div>
              <div className="p-4">
                <div className="text-[11.5px] text-[#8F98A8] truncate mb-1">
                  {item.category} · {item.isGraded ? item.gradeLabel || 'Graded' : 'Ungraded'}
                  {item.isRookie ? ' · Rookie' : ''}
                  {item.isAutograph ? ' · Auto' : ''}
                </div>
                <div className="font-display text-[15px] font-semibold text-[#F5F7FA] truncate">
                  {item.name}
                </div>
                {(item.playerOrCharacter || item.teamOrSet || item.releaseYear) && (
                  <div className="text-[12px] text-[#A1A9B7] truncate mt-1">
                    {[item.playerOrCharacter, item.teamOrSet, item.releaseYear].filter(Boolean).join(' · ')}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono tabular-nums text-[13px]">
                  <span className="text-[#8F98A8]">Cost {formatCurrency(item.purchasePrice)}</span>
                  <span className="text-[#22E56B] font-semibold">Est. {formatCurrency(item.estimatedAvg)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Collection Modal */}
      {newColOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCollection}
            className="w-full max-w-md bg-[#111317] border border-white/12 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">New Collection</h2>
              <button type="button" onClick={() => setNewColOpen(false)} className="text-[#8F98A8] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Collection Name</label>
              <input
                required
                value={colName}
                onChange={(e) => setColName(e.target.value)}
                placeholder="e.g., 1990s Basketball Rookies"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              />
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Focus Category</label>
              <select
                value={colCategory}
                onChange={(e) => setColCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-[#8F98A8] mb-1">Description</label>
              <textarea
                rows={2}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA] resize-none"
              />
            </div>
            <div className="flex justify-end gap-2.5">
              <button type="button" onClick={() => setNewColOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-sm cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#22E56B] text-[#06150B] text-sm font-semibold cursor-pointer">
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Manual Card/Collectible Modal */}
      {newEntryOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateEntry}
            className="w-full max-w-lg bg-[#111317] border border-white/12 rounded-2xl p-6 max-h-[90vh] overflow-y-auto space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F5F7FA]">Add Collection Entry</h2>
              <button type="button" onClick={() => setNewEntryOpen(false)} className="text-[#8F98A8] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Card or collectible title"
              value={entry.name}
              onChange={(e) => setEntry({ ...entry, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={entry.category}
                onChange={(e) => setEntry({ ...entry, category: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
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
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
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
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              />
              <input
                placeholder="Team / Set"
                value={entry.teamOrSet}
                onChange={(e) => setEntry({ ...entry, teamOrSet: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              />
              <input
                placeholder="Year"
                value={entry.releaseYear}
                onChange={(e) => setEntry({ ...entry, releaseYear: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              />
              <input
                placeholder="Card #"
                value={entry.cardNumber}
                onChange={(e) => setEntry({ ...entry, cardNumber: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              />
              <input
                type="number"
                min="0"
                placeholder="Purchase Price ($)"
                value={entry.purchasePrice || ''}
                onChange={(e) => setEntry({ ...entry, purchasePrice: Math.max(0, Number(e.target.value) || 0) })}
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono text-[#F5F7FA]"
              />
              <input
                type="number"
                min="0"
                placeholder="Est. Value ($)"
                value={entry.estimatedAvg || ''}
                onChange={(e) => setEntry({ ...entry, estimatedAvg: Math.max(0, Number(e.target.value) || 0) })}
                className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm font-mono text-[#F5F7FA]"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-[13px] text-[#C8CED8] pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={entry.isGraded} onChange={(e) => setEntry({ ...entry, isGraded: e.target.checked })} className="accent-[#22E56B]" />
                Graded
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={entry.isRookie} onChange={(e) => setEntry({ ...entry, isRookie: e.target.checked })} className="accent-[#22E56B]" />
                Rookie Card
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={entry.isAutograph} onChange={(e) => setEntry({ ...entry, isAutograph: e.target.checked })} className="accent-[#22E56B]" />
                Autograph
              </label>
            </div>
            {entry.isGraded && (
              <input
                placeholder="Grade label (e.g., PSA 9, BGS 9.5)"
                value={entry.gradeLabel}
                onChange={(e) => setEntry({ ...entry, gradeLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-sm text-[#F5F7FA]"
              />
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setNewEntryOpen(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-sm cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#22E56B] text-[#06150B] text-sm font-semibold cursor-pointer">
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
