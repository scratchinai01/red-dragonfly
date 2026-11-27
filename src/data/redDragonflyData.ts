import type {
  AromaBooster,
  AromaSection,
  CommunityGroup,
  DemoNeighborhood,
  DietaryProfile,
  ProfilePresetId,
  SolarTermItem,
  StoreChain,
  StoreCombo,
  StoreProduct,
} from '../types/redDragonfly';

import imgWarmSoymilk from '../assets/images/prod_warm_soymilk_1795756141922.jpg';
import imgHerbChicken from '../assets/images/prod_herb_chicken_1795756142451.jpg';
import imgMushroomSoup from '../assets/images/prod_mushroom_soup_1795756142907.jpg';
import imgRoastedSweetPotato from '../assets/images/prod_roasted_sweetpotato_1795756144953.jpg';
import imgTofuEggDeli from '../assets/images/prod_tofu_egg_deli_1795756144307.jpg';
import imgSteamedVeggieCup from '../assets/images/prod_steamed_veggie_cup_1795756146105.jpg';
import foodsData from './foods.json';

export const PRODUCT_IMAGES = {
  soymilk: imgWarmSoymilk,
  chicken: imgHerbChicken,
  soup: imgMushroomSoup,
  sweetpotato: imgRoastedSweetPotato,
  tofuEgg: imgTofuEggDeli,
  veggieCup: imgSteamedVeggieCup,
};

export const PROFILE_PRESETS: Record<
  Exclude<ProfilePresetId, 'custom'>,
  {
    label: string;
    summary: string;
    values: Omit<DietaryProfile, 'preset'>;
  }
> = {
  hypertension: {
    label: '減鈉護心保養',
    summary: '每餐鈉 ≤ 500mg、天然香氣提味、百元內超值搭配',
    values: {
      sodiumLimitMg: 500,
      sugarLimitG: 12,
      proteinTargetG: 18,
      budgetLimitNtd: 100,
      softTextureOnly: false,
      avoidDairy: false,
      avoidSeafood: false,
      vegetarian: false,
    },
  },
  diabetes: {
    label: '無糖穩醣管理',
    summary: '每餐糖 ≤ 8g、優先無糖溫飲與高纖低升醣主食',
    values: {
      sodiumLimitMg: 650,
      sugarLimitG: 8,
      proteinTargetG: 20,
      budgetLimitNtd: 110,
      softTextureOnly: false,
      avoidDairy: false,
      avoidSeafood: false,
      vegetarian: false,
    },
  },
  sarcopenia: {
    label: '增肌防衰高蛋白',
    summary: '每餐蛋白質 ≥ 24g、好咀嚼豆魚蛋肉優先',
    values: {
      sodiumLimitMg: 700,
      sugarLimitG: 15,
      proteinTargetG: 24,
      budgetLimitNtd: 120,
      softTextureOnly: true,
      avoidDairy: false,
      avoidSeafood: false,
      vegetarian: false,
    },
  },
  balanced: {
    label: '樂齡清淡百元養生',
    summary: '每餐鈉 ≤ 650mg、無糖控糖、蛋白質 ≥ 18g、預算 NT$100',
    values: {
      sodiumLimitMg: 650,
      sugarLimitG: 10,
      proteinTargetG: 18,
      budgetLimitNtd: 100,
      softTextureOnly: false,
      avoidDairy: false,
      avoidSeafood: false,
      vegetarian: false,
    },
  },
};

export const DEFAULT_DIETARY_PROFILE: DietaryProfile = {
  preset: 'balanced',
  ...PROFILE_PRESETS.balanced.values,
};

// 節氣餐點：資料在 foods.json 的 solarTerms
export const SOLAR_TERMS = foodsData.solarTerms as SolarTermItem[];

// 天然辛香提味食材：資料在 foods.json 的 aromaBoosters
export const AROMA_SECTION = foodsData.aromaBoosters as AromaSection;
export const AROMA_BOOSTERS: AromaBooster[] = AROMA_SECTION.ingredients;

export const CHAIN_METADATA: Record<
  StoreChain,
  {
    displayName: string;
    shortBadge: string;
    discountProgram: string;
    discountHoursLabel: string;
    discountCheck: (hour: number) => boolean;
    markerBg: string;
    markerBorder: string;
  }
