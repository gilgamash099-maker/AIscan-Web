import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '20mb' }));

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function stripDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64 = match[2].replace(/\s+/g, '');
  if (base64.length < 32 || base64.length > 10_000_000) return null;
  return { mimeType, base64 };
}

function safeJsonParse<T>(raw: string | undefined, fallbackError: string): T {
  if (!raw) throw new Error(fallbackError);
  const trimmed = raw.trim();
  const cleaned = trimmed.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

const scanSchema = z.object({
  images: z.array(z.string().min(40)).min(1).max(6),
  scanMode: z
    .enum(['universal', 'sports_card', 'tcg', 'sneakers', 'electronics', 'vintage'])
    .optional()
    .default('universal'),
  notes: z.string().max(1000).optional().default(''),
  purchasePrice: z.number().min(0).max(10000000).optional(),
});

const listingSchema = z.object({
  item: z.object({
    name: z.string().min(1).max(200),
    brand: z.string().max(120).optional(),
    category: z.string().max(80).optional(),
    condition: z.string().max(80).optional(),
    description: z.string().max(2000).optional(),
    estimatedLow: z.number().min(0).optional(),
    estimatedAvg: z.number().min(0).optional(),
    estimatedHigh: z.number().min(0).optional(),
    serialNumber: z.string().max(120).optional(),
    modelNumber: z.string().max(120).optional(),
    releaseYear: z.string().max(40).optional(),
    edition: z.string().max(100).optional(),
    rarity: z.string().max(100).optional(),
    playerOrCharacter: z.string().max(120).optional(),
    teamOrSet: z.string().max(120).optional(),
    cardNumber: z.string().max(40).optional(),
    gradeLabel: z.string().max(80).optional(),
  }),
  marketplace: z.enum([
    'eBay',
    'Facebook Marketplace',
    'Mercari',
    'Poshmark',
    'Whatnot',
    'Depop',
  ]),
  action: z.enum(['generate', 'rewrite', 'short', 'detailed']).optional().default('generate'),
  currentDescription: z.string().max(5000).optional(),
});

const assistantSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1).max(2500),
      })
    )
    .min(1)
    .max(20),
  selectedItem: z
    .object({
      name: z.string().max(200),
      category: z.string().max(80).optional(),
      condition: z.string().max(80).optional(),
      purchasePrice: z.number().optional(),
      estimatedLow: z.number().optional(),
      estimatedAvg: z.number().optional(),
      estimatedHigh: z.number().optional(),
      confidence: z.string().optional(),
      demand: z.string().optional(),
      isGraded: z.boolean().optional(),
      gradeLabel: z.string().optional(),
      rarity: z.string().optional(),
    })
    .optional(),
  inventorySummary: z
    .array(
      z.object({
        name: z.string().max(160),
        category: z.string().max(60),
        status: z.string().max(30),
        purchasePrice: z.number(),
        estimatedAvg: z.number(),
      })
    )
    .max(30)
    .optional(),
});

// Integration status route (no secret values leaked)
app.get('/api/integrations/status', (_req, res) => {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
      process.env.GEMINI_API_KEY.trim().length >= 10
  );
  const hasEbay = Boolean(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET);
  const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PRO_MONTHLY);

  res.json({
    gemini: {
      configured: hasGemini,
      label: hasGemini ? 'Connected' : 'API key required',
      note: hasGemini
        ? 'Server-side multimodal scanning, condition analysis, listing generation, and research assistant are active.'
        : 'Add GEMINI_API_KEY in Settings > Secrets to enable live AI analysis.',
    },
    ebay: {
      configured: hasEbay,
      label: hasEbay ? 'Credentials detected' : 'Not configured',
      note: hasEbay
        ? 'eBay credentials are set. Marketplace Insight API approval is required for live completed sales endpoints.'
        : 'Verified sold/completed listings require official eBay API credentials. Valuations clearly fall back to labeled AI estimates.',
      requiredEnv: ['EBAY_CLIENT_ID', 'EBAY_CLIENT_SECRET', 'EBAY_ENV'],
    },
    stripe: {
      configured: hasStripe,
      label: hasStripe ? 'Credentials detected' : 'Not configured',
      note: hasStripe
        ? 'Stripe billing keys are configured on the server.'
        : 'Subscription billing is prepared for Stripe integration. No live charges or simulated payments are performed.',
      requiredEnv: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'STRIPE_PRICE_PRO_MONTHLY', 'STRIPE_PRICE_PREMIUM_MONTHLY'],
    },
    firebase: {
      configured: true,
      projectId: 'quick-catwalk-wds98',
    },
  });
});

