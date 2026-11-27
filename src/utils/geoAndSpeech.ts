import type { MobilityMode, NearbyStore, StoreChain } from '../types/redDragonfly';

/**
 * Haversine straight-line distance in meters between two WGS84 coordinates.
 */
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * 依「行動方式」換算步行時間（公尺／秒），數值參考高齡步速研究的保守值：
 * - 自己走（較慢）0.85 m/s、拿拐杖 0.7 m/s、助行器 0.55 m/s、輪椅（自推或家人推）0.75 m/s
 * 實際路徑＝直線距離 × 1.3（街區繞行），另每 150 公尺加 1 分鐘「等紅綠燈／休息」緩衝。
 */
export const MOBILITY_SPEED: Record<MobilityMode, { label: string; mps: number }> = {
  walk: { label: '自己走', mps: 0.85 },
  cane: { label: '拿拐杖', mps: 0.7 },
  walker: { label: '助行器', mps: 0.55 },
  wheelchair: { label: '輪椅', mps: 0.75 },
};

export function calcElderlyWalk(
  straightMeters: number,
  mobility: MobilityMode = 'walk'
): {
  walkMeters: number;
  elderlyMinutes: number;
  label: string;
} {
  const walkMeters = Math.max(20, Math.round(straightMeters * 1.3));
  const speed = MOBILITY_SPEED[mobility]?.mps ?? 0.85;
  const restBuffer = Math.floor(walkMeters / 150);
  const elderlyMinutes = Math.max(1, Math.ceil(walkMeters / (speed * 60)) + restBuffer);
  return {
    walkMeters,
    elderlyMinutes,
    label: `${MOBILITY_SPEED[mobility]?.label ?? '慢慢走'}約 ${elderlyMinutes} 分鐘`,
  };
}

/**
 * Cardinal direction in everyday Taiwanese Mandarin for voice guidance.
 */
export function getBearingDirectionZh(lat1: number, lng1: number, lat2: number, lng2: number): string {
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const angle = (Math.atan2(dLng, dLat) * 180) / Math.PI;
  const normalized = (angle + 360) % 360;
  const dirs = ['正北', '東北', '正東', '東南', '正南', '西南', '正西', '西北'];
  return dirs[Math.round(normalized / 45) % 8];
}

export function detectChainFromTags(name: string, brand: string): StoreChain {
  const combined = `${brand} ${name}`.toLowerCase();
  if (combined.includes('7-eleven') || combined.includes('7-11') || combined.includes('統一超商')) {
    return '7-ELEVEN';
  }
  if (combined.includes('familymart') || combined.includes('全家')) {
    return 'FamilyMart';
  }
  if (combined.includes('hi-life') || combined.includes('萊爾富')) {
    return 'Hi-Life';
  }
  if (combined.includes('okmart') || combined.includes('ok超商') || /\bok\b/.test(combined)) {
    return 'OKmart';
  }
  return 'Local';
}

/** 共食提示只講事實：不捏造鄰居人數，邀請使用者自己發起或加入。 */
function buildCommunityPulse(hasSeating: boolean | null) {
  return {
    highlightText:
      hasSeating === true
        ? '圖資標示有內用座位，可以到「陪伴」頁邀鄰居一起坐下來吃'
        : '可以到「陪伴」頁邀鄰居或家人一起吃',
  };
}

/**
 * 查不到真實圖資時的「示範門市」：名稱明確標示〔示範〕，無障礙資訊一律為未知，
 * 絕不把虛構門市假裝成真的、也不假裝知道有沒有廁所。
 */
function buildLocalizedFallbackStores(lat: number, lng: number): NearbyStore[] {
  const templates: { label: string; chain: StoreChain; dLat: number; dLng: number }[] = [
    { label: '示範 A', chain: 'FamilyMart', dLat: 0.0011, dLng: 0.0009 },
    { label: '示範 B', chain: '7-ELEVEN', dLat: -0.0014, dLng: 0.0012 },
    { label: '示範 C', chain: 'Hi-Life', dLat: 0.0021, dLng: -0.0013 },
    { label: '示範 D', chain: '7-ELEVEN', dLat: -0.0023, dLng: -0.0018 },
  ];
  const chainLabel: Record<string, string> = {
    FamilyMart: '全家',
    '7-ELEVEN': '7-ELEVEN',
    'Hi-Life': '萊爾富',
    OKmart: 'OKmart',
    Local: '超商',
  };

  return templates
    .map((t, idx) => {
      const sLat = lat + t.dLat;
      const sLng = lng + t.dLng;
      const straightMeters = haversineMeters(lat, lng, sLat, sLng);
      const { walkMeters, elderlyMinutes } = calcElderlyWalk(straightMeters);
      return {
        id: `fallback-${idx}-${Math.round(lat * 1000)}`,
        name: `〔示範〕${chainLabel[t.chain]} ${t.label}`,
        chain: t.chain,
        lat: sLat,
        lng: sLng,
        address: '示範位置（網路圖資暫時查不到，非真實門市）',
        straightMeters,
        walkMeters,
        elderlyMinutes,
        accessibility: { seating: null, stepFree: null, restroom: null },
        community: buildCommunityPulse(null),
        source: 'fallback' as const,
      };
    })
    .sort((a, b) => a.elderlyMinutes - b.elderlyMinutes || a.straightMeters - b.straightMeters);
}