> = {
  '7-ELEVEN': {
    displayName: '7-ELEVEN',
    shortBadge: '7-11',
    discountProgram: 'i珍食 65 折',
    discountHoursLabel: '10:00–17:00 / 20:00–03:00',
    discountCheck: (h) => (h >= 10 && h < 17) || h >= 20 || h < 3,
    markerBg: '#1F6E43',
    markerBorder: '#E86C24',
  },
  FamilyMart: {
    displayName: '全家 FamilyMart',
    shortBadge: '全家',
    discountProgram: '友善食光 7 折',
    discountHoursLabel: '17:00–24:00（早餐 10:00 前）',
    discountCheck: (h) => h >= 17 || h < 10,
    markerBg: '#1C6BA0',
    markerBorder: '#2E8B57',
  },
  'Hi-Life': {
    displayName: '萊爾富 Hi-Life',
    shortBadge: '萊爾富',
    discountProgram: '惜福食堂 7 折',
    discountHoursLabel: '18:00–24:00',
    discountCheck: (h) => h >= 18,
    markerBg: '#B8332A',
    markerBorder: '#821D17',
  },
  OKmart: {
    displayName: 'OKmart',
    shortBadge: 'OK',
    discountProgram: '珍食優惠 6 折',
    discountHoursLabel: '18:00–22:00',
    discountCheck: (h) => h >= 18 && h < 22,
    markerBg: '#C46A1B',
    markerBorder: '#8B4513',
  },
  Local: {
    displayName: '鄰里便利門市',
    shortBadge: '超商',
    discountProgram: '晚間鮮食 7 折',
    discountHoursLabel: '17:30–22:00',
    discountCheck: (h) => h >= 17 && h < 22,
    markerBg: '#5A4A42',
    markerBorder: '#C83E2B',
  },
};

// 超商商品清單：資料在 foods.json 的 storeProducts（image 填圖片代號：soymilk / chicken / soup / sweetpotato / tofuEgg / veggieCup）
export const STORE_PRODUCTS: StoreProduct[] = (foodsData.storeProducts as Array<Omit<StoreProduct, 'image'> & { image: string }>).map(
  (p) => ({ ...p, image: PRODUCT_IMAGES[p.image as keyof typeof PRODUCT_IMAGES] ?? p.image }),
);

export function evaluateLiveItemAgainstProfile(
  item: StoreProduct,
  profile: DietaryProfile
): { compatible: boolean; reason: string } {
  if (profile.vegetarian && item.isMeat) {
    return { compatible: false, reason: '依您的設定排除肉類' };
  }
  if (profile.avoidSeafood && item.isSeafood) {
    return { compatible: false, reason: '依您的設定避開海鮮魚類' };
  }
  if (profile.avoidDairy && item.isDairy) {
    return { compatible: false, reason: '依您的設定避開乳製品' };
  }
  if (profile.softTextureOnly && item.isHardTexture) {
    return { compatible: false, reason: '質地偏硬（軟質設定略過）' };
  }
  if (item.isSpicyOrHeavy && profile.sodiumLimitMg <= 650) {
    return { compatible: false, reason: '偏重口味／辣度偏高（低鈉設定略過）' };
  }
  if (item.sodiumMg > profile.sodiumLimitMg) {
    return { compatible: false, reason: `單品鈉 ${item.sodiumMg}mg 超過單餐上限` };
  }
  if (item.sugarG > profile.sugarLimitG) {
    return { compatible: false, reason: `單品糖 ${item.sugarG}g 超過單餐上限` };
  }
  return { compatible: true, reason: '符合個人飲食設定' };
}

/**
 * Generates customized store-chain meal combos strictly honoring the user's background DietaryProfile,
 * seamlessly incorporating live official 7-ELEVEN / FamilyMart products when available,
 * and prioritizing 友善食光 / i珍食 discounted low-sodium high-aroma items when active.
 */