// Multimodal AI Item Scanner
app.post('/api/ai/scan', async (req, res) => {
  try {
    const parsed = scanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid scan request. Provide 1 to 6 valid images.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const imageBlocks: Array<{ type: 'image'; mime_type: string; data: string }> = [];
    for (const img of parsed.data.images) {
      const decoded = stripDataUrl(img);
      if (!decoded) {
        res.status(400).json({ error: 'One or more uploaded images are not valid JPEG, PNG, or WebP files.' });
        return;
      }
      imageBlocks.push({
        type: 'image',
        mime_type: decoded.mimeType,
        data: decoded.base64,
      });
    }

    const scanModeInstructions: Record<string, string> = {
      universal: 'Identify any consumer item, collectible, antique, clothing, toy, tool, accessory, or electronics.',
      sports_card:
        'Focus closely on sports trading card attributes (player, team, sport, manufacturer, year, set, card number, rookie status, autograph, jersey/memorabilia patch, parallel, refractor, numbered print run). Also assess centering, corners, edges, surface, and provide an unofficial PSA-style grade range estimate.',
      tcg: 'Focus closely on Pokémon or other TCG card attributes (character/Pokémon, game, set, card number, rarity symbol, holographic/foil status, edition, special variation). Also assess centering, corners, edges, surface, and provide an unofficial PSA-style grade range estimate.',
      sneakers: 'Focus on footwear/apparel brand, silhouette, colorway, size tags, SKU/model code, wear on soles/midsoles/creasing, box/completeness.',
      electronics: 'Focus on brand, model number, serial label, generation, visible ports/accessories, cosmetic wear, and note that internal functionality cannot be verified from photos alone.',
      vintage: 'Focus on vintage toys, Hot Wheels, antiques, watches, memorabilia, manufacturer markings, copyright dates, blister card/box condition, patina, and missing parts.',
    };

    const userPrompt = [
      `Analyze the provided ${imageBlocks.length} item photo(s) for resale appraisal.`,
      `Scan focus: ${scanModeInstructions[parsed.data.scanMode]}`,
      parsed.data.notes ? `User notes: ${parsed.data.notes}` : '',
      parsed.data.purchasePrice !== undefined
        ? `User's potential/actual purchase price: $${parsed.data.purchasePrice}`
        : '',
      `Critical honesty rules:`,
      `- Do NOT invent serial numbers, dates, print runs, autographs, or sold listings that cannot be visually verified. Mark uncertain text fields as "Unknown".`,
      `- Set verifiedSalesAvailable to false and sourceLabel to "AI Resale Estimate (no live sold feed)".`,
      `- Give realistic USD lowValue, averageValue, and highValue resale estimates based on general market knowledge, clearly labeled as estimates.`,
      `- If the item is a sports card or TCG card, fill out cardMetrics (including unofficialGradeRange clearly phrased like "Unofficial AI est.: 7–8") and the appropriate specialized details object.`,
      `- Include concise disclaimers clarifying that condition grades and valuations are unofficial AI estimates and should be verified against recent sold transactions.`,
    ]
      .filter(Boolean)
      .join('\n');

    const jsonSchema = {
      type: 'object',
      properties: {
        identification: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            brand: { type: 'string' },
            manufacturer: { type: 'string' },
            model: { type: 'string' },
            category: { type: 'string' },
            releaseYear: { type: 'string' },
            edition: { type: 'string' },
            serialNumber: { type: 'string' },
            modelNumber: { type: 'string' },
            rarity: { type: 'string' },
            variations: { type: 'string' },
            collectibleStatus: { type: 'string' },
            identifyingFeatures: { type: 'array', items: { type: 'string' } },
            confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
            summary: { type: 'string' },
          },
          required: [
            'name',
            'brand',
            'manufacturer',
            'model',
            'category',
            'releaseYear',
            'edition',
            'serialNumber',
            'modelNumber',
            'rarity',
            'variations',
            'collectibleStatus',
            'identifyingFeatures',
            'confidence',
            'summary',
          ],
        },
        sportsCardDetails: {
          type: 'object',
          properties: {
            player: { type: 'string' },
            team: { type: 'string' },
            sport: { type: 'string' },
            manufacturer: { type: 'string' },
            year: { type: 'string' },
            setName: { type: 'string' },
            cardNumber: { type: 'string' },
            rookieCard: { type: 'boolean' },
            autograph: { type: 'boolean' },
            memorabiliaPatch: { type: 'boolean' },
            parallel: { type: 'string' },
            refractorOrHolo: { type: 'string' },
            limitedEdition: { type: 'string' },
            numberedTo: { type: 'string' },
          },
        },
        tcgDetails: {
          type: 'object',
          properties: {
            characterOrPokemon: { type: 'string' },
            game: { type: 'string' },
            setName: { type: 'string' },
            cardNumber: { type: 'string' },
            rarity: { type: 'string' },
            holographicStatus: { type: 'string' },
            edition: { type: 'string' },
            specialVariations: { type: 'string' },
          },
        },
        conditionAnalysis: {
          type: 'object',
          properties: {
            overallRating: { type: 'string' },
            summary: { type: 'string' },
            defectsFound: { type: 'array', items: { type: 'string' } },
            completeness: { type: 'string' },
            packagingCondition: { type: 'string' },
            cardMetrics: {
              type: 'object',
              properties: {
                centering: { type: 'string' },
                corners: { type: 'string' },
                edges: { type: 'string' },
                surface: { type: 'string' },
                unofficialGradeRange: { type: 'string' },
              },
            },
          },
          required: ['overallRating', 'summary', 'defectsFound', 'completeness', 'packagingCondition'],
        },
        valuation: {
          type: 'object',
          properties: {
            lowValue: { type: 'number' },
            averageValue: { type: 'number' },
            highValue: { type: 'number' },
            confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
            demand: { type: 'string', enum: ['high', 'medium', 'low'] },
            estimatedFeesPct: { type: 'number' },
            estimatedShippingCost: { type: 'number' },
            sourceLabel: { type: 'string' },
            verifiedSalesAvailable: { type: 'boolean' },
            marketNotes: { type: 'string' },
            comparableHints: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'lowValue',
            'averageValue',
            'highValue',
            'confidence',
            'demand',
            'estimatedFeesPct',
            'estimatedShippingCost',
            'sourceLabel',
            'verifiedSalesAvailable',
            'marketNotes',
            'comparableHints',
          ],
        },
        pricingTips: { type: 'array', items: { type: 'string' } },
        disclaimers: { type: 'array', items: { type: 'string' } },
      },
      required: ['identification', 'conditionAnalysis', 'valuation', 'pricingTips', 'disclaimers'],
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are Scan2Sell AI, an expert resale appraiser for sports cards, TCG cards, sneakers, vintage toys, electronics, watches, antiques, and thrift finds. Be strictly honest about visual uncertainty: never fabricate serial numbers, sales dates, URLs, or verified sold transactions. Use "Unknown" for anything unreadable. Return valid JSON matching the requested schema.',
      input: [
        ...imageBlocks,
        { type: 'text', text: userPrompt },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: jsonSchema,
      },
      store: false,
    });

    const data = safeJsonParse<Record<string, any>>(
      interaction.output_text,
      'Gemini returned an empty response while analyzing the image.'
    );

    // Enforce honest valuation provenance flags server-side
    const nowIso = new Date().toISOString();
    if (data.valuation) {
      data.valuation.verifiedSalesAvailable = false;
      data.valuation.sourceLabel = 'AI Estimate — verified sold listings unavailable';
      data.valuation.researchedAt = nowIso;
      data.valuation.lowValue = Math.max(0, Number(data.valuation.lowValue) || 0);
      data.valuation.averageValue = Math.max(0, Number(data.valuation.averageValue) || 0);
      data.valuation.highValue = Math.max(
        data.valuation.averageValue,
        Number(data.valuation.highValue) || 0
      );
      data.valuation.estimatedFeesPct = Math.max(0, Number(data.valuation.estimatedFeesPct) || 13.25);
      data.valuation.estimatedShippingCost = Math.max(0, Number(data.valuation.estimatedShippingCost) || 6);
    }

    res.json({ result: data });
  } catch (err: any) {
    console.error('AI scan error:', err?.message || err);
    const status = err?.status === 429 ? 429 : err?.status === 403 ? 403 : 500;
    res.status(status).json({
      error:
        status === 429
          ? 'Gemini rate limit or quota exceeded. Please try again shortly.'
          : status === 403
          ? 'Gemini API key permission denied. Check Settings > Secrets.'
          : err?.message || 'Failed to analyze item image.',
    });
  }
});

