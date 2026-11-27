import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
// 誠實標示來源：原型展示用的公開資料讀取，不偽裝成一般瀏覽器；正式上線改走超商授權 API／資料合作
const USER_AGENT = 'RedDragonfly-Prototype/1.0 (universal-design competition demo; non-commercial)';

export interface LiveProductRecord {
  id: string;
  chain: '7-ELEVEN' | 'FamilyMart';
  name: string;
  shortLabel: string;
  category: string;
  role: 'protein' | 'warm_drink_soup' | 'fiber_carb';
  price: number;
  discountPrice: number;
  kcal: number;
  proteinG: number;
  sodiumMg: number;
  sugarG: number;
  aromaScore: number;
  shelfZone: string;
  flavorNote: string;
  officialImageUrl: string | null;
  officialSourceUrl: string;
  qty?: number;
  isSeafood: boolean;
  isMeat: boolean;
  isDairy: boolean;
  isSpicyOrHeavy: boolean;
  isHardTexture: boolean;
  isLive: true;
}

export interface LiveFamilyStoreRecord {
  oldPKey: string;
  name: string;
  address: string;
  tel: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  updateDate: string;
  products: LiveProductRecord[];
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]*>/g, '')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : '';
}

function parseLeadingNumber(text: string): number | null {
  if (!text) return null;
  const cleaned = text.replace(/100g\s*\//i, '').trim();
  const m = cleaned.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

function safe711ImageUrl(rawPath: string): string | null {
  const clean = rawPath.trim().replace(/^\/+/, '');
  if (!clean) return null;
  if (!/^[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|gif)$/i.test(clean) || clean.includes('..')) {
    return null;
  }
  return `https://www.7-11.com.tw/freshfoods/${clean}`;
}

/**
 * Classifies real Taiwanese convenience store item names into senior-friendly
 * nutrition estimates & dietary flags so user's background DietaryProfile filters accurately.
 */
function classifyLiveProduct(
  name: string,
  categoryHint: string,
  rawPrice: number | null,
  rawKcal: number | null,
  rawSodium: number | null
): Omit<LiveProductRecord, 'id' | 'chain' | 'name' | 'shortLabel' | 'officialImageUrl' | 'officialSourceUrl' | 'qty' | 'isLive'> {
  const n = name;
  const isSeafood = /鮭魚|鮪魚|蝦|蟹|干貝|海鮮|魚|鯖|吻仔|花枝|蛤|海陸|明太子/.test(n);
  const isMeat = /雞|豬|牛|肉|鴨|培根|火腿|香腸|熱狗|里肌|腿|翅|排骨|叉燒/.test(n);
  const isDairy = /奶|起司|乳酪|優格|拿鐵|奶油|白醬|歐姆|蛋奶/.test(n) && !/豆奶|燕麥奶/.test(n);
  const isSpicyOrHeavy = /辣|麻|椒麻|泡菜|咖哩|燒肉|炸|鹹酥|鹽酥|香腸|熱狗|焗飯|培根|紅燒|肉燥/.test(n);
  const isHardTexture = /堅果|核桃|油條|酥|脆骨|硬/.test(n);

  const isSoupOrWarm = /湯|粥|豆漿|豆奶|茶|飲|關東煮|竹筍|蘿蔔/.test(n) || categoryHint === '熱食關東煮';
  const isProteinRich = /雞胸|雞肉|蛋白|豆腐|蛋|鮭魚|鮪魚|魚|肉|豆漿|豆奶/.test(n);
  const isFruitOrVeg = /蔬|菜|筍|沙拉|地瓜|番薯|梨|葡萄|櫻桃|蘋果|香蕉|水果|菇|毛豆|黃瓜/.test(n);

  let role: 'protein' | 'warm_drink_soup' | 'fiber_carb' = 'fiber_carb';
  if (isSoupOrWarm && !/飯糰|便當|麵/.test(n)) {
    role = 'warm_drink_soup';
  } else if (isProteinRich) {
    role = 'protein';
  }

  const price = rawPrice && rawPrice > 0 ? Math.round(rawPrice) : isProteinRich ? 59 : isSoupOrWarm ? 45 : 49;
  const discountPrice = Math.max(15, Math.round(price * 0.7));

  const kcal =
    rawKcal && rawKcal > 0
      ? Math.round(rawKcal)
      : /竹筍/.test(n)
      ? 15
      : /雞胸/.test(n)
      ? 110
      : /沙拉|蔬|果|梨|黃瓜/.test(n)
      ? 95
      : /粥|湯/.test(n)
      ? 185
      : /飯糰|壽司/.test(n)
      ? 230
      : 360;

  let proteinG = 8;
  if (/雞胸|蛋白/.test(n)) proteinG = 21;
  else if (/豆腐|豆漿|豆奶/.test(n)) proteinG = 12;
  else if (/鮭魚|魚|蛋|雞|鮪魚/.test(n)) proteinG = 15;
  else if (/飯糰|壽司|粥/.test(n)) proteinG = 7.5;
  else if (isFruitOrVeg) proteinG = 3.5;

  let sodiumMg = rawSodium && rawSodium > 0 ? Math.round(rawSodium) : 280;
  if (!rawSodium) {
    if (/竹筍|水果|梨|葡萄|櫻桃|蘋果|香蕉|地瓜|豆漿|豆奶/.test(n)) sodiumMg = 35;
    else if (/沙拉|鮮蔬|蔬食|小黃瓜|菇/.test(n)) sodiumMg = 165;
    else if (/雞胸|粥|飯糰|壽司/.test(n)) sodiumMg = 295;
    else if (isSpicyOrHeavy) sodiumMg = 720;
    else sodiumMg = 420;
  }

  let sugarG = 3.5;
  if (/梨|葡萄|櫻桃|蘋果|香蕉|奶酥|巧克力|黑巧|肉桂|焦糖|甜點/.test(n)) sugarG = 14;
  else if (/地瓜|番薯/.test(n)) sugarG = 6.8;
  else if (/無糖|雞胸|竹筍|豆腐|鮭魚|鮪魚|小黃瓜|蔬/.test(n)) sugarG = 1.5;

  const aromaScore = /香草|菇|薑|蔥|芝麻|昆布|麻油|炙燒|果|柑橘|干貝/.test(n) ? 5 : 4;

  const shelfZone =
    categoryHint === '熱食關東煮'
      ? '熱食關東煮／自助熟食區'
      : /水果|梨|葡萄|櫻桃/.test(n)
      ? '冷藏鮮果輕食櫃'
      : /飯糰|壽司/.test(n)
      ? '冷藏飯糰手卷專區'
      : /沙拉|蔬|雞胸/.test(n)
      ? '冷藏輕食／健康鮮食櫃'
      : '冷藏鮮食熱餐區（可請店員協助微波）';

  const flavorNote = isSpicyOrHeavy
    ? '風味較濃郁（系統會依您的個人低鈉／飲食設定自動篩檢）'
    : isFruitOrVeg
    ? '清爽高纖天然食材，長輩好入口無負擔'
    : /雞胸|豆腐|蛋|鮭魚/.test(n)
    ? '優質蛋白質來源，適合搭配溫熱湯飲維持肌力'
    : '超商官網即時上架品項，已換算樂齡營養參考值';

  return {
    category: categoryHint,
    role,
    price,
    discountPrice,
    kcal,
    proteinG,
    sodiumMg,
    sugarG,
    aromaScore,
    shelfZone,
    flavorNote,
    isSeafood,
    isMeat,
    isDairy,
    isSpicyOrHeavy,
    isHardTexture,
  };
}

// Simple in-memory caches to keep upstream requests fast and respectful
let cache711: { ts: number; items: LiveProductRecord[]; updatedAt: string } | null = null;
const cacheFamily = new Map<
  string,
  { ts: number; stores: LiveFamilyStoreRecord[]; updatedAt: string }
>();

const SEVEN_CATEGORIES: { idx: number; label: string }[] = [
  { idx: 8, label: '熱食關東煮' },
  { idx: 4, label: '健康餐盒輕食' },
  { idx: 0, label: '星級鮮食粥品' },
  { idx: 1, label: '飯糰輕主食' },
  { idx: 2, label: '三明治與堡' },
  { idx: 3, label: '鮮果沙拉輕食' },
  { idx: 5, label: '風味暖心副餐' },
];

async function fetch711LiveCatalog(): Promise<{ items: LiveProductRecord[]; updatedAt: string }> {
  const now = Date.now();
  if (cache711 && now - cache711.ts < 5 * 60 * 1000) {
    return { items: cache711.items, updatedAt: cache711.updatedAt };
  }

  const results = await Promise.all(
    SEVEN_CATEGORIES.map(async ({ idx, label }) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const url = `https://www.7-11.com.tw/freshfoods/Read_Food_xml_hot.aspx?=${idx}`;
        const res = await fetch(url, {
          headers: { 'User-Agent': USER_AGENT, Accept: 'application/xml,text/xml,*/*' },
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) return [] as LiveProductRecord[];
        const xml = await res.text();
        const itemMatches = xml.match(/<Item\b[\s\S]*?<\/Item>/gi) || [];
        const parsed: LiveProductRecord[] = [];

        itemMatches.slice(0, 12).forEach((block, itemIdx) => {
          const name = extractTag(block, 'name');
          if (!name) return;
          const rawPrice = parseLeadingNumber(extractTag(block, 'price'));
          const rawKcal = parseLeadingNumber(extractTag(block, 'kcal'));
          const rawSodium = parseLeadingNumber(extractTag(block, 'sodium'));
          const content = extractTag(block, 'content');
          const imgPath = extractTag(block, 'image');
          const classified = classifyLiveProduct(name, label, rawPrice, rawKcal, rawSodium);

          parsed.push({
            id: `live-711-${idx}-${itemIdx}`,
            chain: '7-ELEVEN',
            name,
            shortLabel: name.length > 14 ? `${name.slice(0, 14)}…` : name,
            ...classified,
            flavorNote: content ? `${content}（7-ELEVEN 官網即時品項）` : classified.flavorNote,
            officialImageUrl: safe711ImageUrl(imgPath),
            officialSourceUrl: 'https://www.7-11.com.tw/freshfoods/hot.aspx',
            isLive: true,
          });
        });
        return parsed;
      } catch {
        clearTimeout(timer);
        return [] as LiveProductRecord[];
      }
    })
  );

  const flat = results.flat();
  const seen = new Set<string>();
  const unique = flat.filter((item) => {
    if (seen.has(item.name)) return false;
    seen.add(item.name);
    return true;
  });

  // Prioritize senior-friendly non-spicy items first while still retaining the full live list
  unique.sort((a, b) => Number(a.isSpicyOrHeavy) - Number(b.isSpicyOrHeavy) || a.sodiumMg - b.sodiumMg);

  const updatedAt = new Date().toISOString();
  if (unique.length > 0) {
    cache711 = { ts: now, items: unique, updatedAt };
  }
  return { items: unique, updatedAt };
}

interface RawFamilyStore {
  oldPKey?: string;
  name?: string;
  tel?: string;
  longitude?: number;
  latitude?: number;
  distance?: number;
  address?: string;
  updateDate?: string;
  info?: {
    name?: string;
    categories?: {
      name?: string;
      products?: {
        code?: string;
        name?: string;
        qty?: number;
      }[];
    }[];
  }[];
}

async function fetchFamilyMartLiveInventory(
  lat: number,
  lng: number
): Promise<{ stores: LiveFamilyStoreRecord[]; updatedAt: string }> {
  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  const now = Date.now();
  const cached = cacheFamily.get(cacheKey);
  if (cached && now - cached.ts < 2 * 60 * 1000) {
    return { stores: cached.stores, updatedAt: cached.updatedAt };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('https://stamp.family.com.tw/api/maps/MapProductInfo', {
      method: 'POST',
      headers: {
        'User-Agent': USER_AGENT,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ProjectCode: '202106302',
        latitude: lat,
        longitude: lng,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { stores: [], updatedAt: new Date().toISOString() };

    const json = (await res.json()) as { code?: number; data?: RawFamilyStore[] };
    const rawStores = Array.isArray(json.data) ? json.data : [];

    const stores: LiveFamilyStoreRecord[] = rawStores.slice(0, 12).map((st, sIdx) => {
      const products: LiveProductRecord[] = [];
      const seenCodes = new Set<string>();

      (st.info || []).forEach((grp) => {
        const groupName = String(grp.name || '鮮食').trim();
        (grp.categories || []).forEach((cat) => {
          (cat.products || []).forEach((prod, pIdx) => {
            const rawName = String(prod.name || '').trim();
            if (!rawName) return;
            const code = String(prod.code || `${sIdx}-${pIdx}`);
            if (seenCodes.has(code)) return;
            seenCodes.add(code);

            // Clean internal prefix like "二配" for senior readability
            const cleanName = rawName.replace(/^二配/, '').trim() || rawName;
            const classified = classifyLiveProduct(cleanName, groupName, null, null, null);

            products.push({
              id: `live-fm-${st.oldPKey || sIdx}-${code}`,
              chain: 'FamilyMart',
              name: cleanName,
              shortLabel: cleanName.length > 14 ? `${cleanName.slice(0, 14)}…` : cleanName,
              ...classified,
              officialImageUrl: null,
              officialSourceUrl: 'https://pasmap.family.com.tw/',
              qty: typeof prod.qty === 'number' ? prod.qty : 1,
              isLive: true,
            });
          });
        });
      });

      products.sort((a, b) => Number(a.isSpicyOrHeavy) - Number(b.isSpicyOrHeavy) || a.sodiumMg - b.sodiumMg);

      return {
        oldPKey: String(st.oldPKey || `fm-${sIdx}`),
        name: String(st.name || '全家便利商店').trim(),
        address: String(st.address || '附近門市').trim(),
        tel: String(st.tel || '').trim(),
        lat: typeof st.latitude === 'number' ? st.latitude : lat,
        lng: typeof st.longitude === 'number' ? st.longitude : lng,
        distanceMeters: typeof st.distance === 'number' ? Math.round(st.distance) : 150,
        updateDate: String(st.updateDate || new Date().toISOString()),
        products,
      };
    });

    const updatedAt = stores[0]?.updateDate || new Date().toISOString();
    if (stores.length > 0) {
      cacheFamily.set(cacheKey, { ts: now, stores, updatedAt });
    }
    return { stores, updatedAt };
  } catch {
    clearTimeout(timer);
    return { stores: [], updatedAt: new Date().toISOString() };
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Live 7-ELEVEN Official Freshfoods API Proxy
  app.get('/api/live/7eleven', async (_req, res) => {
    try {
      const data = await fetch711LiveCatalog();
      res.json({
        ok: true,
        sourceName: '7-ELEVEN 官網鮮食熱銷即時資料',
        sourceUrl: 'https://www.7-11.com.tw/freshfoods/hot.aspx',
        updatedAt: data.updatedAt,
        count: data.items.length,
        items: data.items,
      });
    } catch {
      res.status(502).json({ ok: false, items: [], message: '暫時無法連線至 7-ELEVEN 即時商品來源' });
    }
  });

  // Live FamilyMart Nearby Store & Friendly Food Inventory API Proxy
  app.get('/api/live/familymart', async (req, res) => {
    const rawLat = Number(req.query.lat);
    const rawLng = Number(req.query.lng);
    const lat = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90 ? rawLat : 25.0338;
    const lng = Number.isFinite(rawLng) && rawLng >= -180 && rawLng <= 180 ? rawLng : 121.5433;

    try {
      const data = await fetchFamilyMartLiveInventory(lat, lng);
      res.json({
        ok: true,
        sourceName: '全家 FamilyMart 即時店舖庫存／友善食光地圖',
        sourceUrl: 'https://pasmap.family.com.tw/',
        updatedAt: data.updatedAt,
        storeCount: data.stores.length,
        stores: data.stores,
      });
    } catch {
      res.status(502).json({ ok: false, stores: [], message: '暫時無法連線至全家即時店舖庫存來源' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`紅蜻蜓 server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