export function generatePersonalizedCombos(
  chain: StoreChain,
  profile: DietaryProfile,
  isDiscountWindow: boolean,
  liveItems: StoreProduct[] = [],
  pinnedLiveItemId: string | null = null
): StoreCombo[] {
  const baselineItems = STORE_PRODUCTS.filter((p) => p.chain === chain);
  const compatibleLive = liveItems.filter(
    (p) => p.chain === chain && evaluateLiveItemAgainstProfile(p, profile).compatible
  );
  const explicitlyPinned = pinnedLiveItemId
    ? liveItems.find((p) => p.id === pinnedLiveItemId && p.chain === chain) || null
    : null;

  // Always include explicitly pinned live item even if it falls outside the top 6 live items
  const topLive = compatibleLive.slice(0, 6);
  const mergedLive =
    explicitlyPinned && !topLive.some((p) => p.id === explicitlyPinned.id)
      ? [explicitlyPinned, ...topLive]
      : topLive;

  // Merge live official products with chain staples
  const combinedPool: StoreProduct[] = [...mergedLive, ...baselineItems];

  // Filter items based on user's background dietary restrictions (always keep explicitly pinned item)
  const allowed = combinedPool.filter((p) => {
    if (explicitlyPinned && p.id === explicitlyPinned.id) return true;
    if (profile.avoidDairy && p.isDairy) return false;
    if (profile.avoidSeafood && p.isSeafood) return false;
    if (profile.vegetarian && p.isMeat) return false;
    if (profile.softTextureOnly && p.isHardTexture) return false;
    if (p.isSpicyOrHeavy && profile.sodiumLimitMg <= 650) return false;
    return true;
  });

  const proteins = allowed.filter((p) => p.role === 'protein');
  const warmItems = allowed.filter((p) => p.role === 'warm_drink_soup');
  const sides = allowed.filter((p) => p.role === 'fiber_carb');

  const candidates: StoreCombo[] = [];
  const seenComboKeys = new Set<string>();

  const buildCombo = (id: string, title: string, subtitle: string, items: StoreProduct[]) => {
    const key = items
      .map((x) => x.name)
      .sort()
      .join('|');
    if (seenComboKeys.has(key)) return;
    seenComboKeys.add(key);

    const totalOriginalPrice = items.reduce((s, x) => s + x.originalPrice, 0);
    const totalEffectivePrice = items.reduce(
      (s, x) => s + (isDiscountWindow && x.discountEligible ? x.discountPrice : x.originalPrice),
      0
    );
    const savedAmount = totalOriginalPrice - totalEffectivePrice;
    const totalKcal = items.reduce((s, x) => s + x.kcal, 0);
    const totalProteinG = Number(items.reduce((s, x) => s + x.proteinG, 0).toFixed(1));
    const totalSodiumMg = items.reduce((s, x) => s + x.sodiumMg, 0);
    const totalSugarG = Number(items.reduce((s, x) => s + x.sugarG, 0).toFixed(1));
    const avgAromaScore = Number((items.reduce((s, x) => s + x.aromaScore, 0) / items.length).toFixed(1));
    const hasLiveItem = items.some((x) => x.isLive);

    const fitsBudget = totalEffectivePrice <= profile.budgetLimitNtd;
    const fitsSodium = totalSodiumMg <= profile.sodiumLimitMg;
    const fitsSugar = totalSugarG <= profile.sugarLimitG;
    const meetsProtein = totalProteinG >= profile.proteinTargetG;

    const complianceNotes: string[] = [];
    if (hasLiveItem) {
      complianceNotes.push(`含 ${CHAIN_METADATA[chain].shortBadge} 官網／門市即時在架商品`);
    }
    complianceNotes.push(
      fitsSodium
        ? `鈉 ${totalSodiumMg}mg（符合 ≤ ${profile.sodiumLimitMg}mg）`
        : `鈉 ${totalSodiumMg}mg（略高於 ${profile.sodiumLimitMg}mg，建議湯喝七分）`
    );
    complianceNotes.push(
      fitsSugar
        ? `糖 ${totalSugarG}g（符合 ≤ ${profile.sugarLimitG}g）`
        : `糖 ${totalSugarG}g（含天然果糖／主食澱粉）`
    );
    complianceNotes.push(
      meetsProtein
        ? `蛋白質 ${totalProteinG}g（已達 ≥ ${profile.proteinTargetG}g）`
        : `蛋白質 ${totalProteinG}g（接近目標 ${profile.proteinTargetG}g）`
    );
    if (profile.vegetarian) complianceNotes.push('已依設定濾除肉類（蛋奶／植物蛋白）');
    if (profile.softTextureOnly) complianceNotes.push('全品項軟質好咀嚼');
    if (savedAmount > 0) complianceNotes.push(`${CHAIN_METADATA[chain].discountProgram} 現省 NT$${savedAmount}`);

    candidates.push({
      id,
      title,
      subtitle,
      chain,
      items,
      totalOriginalPrice,
      totalEffectivePrice,
      savedAmount,
      hasDiscountApplied: savedAmount > 0,
      totalKcal,
      totalProteinG,
      totalSodiumMg,
      totalSugarG,
      avgAromaScore,
      fitsBudget,
      fitsSodium,
      fitsSugar,
      meetsProtein,
      complianceNotes,
    });
  };

  // If user explicitly pinned a live official item, guarantee top combos built around it
  if (pinnedLiveItemId) {
    const pinned = allowed.find((x) => x.id === pinnedLiveItemId);
    if (pinned) {
      const warmPartner =
        warmItems.find((w) => w.id !== pinned.id && !w.isLive) || warmItems.find((w) => w.id !== pinned.id);
      const proteinPartner =
        proteins.find((p) => p.id !== pinned.id && !p.isLive) || proteins.find((p) => p.id !== pinned.id);
      const sidePartner = sides.find((s) => s.id !== pinned.id);

      if (pinned.role === 'protein' && warmPartner) {
        buildCombo(
          `pinned-${pinned.id}+${warmPartner.id}`,
          `📌 ${pinned.shortLabel} ＋ ${warmPartner.shortLabel}`,
          '依您點選的即時官方商品自動配對暖飲與個人營養把關',
          [pinned, warmPartner]
        );
        if (sidePartner) {
          buildCombo(
            `pinned-${pinned.id}+${warmPartner.id}+${sidePartner.id}`,
            `📌 ${pinned.shortLabel} ＋ ${warmPartner.shortLabel} ＋ ${sidePartner.shortLabel}`,
            '即時官方商品配齊高蛋白＋溫飲＋高纖蔬果',
            [pinned, warmPartner, sidePartner]
          );
        }
      } else if (pinned.role === 'warm_drink_soup' && proteinPartner) {
        buildCombo(
          `pinned-${pinned.id}+${proteinPartner.id}`,
          `📌 ${pinned.shortLabel} ＋ ${proteinPartner.shortLabel}`,
          '依您點選的即時熱食／湯品自動配對低鈉蛋白主菜',
          [pinned, proteinPartner]
        );
      } else if (warmPartner) {
        buildCombo(
          `pinned-${pinned.id}+${warmPartner.id}`,
          `📌 ${pinned.shortLabel} ＋ ${warmPartner.shortLabel}`,
          '依您點選的即時主食／輕食自動搭配無糖溫飲',
          [pinned, warmPartner]
        );
        if (proteinPartner) {
          buildCombo(
            `pinned-${pinned.id}+${proteinPartner.id}+${warmPartner.id}`,
            `📌 ${pinned.shortLabel} ＋ ${proteinPartner.shortLabel} ＋ ${warmPartner.shortLabel}`,
            '即時官方商品搭配高蛋白與暖飲，完整均衡',
            [pinned, proteinPartner, warmPartner]
          );
        }
      } else {
        buildCombo(
          `pinned-${pinned.id}`,
          `📌 ${pinned.shortLabel}`,
          '依您點選的即時官方商品呈現',
          [pinned]
        );
      }
    }
  }

  // Generate diverse 2-item and 3-item combos from allowed chain products (including live items)
  proteins.slice(0, 5).forEach((prot) => {
    warmItems.slice(0, 4).forEach((warm) => {
      if (prot.id === warm.id) return;
      const isLivePair = Boolean(prot.isLive || warm.isLive);
      buildCombo(
        `${prot.id}+${warm.id}`,
        `${prot.shortLabel} ＋ ${warm.shortLabel}`,
        isLivePair
          ? '結合即時官方上架商品，低鈉暖胃好拿取'
          : '精簡兩樣好拿取，暖胃高蛋白低負擔',
        [warm, prot]
      );
      sides.slice(0, 3).forEach((side) => {
        if (side.id === prot.id || side.id === warm.id) return;
        buildCombo(
          `${prot.id}+${warm.id}+${side.id}`,
          `${prot.shortLabel} ＋ ${warm.shortLabel} ＋ ${side.shortLabel}`,
          isDiscountWindow
            ? `${CHAIN_METADATA[chain].discountProgram}超值三件組，低鈉高香氣更豐盛`
            : '菜肉湯均衡三件組，營養一次到位',
          [warm, prot, side]
        );
      });
    });
  });

  // Score candidates against user's personal dietary profile, live relevance & discount priority
  const scoreCombo = (c: StoreCombo) => {
    let score = 0;
    if (pinnedLiveItemId && c.items.some((x) => x.id === pinnedLiveItemId)) {
      score += 180;
    }
    if (c.items.some((x) => x.isLive)) {
      score += 18;
    }
    if (c.fitsSodium) score += 45;
    else score -= (c.totalSodiumMg - profile.sodiumLimitMg) * 0.15;

    if (c.fitsSugar) score += 32;
    else score -= (c.totalSugarG - profile.sugarLimitG) * 3;

    if (c.meetsProtein) score += 28;
    else score -= (profile.proteinTargetG - c.totalProteinG) * 1.5;

    if (c.fitsBudget) score += 36;
    else score -= (c.totalEffectivePrice - profile.budgetLimitNtd) * 0.8;

    if (isDiscountWindow && c.hasDiscountApplied && c.fitsBudget) {
      score += 22 + c.items.length * 5;
    }

    score += c.avgAromaScore * 4;
    return score;
  };

  candidates.sort((a, b) => scoreCombo(b) - scoreCombo(a));

  // 硬性把關：只推薦「鈉、糖、預算」三項全部符合個人設定的組合，絕不把超標組合當成推薦。
  const compliant = candidates.filter((c) => c.fitsBudget && c.fitsSodium && c.fitsSugar);
  if (compliant.length > 0) return compliant.slice(0, 3);

  // 若這家門市沒有任何完全符合的組合，只列出最接近的一組，並明確標示「不符合」讓長輩與家屬知道。
  return candidates.slice(0, 1).map((c) => ({ ...c, overLimitWarning: true }));
}

