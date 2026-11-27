import { PRODUCT_IMAGES } from '../data/redDragonflyData';
import type { FoodModelKind, NearbyStore, StoreProduct } from '../types/redDragonfly';
import { calcElderlyWalk, haversineMeters } from './geoAndSpeech';

interface ServerLiveProduct {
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
}

interface ServerLiveFamilyStore {
  oldPKey: string;
  name: string;
  address: string;
  tel: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  updateDate: string;
  products: ServerLiveProduct[];
}

export interface LiveFamilyStoreMapped {
  oldPKey: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  updateDate: string;
  products: StoreProduct[];
}

function inferModelKind(name: string, category = ''): FoodModelKind {
  // Specific fruits first so cherries/grapes/fruit cups render accurately
  if (/櫻桃|草莓|藍莓|莓果/.test(name)) return 'cherry';
  if (/葡萄/.test(name)) return 'grape';
  if (/蘋果/.test(name)) return 'apple';
  if (/梨|芭樂|鳳梨|芒果|香蕉|哈密瓜|西瓜|奇異果|柳丁|橘|柚|水果|鮮果|果杯|果盒/.test(name)) {
    return 'fruit_cup';
  }
  // Bamboo shoots / oden radish
  if (/竹筍|涼筍|桂竹|筍/.test(name)) return 'bamboo';
  // Sandwiches, burgers, breads, wraps
  if (/三明治|吐司|漢堡|潛艇堡|可頌|貝果|麵包|捲餅|口袋餅|堡/.test(name) || /三明治/.test(category)) {
    return 'sandwich';
  }
  // Rice balls & sushi
  if (/飯糰|御飯糰|壽司|手卷|手捲/.test(name) || /飯糰/.test(category)) return 'onigiri';
  // Noodles & pasta
  if (/義大利麵|涼麵|烏龍麵|拉麵|拌麵|炒麵|湯麵|冬粉|米粉|麵/.test(name)) return 'noodles';
  // Warm soy milk & beverages
  if (/豆漿|豆奶/.test(name)) return 'soymilk';
  if (/拿鐵|咖啡|紅茶|綠茶|烏龍茶|奶茶|果汁|茶飲|飲/.test(name)) return 'drink';
  if (/鮮奶|牛奶|牛乳/.test(name)) return 'milk';
  // Soups, porridge & oden
  if (/湯|粥|關東煮|羹|鍋/.test(name) || /湯|粥|關東煮/.test(category)) return 'soup';
  // Bento / rice meals
  if (/便當|餐盒|燴飯|燉飯|丼|炒飯|咖哩飯|米糕|油飯|飯/.test(name)) return 'bento';
  // Salads
  if (/沙拉|生菜|凱撒|溫沙拉/.test(name) || /沙拉/.test(category)) return 'salad';
  // Desserts & yogurt
  if (/布丁|優格|奶酪|蛋糕|泡芙|甜點|麻糬|大福|塔|派/.test(name)) return 'dessert';
  // Seafood & salmon
  if (/鮭魚|鮪魚|鯖魚|鱈魚|蝦|蟹|干貝|海鮮|魚|蛤/.test(name)) return 'salmon';
  // Tofu & eggs
  if (/豆腐/.test(name) && /蛋/.test(name)) return 'tofu_egg';
  if (/豆腐|豆干|豆皮/.test(name)) return 'tofu';
  if (/蛋|玉子|歐姆/.test(name)) return 'egg';
  // Sweet potato & root veggies
  if (/地瓜|番薯|芋頭|馬鈴薯|南瓜/.test(name)) return 'sweetpotato';
  if (/胡蘿蔔|紅蘿蔔|蘿蔔/.test(name)) return 'carrot';
  // Oats & grains
  if (/燕麥|麥片/.test(name)) return 'oats';
  // Almonds & nuts
  if (/杏仁|堅果|核桃/.test(name)) return 'almond';
  // Chicken & meats
  if (/雞胸|雞肉|烤雞|雞腿|嫩雞|雞|豬|牛|里肌|叉燒|排骨|肉/.test(name)) return 'chicken';
  return 'broccoli';
}

function pickFallbackPhoto(name: string, role: StoreProduct['role']): string {
  if (/豆漿|豆奶/.test(name)) return PRODUCT_IMAGES.soymilk;
  if (/湯|粥/.test(name)) return PRODUCT_IMAGES.soup;
  if (/地瓜|番薯/.test(name)) return PRODUCT_IMAGES.sweetpotato;
  if (/豆腐|蛋|玉子/.test(name)) return PRODUCT_IMAGES.tofuEgg;
  if (/雞|豬|牛|肉|鮭魚|鮪魚/.test(name) || role === 'protein') return PRODUCT_IMAGES.chicken;
  return PRODUCT_IMAGES.veggieCup;
}