/** OpenStreetMap 標籤 → 有／沒有／未知（沒標就是未知，不猜） */
function osmFlag(...values: (string | undefined)[]): boolean | null {
  for (const v of values) {
    if (!v) continue;
    if (v === 'yes' || v === 'designated' || v === 'customers') return true;
    if (v === 'no') return false;
    if (v === 'limited') return null;
  }
  return null;
}

interface OverpassElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

/**
 * Fetches real nearby convenience stores within 500m from OpenStreetMap Overpass API.
 * Gracefully falls back to localized neighborhood stores if Overpass times out or returns 0 hits.
 */
export async function fetchNearbyConvenienceStores(
  lat: number,
  lng: number,
  radiusMeters = 500
): Promise<{ stores: NearbyStore[]; usedFallback: boolean }> {
  const query = `[out:json][timeout:10];(node["shop"="convenience"](around:${radiusMeters},${lat},${lng});way["shop"="convenience"](around:${radiusMeters},${lat},${lng}););out center;`;
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8500);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (!res.ok) continue;
      const json = (await res.json()) as { elements?: OverpassElement[] };
      const elements = json.elements || [];
      if (elements.length === 0) {
        return { stores: buildLocalizedFallbackStores(lat, lng), usedFallback: true };
      }

      const seenNames = new Set<string>();
      const parsed: NearbyStore[] = [];

      for (const el of elements) {
        const sLat = el.lat ?? el.center?.lat;
        const sLng = el.lon ?? el.center?.lon;
        if (typeof sLat !== 'number' || typeof sLng !== 'number') continue;

        const tags = el.tags || {};
        const rawName = tags['name:zh'] || tags.name || tags.brand || '便利商店';
        const brand = tags['brand:zh'] || tags.brand || '';
        const chain = detectChainFromTags(rawName, brand);
        const branch = tags.branch ? `（${tags.branch}）` : '';
        const displayName = rawName.includes(branch) ? rawName : `${rawName}${branch}`;

        const dedupeKey = `${displayName}-${Math.round(sLat * 10000)}-${Math.round(sLng * 10000)}`;
        if (seenNames.has(dedupeKey)) continue;
        seenNames.add(dedupeKey);

        const straightMeters = haversineMeters(lat, lng, sLat, sLng);
        const { walkMeters, elderlyMinutes } = calcElderlyWalk(straightMeters);
        const seating = osmFlag(tags.indoor_seating, tags.seating);
        const stepFree = osmFlag(tags.wheelchair);
        const restroom = osmFlag(tags.toilets, tags['toilets:access']);

        const street = tags['addr:street'] || tags['addr:full'] || '';
        const housenumber = tags['addr:housenumber'] || '';
        const address = street ? `${street}${housenumber ? ` ${housenumber} 號` : ''}` : '圖資未提供地址';

        parsed.push({
          id: `osm-${el.id}`,
          name: displayName,
          chain,
          lat: sLat,
          lng: sLng,
          address,
          straightMeters,
          walkMeters,
          elderlyMinutes,
          accessibility: { seating, stepFree, restroom },
          community: buildCommunityPulse(seating),
          source: 'osm',
        });
      }

      if (parsed.length === 0) {
        return { stores: buildLocalizedFallbackStores(lat, lng), usedFallback: true };
      }

      parsed.sort((a, b) => a.elderlyMinutes - b.elderlyMinutes || a.straightMeters - b.straightMeters);
      return { stores: parsed.slice(0, 12), usedFallback: false };
    } catch {
      window.clearTimeout(timer);
    }
  }

  return { stores: buildLocalizedFallbackStores(lat, lng), usedFallback: true };
}

export function buildExternalNavUrl(lat: number, lng: number, name: string): string {
  const dest = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&destination_place_id=&travelmode=walking&query=${encodeURIComponent(name)}`;
}

/* =========================================================
   Senior Voice Synthesis (zh-TW) & Gentle Audio Feedback
   ========================================================= */
export function stopSeniorVoice() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

export function speakSeniorVoice(text: string, enabled = true, rate = 0.88): boolean {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-TW';
    utter.rate = rate;
    utter.pitch = 1.02;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase().includes('zh-tw')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) utter.voice = zhVoice;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

let audioCtx: AudioContext | null = null;

export function playGentleChime(kind: 'tap' | 'check' | 'celebrate', enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const notes =
      kind === 'tap'
        ? [523.25]
        : kind === 'check'
        ? [523.25, 659.25, 783.99]
        : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.32);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.34);
    });
  } catch {
    // Ignore audio context restriction errors
  }
}

/** 無障礙資訊的白話顯示：有／沒有／未知（請到店確認） */
export function accessLabel(
  flag: boolean | null | undefined,
  kind: 'seating' | 'stepFree' | 'restroom'
): { text: string; tone: 'yes' | 'no' | 'unknown' } {
  const map = {
    seating: { yes: '🪑 有座位', no: '🪑 無座位', unknown: '🪑 座位未知' },
    stepFree: { yes: '♿ 無階梯', no: '♿ 有台階', unknown: '♿ 台階未知' },
    restroom: { yes: '🚻 有廁所', no: '🚻 無廁所', unknown: '🚻 廁所未知' },
  }[kind];
  if (flag === true) return { text: map.yes, tone: 'yes' };
  if (flag === false) return { text: map.no, tone: 'no' };
  return { text: map.unknown, tone: 'unknown' };
}