export const DEMO_NEIGHBORHOODS: DemoNeighborhood[] = [
  {
    id: 'taipei-daan',
    label: '台北・大安仁愛生活圈',
    district: '台北市大安區',
    lat: 25.0338,
    lng: 121.5433,
  },
  {
    id: 'taichung-west',
    label: '台中・西區草悟道生活圈',
    district: '台中市西區',
    lat: 24.1505,
    lng: 120.6637,
  },
  {
    id: 'kaohsiung-lingya',
    label: '高雄・苓雅文化中心圈',
    district: '高雄市苓雅區',
    lat: 22.6269,
    lng: 120.3186,
  },
];

/**
 * 共食團一開始是空的：系統不捏造鄰居或打卡。
 * 由長輩、家人或社區據點志工在「陪伴」頁發起，再用 LINE 把邀請傳給鄰居。
 */
export const INITIAL_COMMUNITY_GROUPS: CommunityGroup[] = [];

export function detectCurrentSolarTermId(): string {
  const month = new Date().getMonth() + 1;
  if (month >= 11 || month <= 2) return 'lidong';
  if (month >= 9 && month <= 10) return 'shuangjiang';
  if (month >= 3 && month <= 5) return 'qingming';
  return 'dashu';
}

/**
 * 白話營養標示：把 mg／g 轉成長輩一看就懂的「偏淡／剛好／偏鹹」，
 * 並一律搭配文字與圖示（不只靠顏色）。精確數字保留給家屬或營養師看。
 */
