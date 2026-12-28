import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Bot,
  Camera,
  CheckCircle2,
  FileText,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  Scale,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { fileToCompressedDataUrl } from '../lib/imageUtils';
import { CATEGORIES, formatCurrency } from '../lib/finance';
import type { ConfidenceLevel, ScanAnalysisResult, ScanMode } from '../types';

const SCAN_MODES: Array<{ id: ScanMode; label: string; hint: string }> = [
  { id: 'universal', label: 'Universal', hint: 'Any thrift, antique, or resale item' },
  { id: 'sports_card', label: 'Sports Card', hint: 'Front & back, rookie, auto, parallel' },
  { id: 'tcg', label: 'Pokémon / TCG', hint: 'Set, card #, rarity, holo status' },
  { id: 'sneakers', label: 'Sneakers & Apparel', hint: 'Model, colorway, tag & wear' },
  { id: 'electronics', label: 'Electronics', hint: 'Model #, ports & cosmetic check' },
  { id: 'vintage', label: 'Vintage & Toys', hint: 'Watches, Hot Wheels, antiques' },
];

const SLOT_LABELS = ['Front / Primary', 'Back / Reverse', 'Label / Serial', 'Detail Close-up', 'Extra 1', 'Extra 2'];

export const ScannerPage: React.FC = () => {
  const {
    profile,
    lastScanResult,
    lastScanImage,
    setLastScan,
    saveItem,
    openBuyOrPassWith,
    openListingForItem,
    openAssistantForItem,
    incrementScanCount,
    integrations,
    toast,
  } = useApp();

  const [scanMode, setScanMode] = useState<ScanMode>('universal');
  const [images, setImages] = useState<string[]>(lastScanImage ? [lastScanImage] : []);
  const [notes, setNotes] = useState('');
  const [purchasePrice, setPurchasePrice] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Editable result state
  const [result, setResult] = useState<ScanAnalysisResult | null>(lastScanResult);
  const [manualCondition, setManualCondition] = useState<string>('');
  const [savedItemId, setSavedItemId] = useState<string | null>(null);

  useEffect(() => {
    if (lastScanResult) {
      setManualCondition(lastScanResult.conditionAnalysis.overallRating);
    }
  }, [lastScanResult]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser. Upload an image instead.');
      return;
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError('Camera permission denied or no camera detected. You can upload photos from your gallery below.');
      setCameraOpen(false);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    if (images.length >= 6) {
      toast('Maximum 6 photos per scan.', 'info');
      return;
    }
    const maxDim = 1280;
    const ratio = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));
    canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setImages((prev) => [...prev, dataUrl].slice(0, 6));
    toast(`Captured photo ${images.length + 1}.`);
    stopCamera();
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const remaining = 6 - images.length;
    if (remaining <= 0) {
      toast('Maximum 6 photos per scan.', 'info');
      return;
    }
    const files = Array.from(fileList).slice(0, remaining);
    const added: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const compressed = await fileToCompressedDataUrl(file, 1280, 0.84);
        added.push(compressed);
      } catch {
        toast(`Could not process ${file.name}.`, 'error');
      }
    }
    if (added.length > 0) {
      setImages((prev) => [...prev, ...added].slice(0, 6));
      setSavedItemId(null);
      setErrorMsg(null);
    }
  };

  const runScan = async () => {
    if (images.length === 0) {
      setErrorMsg('Add at least one photo using the camera or file upload before analyzing.');
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);
    setSavedItemId(null);

    try {
      const response = await fetch('/api/ai/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images,
          scanMode,
          notes: notes.trim(),
          purchasePrice: purchasePrice !== '' ? Math.max(0, Number(purchasePrice) || 0) : undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Scan failed. Please try again.');
      }
      const scanResult = payload.result as ScanAnalysisResult;
      setResult(scanResult);
      setManualCondition(scanResult.conditionAnalysis.overallRating);
      setLastScan(scanResult, images[0]);
      incrementScanCount();
      toast('Item analyzed successfully.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to analyze item images right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const updateIdField = (key: keyof ScanAnalysisResult['identification'], value: string) => {
    if (!result) return;
    const next: ScanAnalysisResult = {
      ...result,
      identification: { ...result.identification, [key]: value },
    };
    setResult(next);
    setLastScan(next, images[0] || null);
  };

  const handleSaveToInventory = async (): Promise<string | null> => {
    if (!result) return null;
    const saved = await saveItem({
      id: savedItemId || undefined,
      name: result.identification.name,
      brand: result.identification.brand,
      category: CATEGORIES.includes(result.identification.category)
        ? result.identification.category
        : result.identification.category || 'Collectibles',
      scanMode,
      description: result.identification.summary,
      imageUrl: images[0] || '',
      status: 'waiting',
      condition: manualCondition || result.conditionAnalysis.overallRating,
      purchasePrice: purchasePrice !== '' ? Math.max(0, Number(purchasePrice) || 0) : 0,
      estimatedLow: result.valuation.lowValue,
      estimatedAvg: result.valuation.averageValue,
      estimatedHigh: result.valuation.highValue,
      marketplace: profile.defaultMarketplace,
      confidence: result.valuation.confidence,
      demand: result.valuation.demand,
      serialNumber: result.identification.serialNumber,
      modelNumber: result.identification.modelNumber,
      releaseYear: result.identification.releaseYear,
      edition: result.identification.edition,
      rarity: result.identification.rarity,
      notes: notes.trim(),
      isGraded: false,
      gradeLabel: result.conditionAnalysis.cardMetrics?.unofficialGradeRange,
      playerOrCharacter:
        result.sportsCardDetails?.player || result.tcgDetails?.characterOrPokemon,
      sportOrGame: result.sportsCardDetails?.sport || result.tcgDetails?.game,
      teamOrSet: result.sportsCardDetails?.setName || result.tcgDetails?.setName,
      cardNumber: result.sportsCardDetails?.cardNumber || result.tcgDetails?.cardNumber,
      isRookie: result.sportsCardDetails?.rookieCard,
      isAutograph: result.sportsCardDetails?.autograph,
      researchedAt: result.valuation.researchedAt,
    });
    setSavedItemId(saved.id);
    return saved.id;
  };

  const handleBuyOrPass = () => {
    if (!result) return;
    openBuyOrPassWith({
      name: result.identification.name,
      category: result.identification.category,
      condition: manualCondition || result.conditionAnalysis.overallRating,
      purchasePrice: purchasePrice !== '' ? Number(purchasePrice) || 0 : undefined,
      estimatedLow: result.valuation.lowValue,
      estimatedAvg: result.valuation.averageValue,
      estimatedHigh: result.valuation.highValue,
      confidence: result.valuation.confidence,
      demand: result.valuation.demand,
      imageUrl: images[0],
      itemId: savedItemId || undefined,
      notes: notes.trim(),
    });
  };

  const confidenceColor = (c: ConfidenceLevel) =>
    c === 'high' ? 'text-[#22E56B]' : c === 'medium' ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="space-y-6">
      {/* Header + Scan Mode */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FA]">
            Universal AI Item Scanner
          </h1>
          <p className="text-[14px] text-[#A1A9B7] mt-1 max-w-2xl">
            Snap or upload up to 6 photos (front, back, labels, serial numbers, corners). Gemini identifies the item, evaluates condition, and estimates resale value honestly.
          </p>
        </div>

        {integrations && !integrations.gemini.configured && (
          <div className="text-[12.5px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-4 py-2.5">
            GEMINI_API_KEY is not configured. Check Settings &gt; Secrets to enable live scans.
          </div>
        )}
      </section>

      {/* Segmented Scan Mode Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#111317] border border-white/[0.08] rounded-2xl">
        {SCAN_MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setScanMode(m.id)}
            className={`px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scanMode === m.id
                ? 'bg-[#22E56B] text-[#06150B] font-semibold'
                : 'text-[#A1A9B7] hover:text-[#F5F7FA] hover:bg-white/[0.05]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Main Split: Capture / Upload + Results */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Capture & Photo Slots */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5">
            {cameraOpen ? (
              <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3] mb-4">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                {/* Viewfinder frame */}
                <div className="pointer-events-none absolute inset-6 border border-white/15 rounded-lg">
                  <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-2 border-l-2 scanner-viewfinder-corner rounded-tl" />
                  <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-2 border-r-2 scanner-viewfinder-corner rounded-tr" />
                  <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-2 border-l-2 scanner-viewfinder-corner rounded-bl" />
                  <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-2 border-r-2 scanner-viewfinder-corner rounded-br" />
                </div>
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                  <button
                    onClick={stopCamera}
                    className="px-3.5 py-2.5 rounded-xl bg-black/70 text-white text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={capturePhoto}
                    className="px-6 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] text-sm font-bold cursor-pointer"
                  >
                    Capture Photo
                  </button>
                  <button
                    onClick={() => {
                      const next = facingMode === 'environment' ? 'user' : 'environment';
                      setFacingMode(next);
                      startCamera(next);
                    }}
                    title="Switch camera"
                    aria-label="Switch camera"
                    className="p-2.5 rounded-xl bg-black/70 text-white cursor-pointer"
                  >
                    <FlipHorizontal2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFiles(e.dataTransfer.files);
                }}
                className={`relative rounded-xl border border-dashed p-6 text-center transition-colors mb-4 ${
                  dragActive
                    ? 'border-[#22E56B] bg-[#22E56B]/[0.06]'
                    : 'border-white/15 bg-[#0C0E12]'
                }`}
              >
                {analyzing && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
                    <div className="w-full h-1 bg-[#22E56B] shadow-[0_0_20px_#22E56B] animate-scan-sweep" />
                  </div>
                )}
                <div className="w-12 h-12 rounded-2xl bg-[#22E56B]/12 text-[#22E56B] flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-[14.5px] font-semibold text-[#F5F7FA] mb-1">
                  Open camera or drop item photos
                </div>
                <p className="text-[12.5px] text-[#8F98A8] mb-4">
                  JPEG, PNG, or WebP · up to 6 angles (front, back, labels, corners)
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                  <button
                    onClick={() => startCamera()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] text-[13px] font-semibold hover:bg-[#1AD15F] transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                  >
                    <Camera className="w-4 h-4" />
                    Open Camera
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-[#F5F7FA] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Upload Photos
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFiles(e.target.files)}
                />
              </div>
            )}

            {cameraError && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[12.5px] text-amber-200 mb-4">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
            )}

            {/* Uploaded Thumbnails */}
            {images.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between text-[12px] text-[#8F98A8] mb-2">
                  <span>{images.length} / 6 photos attached</span>
                  <button
                    onClick={() => {
                      setImages([]);
                      setResult(null);
                      setLastScan(null, null);
                      setSavedItemId(null);
                    }}
                    className="text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {images.map((src, idx) => (
                    <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-white/10 bg-[#0A0B0D] group">
                      <img src={src} alt={`Scan angle ${idx + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent px-2 py-1 text-[10.5px] text-white/90 truncate">
                        {SLOT_LABELS[idx] || `Photo ${idx + 1}`}
                      </div>
                      <button
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-black/75 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Context */}
            <div className="space-y-3 pt-2 border-t border-white/[0.07]">
              <div>
                <label className="block text-[12px] font-medium text-[#A1A9B7] mb-1.5">
                  Ask / Purchase Price (optional USD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="e.g., 15.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-[#F5F7FA] text-sm font-mono tabular-nums focus:outline-none focus:border-[#22E56B]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#A1A9B7] mb-1.5">
                  Extra notes (visible flaws, size, box included, etc.)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional details to sharpen the AI appraisal..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-[#F5F7FA] text-sm focus:outline-none focus:border-[#22E56B] resize-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-[13px] text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              onClick={runScan}
              disabled={analyzing || images.length === 0}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#22E56B] text-[#06150B] font-display font-bold text-[14.5px] hover:bg-[#1AD15F] disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing with Gemini...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analyze Item ({images.length} photo{images.length === 1 ? '' : 's'})
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Structured Results */}
        <div className="xl:col-span-7 space-y-5">
          {!result && !analyzing && (
            <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-8 sm:p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#171B22] border border-white/[0.08] flex items-center justify-center mx-auto mb-4">
                <Camera className="w-6 h-6 text-[#22E56B]" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#F5F7FA] mb-2">
                Ready to appraise any item
              </h2>
              <p className="text-[14px] text-[#8F98A8] max-w-md mx-auto mb-6">
                Capture or upload a clear photo on the left. Scan2Sell AI returns structured identification, condition analysis, resale value ranges, and instant Buy or Pass routing.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto text-[12.5px]">
                <div className="p-3.5 rounded-xl bg-[#161920]">
                  <div className="text-[#F5F7FA] font-medium mb-1">1. Shoot clearly</div>
                  <div className="text-[#8F98A8]">Include back sides, brand tags, serial labels, and corners.</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#161920]">
                  <div className="text-[#F5F7FA] font-medium mb-1">2. Review & edit</div>
                  <div className="text-[#8F98A8]">Manually correct any uncertain or unreadable details.</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#161920]">
                  <div className="text-[#F5F7FA] font-medium mb-1">3. Act fast</div>
                  <div className="text-[#8F98A8]">Run Buy or Pass, save to inventory, or generate a listing.</div>
                </div>
              </div>
            </div>
          )}

          {analyzing && (
            <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-10 text-center">
              <Loader2 className="w-8 h-8 text-[#22E56B] animate-spin mx-auto mb-4" />
              <div className="font-display text-lg font-semibold text-[#F5F7FA] mb-1.5">
                Inspecting item photos...
              </div>
              <p className="text-[13.5px] text-[#8F98A8]">
                Extracting identifying marks, checking visible condition defects, and building an honest valuation estimate.
              </p>
            </div>
          )}

          {result && !analyzing && (
            <>
              {/* Quick Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleSaveToInventory}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#22E56B] text-[#06150B] font-semibold text-[13px] hover:bg-[#1AD15F] cursor-pointer whitespace-nowrap"
                >
                  {savedItemId ? <CheckCircle2 className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                  {savedItemId ? 'Saved to Inventory' : 'Save to Inventory'}
                </button>
                <button
                  onClick={handleBuyOrPass}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161A20] hover:bg-[#1E232B] border border-white/10 text-[#F5F7FA] font-medium text-[13px] cursor-pointer whitespace-nowrap"
                >
                  <Scale className="w-4 h-4 text-[#22E56B]" />
                  Buy or Pass Check
                </button>
                <button
                  onClick={async () => {
                    const id = savedItemId || (await handleSaveToInventory());
                    if (id) openListingForItem(id);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161A20] hover:bg-[#1E232B] border border-white/10 text-[#F5F7FA] font-medium text-[13px] cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 text-[#22E56B]" />
                  Generate Listing
                </button>
                <button
                  onClick={async () => {
                    const id = savedItemId || (await handleSaveToInventory());
                    if (id) openAssistantForItem(id);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#161A20] hover:bg-[#1E232B] border border-white/10 text-[#F5F7FA] font-medium text-[13px] cursor-pointer whitespace-nowrap"
                >
                  <Bot className="w-4 h-4 text-[#22E56B]" />
                  Ask AI Assistant
                </button>
              </div>

              {/* Valuation Estimate Banner */}
              <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">
                      Estimated Resale Value
                    </h2>
                    <div className="text-[12px] text-[#8F98A8] mt-0.5">
                      {result.valuation.sourceLabel} · {new Date(result.valuation.researchedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right text-[12.5px]">
                    <span className={`font-semibold capitalize ${confidenceColor(result.valuation.confidence)}`}>
                      {result.valuation.confidence} confidence
                    </span>
                    <span className="text-[#6E7685] mx-1.5">·</span>
                    <span className="text-[#A1A9B7] capitalize">{result.valuation.demand} demand</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="p-3.5 rounded-xl bg-[#161920]">
                    <div className="text-[11.5px] text-[#8F98A8] mb-1">Low Est.</div>
                    <div className="font-mono text-lg sm:text-xl font-semibold text-[#F5F7FA] tabular-nums">
                      {formatCurrency(result.valuation.lowValue)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#22E56B]/10 border border-[#22E56B]/30">
                    <div className="text-[11.5px] text-[#22E56B] mb-1">Average Est.</div>
                    <div className="font-mono text-lg sm:text-xl font-bold text-[#22E56B] tabular-nums">
                      {formatCurrency(result.valuation.averageValue)}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#161920]">
                    <div className="text-[11.5px] text-[#8F98A8] mb-1">High Est.</div>
                    <div className="font-mono text-lg sm:text-xl font-semibold text-[#F5F7FA] tabular-nums">
                      {formatCurrency(result.valuation.highValue)}
                    </div>
                  </div>
                </div>

                <p className="text-[13px] text-[#A1A9B7] leading-relaxed mb-3">
                  {result.valuation.marketNotes}
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#8F98A8] font-mono tabular-nums pt-3 border-t border-white/[0.06]">
                  <span>Est. Fees: ~{result.valuation.estimatedFeesPct}%</span>
                  <span>Est. Shipping: {formatCurrency(result.valuation.estimatedShippingCost)}</span>
                  <span>Verified Live Comps: Unavailable</span>
                </div>
              </div>

              {/* Editable Identification Details */}
              <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">
                    Identification Details
                  </h2>
                  <span className="text-[12px] text-[#8F98A8]">Editable — verify uncertain fields</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11.5px] text-[#8F98A8] mb-1">Item Name</label>
                    <input
                      value={result.identification.name}
                      onChange={(e) => updateIdField('name', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0E12] border border-white/[0.09] text-sm text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
                    />
                  </div>
                  {(
                    [
                      ['brand', 'Brand'],
                      ['manufacturer', 'Manufacturer'],
                      ['model', 'Model'],
                      ['category', 'Category'],
                      ['releaseYear', 'Release Year'],
                      ['edition', 'Edition / Variant'],
                      ['serialNumber', 'Serial Number'],
                      ['modelNumber', 'Model Number'],
                      ['rarity', 'Rarity'],
                      ['collectibleStatus', 'Collectible Status'],
                    ] as Array<[keyof ScanAnalysisResult['identification'], string]>
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-[11.5px] text-[#8F98A8] mb-1">{label}</label>
                      <input
                        value={String(result.identification[field] ?? '')}
                        onChange={(e) => updateIdField(field, e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.09] text-[13px] text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
                      />
                    </div>
                  ))}
                </div>

                {result.identification.identifyingFeatures?.length > 0 && (
                  <div className="pt-3 border-t border-white/[0.06]">
                    <div className="text-[12px] text-[#8F98A8] mb-2">Observed identifying features</div>
                    <ul className="list-disc list-inside space-y-1 text-[13px] text-[#D1D6DF]">
                      {result.identification.identifyingFeatures.map((feat, idx) => (
                        <li key={idx}>{feat}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Specialized Sports Card / TCG Panel */}
              {result.sportsCardDetails && (result.sportsCardDetails.player || result.sportsCardDetails.sport) && (
                <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
                  <h2 className="font-display text-[16px] font-semibold text-[#F5F7FA] mb-3.5">
                    Sports Card Breakdown
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px]">
                    {[
                      ['Player', result.sportsCardDetails.player],
                      ['Team', result.sportsCardDetails.team],
                      ['Sport', result.sportsCardDetails.sport],
                      ['Manufacturer', result.sportsCardDetails.manufacturer],
                      ['Year', result.sportsCardDetails.year],
                      ['Set', result.sportsCardDetails.setName],
                      ['Card #', result.sportsCardDetails.cardNumber],
                      ['Parallel / Holo', result.sportsCardDetails.parallel || result.sportsCardDetails.refractorOrHolo],
                      ['Numbered', result.sportsCardDetails.numberedTo],
                      ['Rookie Card', result.sportsCardDetails.rookieCard ? 'Yes' : 'No / Unverified'],
                      ['Autograph', result.sportsCardDetails.autograph ? 'Visible' : 'No'],
                      ['Patch / Mem.', result.sportsCardDetails.memorabiliaPatch ? 'Visible' : 'No'],
                    ].map(([k, v]) => (
                      <div key={k} className="p-3 rounded-xl bg-[#161920]">
                        <div className="text-[11px] text-[#8F98A8]">{k}</div>
                        <div className="text-[#F5F7FA] font-medium truncate mt-0.5">{v || 'Unknown'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.tcgDetails && (result.tcgDetails.characterOrPokemon || result.tcgDetails.game) && (
                <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
                  <h2 className="font-display text-[16px] font-semibold text-[#F5F7FA] mb-3.5">
                    Trading Card Game Details
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px]">
                    {[
                      ['Character / Pokémon', result.tcgDetails.characterOrPokemon],
                      ['Game', result.tcgDetails.game],
                      ['Set', result.tcgDetails.setName],
                      ['Card #', result.tcgDetails.cardNumber],
                      ['Rarity', result.tcgDetails.rarity],
                      ['Holo Status', result.tcgDetails.holographicStatus],
                      ['Edition', result.tcgDetails.edition],
                      ['Special Variation', result.tcgDetails.specialVariations],
                    ].map(([k, v]) => (
                      <div key={k} className="p-3 rounded-xl bg-[#161920]">
                        <div className="text-[11px] text-[#8F98A8]">{k}</div>
                        <div className="text-[#F5F7FA] font-medium truncate mt-0.5">{v || 'Unknown'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Condition Analysis */}
              <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <h2 className="font-display text-[17px] font-semibold text-[#F5F7FA]">
                    AI Condition Analyzer
                  </h2>
                  <select
                    value={manualCondition}
                    onChange={(e) => setManualCondition(e.target.value)}
                    aria-label="Manual condition override"
                    className="px-3 py-2 rounded-xl bg-[#0C0E12] border border-white/[0.1] text-[13px] text-[#F5F7FA] focus:outline-none focus:border-[#22E56B]"
                  >
                    <option value={result.conditionAnalysis.overallRating}>
                      {result.conditionAnalysis.overallRating} (AI)
                    </option>
                    <option value="Mint / New Sealed">Mint / New Sealed</option>
                    <option value="Near Mint">Near Mint</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Very Good">Very Good</option>
                    <option value="Good Pre-Owned">Good Pre-Owned</option>
                    <option value="Fair / Heavy Wear">Fair / Heavy Wear</option>
                    <option value="For Parts / Damaged">For Parts / Damaged</option>
                  </select>
                </div>

                <p className="text-[13.5px] text-[#C8CED8] leading-relaxed mb-4">
                  {result.conditionAnalysis.summary}
                </p>

                {result.conditionAnalysis.cardMetrics && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-4">
                    {[
                      ['Centering', result.conditionAnalysis.cardMetrics.centering],
                      ['Corners', result.conditionAnalysis.cardMetrics.corners],
                      ['Edges', result.conditionAnalysis.cardMetrics.edges],
                      ['Surface', result.conditionAnalysis.cardMetrics.surface],
                      ['Grade Range', result.conditionAnalysis.cardMetrics.unofficialGradeRange],
                    ].map(([k, v]) => (
                      <div key={k} className="p-3 rounded-xl bg-[#161920]">
                        <div className="text-[11px] text-[#8F98A8]">{k}</div>
                        <div className="text-[12.5px] font-medium text-[#F5F7FA] mt-0.5">{v || 'Check photo'}</div>
                      </div>
                    ))}
                  </div>
                )}

                {result.conditionAnalysis.defectsFound?.length > 0 && (
                  <div className="text-[13px] text-[#A1A9B7] mb-3">
                    <span className="text-[#F5F7FA] font-medium">Visible wear / defects: </span>
                    {result.conditionAnalysis.defectsFound.join(', ')}
                  </div>
                )}

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-[12px] text-[#8F98A8] pt-3 border-t border-white/[0.06]">
                  <span>Completeness: {result.conditionAnalysis.completeness}</span>
                  <span>Packaging: {result.conditionAnalysis.packagingCondition}</span>
                </div>
              </div>

              {/* Honest Disclaimers & Pricing Tips */}
              {(result.pricingTips?.length > 0 || result.disclaimers?.length > 0) && (
                <div className="bg-[#111317] border border-white/[0.08] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
                  <div>
                    <div className="text-[#F5F7FA] font-semibold mb-2">Selling & Pricing Tips</div>
                    <ul className="space-y-1.5 text-[#A1A9B7] list-disc list-inside">
                      {result.pricingTips?.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[#F5F7FA] font-semibold mb-2">Valuation Disclaimers</div>
                    <ul className="space-y-1.5 text-[#8F98A8] list-disc list-inside">
                      {result.disclaimers?.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  setResult(null);
                  setImages([]);
                  setLastScan(null, null);
                  setSavedItemId(null);
                  setNotes('');
                  setPurchasePrice('');
                }}
                className="inline-flex items-center gap-2 text-[13px] text-[#8F98A8] hover:text-[#F5F7FA] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Start a fresh scan
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