// AI Marketplace Listing Generator
app.post('/api/ai/listing', async (req, res) => {
  try {
    const parsed = listingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid listing request.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { item, marketplace, action, currentDescription } = parsed.data;
    const actionInstructions: Record<string, string> = {
      generate: 'Create a complete, ready-to-paste marketplace listing optimized for search and buyer trust.',
      rewrite: 'Rewrite the current description with stronger clarity, formatting, and resale appeal while keeping all facts accurate.',
      short: 'Write a concise, punchy, mobile-friendly short listing description (under 90 words).',
      detailed: 'Write a thorough, collector-grade detailed description including condition notes, specifications, packaging/shipping details, and clear disclaimers.',
    };

    const prompt = [
      `Target Marketplace: ${marketplace}`,
      `Task: ${actionInstructions[action]}`,
      `Item Data: ${JSON.stringify(item)}`,
      currentDescription ? `Previous Description:\n${currentDescription}` : '',
      `Format rules for ${marketplace}:`,
      marketplace === 'eBay'
        ? '- Keep title under 80 characters, keyword-rich, no hype punctuation.'
        : marketplace === 'Facebook Marketplace'
        ? '- Friendly, local-pickup/shipping clear tone, simple title.'
        : marketplace === 'Poshmark'
        ? '- Clean fashion/accessory details, measurements/condition notes, helpful style keywords.'
        : marketplace === 'Depop'
        ? '- Concise aesthetic copy, condition transparency, vintage/y2k styling only if genuinely relevant.'
        : marketplace === 'Whatnot'
        ? '- Fast-scan live auction callouts highlighting key traits and condition.'
        : '- Clean, straightforward Mercari copy optimized for mobile shoppers.',
      '- Never invent flaws or features not provided. Never state that the listing is already published.',
    ]
      .filter(Boolean)
      .join('\n');

    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        specs: { type: 'array', items: { type: 'string' } },
        conditionNote: { type: 'string' },
        keywords: { type: 'array', items: { type: 'string' } },
        suggestedPrice: { type: 'number' },
        minOfferPrice: { type: 'number' },
        shippingRecommendation: { type: 'string' },
        categoryPath: { type: 'string' },
      },
      required: [
        'title',
        'description',
        'specs',
        'conditionNote',
        'keywords',
        'suggestedPrice',
        'minOfferPrice',
        'shippingRecommendation',
        'categoryPath',
      ],
    };

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a top resale copywriter and SEO specialist. Return accurate, ready-to-paste marketplace listing JSON without fabricating specs, authentication claims, or sold prices.',
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    });

    const listing = safeJsonParse<Record<string, any>>(
      interaction.output_text,
      'Gemini returned an empty listing response.'
    );

    res.json({ listing });
  } catch (err: any) {
    console.error('AI listing error:', err?.message || err);
    res.status(500).json({ error: err?.message || 'Failed to generate marketplace listing.' });
  }
});

