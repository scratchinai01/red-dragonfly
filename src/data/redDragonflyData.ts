import type {
  AromaBooster,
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

export const SOLAR_TERMS: SolarTermItem[] = [
  {
    id: 'lidong',
    name: '立冬・小雪',
    season: '冬',
    dateRange: '11 月上旬 — 12 月上旬',
    tagline: '溫補不重鹹，薑香鮮菇暖胃防寒',
    wellnessTip: '秋冬氣溫下降，血管較易收縮。以嫩薑、香菇、溫豆漿暖身，不必靠濃鹹湯頭也能吃得暖呼呼。',
    recommendedDishName: '薑絲鮮菇暖湯 × 舒肥香草雞胸 × 烤地瓜',
    aromaFocus: '嫩薑溫辛 + 香菇多醣自然鮮甜',
    voiceSummary: '現在進入立冬與小雪時節，早晚偏涼，建議選擇嫩薑絲鮮菇湯搭配無糖溫豆漿與香草雞胸肉，暖胃又低鈉。',
    plateFoods: [
      { kind: 'chicken', label: '香草嫩雞胸' },
      { kind: 'soup', label: '薑絲鮮菇湯' },
      { kind: 'sweetpotato', label: '黃金烤地瓜' },
      { kind: 'broccoli', label: '清燙青花菜' },
    ],
    defaultAromaIds: ['ginger', 'mushroom', 'scallion'],
    nutritionEstimate: { kcal: 410, proteinG: 26, sodiumMg: 420, fiberG: 6.5 },
  },
  {
    id: 'shuangjiang',
    name: '白露・霜降',
    season: '秋',
    dateRange: '9 月上旬 — 11 月上旬',
    tagline: '潤燥生津，溫豆漿與白芝麻最護喉',
    wellnessTip: '秋天氣候乾燥，長輩容易口乾食慾減退。溫熱無糖豆漿配烤地瓜與焙香白芝麻，滑潤好吞嚥。',
    recommendedDishName: '無糖溫豆漿 × 柴魚嫩豆腐 × 芝麻溫沙拉',
    aromaFocus: '烘焙白芝麻油香 + 柴魚天然旨味',
    voiceSummary: '白露與霜降氣候偏乾，推薦無糖溫豆漿搭配柴魚嫩豆腐與芝麻溫時蔬，潤喉滑順又好咀嚼。',
    plateFoods: [
      { kind: 'soymilk', label: '無糖溫豆漿' },
      { kind: 'tofu', label: '柴魚嫩豆腐' },
      { kind: 'broccoli', label: '芝麻溫時蔬' },
      { kind: 'carrot', label: '甘甜紅蘿蔔' },
    ],
    defaultAromaIds: ['sesame', 'kelp', 'scallion'],
    nutritionEstimate: { kcal: 385, proteinG: 22, sodiumMg: 390, fiberG: 7.2 },
  },
  {
    id: 'qingming',
    name: '春分・清明',
    season: '春',
    dateRange: '3 月下旬 — 5 月上旬',
    tagline: '清肝醒脾，鮮綠青花菜配蔥香嫩蛋',
    wellnessTip: '春季濕氣漸升，飲食宜清淡少油。善用蔥花與清香昆布高湯喚醒味蕾，搭配優質蛋豆蛋白精神更好。',
    recommendedDishName: '蔥香茶葉蛋嫩豆腐 × 清燙溫時蔬 × 燕麥飯糰',
    aromaFocus: '翠綠蔥香 + 昆布清爽回甘',
    voiceSummary: '春分清明濕氣較重，適合清燙青花菜配嫩豆腐與蔥香昆布高湯，清淡爽口不油膩。',
    plateFoods: [
      { kind: 'egg', label: '草本茶葉蛋' },
      { kind: 'tofu', label: '板豆腐' },
      { kind: 'broccoli', label: '鮮綠青花菜' },
      { kind: 'oats', label: '雜糧燕麥碗' },
    ],
    defaultAromaIds: ['scallion', 'kelp', 'lemon'],
    nutritionEstimate: { kcal: 395, proteinG: 21, sodiumMg: 410, fiberG: 6.8 },
  },
  {
    id: 'dashu',
    name: '小暑・大暑',
    season: '夏',
    dateRange: '7 月上旬 — 8 月上旬',
    tagline: '酸香開胃，檸檬香草讓盛夏食慾大開',
    wellnessTip: '天氣炎熱容易沒胃口、蛋白質攝取不足。以現擠檸檬清酸與香草提味，減少沾醬即可輕鬆補足肌力。',
    recommendedDishName: '檸檬迷迭香雞胸 × 芝麻毛豆時蔬 × 無糖冰豆漿',
    aromaFocus: '檸檬微酸開胃 + 香草清新餘韻',
    voiceSummary: '盛夏炎熱容易沒有胃口，推薦檸檬香草雞胸肉搭配毛豆青花菜與無糖豆漿，清爽開胃又補蛋白質。',
    plateFoods: [
      { kind: 'chicken', label: '檸檬香草雞胸' },
      { kind: 'soymilk', label: '無糖高纖豆漿' },
      { kind: 'broccoli', label: '毛豆青花菜' },
      { kind: 'apple', label: '鮮脆蘋果切' },
    ],
    defaultAromaIds: ['lemon', 'sesame', 'ginger'],
    nutritionEstimate: { kcal: 370, proteinG: 27, sodiumMg: 360, fiberG: 6.1 },
  },
];

export const AROMA_BOOSTERS: AromaBooster[] = [
  {
    id: 'ginger',
    name: '嫩薑絲',
    category: '溫辛提暖',
    aromaGain: 24,
    sodiumMg: 2,
    colorHex: '#E9C46A',
    benefit: '刺激口腔溫熱感與嗅覺層次，可自然減少約 25% 鹽分需求',
    pairingHint: '超商鮮菇湯、雞湯或溫豆漿周邊鮮食最佳拍檔',
  },
  {
    id: 'mushroom',
    name: '鮮香菇・鴻喜菇',
    category: '自然鮮味',
    aromaGain: 28,
    sodiumMg: 5,
    colorHex: '#8D6E63',
    benefit: '富含鳥苷酸（天然鮮味），讓清淡湯品喝起來像慢火熬煮般鮮甜',
    pairingHint: '選擇超商「鮮菇湯」或「菇菇溫沙拉」即可直接攝取',
  },
  {
    id: 'scallion',
    name: '翠綠蔥花',
    category: '溫辛提暖',
    aromaGain: 18,
    sodiumMg: 3,
    colorHex: '#4E9A47',
    benefit: '揮發性硫化物帶來熟悉家常香氣，快速喚醒長輩進食食慾',
    pairingHint: '搭配嫩豆腐、雞胸肉或熱湯入口更添層次',
  },
  {
    id: 'lemon',
    name: '現擠檸檬清香',
    category: '清新解膩',
    aromaGain: 22,
    sodiumMg: 1,
    colorHex: '#EAB308',
    benefit: '微酸刺激唾液分泌並放大味蕾對鹹味的敏感度，少鹽一樣夠味',
    pairingHint: '非常適合搭配迷迭香雞胸或清燙花椰菜',
  },
  {
    id: 'sesame',
    name: '烘焙白芝麻',
    category: '堅果焙香',
    aromaGain: 20,
    sodiumMg: 2,
    colorHex: '#D4A373',
    benefit: '濃郁焙炒脂香停留在鼻腔，讓清蒸蔬菜與豆腐吃起來更滿足',
    pairingHint: '選擇「胡麻醬減半」或撒上白芝麻的溫時蔬杯',
  },
  {
    id: 'kelp',
    name: '天然昆布柴魚高湯',
    category: '自然鮮味',
    aromaGain: 26,
    sodiumMg: 18,
    colorHex: '#52796F',
    benefit: '麩胺酸與肌苷酸雙重協同，創造溫潤回甘的低鈉底味',
    pairingHint: '挑選關東煮原味蘿蔔湯或柴魚冷豆腐最容易取得',
  },
];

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

export const STORE_PRODUCTS: StoreProduct[] = [
  // ========== 7-ELEVEN ==========
  {
    id: '711-chicken-herb',
    chain: '7-ELEVEN',
    name: '21Plus 義式香草嫩雞胸',
    shortLabel: '義式香草雞胸',
    role: 'protein',
    image: PRODUCT_IMAGES.chicken,
    modelKind: 'chicken',
    originalPrice: 59,
    discountPrice: 38,
    discountEligible: true,
    kcal: 135,
    proteinG: 23,
    sodiumMg: 290,
    sugarG: 1,
    aromaScore: 5,
    shelfZone: '冷藏鮮食櫃中層（綠色輕食標示旁）',
    flavorNote: '迷迭香與黑胡椒提味，軟嫩多汁不乾柴',
    isMeat: true,
  },
  {
    id: '711-tofu-egg',
    chain: '7-ELEVEN',
    name: '柴魚中華嫩豆腐＋所長茶葉蛋',
    shortLabel: '嫩豆腐＋茶葉蛋',
    role: 'protein',
    image: PRODUCT_IMAGES.tofuEgg,
    modelKind: 'tofu_egg',
    originalPrice: 42,
    discountPrice: 34,
    discountEligible: true,
    kcal: 165,
    proteinG: 14,
    sodiumMg: 240,
    sugarG: 1.5,
    aromaScore: 4,
    shelfZone: '冷藏豆腐櫃＋櫃檯旁溫熱茶葉蛋鍋',
    flavorNote: '入口即化超好咬，柴魚片提鮮醬油包只加半包更低鈉',
  },
  {
    id: '711-soymilk-warm',
    chain: '7-ELEVEN',
    name: '統一陽光無加糖高纖溫豆漿',
    shortLabel: '無糖高纖溫豆漿',
    role: 'warm_drink_soup',
    image: PRODUCT_IMAGES.soymilk,
    modelKind: 'soymilk',
    originalPrice: 25,
    discountPrice: 25,
    discountEligible: false,
    kcal: 120,
    proteinG: 11,
    sodiumMg: 45,
    sugarG: 1.2,
    aromaScore: 4,
    shelfZone: '溫熱飲品保溫櫃（櫃檯旁暖櫃）',
    flavorNote: '無加糖順口豆香，含膳食纖維且溫熱不傷胃',
  },
  {
    id: '711-mushroom-soup',
    chain: '7-ELEVEN',
    name: '天素地蔬・薑絲百菇清湯',
    shortLabel: '薑絲百菇清湯',
    role: 'warm_drink_soup',
    image: PRODUCT_IMAGES.soup,
    modelKind: 'soup',
    originalPrice: 55,
    discountPrice: 36,
    discountEligible: true,
    kcal: 82,
    proteinG: 5,
    sodiumMg: 310,
    sugarG: 2.5,
    aromaScore: 5,
    shelfZone: '冷藏湯品區（標有天素地蔬綠標，可請店員微波）',
    flavorNote: '香菇與嫩薑自然回甘，喝完身體暖呼呼',
  },
  {
    id: '711-sweetpotato',
    chain: '7-ELEVEN',
    name: '現蒸黃金地瓜（中份）',
    shortLabel: '現蒸黃金地瓜',
    role: 'fiber_carb',
    image: PRODUCT_IMAGES.sweetpotato,
    modelKind: 'sweetpotato',
    originalPrice: 35,
    discountPrice: 28,
    discountEligible: true,
    kcal: 155,
    proteinG: 2.2,
    sodiumMg: 38,
    sugarG: 6.8,
    aromaScore: 5,
    shelfZone: '收銀台旁蒸地瓜保溫箱',
    flavorNote: '蒸熟綿密免費力咀嚼，自然甘甜不需加糖',
  },
  {
    id: '711-veggie-cup',
    chain: '7-ELEVEN',
    name: '青花菜毛豆芝麻溫時蔬杯',
    shortLabel: '青花菜毛豆溫時蔬',
    role: 'fiber_carb',
    image: PRODUCT_IMAGES.veggieCup,
    modelKind: 'broccoli',
    originalPrice: 49,
    discountPrice: 32,
    discountEligible: true,
    kcal: 98,
    proteinG: 6.5,
    sodiumMg: 145,
    sugarG: 3.1,
    aromaScore: 4,
    shelfZone: '冷藏沙拉區上層（白芝麻醬包建議只淋一半）',
    flavorNote: '花椰菜與毛豆軟脆適中，焙香芝麻提味超爽口',
  },

  // ========== FamilyMart 全家 ==========
  {
    id: 'fm-chicken-herb',
    chain: 'FamilyMart',
    name: '健康志向・迷迭香舒肥雞胸',
    shortLabel: '迷迭香舒肥雞胸',
    role: 'protein',
    image: PRODUCT_IMAGES.chicken,
    modelKind: 'chicken',
    originalPrice: 59,
    discountPrice: 41,
    discountEligible: true,
    kcal: 128,
    proteinG: 24,
    sodiumMg: 275,
    sugarG: 0.8,
    aromaScore: 5,
    shelfZone: '冷藏鮮食櫃「健康志向」專區',
    flavorNote: '低溫舒肥超軟嫩，香草氣息飽滿少鹽也夠味',
    isMeat: true,
  },
  {
    id: 'fm-tofu-egg',
    chain: 'FamilyMart',
    name: '媽媽煮藝・和風柴魚豆腐＋茶葉蛋',
    shortLabel: '和風豆腐＋茶葉蛋',
    role: 'protein',
    image: PRODUCT_IMAGES.tofuEgg,
    modelKind: 'tofu_egg',
    originalPrice: 44,
    discountPrice: 31,
    discountEligible: true,
    kcal: 158,
    proteinG: 15,
    sodiumMg: 230,
    sugarG: 1.5,
    aromaScore: 4,
    shelfZone: '媽媽煮藝袋裝冷藏架＋櫃檯茶葉蛋鍋',
    flavorNote: '軟嫩好入口，搭配蔥花與柴魚香氣十足',
  },
  {
    id: 'fm-soymilk-warm',
    chain: 'FamilyMart',
    name: '義美無加糖厚濃溫豆奶',
    shortLabel: '義美無糖溫豆奶',
    role: 'warm_drink_soup',
    image: PRODUCT_IMAGES.soymilk,
    modelKind: 'soymilk',
    originalPrice: 25,
    discountPrice: 25,
    discountEligible: false,
    kcal: 132,
    proteinG: 12,
    sodiumMg: 40,
    sugarG: 1.5,
    aromaScore: 5,
    shelfZone: '溫罐機熱飲架（標示無糖字樣）',
    flavorNote: '非基改厚實豆香，完全無糖且高蛋白',
  },
  {
    id: 'fm-mushroom-soup',
    chain: 'FamilyMart',
    name: '媽媽煮藝・鮮菇薑絲清燉湯',
    shortLabel: '鮮菇薑絲清燉湯',
    role: 'warm_drink_soup',
    image: PRODUCT_IMAGES.soup,
    modelKind: 'soup',
    originalPrice: 52,
    discountPrice: 36,
    discountEligible: true,
    kcal: 76,
    proteinG: 4.8,
    sodiumMg: 295,
    sugarG: 2.0,
    aromaScore: 5,
    shelfZone: '冷藏湯品區（貼有友善食光 7 折貼紙優先拿取）',
    flavorNote: '社區長輩最推！鴻喜菇與香菇鮮味厚實不死鹹',
  },
  {
    id: 'fm-sweetpotato',
    chain: 'FamilyMart',
    name: '全家夯番薯（溫熱中份）',
    shortLabel: '全家夯番薯',
    role: 'fiber_carb',
    image: PRODUCT_IMAGES.sweetpotato,
    modelKind: 'sweetpotato',
    originalPrice: 35,
    discountPrice: 30,
    discountEligible: true,
    kcal: 160,
    proteinG: 2.3,
    sodiumMg: 36,
    sugarG: 7.0,
    aromaScore: 5,
    shelfZone: '門口烤番薯熱石機（可請店員協助夾取裝袋）',
    flavorNote: '烤皮香氣四溢、果肉鬆軟香甜，滿滿膳食纖維',
  },
  {
    id: 'fm-veggie-cup',
    chain: 'FamilyMart',
    name: '超級大麥毛豆花椰溫時蔬',
    shortLabel: '毛豆花椰溫時蔬',
    role: 'fiber_carb',
    image: PRODUCT_IMAGES.veggieCup,
    modelKind: 'broccoli',
    originalPrice: 49,
    discountPrice: 34,
    discountEligible: true,
    kcal: 105,
    proteinG: 7.0,
    sodiumMg: 140,
    sugarG: 2.8,
    aromaScore: 4,
    shelfZone: '冷藏沙拉區中層（友善食光貼紙區）',
    flavorNote: '搭配白芝麻與少許胡麻醬，軟嫩好咀嚼',
  },

  // ========== Hi-Life 萊爾富 ==========
  {
    id: 'hl-chicken-herb',
    chain: 'Hi-Life',
    name: '鮮食香草嫩雞胸（低鹽配方）',
    shortLabel: '低鹽香草雞胸',
    role: 'protein',
    image: PRODUCT_IMAGES.chicken,
    modelKind: 'chicken',
    originalPrice: 55,
    discountPrice: 39,
    discountEligible: true,
    kcal: 130,
    proteinG: 22,
    sodiumMg: 280,
    sugarG: 1.0,
    aromaScore: 4,
    shelfZone: '冷藏輕食雞胸區',
    flavorNote: '清香草本調味，細嫩不塞牙',
    isMeat: true,
  },
  {
    id: 'hl-tofu-egg',
    chain: 'Hi-Life',
    name: '日式昆布豆腐＋原味茶葉蛋',
    shortLabel: '昆布豆腐＋茶葉蛋',
    role: 'protein',
    image: PRODUCT_IMAGES.tofuEgg,
    modelKind: 'tofu_egg',
    originalPrice: 40,
    discountPrice: 28,
    discountEligible: true,
    kcal: 152,
    proteinG: 14,
    sodiumMg: 235,
    sugarG: 1.4,
    aromaScore: 4,
    shelfZone: '冷藏小菜櫃＋熱食蛋鍋',
    flavorNote: '昆布清香滑嫩，長輩無負擔補充蛋白質',
  },
  {
    id: 'hl-soymilk-warm',
    chain: 'Hi-Life',
    name: '光泉無加糖鮮溫豆漿',
    shortLabel: '光泉無糖溫豆漿',
    role: 'warm_drink_soup',
    image: PRODUCT_IMAGES.soymilk,
    modelKind: 'soymilk',
    originalPrice: 24,
    discountPrice: 24,
    discountEligible: false,
    kcal: 118,
    proteinG: 10.5,
    sodiumMg: 42,
    sugarG: 1.1,
    aromaScore: 4,
    shelfZone: '熱飲保溫箱第二層',
    flavorNote: '零加糖自然豆韻，溫溫喝最舒服',
  },
  {
    id: 'hl-mushroom-soup',
    chain: 'Hi-Life',
    name: '清香鮮菇蔬菜湯',
    shortLabel: '清香鮮菇蔬菜湯',
    role: 'warm_drink_soup',
    image: PRODUCT_IMAGES.soup,
    modelKind: 'soup',
    originalPrice: 49,
    discountPrice: 34,
    discountEligible: true,
    kcal: 74,
    proteinG: 4.5,
    sodiumMg: 300,
    sugarG: 2.2,
    aromaScore: 5,
    shelfZone: '惜福食堂冷藏湯品區',
    flavorNote: '多款鮮菇配高麗菜清甜，少油低鈉',
  },
  {
    id: 'hl-sweetpotato',
    chain: 'Hi-Life',
    name: '暖心現烤黃金番薯',
    shortLabel: '現烤黃金番薯',
    role: 'fiber_carb',
    image: PRODUCT_IMAGES.sweetpotato,
    modelKind: 'sweetpotato',
    originalPrice: 32,
    discountPrice: 25,
    discountEligible: true,
    kcal: 150,
    proteinG: 2.0,
    sodiumMg: 35,
    sugarG: 6.5,
    aromaScore: 5,
    shelfZone: '收銀台旁烤地瓜機',
    flavorNote: '綿密好消化，天然地瓜蜜香',
  },
  {
    id: 'hl-veggie-cup',
    chain: 'Hi-Life',
    name: '和風芝麻花椰菜時蔬碗',
    shortLabel: '芝麻花椰時蔬碗',
    role: 'fiber_carb',
    image: PRODUCT_IMAGES.veggieCup,
    modelKind: 'broccoli',
    originalPrice: 45,
    discountPrice: 32,
    discountEligible: true,
    kcal: 94,
    proteinG: 6.2,
    sodiumMg: 150,
    sugarG: 3.0,
    aromaScore: 4,
    shelfZone: '冷藏生菜溫食區',
    flavorNote: '清燙好咬，撒白芝麻香氣明顯',
  },

  // ========== OKmart & Local (shared curated fallback chain catalogs) ==========
  ...(['OKmart', 'Local'] as StoreChain[]).flatMap((chain) => [
    {
      id: `${chain}-chicken`,
      chain,
      name: chain === 'OKmart' ? 'OK鮮食・香草檸檬嫩雞胸' : '社區鮮食・原味香草雞胸',
      shortLabel: '香草嫩雞胸',
      role: 'protein' as const,
      image: PRODUCT_IMAGES.chicken,
      modelKind: 'chicken' as const,
      originalPrice: 55,
      discountPrice: 35,
      discountEligible: true,
      kcal: 132,
      proteinG: 22.5,
      sodiumMg: 270,
      sugarG: 1.0,
      aromaScore: 5,
      shelfZone: '冷藏便當與輕食櫃中層',
      flavorNote: '天然香草微酸提味，低鈉且肉質細軟',
      isMeat: true,
    },
    {
      id: `${chain}-tofu-egg`,
      chain,
      name: chain === 'OKmart' ? '和風嫩豆腐＋古早味茶葉蛋' : '柴魚嫩豆腐＋溫熱茶葉蛋',
      shortLabel: '嫩豆腐＋茶葉蛋',
      role: 'protein' as const,
      image: PRODUCT_IMAGES.tofuEgg,
      modelKind: 'tofu_egg' as const,
      originalPrice: 40,
      discountPrice: 28,
      discountEligible: true,
      kcal: 154,
      proteinG: 14.5,
      sodiumMg: 225,
      sugarG: 1.4,
      aromaScore: 4,
      shelfZone: '冷藏配菜區＋櫃檯茶葉蛋鍋',
      flavorNote: '無需費力咀嚼，清爽高蛋白',
    },
    {
      id: `${chain}-soymilk`,
      chain,
      name: '無加糖原味溫豆漿',
      shortLabel: '無糖溫豆漿',
      role: 'warm_drink_soup' as const,
      image: PRODUCT_IMAGES.soymilk,
      modelKind: 'soymilk' as const,
      originalPrice: 24,
      discountPrice: 24,
      discountEligible: false,
      kcal: 120,
      proteinG: 11,
      sodiumMg: 42,
      sugarG: 1.2,
      aromaScore: 4,
      shelfZone: '熱飲保溫櫃',
      flavorNote: '暖手暖胃無負擔，補鈣補蛋白',
    },
    {
      id: `${chain}-soup`,
      chain,
      name: '薑絲鮮菇元氣湯',
      shortLabel: '薑絲鮮菇湯',
      role: 'warm_drink_soup' as const,
      image: PRODUCT_IMAGES.soup,
      modelKind: 'soup' as const,
      originalPrice: 49,
      discountPrice: 32,
      discountEligible: true,
      kcal: 78,
      proteinG: 4.8,
      sodiumMg: 290,
      sugarG: 2.0,
      aromaScore: 5,
      shelfZone: '冷藏湯品區（珍食折扣貼紙區）',
      flavorNote: '鮮菇香氣濃郁，低鈉清爽',
    },
    {
      id: `${chain}-sweetpotato`,
      chain,
      name: '暖呼呼烤黃金地瓜',
      shortLabel: '烤黃金地瓜',
      role: 'fiber_carb' as const,
      image: PRODUCT_IMAGES.sweetpotato,
      modelKind: 'sweetpotato' as const,
      originalPrice: 33,
      discountPrice: 24,
      discountEligible: true,
      kcal: 152,
      proteinG: 2.1,
      sodiumMg: 36,
      sugarG: 6.6,
      aromaScore: 5,
      shelfZone: '門口烤地瓜熱台',
      flavorNote: '鬆軟甘甜，長輩最愛天然主食',
    },
    {
      id: `${chain}-veggie`,
      chain,
      name: '清燙花椰毛豆芝麻杯',
      shortLabel: '花椰毛豆芝麻杯',
      role: 'fiber_carb' as const,
      image: PRODUCT_IMAGES.veggieCup,
      modelKind: 'broccoli' as const,
      originalPrice: 45,
      discountPrice: 29,
      discountEligible: true,
      kcal: 96,
      proteinG: 6.4,
      sodiumMg: 140,
      sugarG: 2.9,
      aromaScore: 4,
      shelfZone: '冷藏沙拉溫時蔬櫃',
      flavorNote: '高纖好咀嚼，焙炒芝麻提香',
    },
  ]),
];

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
