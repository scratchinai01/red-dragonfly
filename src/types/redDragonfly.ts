export type ModuleId = 'solar' | 'taste' | 'radar' | 'treasure' | 'community';

export type StoreChain = '7-ELEVEN' | 'FamilyMart' | 'Hi-Life' | 'OKmart' | 'Local';

export type ProfilePresetId = 'hypertension' | 'diabetes' | 'sarcopenia' | 'balanced' | 'custom';

export interface DietaryProfile {
  preset: ProfilePresetId;
  sodiumLimitMg: number;
  sugarLimitG: number;
  proteinTargetG: number;
  budgetLimitNtd: number;
  softTextureOnly: boolean;
  avoidDairy: boolean;
  avoidSeafood: boolean;
  vegetarian: boolean;
}

export type FoodModelKind =
  | 'chicken'
  | 'tofu'
  | 'tofu_egg'
  | 'egg'
  | 'sweetpotato'
  | 'broccoli'
  | 'carrot'
  | 'rice'
  | 'oats'
  | 'salmon'
  | 'apple'
  | 'cherry'
  | 'grape'
  | 'fruit_cup'
  | 'bamboo'
  | 'salad'
  | 'onigiri'
  | 'sandwich'
  | 'noodles'
  | 'bento'
  | 'dessert'
  | 'drink'
  | 'milk'
  | 'soymilk'
  | 'soup'
  | 'almond';

export interface SolarTermItem {
  id: string;
  name: string;
  season: '春' | '夏' | '秋' | '冬';
  dateRange: string;
  tagline: string;
  wellnessTip: string;
  recommendedDishName: string;
  aromaFocus: string;
  voiceSummary: string;
  plateFoods: { kind: FoodModelKind; label: string }[];
  defaultAromaIds: string[];
  nutritionEstimate: {
    kcal: number;
    proteinG: number;
    sodiumMg: number;
    fiberG: number;
  };
}

export interface AromaBooster {
  id: string;
  name: string;
  category: '溫辛提暖' | '自然鮮味' | '清新解膩' | '堅果焙香';
  aromaBoost: number; // 增香 %
  saltReduction: number | null; // 可減少鹽分 %（沒有就填 null）
  description: string;
  color: string;
  emoji: string;
  selected: boolean; // true = 一開啟就預先勾選
  model3D: string; // 預留的 3D 模型路徑（目前餐盤用程式繪製）
  sodiumMg: number; // 每份鈉含量，用來計算餐盤總鈉
}

export interface AromaSection {
  category: string;
  title: string;
  description: string;
  ingredients: AromaBooster[];
}

export interface StoreProduct {
  id: string;
  chain: StoreChain;
  name: string;
  shortLabel: string;
  role: 'protein' | 'warm_drink_soup' | 'fiber_carb';
  image: string;
  modelKind: FoodModelKind;
  originalPrice: number;
  discountPrice: number;
  discountEligible: boolean;
  kcal: number;
  proteinG: number;
  sodiumMg: number;
  sugarG: number;
  aromaScore: number; // 1-5
  shelfZone: string;
  flavorNote: string;
  isDairy?: boolean;
  isSeafood?: boolean;
  isMeat?: boolean;
  isHardTexture?: boolean;
  isSpicyOrHeavy?: boolean;
  isLive?: boolean;
  liveQty?: number;
  liveCategory?: string;
  officialSourceUrl?: string;
  fallbackImage?: string;
}

/** true = 圖資明確標示有；false = 明確標示沒有；null = 圖資沒有資料（未知，請到店確認） */
export type AccessFlag = boolean | null;

export interface StoreAccessibility {
  seating: AccessFlag;
  stepFree: AccessFlag;
  restroom: AccessFlag;
}

export interface StoreCommunityPulse {
  /** 只呈現使用者自己在本機加入或發起的共食團，不捏造鄰居人數 */
  highlightText: string;
}

/** 行動方式：決定步行時間換算的速度 */
export type MobilityMode = 'walk' | 'cane' | 'walker' | 'wheelchair';

export interface CaregiverContact {
  id: string;
  name: string;
  relation: string;
}

export interface SafetyCheckin {
  id: string;
  kind: 'depart' | 'arrive' | 'finish' | 'help';
  storeName: string;
  at: number;
  message: string;
}

export interface NearbyStore {
  id: string;
  name: string;
  chain: StoreChain;
  lat: number;
  lng: number;
  address: string;
  straightMeters: number;
  walkMeters: number;
  elderlyMinutes: number;
  accessibility: StoreAccessibility;
  community: StoreCommunityPulse;
  source: 'osm' | 'fallback' | 'familymart_live';
  liveUpdatedAt?: string;
  liveProducts?: StoreProduct[];
}

export interface StoreCombo {
  id: string;
  title: string;
  subtitle: string;
  chain: StoreChain;
  items: StoreProduct[];
  totalOriginalPrice: number;
  totalEffectivePrice: number;
  savedAmount: number;
  hasDiscountApplied: boolean;
  totalKcal: number;
  totalProteinG: number;
  totalSodiumMg: number;
  totalSugarG: number;
  avgAromaScore: number;
  fitsBudget: boolean;
  fitsSodium: boolean;
  fitsSugar: boolean;
  meetsProtein: boolean;
  complianceNotes: string[];
  /** true = 這家門市找不到完全符合設定的組合，此為最接近的一組（介面需明確警示） */
  overLimitWarning?: boolean;
}

export interface CommunityGroup {
  id: string;
  name: string;
  focus: string;
  schedule: string;
  memberCount: number;
  favoriteDish: string;
  preferredChain: StoreChain;
  hostNote: string;
  isUserCreated?: boolean;
  creatorName?: string;
  meetupStoreName?: string;
  recentCheckins: {
    id: string;
    author: string;
    storeName: string;
    dish: string;
    comment: string;
    timeAgo: string;
  }[];
}

export interface NewCommunityGroupInput {
  name: string;
  creatorName: string;
  focus: string;
  schedule: string;
  favoriteDish: string;
  preferredChain: StoreChain;
  meetupStoreName: string;
  hostNote: string;
}

export interface DemoNeighborhood {
  id: string;
  label: string;
  district: string;
  lat: number;
  lng: number;
}