// AI Research Assistant
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const parsed = assistantSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid assistant message payload.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const contextLines: string[] = [];
    if (parsed.data.selectedItem) {
      contextLines.push(`Currently Focused Item: ${JSON.stringify(parsed.data.selectedItem)}`);
    }
    if (parsed.data.inventorySummary && parsed.data.inventorySummary.length > 0) {
      contextLines.push(
        `User Inventory Snapshot (${parsed.data.inventorySummary.length} items): ${JSON.stringify(parsed.data.inventorySummary)}`
      );
    }

    const conversationText = parsed.data.messages
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n\n');

    const prompt = [
      contextLines.length ? `Context:\n${contextLines.join('\n')}` : '',
      `Conversation:\n${conversationText}`,
      'Respond clearly as Scan2Sell AI Research Assistant. Provide practical, honest resale guidance. Never fabricate live sold prices or URLs—clearly state when numbers are estimates or require checking sold listings.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are Scan2Sell AI Research Assistant, helping resellers, collectors, and thrift shoppers decide what to buy, whether to grade trading cards, how to price items, and which inventory to prioritize. Keep answers structured, concise, practical, and completely honest about estimate uncertainty.',
      input: prompt,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(500).json({ error: 'Empty response from AI assistant.' });
      return;
    }

    res.json({ reply });
  } catch (err: any) {
    console.error('AI assistant error:', err?.message || err);
    res.status(500).json({ error: err?.message || 'Failed to get response from AI assistant.' });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Scan2Sell AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