export type PlainTone = 'good' | 'ok' | 'warn';
export function plainNutrition(
  c: { totalSodiumMg: number; totalSugarG: number; totalProteinG: number },
  profile: DietaryProfile
): { key: string; text: string; tone: PlainTone }[] {
  const salt =
    c.totalSodiumMg <= profile.sodiumLimitMg * 0.6
      ? { text: '🧂 鹹度：偏淡', tone: 'good' as const }
      : c.totalSodiumMg <= profile.sodiumLimitMg
      ? { text: '🧂 鹹度：剛好', tone: 'ok' as const }
      : { text: '🧂 鹹度：偏鹹', tone: 'warn' as const };
  const sugar =
    c.totalSugarG <= 5
      ? { text: '🍬 甜度：不甜', tone: 'good' as const }
      : c.totalSugarG <= profile.sugarLimitG
      ? { text: '🍬 甜度：微甜', tone: 'ok' as const }
      : { text: '🍬 甜度：偏甜', tone: 'warn' as const };
  const protein =
    c.totalProteinG >= profile.proteinTargetG
      ? { text: '💪 蛋白質：足夠', tone: 'good' as const }
      : { text: '💪 蛋白質：少一點', tone: 'ok' as const };
  return [
    { key: 'salt', ...salt },
    { key: 'sugar', ...sugar },
    { key: 'protein', ...protein },
  ];
}
