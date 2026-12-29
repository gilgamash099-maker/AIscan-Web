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

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
    c === 'high' ? 'text-[#16A34A]' : c === 'medium' ? 'text-amber-600' : 'text-red-600';

  return (
    <div className="space-y-5">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.03em] text-[#111827]">
            Universal AI Item Scanner
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-1 max-w-2xl">
            Snap or upload up to 6 photos (front, back, labels, serial numbers, corners). Gemini identifies the item, evaluates condition, and estimates resale value honestly.
          </p>
        </div>

        {integrations && !integrations.gemini.configured && (
          <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
            GEMINI_API_KEY is not configured. Check Settings &gt; Secrets to enable live scans.
          </div>
        )}
      </section>

      {/* Segmented Scan Mode Tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E5E7EB] rounded-lg w-fit max-w-full">
        {SCAN_MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setScanMode(m.id)}
            className={`px-3 py-1.5 rounded-[5px] text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scanMode === m.id
                ? 'bg-[#111827] text-white'
                : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Main Split: Capture / Upload + Results */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Capture & Photo Slots */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
            {cameraOpen ? (
              <div className="relative rounded-lg overflow-hidden bg-[#111827] aspect-[4/3] mb-4">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-6 border border-white/25 rounded-md">
                  <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-2 border-l-2 scanner-viewfinder-corner rounded-tl" />
                  <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-2 border-r-2 scanner-viewfinder-corner rounded-tr" />
                  <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-2 border-l-2 scanner-viewfinder-corner rounded-bl" />
                  <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-2 border-r-2 scanner-viewfinder-corner rounded-br" />
                </div>
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                  <button
                    onClick={stopCamera}
                    className="px-3.5 py-2 rounded-md bg-black/70 text-white text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={capturePhoto}
                    className="px-5 py-2 rounded-md bg-[#16A34A] text-white text-sm font-semibold cursor-pointer"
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
                    className="p-2 rounded-md bg-black/70 text-white cursor-pointer"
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
                className={`relative rounded-lg border border-dashed p-6 text-center transition-colors mb-4 ${
                  dragActive
                    ? 'border-[#16A34A] bg-[#DCFCE7]/30'
                    : 'border-[#D1D5DB] bg-[#F8F9FA]'
                }`}
              >
                {analyzing && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
                    <div className="w-full h-0.5 bg-[#16A34A] shadow-[0_0_12px_#16A34A] animate-scan-sweep" />
                  </div>
                )}
                <div className="w-11 h-11 rounded-lg bg-white border border-[#E5E7EB] text-[#111827] flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-[14px] font-semibold text-[#111827] mb-1">
                  Open camera or drop item photos
                </div>
                <p className="text-[12px] text-[#6B7280] mb-4">
                  JPEG, PNG, or WebP · up to 6 angles (front, back, labels, corners)
                </p>
                <div className="flex flex-col sm:flex-row gap-2 justify-center">
                  <button
                    onClick={() => startCamera()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
                  >
                    <Camera className="w-4 h-4" />
                    Open Camera
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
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
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-[12.5px] text-amber-800 mb-4">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
            )}

            {images.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center justify-between text-[12px] text-[#6B7280] mb-2">
                  <span className="font-mono">{images.length} / 6 photos attached</span>
                  <button
                    onClick={() => {
                      setImages([]);
                      setResult(null);
                      setLastScan(null, null);
                      setSavedItemId(null);
                    }}
                    className="text-red-600 hover:text-red-700 cursor-pointer font-medium"
                  >
                    Clear all
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {images.map((src, idx) => (
                    <div key={idx} className="relative aspect-square rounded-md overflow-hidden border border-[#E5E7EB] bg-[#F3F4F6]">
                      <img src={src} alt={`Scan angle ${idx + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1 text-[10px] text-white truncate">
                        {SLOT_LABELS[idx] || `Photo ${idx + 1}`}
                      </div>
                      <button
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-white/90 text-[#111827] border border-[#E5E7EB] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3 pt-3 border-t border-[#F0F2F5]">
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">
                  Ask / Purchase Price (optional USD)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="e.g., 15.00"
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[#111827] text-sm font-mono tabular-nums focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#374151] mb-1">
                  Extra notes (visible flaws, size, box included, etc.)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional details to sharpen the AI appraisal..."
                  className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-[#111827] text-sm focus:outline-none focus:border-[#111827] resize-none"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-[12.5px] text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              onClick={runScan}
              disabled={analyzing || images.length === 0}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-[6px] bg-[#111827] text-white font-medium text-[13.5px] hover:bg-[#1F2937] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing with Gemini...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#22C55E]" />
                  Analyze Item ({images.length} photo{images.length === 1 ? '' : 's'})
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right: Structured Results */}
        <div className="xl:col-span-7 space-y-4">
          {!result && !analyzing && (
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-8 sm:p-10 text-center">
              <div className="w-12 h-12 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center mx-auto mb-4">
                <Camera className="w-5 h-5 text-[#111827]" />
              </div>
              <h2 className="font-display text-lg font-semibold text-[#111827] mb-1.5">
                Ready to appraise any item
              </h2>
              <p className="text-[13px] text-[#6B7280] max-w-md mx-auto mb-6">
                Capture or upload a clear photo on the left. Scan2Sell AI returns structured identification, condition analysis, resale value ranges, and instant Buy or Pass routing.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto text-[12px]">
                <div className="p-3.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                  <div className="text-[#111827] font-semibold mb-1">1. Shoot clearly</div>
                  <div className="text-[#6B7280]">Include back sides, brand tags, serial labels, and corners.</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                  <div className="text-[#111827] font-semibold mb-1">2. Review & edit</div>
                  <div className="text-[#6B7280]">Manually correct any uncertain or unreadable details.</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                  <div className="text-[#111827] font-semibold mb-1">3. Act fast</div>
                  <div className="text-[#6B7280]">Run Buy or Pass, save to inventory, or generate a listing.</div>
                </div>
              </div>
            </div>
          )}

          {analyzing && (
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center">
              <Loader2 className="w-7 h-7 text-[#16A34A] animate-spin mx-auto mb-3" />
              <div className="font-display text-base font-semibold text-[#111827] mb-1">
                Inspecting item photos...
              </div>
              <p className="text-[13px] text-[#6B7280]">
                Extracting identifying marks, checking visible condition defects, and building an honest valuation estimate.
              </p>
            </div>
          )}

          {result && !analyzing && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSaveToInventory}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#111827] text-white font-medium text-[12.5px] hover:bg-[#1F2937] cursor-pointer whitespace-nowrap"
                >
                  {savedItemId ? <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                  {savedItemId ? 'Saved to Inventory' : 'Save to Inventory'}
                </button>
                <button
                  onClick={handleBuyOrPass}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] font-medium text-[12.5px] cursor-pointer whitespace-nowrap"
                >
                  <Scale className="w-3.5 h-3.5 text-[#16A34A]" />
                  Buy or Pass Check
                </button>
                <button
                  onClick={async () => {
                    const id = savedItemId || (await handleSaveToInventory());
                    if (id) openListingForItem(id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] font-medium text-[12.5px] cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-[#16A34A]" />
                  Generate Listing
                </button>
                <button
                  onClick={async () => {
                    const id = savedItemId || (await handleSaveToInventory());
                    if (id) openAssistantForItem(id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-white hover:bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] font-medium text-[12.5px] cursor-pointer whitespace-nowrap"
                >
                  <Bot className="w-3.5 h-3.5 text-[#16A34A]" />
                  Ask AI Assistant
                </button>
              </div>

              {/* Valuation Estimate Banner */}
              <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-[#F0F2F5]">
                  <div>
                    <h2 className="font-display text-[15px] font-semibold text-[#111827]">
                      Estimated Resale Value
                    </h2>
                    <div className="text-[11.5px] text-[#6B7280] mt-0.5">
                      {result.valuation.sourceLabel} · {new Date(result.valuation.researchedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right text-[12px]">
                    <span className={`font-semibold capitalize ${confidenceColor(result.valuation.confidence)}`}>
                      {result.valuation.confidence} confidence
                    </span>
                    <span className="text-[#9CA3AF] mx-1.5">·</span>
                    <span className="text-[#6B7280] capitalize">{result.valuation.demand} demand</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                    <div className="font-mono text-[10px] uppercase text-[#6B7280] mb-1">Low Est.</div>
                    <div className="font-mono text-lg sm:text-xl font-semibold text-[#111827] tabular-nums">
                      {formatCurrency(result.valuation.lowValue)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#DCFCE7]/50 border border-[#16A34A]/30">
                    <div className="font-mono text-[10px] uppercase text-[#15803D] mb-1">Average Est.</div>
                    <div className="font-mono text-lg sm:text-xl font-bold text-[#16A34A] tabular-nums">
                      {formatCurrency(result.valuation.averageValue)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB]">
                    <div className="font-mono text-[10px] uppercase text-[#6B7280] mb-1">High Est.</div>
                    <div className="font-mono text-lg sm:text-xl font-semibold text-[#111827] tabular-nums">
                      {formatCurrency(result.valuation.highValue)}
                    </div>
                  </div>
                </div>

                <p className="text-[13px] text-[#374151] leading-relaxed mb-3">
                  {result.valuation.marketNotes}
                </p>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11.5px] text-[#6B7280] font-mono tabular-nums pt-3 border-t border-[#F0F2F5]">
                  <span>Est. Fees: ~{result.valuation.estimatedFeesPct}%</span>
                  <span>Est. Shipping: {formatCurrency(result.valuation.estimatedShippingCost)}</span>
                  <span>Verified Live Comps: Unavailable</span>
                </div>
              </div>

              {/* Editable Identification Details */}
              <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-[#F0F2F5]">
                  <h2 className="font-display text-[15px] font-semibold text-[#111827]">
                    Identification Details
                  </h2>
                  <span className="text-[11.5px] text-[#6B7280]">Editable — verify uncertain fields</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[#6B7280] mb-1">Item Name</label>
                    <input
                      value={result.identification.name}
                      onChange={(e) => updateIdField('name', e.target.value)}
                      className="w-full px-3 py-2 rounded-[6px] bg-white border border-[#E5E7EB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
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
                      <label className="block text-[11px] font-medium text-[#6B7280] mb-1">{label}</label>
                      <input
                        value={String(result.identification[field] ?? '')}
                        onChange={(e) => updateIdField(field, e.target.value)}
                        className="w-full px-3 py-1.5 rounded-[6px] bg-white border border-[#E5E7EB] text-[13px] text-[#111827] focus:outline-none focus:border-[#111827]"
                      />
                    </div>
                  ))}
                </div>

                {result.identification.identifyingFeatures?.length > 0 && (
                  <div className="pt-3 border-t border-[#F0F2F5]">
                    <div className="text-[12px] font-medium text-[#374151] mb-1.5">Observed identifying features</div>
                    <ul className="list-disc list-inside space-y-1 text-[12.5px] text-[#6B7280]">
                      {result.identification.identifyingFeatures.map((feat, idx) => (
                        <li key={idx}>{feat}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {result.sportsCardDetails && (result.sportsCardDetails.player || result.sportsCardDetails.sport) && (
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                  <h2 className="font-display text-[15px] font-semibold text-[#111827] mb-3.5">
                    Sports Card Breakdown
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[12.5px]">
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
                      <div key={k} className="p-2.5 rounded-md bg-[#F8F9FA] border border-[#E5E7EB]">
                        <div className="font-mono text-[10px] uppercase text-[#6B7280]">{k}</div>
                        <div className="text-[#111827] font-medium truncate mt-0.5">{v || 'Unknown'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.tcgDetails && (result.tcgDetails.characterOrPokemon || result.tcgDetails.game) && (
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                  <h2 className="font-display text-[15px] font-semibold text-[#111827] mb-3.5">
                    Trading Card Game Details
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[12.5px]">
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
                      <div key={k} className="p-2.5 rounded-md bg-[#F8F9FA] border border-[#E5E7EB]">
                        <div className="font-mono text-[10px] uppercase text-[#6B7280]">{k}</div>
                        <div className="text-[#111827] font-medium truncate mt-0.5">{v || 'Unknown'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Condition Analysis */}
              <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5 pb-2.5 border-b border-[#F0F2F5]">
                  <h2 className="font-display text-[15px] font-semibold text-[#111827]">
                    AI Condition Analyzer
                  </h2>
                  <select
                    value={manualCondition}
                    onChange={(e) => setManualCondition(e.target.value)}
                    aria-label="Manual condition override"
                    className="px-3 py-1.5 rounded-[6px] bg-white border border-[#E5E7EB] text-[12.5px] text-[#111827]"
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

                <p className="text-[13px] text-[#374151] leading-relaxed mb-4">
                  {result.conditionAnalysis.summary}
                </p>

                {result.conditionAnalysis.cardMetrics && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
                    {[
                      ['Centering', result.conditionAnalysis.cardMetrics.centering],
                      ['Corners', result.conditionAnalysis.cardMetrics.corners],
                      ['Edges', result.conditionAnalysis.cardMetrics.edges],
                      ['Surface', result.conditionAnalysis.cardMetrics.surface],
                      ['Grade Range', result.conditionAnalysis.cardMetrics.unofficialGradeRange],
                    ].map(([k, v]) => (
                      <div key={k} className="p-2.5 rounded-md bg-[#F8F9FA] border border-[#E5E7EB]">
                        <div className="font-mono text-[10px] uppercase text-[#6B7280]">{k}</div>
                        <div className="text-[12px] font-medium text-[#111827] mt-0.5">{v || 'Check photo'}</div>
                      </div>
                    ))}
                  </div>
                )}

                {result.conditionAnalysis.defectsFound?.length > 0 && (
                  <div className="text-[12.5px] text-[#6B7280] mb-3">
                    <span className="text-[#111827] font-medium">Visible wear / defects: </span>
                    {result.conditionAnalysis.defectsFound.join(', ')}
                  </div>
                )}

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11.5px] text-[#6B7280] pt-3 border-t border-[#F0F2F5]">
                  <span>Completeness: {result.conditionAnalysis.completeness}</span>
                  <span>Packaging: {result.conditionAnalysis.packagingCondition}</span>
                </div>
              </div>

              {(result.pricingTips?.length > 0 || result.disclaimers?.length > 0) && (
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12.5px]">
                  <div>
                    <div className="text-[#111827] font-semibold mb-2">Selling & Pricing Tips</div>
                    <ul className="space-y-1 text-[#6B7280] list-disc list-inside">
                      {result.pricingTips?.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[#111827] font-semibold mb-2">Valuation Disclaimers</div>
                    <ul className="space-y-1 text-[#6B7280] list-disc list-inside">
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
                className="inline-flex items-center gap-1.5 text-[12.5px] text-[#6B7280] hover:text-[#111827] cursor-pointer"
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