function mapServerProduct(raw: ServerLiveProduct): StoreProduct {
  const fallbackImage = pickFallbackPhoto(raw.name, raw.role);
  return {
    id: raw.id,
    chain: raw.chain,
    name: raw.name,
    shortLabel: raw.shortLabel,
    role: raw.role,
    image: raw.officialImageUrl || fallbackImage,
    fallbackImage,
    modelKind: inferModelKind(raw.name, raw.category),
    originalPrice: raw.price,
    discountPrice: raw.discountPrice,
    discountEligible: true,
    kcal: raw.kcal,
    proteinG: raw.proteinG,
    sodiumMg: raw.sodiumMg,
    sugarG: raw.sugarG,
    aromaScore: raw.aromaScore,
    shelfZone: raw.shelfZone,
    flavorNote: raw.flavorNote,
    isDairy: raw.isDairy,
    isSeafood: raw.isSeafood,
    isMeat: raw.isMeat,
    isHardTexture: raw.isHardTexture,
    isSpicyOrHeavy: raw.isSpicyOrHeavy,
    isLive: true,
    liveQty: raw.qty,
    liveCategory: raw.category,
    officialSourceUrl: raw.officialSourceUrl,
  };
}

export async function fetchLive7ElevenProducts(): Promise<{
  items: StoreProduct[];
  updatedAt: string | null;
}> {
  try {
    const res = await fetch('/api/live/7eleven');
    if (!res.ok) return { items: [], updatedAt: null };
    const data = (await res.json()) as {
      ok?: boolean;
      updatedAt?: string;
      items?: ServerLiveProduct[];
    };
    if (!data.ok || !Array.isArray(data.items)) return { items: [], updatedAt: null };
    return {
      items: data.items.map(mapServerProduct),
      updatedAt: data.updatedAt || null,
    };
  } catch {
    return { items: [], updatedAt: null };
  }
}

export async function fetchLiveFamilyMartStores(
  lat: number,
  lng: number
): Promise<{
  stores: LiveFamilyStoreMapped[];
  updatedAt: string | null;
}> {
  try {
    const res = await fetch(
      `/api/live/familymart?lat=${encodeURIComponent(lat.toFixed(6))}&lng=${encodeURIComponent(lng.toFixed(6))}`
    );
    if (!res.ok) return { stores: [], updatedAt: null };
    const data = (await res.json()) as {
      ok?: boolean;
      updatedAt?: string;
      stores?: ServerLiveFamilyStore[];
    };
    if (!data.ok || !Array.isArray(data.stores)) return { stores: [], updatedAt: null };
    return {
      stores: data.stores.map((st) => ({
        oldPKey: st.oldPKey,
        name: st.name,
        address: st.address,
        lat: st.lat,
        lng: st.lng,
        updateDate: st.updateDate,
        products: st.products.map(mapServerProduct),
      })),
      updatedAt: data.updatedAt || null,
    };
  } catch {
    return { stores: [], updatedAt: null };
  }
}

/**
 * Enriches OSM/fallback convenience stores with real-time FamilyMart per-store inventory
 * from FamilyMart's live API, and merges close live FamilyMart stores if missing from OSM.
 */
export function mergeLiveFamilyStoresIntoNearby(
  baseStores: NearbyStore[],
  liveFamilyStores: LiveFamilyStoreMapped[],
  userLat: number,
  userLng: number
): NearbyStore[] {
  if (liveFamilyStores.length === 0) return baseStores;

  const matchedLiveKeys = new Set<string>();
  const enriched = baseStores.map((st) => {
    if (st.chain !== 'FamilyMart') return st;

    // Match closest live FamilyMart store within 140m
    let best: LiveFamilyStoreMapped | null = null;
    let bestDist = 140;
    for (const lf of liveFamilyStores) {
      const d = haversineMeters(st.lat, st.lng, lf.lat, lf.lng);
      if (d < bestDist) {
        bestDist = d;
        best = lf;
      }
    }

    if (!best) return st;
    matchedLiveKeys.add(best.oldPKey);
    return {
      ...st,
      name: best.name || st.name,
      address: best.address || st.address,
      liveUpdatedAt: best.updateDate,
      liveProducts: best.products,
    };
  });

  // Add top 3 nearest live FamilyMart stores within 500m not already matched in OSM
  const extras: NearbyStore[] = [];
  for (const lf of liveFamilyStores) {
    if (matchedLiveKeys.has(lf.oldPKey)) continue;
    const straightMeters = haversineMeters(userLat, userLng, lf.lat, lf.lng);
    if (straightMeters > 550) continue;
    const { walkMeters, elderlyMinutes } = calcElderlyWalk(straightMeters);

    extras.push({
      id: `fm-live-${lf.oldPKey}`,
      name: lf.name,
      chain: 'FamilyMart',
      lat: lf.lat,
      lng: lf.lng,
      address: lf.address,
      straightMeters,
      walkMeters,
      elderlyMinutes,
      // 全家門市資料不含無障礙設施資訊 → 一律標示未知，請到店確認
      accessibility: { seating: null, stepFree: null, restroom: null },
      community: { highlightText: '可以到「陪伴」頁邀鄰居或家人一起吃' },
      source: 'familymart_live',
      liveUpdatedAt: lf.updateDate,
      liveProducts: lf.products,
    });
    if (extras.length >= 3) break;
  }

  return [...enriched, ...extras]
    .sort((a, b) => a.elderlyMinutes - b.elderlyMinutes || a.straightMeters - b.straightMeters)
    .slice(0, 14);
}
