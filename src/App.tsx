import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Leaf,
  Loader2,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  ShoppingBasket,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Type,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CaregiverPanel } from './components/CaregiverPanel';
import { CommunityStage } from './components/CommunityStage';
import { DietaryProfileModal } from './components/DietaryProfileModal';
import { MealStage3D, type PlateFoodSpec } from './components/MealStage3D';
import { RadarMapView } from './components/RadarMapView';
import { TreasureHuntStage } from './components/TreasureHuntStage';
import {
  AROMA_BOOSTERS,
  AROMA_SECTION,
  CHAIN_METADATA,
  DEFAULT_DIETARY_PROFILE,
  DEMO_NEIGHBORHOODS,
  INITIAL_COMMUNITY_GROUPS,
  PROFILE_PRESETS,
  SOLAR_TERMS,
  detectCurrentSolarTermId,
  evaluateLiveItemAgainstProfile,
  generatePersonalizedCombos,
  plainNutrition,
} from './data/redDragonflyData';
import type {
  CommunityGroup,
  DietaryProfile,
  CaregiverContact,
  MobilityMode,
  ModuleId,
  NearbyStore,
  SafetyCheckin,
  NewCommunityGroupInput,
  StoreProduct,
} from './types/redDragonfly';
import {
  MOBILITY_SPEED,
  accessLabel,
  calcElderlyWalk,
  fetchNearbyConvenienceStores,
  playGentleChime,
  speakSeniorVoice,
  stopSeniorVoice,
} from './utils/geoAndSpeech';
import {
  fetchLive7ElevenProducts,
  fetchLiveFamilyMartStores,
  mergeLiveFamilyStoresIntoNearby,
} from './utils/liveProductsClient';

const STORAGE_KEYS = {
  profile: 'rd_dietary_profile_v1',
  largeText: 'rd_large_text_v1',
  joinedGroups: 'rd_joined_groups_v2',
  checkedItems: 'rd_checked_items_v1',
  communityGroups: 'rd_community_groups_v2',
  mobility: 'rd_mobility_v1',
  caregivers: 'rd_caregivers_v1',
  checkins: 'rd_safety_checkins_v1',
};

const MODULES: { id: ModuleId; label: string; shortLabel: string; desc: string }[] = [
  { id: 'solar', label: '節氣養生', shortLabel: '節氣', desc: '當令溫補與 3D 餐盤' },
  { id: 'taste', label: '味蕾復健', shortLabel: '味蕾', desc: '天然辛香與個人減鈉' },
  { id: 'radar', label: '尋味雷達', shortLabel: '雷達', desc: '慢步時間與超商連動' },
  { id: 'treasure', label: '尋寶清單', shortLabel: '尋寶', desc: '語音報路與大圖採買' },
  { id: 'community', label: '家人與鄰居', shortLabel: '陪伴', desc: '報平安給家人・邀鄰居共食' },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('radar');
  const [largeText, setLargeText] = useState<boolean>(() =>
    loadJson(STORAGE_KEYS.largeText, false)
  );
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [profileOpen, setProfileOpen] = useState<boolean>(false);

  // Personal background dietary settings (governs Taste Bud Rehab + Convenience Store combos)
  const [profile, setProfile] = useState<DietaryProfile>(() =>
    loadJson(STORAGE_KEYS.profile, DEFAULT_DIETARY_PROFILE)
  );

  // Module 1: Solar Term
  const [selectedSolarId, setSelectedSolarId] = useState<string>(() => detectCurrentSolarTermId());

  // Module 2: Taste Bud Rehab natural aroma boosters (no manual salt slider!)
  const [selectedAromaIds, setSelectedAromaIds] = useState<string[]>(() => {
    const preset = AROMA_BOOSTERS.filter((a) => a.selected).map((a) => a.id);
    return preset.length > 0 ? preset : ['ginger', 'mushroom', 'green_onion'];
  });

  // Module 3: Nearby Flavor Radar (Geolocation + Overpass API + Leaflet)
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({
    lat: DEMO_NEIGHBORHOODS[0].lat,
    lng: DEMO_NEIGHBORHOODS[0].lng,
  });
  const [locationLabel, setLocationLabel] = useState<string>(DEMO_NEIGHBORHOODS[0].label);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'locating' | 'gps' | 'demo'>('idle');
  const [geoHint, setGeoHint] = useState<string>('');
  const [rawStores, setStores] = useState<NearbyStore[]>([]);
  const [loadingStores, setLoadingStores] = useState<boolean>(false);
  const [usedFallbackData, setUsedFallbackData] = useState<boolean>(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [selectedComboIndex, setSelectedComboIndex] = useState<number>(0);
  const [radarCenterMode, setRadarCenterMode] = useState<'map' | '3d'>('map');

  // Live official convenience store product feeds (7-ELEVEN hot.aspx + FamilyMart pasmap/maps)
  const [live711Items, setLive711Items] = useState<StoreProduct[]>([]);
  const [live711UpdatedAt, setLive711UpdatedAt] = useState<string | null>(null);
  const [liveFamilyUpdatedAt, setLiveFamilyUpdatedAt] = useState<string | null>(null);
  const [loadingLiveFeeds, setLoadingLiveFeeds] = useState<boolean>(false);
  const [pinnedLiveItemId, setPinnedLiveItemId] = useState<string | null>(null);

  // Accessibility filters & discount window toggle
  const [filterSeating, setFilterSeating] = useState<boolean>(false);
  const [filterStepFree, setFilterStepFree] = useState<boolean>(false);
  const [filterRestroom, setFilterRestroom] = useState<boolean>(false);
  // 預設依真實時段判斷是否在即期優惠時間；「模擬」只給展示用，且畫面會明確標示
  const [simulateDiscount, setSimulateDiscount] = useState<boolean>(false);

  // Module 4: Treasure Hunt Checklist
  const [checkedItemIds, setCheckedItemIds] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.checkedItems, [])
  );

  // Module 5: Community Co-Dining (persisted so user-created 共食圈 & check-ins stay saved)
  const [communityGroups, setCommunityGroups] = useState<CommunityGroup[]>(() => {
    const saved = loadJson<CommunityGroup[] | null>(STORAGE_KEYS.communityGroups, null);
    return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_COMMUNITY_GROUPS;
  });
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.joinedGroups, [])
  );

  // 行動方式（決定步行時間）、家人聯絡人、報平安紀錄
  const [mobility, setMobility] = useState<MobilityMode>(() =>
    loadJson<MobilityMode>(STORAGE_KEYS.mobility, 'walk')
  );
  const [caregivers, setCaregivers] = useState<CaregiverContact[]>(() =>
    loadJson<CaregiverContact[]>(STORAGE_KEYS.caregivers, [])
  );
  const [safetyCheckins, setSafetyCheckins] = useState<SafetyCheckin[]>(() =>
    loadJson<SafetyCheckin[]>(STORAGE_KEYS.checkins, [])
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.mobility, JSON.stringify(mobility));
      window.localStorage.setItem(STORAGE_KEYS.caregivers, JSON.stringify(caregivers));
      window.localStorage.setItem(STORAGE_KEYS.checkins, JSON.stringify(safetyCheckins.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [mobility, caregivers, safetyCheckins]);

  // Sync font size class to root html
  useEffect(() => {
    document.documentElement.classList.toggle('rd-large-text', largeText);
    try {
      window.localStorage.setItem(STORAGE_KEYS.largeText, JSON.stringify(largeText));
    } catch {
      // ignore storage errors
    }
  }, [largeText]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.joinedGroups, JSON.stringify(joinedGroupIds));
    } catch {
      // ignore
    }
  }, [joinedGroupIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.communityGroups, JSON.stringify(communityGroups));
    } catch {
      // ignore
    }
  }, [communityGroups]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.checkedItems, JSON.stringify(checkedItemIds));
    } catch {
      // ignore
    }
  }, [checkedItemIds]);

  const loadStoresForCoords = useCallback(async (lat: number, lng: number) => {
    setLoadingStores(true);
    setLoadingLiveFeeds(true);
    const [osmResult, live711Result, liveFamilyResult] = await Promise.all([
      fetchNearbyConvenienceStores(lat, lng, 500),
      fetchLive7ElevenProducts(),
      fetchLiveFamilyMartStores(lat, lng),
    ]);

    const mergedStores = mergeLiveFamilyStoresIntoNearby(
      osmResult.stores,
      liveFamilyResult.stores,
      lat,
      lng
    );

    setStores(mergedStores);
    setUsedFallbackData(osmResult.usedFallback && liveFamilyResult.stores.length === 0);
    setLive711Items(live711Result.items);
    setLive711UpdatedAt(live711Result.updatedAt);
    setLiveFamilyUpdatedAt(liveFamilyResult.updatedAt);

    setSelectedStoreId((prev) => {
      if (prev && mergedStores.some((s) => s.id === prev)) return prev;
      return mergedStores[0]?.id ?? null;
    });
    setSelectedComboIndex(0);
    setPinnedLiveItemId(null);
    setLoadingStores(false);
    setLoadingLiveFeeds(false);
  }, []);

  // Auto-detect HTML5 Geolocation on initial load (zero-typing one-click experience)
  const initializedGeoRef = useRef(false);
  const requestLiveLocation = useCallback(
    (announce = false) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setGeoStatus('demo');
        setGeoHint('目前瀏覽器不支援 GPS，已為您帶入台北大安示範生活圈。');
        void loadStoresForCoords(DEMO_NEIGHBORHOODS[0].lat, DEMO_NEIGHBORHOODS[0].lng);
        return;
      }

      setGeoStatus('locating');
      setGeoHint('正在自動偵測您所在位置並搜尋 500 公尺內超商…');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setUserCoords({ lat, lng });
          setLocationLabel('目前 GPS 即時定位（半徑 500 公尺）');
          setGeoStatus('gps');
          setGeoHint('已取得您的即時位置，並依高齡慢步速度換算步行分鐘數。');
          void loadStoresForCoords(lat, lng);
          if (announce && voiceEnabled) {
            speakSeniorVoice('已找到您目前的所在位置，正在為您整理附近慢慢走幾分鐘可到的超商門市。', true);
          }
        },
        () => {
          setGeoStatus('demo');
          const fallback = DEMO_NEIGHBORHOODS[0];
          setUserCoords({ lat: fallback.lat, lng: fallback.lng });
          setLocationLabel(`${fallback.label}（示範定位）`);
          setGeoHint('尚未開啟裝置定位權限，已先帶入「台北大安」真實街區超商供您體驗，也可於下方切換其他生活圈。');
          void loadStoresForCoords(fallback.lat, fallback.lng);
        },
        { enableHighAccuracy: true, timeout: 6500, maximumAge: 60000 }
      );
    },
    [loadStoresForCoords, voiceEnabled]
  );

  useEffect(() => {
    if (initializedGeoRef.current) return;
    initializedGeoRef.current = true;
    requestLiveLocation(false);
  }, [requestLiveLocation]);

  const handleSelectDemoNeighborhood = (demoId: string) => {
    const pick = DEMO_NEIGHBORHOODS.find((d) => d.id === demoId);
    if (!pick) return;
    playGentleChime('tap', soundEnabled);
    setUserCoords({ lat: pick.lat, lng: pick.lng });
    setLocationLabel(`${pick.label}（生活圈切換）`);
    setGeoStatus('demo');
    setGeoHint(`已切換至${pick.district}，正在查詢半徑 500 公尺內超商門市。`);
    void loadStoresForCoords(pick.lat, pick.lng);
  };

  // 依「行動方式」重新換算每間門市的步行分鐘數並排序
  const stores = useMemo(() => {
    return rawStores
      .map((s) => ({ ...s, elderlyMinutes: calcElderlyWalk(s.straightMeters, mobility).elderlyMinutes }))
      .sort((a, b) => a.elderlyMinutes - b.elderlyMinutes || a.straightMeters - b.straightMeters);
  }, [rawStores, mobility]);
  const mobilityLabel = MOBILITY_SPEED[mobility].label;

  // 篩選只認「圖資明確標示有」的門市；未知的不會被當成有
  const filteredStores = useMemo(() => {
    return stores.filter((s) => {
      if (filterSeating && s.accessibility.seating !== true) return false;
      if (filterStepFree && s.accessibility.stepFree !== true) return false;
      if (filterRestroom && s.accessibility.restroom !== true) return false;
      return true;
    });
  }, [stores, filterSeating, filterStepFree, filterRestroom]);

  const selectedStore = useMemo(() => {
    return (
      filteredStores.find((s) => s.id === selectedStoreId) ||
      filteredStores[0] ||
      stores[0] ||
      null
    );
  }, [filteredStores, stores, selectedStoreId]);

  const isDiscountWindowActive = useMemo(() => {
    if (simulateDiscount) return true;
    const hour = new Date().getHours();
    const chain = selectedStore?.chain ?? 'FamilyMart';
    return CHAIN_METADATA[chain].discountCheck(hour);
  }, [simulateDiscount, selectedStore]);

  // Live items applicable to the currently selected convenience store
  const activeStoreLiveItems = useMemo(() => {
    if (!selectedStore) return [] as StoreProduct[];
    if (selectedStore.chain === 'FamilyMart') {
      return selectedStore.liveProducts || [];
    }
    if (selectedStore.chain === '7-ELEVEN') {
      return live711Items;
    }
    return [] as StoreProduct[];
  }, [selectedStore, live711Items]);

  // Personalized convenience store combos strictly bound to selectedStore's chain + live items + DietaryProfile
  const storeCombos = useMemo(() => {
    const chain = selectedStore?.chain ?? 'FamilyMart';
    return generatePersonalizedCombos(
      chain,
      profile,
      isDiscountWindowActive,
      activeStoreLiveItems,
      pinnedLiveItemId
    );
  }, [selectedStore, profile, isDiscountWindowActive, activeStoreLiveItems, pinnedLiveItemId]);

  const selectedCombo = storeCombos[selectedComboIndex] || storeCombos[0] || null;

  // Solar Term derived data
  const activeSolarTerm = useMemo(
    () => SOLAR_TERMS.find((t) => t.id === selectedSolarId) || SOLAR_TERMS[0],
    [selectedSolarId]
  );

  // Taste Bud Rehab derived metrics (salt automatically capped by background DietaryProfile!)
  const activeAromas = useMemo(
    () => AROMA_BOOSTERS.filter((a) => selectedAromaIds.includes(a.id)),
    [selectedAromaIds]
  );

  const tasteRehabMetrics = useMemo(() => {
    const aromaGainSum = activeAromas.reduce((acc, a) => acc + a.aromaBoost, 0);
    const aromaSatisfaction = Math.min(100, 42 + aromaGainSum);
    const naturalSodiumMg = Math.min(
      profile.sodiumLimitMg - 40,
      340 + activeAromas.reduce((acc, a) => acc + a.sodiumMg, 0)
    );
    const saltReductionPct = Math.min(45, Math.round(aromaGainSum * 0.55));
    return {
      aromaSatisfaction,
      naturalSodiumMg,
      saltReductionPct,
      withinProfileLimit: naturalSodiumMg <= profile.sodiumLimitMg,
    };
  }, [activeAromas, profile.sodiumLimitMg]);

  // 3D Stage foods mapping based on active module
  const stage3DFoods: PlateFoodSpec[] = useMemo(() => {
    if (activeModule === 'radar' && selectedCombo) {
      return selectedCombo.items.map((item) => ({
        kind: item.modelKind,
        label: item.shortLabel,
      }));
    }
    if (activeModule === 'taste') {
      const base: PlateFoodSpec[] = [
        { kind: profile.vegetarian ? 'tofu' : 'chicken', label: profile.vegetarian ? '柴魚嫩豆腐' : '香草嫩雞胸' },
        { kind: 'soup', label: '低鈉鮮菇湯' },
        { kind: 'broccoli', label: '清燙青花菜' },
        { kind: 'sweetpotato', label: '蒸地瓜' },
      ];
      return base;
    }
    // Solar Term default respecting vegetarian/dairy profile
    return activeSolarTerm.plateFoods.map((f) => {
      if (profile.vegetarian && f.kind === 'chicken') {
        return { kind: 'tofu', label: '柴魚嫩豆腐（植物蛋白）' };
      }
      if (profile.avoidDairy && f.kind === 'milk') {
        return { kind: 'soymilk', label: '無糖溫豆漿' };
      }
      return f;
    });
  }, [activeModule, selectedCombo, activeSolarTerm, profile.vegetarian, profile.avoidDairy]);

  const stage3DHeadline = useMemo(() => {
    if (activeModule === 'radar' && selectedStore && selectedCombo) {
      return `${selectedStore.name} · ${selectedCombo.title}`;
    }
    if (activeModule === 'taste') {
      return `味蕾復健減鈉增香餐（已自動鎖定鈉 ≤ ${profile.sodiumLimitMg}mg）`;
    }
    return `${activeSolarTerm.name} · ${activeSolarTerm.recommendedDishName}`;
  }, [activeModule, selectedStore, selectedCombo, activeSolarTerm, profile.sodiumLimitMg]);

  const stage3DSubline = useMemo(() => {
    if (activeModule === 'radar' && selectedCombo) {
      return `${selectedCombo.totalEffectivePrice} 元 · ${plainNutrition(selectedCombo, profile)
        .map((b) => b.text.replace(/^\S+\s/, ''))
        .join(' · ')}`;
    }
    if (activeModule === 'taste') {
      return `天然香氣滿足度 ${tasteRehabMetrics.aromaSatisfaction}% · 減少用鹽約 ${tasteRehabMetrics.saltReductionPct}%`;
    }
    return activeSolarTerm.aromaFocus;
  }, [activeModule, selectedCombo, tasteRehabMetrics, activeSolarTerm, profile]);

  const switchModule = (mod: ModuleId) => {
    stopSeniorVoice();
    playGentleChime('tap', soundEnabled);
    setActiveModule(mod);
  };

  const handleSelectStore = useCallback(
    (store: NearbyStore) => {
      playGentleChime('tap', soundEnabled);
      setSelectedStoreId(store.id);
      setSelectedComboIndex(0);
      setPinnedLiveItemId(null);
    },
    [soundEnabled]
  );

  const handleStartShopping = () => {
    if (!selectedStore || !selectedCombo) return;
    playGentleChime('check', soundEnabled);
    setCheckedItemIds([]);
    setActiveModule('treasure');
    if (voiceEnabled) {
      const itemsSpoken = selectedCombo.items.map((x) => x.shortLabel).join('、');
      speakSeniorVoice(
        `出發去${selectedStore.name}！${mobilityLabel}大約 ${selectedStore.elderlyMinutes} 分鐘。今天為您客製的 ${selectedCombo.items.length} 樣食物是${itemsSpoken}，共 ${selectedCombo.totalEffectivePrice} 元。`,
        true
      );
    }
  };

  const handleToggleTreasureItem = (itemId: string, itemName: string) => {
    setCheckedItemIds((prev) => {
      const exists = prev.includes(itemId);
      const next = exists ? prev.filter((id) => id !== itemId) : [...prev, itemId];
      playGentleChime(exists ? 'tap' : 'check', soundEnabled);
      if (!exists && voiceEnabled) {
        const total = selectedCombo?.items.length ?? 0;
        const done = selectedCombo?.items.filter((i) => next.includes(i.id)).length ?? 0;
        if (done === total && total > 0) {
          playGentleChime('celebrate', soundEnabled);
          speakSeniorVoice(`太棒了！${itemName}拿好了，今天清單全部拿齊囉！`, true);
        } else {
          speakSeniorVoice(`${itemName}已打勾，還差 ${Math.max(0, total - done)} 樣！`, true);
        }
      }
      return next;
    });
  };

  const handleToggleAroma = (id: string) => {
    playGentleChime('tap', soundEnabled);
    setSelectedAromaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleJoinGroup = (groupId: string, groupName: string) => {
    setJoinedGroupIds((prev) => {
      const joined = prev.includes(groupId);
      playGentleChime(joined ? 'tap' : 'check', soundEnabled);
      if (!joined && voiceEnabled) {
        speakSeniorVoice(`已幫您報名${groupName}，到時候和鄰居一起坐著慢慢吃！`, true);
      }
      return joined ? prev.filter((x) => x !== groupId) : [...prev, groupId];
    });
  };

  const handleAddCheckin = (
    groupId: string,
    author: string,
    storeName: string,
    dish: string,
    comment: string
  ) => {
    setCommunityGroups((prev) =>
      prev.map((grp) =>
        grp.id === groupId
          ? {
              ...grp,
              recentCheckins: [
                {
                  id: `checkin-${Date.now()}`,
                  author,
                  storeName,
                  dish,
                  comment,
                  timeAgo: '剛剛',
                },
                ...grp.recentCheckins,
              ],
            }
          : grp
      )
    );
  };

  const handleCreateGroup = (input: NewCommunityGroupInput): string => {
    const newId = `grp-user-${Date.now()}`;
    const creator = input.creatorName.trim() || '王伯伯（團長）';
    const storeName = input.meetupStoreName.trim() || selectedStore?.name || '巷口有座位超商門市';
    const favoriteDish = input.favoriteDish.trim() || selectedCombo?.title || '低鈉鮮菇湯＋無糖溫豆漿';
    const hostNote =
      input.hostNote.trim() ||
      `由 ${creator} 發起，歡迎附近鄰居在${storeName}坐下來一起吃得健康又開心！`;

    const newGroup: CommunityGroup = {
      id: newId,
      name: input.name.trim(),
      focus: input.focus.trim() || '清淡低鈉高香氣 · 鄰居共食',
      schedule: input.schedule.trim() || '每週二、四 17:15 友善食光碰面',
      memberCount: 0,
      favoriteDish,
      preferredChain: input.preferredChain,
      hostNote,
      isUserCreated: true,
      creatorName: creator,
      meetupStoreName: storeName,
      recentCheckins: [
        {
          id: `checkin-init-${Date.now()}`,
          author: `${creator}（發起人）`,
          storeName,
          dish: favoriteDish,
          comment: hostNote,
          timeAgo: '剛剛成立',
        },
      ],
    };

    setCommunityGroups((prev) => [newGroup, ...prev]);
    setJoinedGroupIds((prev) => (prev.includes(newId) ? prev : [newId, ...prev]));
    playGentleChime('celebrate', soundEnabled);
    if (voiceEnabled) {
      speakSeniorVoice(
        `恭喜您成功發起「${newGroup.name}」！已幫您自動加入並邀請附近鄰居一起到${storeName}共食。`,
        true
      );
    }
    return newId;
  };

  const handleDeleteGroup = (groupId: string) => {
    playGentleChime('tap', soundEnabled);
    setCommunityGroups((prev) => prev.filter((g) => g.id !== groupId));
    setJoinedGroupIds((prev) => prev.filter((id) => id !== groupId));
  };

  // 報平安：組成白話訊息 → 打開 LINE 分享（家人在 LINE 群組就能收到），並在本機留紀錄
  const handleReportSafety = (kind: SafetyCheckin['kind']) => {
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const storeName = selectedStore?.name ?? '';
    const hello = caregivers.length > 0 ? `${caregivers.map((c) => c.name).join('、')}：` : '';
    const mapLink = `https://maps.google.com/?q=${userCoords.lat.toFixed(5)},${userCoords.lng.toFixed(5)}`;
    const itemNames = selectedCombo?.items.map((x) => x.shortLabel).join('、') ?? '';
    const saltWord = selectedCombo
      ? plainNutrition(selectedCombo, profile)[0].text.replace('🧂 鹹度：', '')
      : '';
    const body: Record<SafetyCheckin['kind'], string> = {
      depart: `${hello}我 ${hm} 出門了，要去${storeName || '附近超商'}買吃的，${mobilityLabel}大約 ${
        selectedStore?.elderlyMinutes ?? '-'
      } 分鐘。`,
      arrive: `${hello}我 ${hm} 到${storeName || '超商'}了。`,
      finish: `${hello}我 ${hm} 買好了${itemNames ? `：${itemNames}` : ''}${
        selectedCombo ? `，${selectedCombo.totalEffectivePrice} 元，鹹度${saltWord}` : ''
      }。準備吃飯囉！`,
      help: `${hello}我需要幫忙，請打電話給我。我現在的位置：${mapLink}`,
    };
    const message = `【紅蜻蜓報平安】${body[kind]}`;
    setSafetyCheckins((prev) =>
      [{ id: `sc-${Date.now()}`, kind, storeName, at: Date.now(), message }, ...prev].slice(0, 30)
    );
    playGentleChime(kind === 'help' ? 'tap' : 'check', soundEnabled);
    if (voiceEnabled) {
      speakSeniorVoice(
        kind === 'help' ? '正在打開 LINE，請把求助訊息傳給家人。' : '正在打開 LINE，選家人群組按傳送就好。',
        true
      );
    }
    window.open(`https://line.me/R/share?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
  };

  const speakCurrentPage = () => {
    playGentleChime('tap', soundEnabled);
    if (activeModule === 'solar') {
      speakSeniorVoice(
        `${activeSolarTerm.name}節氣養生提醒。${activeSolarTerm.voiceSummary} 您的個人背景設定目前是每餐鈉上限 ${profile.sodiumLimitMg} 毫克、預算 ${profile.budgetLimitNtd} 元。`,
        true
      );
    } else if (activeModule === 'taste') {
      const names = activeAromas.map((a) => a.name).join('、') || '尚未挑選天然辛香料';
      speakSeniorVoice(
        `味蕾復健工作坊。系統已依您的背景設定自動把關每餐鈉含量不超過 ${profile.sodiumLimitMg} 毫克。您目前搭配了${names}，自然香氣滿足度達到 ${tasteRehabMetrics.aromaSatisfaction} 分！`,
        true
      );
    } else if (activeModule === 'radar') {
      if (selectedStore && selectedCombo) {
        speakSeniorVoice(
          `近距尋味雷達。目前選定${selectedStore.name}，${mobilityLabel}大約 ${selectedStore.elderlyMinutes} 分鐘。為您挑的組合是${selectedCombo.title}，只要 ${selectedCombo.totalEffectivePrice} 元。`,
          true
        );
      } else {
        speakSeniorVoice('近距尋味雷達正在為您搜尋附近 500 公尺內的便利商店。', true);
      }
    } else if (activeModule === 'treasure') {
      if (selectedStore && selectedCombo) {
        const names = selectedCombo.items.map((x) => x.shortLabel).join('、');
        speakSeniorVoice(
          `超商尋寶卡。您正前往${selectedStore.name}，今天要拿取${names}，共 ${selectedCombo.totalEffectivePrice} 元。`,
          true
        );
      }
    } else {
      speakSeniorVoice('家人與鄰居。出門、到店、吃完，都可以一鍵傳 LINE 跟家人報平安；也可以發起共食團，邀鄰居一起吃。', true);
    }
  };

  const currentIdx = MODULES.findIndex((m) => m.id === activeModule);
  const goPrev = () => switchModule(MODULES[(currentIdx - 1 + MODULES.length) % MODULES.length].id);
  const goNext = () => switchModule(MODULES[(currentIdx + 1) % MODULES.length].id);

  const profilePresetLabel =
    profile.preset === 'custom'
      ? '自訂個人攝取標準'
      : PROFILE_PRESETS[profile.preset].label;

  const seatedStores = useMemo(
    () => stores.filter((s) => s.accessibility.seating === true),
    [stores]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#1F1D1A]">
      {/* Strict 3-Zone Top Bar Contract: [Wordmark] — [5 Single-Line Nav Links] — [1 Primary Action] */}
      <header className="sticky top-0 z-[500] border-b border-[#D8CFC4] bg-[#FFFFFF]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              switchModule('radar');
            }}
            className="font-serif text-2xl font-black tracking-tight text-[#C83E2B] whitespace-nowrap shrink-0"
          >
            紅蜻蜓
          </a>

          {/* Zone 2: 5 concise single-line module links */}
          <nav
            aria-label="主功能導覽"
            className="hidden md:flex items-center gap-6 text-base font-bold"
          >
            {MODULES.map((m) => {
              const active = activeModule === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchModule(m.id)}
                  className={`min-h-[48px] border-b-2 px-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#C83E2B] text-[#C83E2B]'
                      : 'border-transparent text-[#575049] hover:text-[#1F1D1A]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Personal Dietary Background Settings) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                playGentleChime('tap', soundEnabled);
                setProfileOpen(true);
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#C83E2B] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#9E2D1E] whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
              個人飲食設定
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Column Senior Workbench Outline (preserved from original layout, upgraded for seniors) */}
      <main
        id="top"
        className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-4 pb-24 lg:grid-cols-[248px_minmax(0,1fr)_372px] lg:pb-6"
      >
        {/* LEFT COLUMN: Module Navigation + Senior Accessibility Utilities + Active Profile Summary */}
        <aside className="hidden lg:flex flex-col gap-4">
          <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4">
            <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">樂齡尋味導覽</h2>
            <ol className="mt-3 space-y-2">
              {MODULES.map((m, idx) => {
                const active = activeModule === m.id;
                const Icon =
                  m.id === 'solar'
                    ? Sun
                    : m.id === 'taste'
                    ? Leaf
                    : m.id === 'radar'
                    ? Compass
                    : m.id === 'treasure'
                    ? ShoppingBasket
                    : Users;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => switchModule(m.id)}
                      className={`flex min-h-[60px] w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#C83E2B] bg-[#FFF5F3]'
                          : 'border-transparent bg-[#FAF7F2] hover:border-[#D8CFC4]'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          active ? 'bg-[#C83E2B] text-white' : 'bg-white text-[#575049]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="break-words text-base font-bold leading-snug text-[#1F1D1A]">
                          {idx + 1}. {m.label}
                        </p>
                        <p className="break-words text-xs leading-snug text-[#575049]">{m.desc}</p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Active Background Dietary Settings Summary */}
          <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1F1D1A]">您的飲食把關</h2>
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="text-sm font-bold text-[#C83E2B] underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                修改
              </button>
            </div>
            <p className="mt-1 text-sm font-bold text-[#2E6F40]">{profilePresetLabel}</p>
            <dl className="mt-3 space-y-1.5 text-sm text-[#575049] tabular-nums">
              <div className="flex justify-between">
                <dt>每餐鈉上限</dt>
                <dd className="font-bold text-[#1F1D1A]">≤ {profile.sodiumLimitMg} mg</dd>
              </div>
              <div className="flex justify-between">
                <dt>每餐糖上限</dt>
                <dd className="font-bold text-[#1F1D1A]">≤ {profile.sugarLimitG} g</dd>
              </div>
              <div className="flex justify-between">
                <dt>蛋白質目標</dt>
                <dd className="font-bold text-[#1F1D1A]">≥ {profile.proteinTargetG} g</dd>
              </div>
              <div className="flex justify-between">
                <dt>預算上限</dt>
                <dd className="font-bold text-[#1F1D1A]">NT${profile.budgetLimitNtd}</dd>
              </div>
            </dl>
            {(profile.softTextureOnly ||
              profile.vegetarian ||
              profile.avoidDairy ||
              profile.avoidSeafood) && (
              <p className="mt-2.5 border-t border-[#E7DFD5] pt-2 text-xs text-[#575049]">
                {[
                  profile.softTextureOnly && '軟質好咀嚼',
                  profile.vegetarian && '蛋奶／植物優先',
                  profile.avoidDairy && '避開乳品',
                  profile.avoidSeafood && '避開海鮮',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </section>

          {/* Senior Readability & Voice Utilities */}
          <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 space-y-2.5">
            <h2 className="text-base font-bold text-[#1F1D1A]">長輩輔助工具</h2>
            <button
              type="button"
              onClick={() => {
                playGentleChime('tap', soundEnabled);
                setLargeText((v) => !v);
              }}
              aria-pressed={largeText}
              className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-bold ${
                largeText
                  ? 'border-[#C83E2B] bg-[#FFF5F3] text-[#C83E2B]'
                  : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Type className="h-4 w-4" />
                字體大小
              </span>
              <span>{largeText ? '特大字體' : '標準大字'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                if (!next) stopSeniorVoice();
                else speakSeniorVoice('語音導引已開啟', true);
              }}
              aria-pressed={voiceEnabled}
              className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-sm font-bold ${
                voiceEnabled
                  ? 'border-[#2E6F40] bg-[#F2F8F3] text-[#1F4E2C]'
                  : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#575049]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                語音導引
              </span>
              <span>{voiceEnabled ? '開啟中' : '已靜音'}</span>
            </button>

            <button
              type="button"
              onClick={speakCurrentPage}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1F1D1A] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#3A352F]"
            >
              <Volume2 className="h-4 w-4" />
              語音念給我聽
            </button>
          </section>
        </aside>

        {/* CENTER COLUMN: Interactive Dual-Mode Stage (3D Meal Plate / Leaflet Radar Map / Treasure Cards / Community) */}
        <section className="flex min-w-0 flex-col gap-3">
          {/* Compact Workspace Toolbar for Mobile/Tablet Accessibility & Radar Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#575049]">
                紅蜻蜓樂齡尋味 · {MODULES[currentIdx].desc}
              </p>
              <h1 className="break-words font-serif text-xl font-bold leading-snug text-[#1F1D1A]">
                {MODULES[currentIdx].label}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeModule === 'radar' && (
                <div className="flex items-center rounded-xl bg-[#F2ECE3] p-1">
                  <button
                    type="button"
                    onClick={() => setRadarCenterMode('map')}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-bold whitespace-nowrap shrink-0 ${
                      radarCenterMode === 'map'
                        ? 'bg-[#FFFFFF] text-[#C83E2B] shadow-sm'
                        : 'text-[#575049]'
                    }`}
                  >
                    <MapIcon className="h-4 w-4" />
                    尋味地圖
                  </button>
                  <button
                    type="button"
                    onClick={() => setRadarCenterMode('3d')}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-bold whitespace-nowrap shrink-0 ${
                      radarCenterMode === '3d'
                        ? 'bg-[#FFFFFF] text-[#C83E2B] shadow-sm'
                        : 'text-[#575049]'
                    }`}
                  >
                    <Box className="h-4 w-4" />
                    3D 套餐預覽
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setLargeText((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] px-3 py-1.5 text-sm font-bold text-[#1F1D1A] lg:hidden whitespace-nowrap shrink-0"
              >
                <Type className="h-4 w-4 text-[#C83E2B]" />
                {largeText ? '特大字' : '放大字'}
              </button>

              <button
                type="button"
                onClick={speakCurrentPage}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] px-3.5 py-1.5 text-sm font-bold text-[#1F1D1A] hover:bg-[#EFE8DC] whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-4 w-4 text-[#C83E2B]" />
                朗讀本頁
              </button>
            </div>
          </div>

          {/* Center Stage Canvas / Map / Cards */}
          <div className="flex-1 min-h-[300px] sm:min-h-[420px]">
            {(activeModule === 'solar' ||
              activeModule === 'taste' ||
              (activeModule === 'radar' && radarCenterMode === '3d')) && (
              <MealStage3D
                foods={stage3DFoods}
                aromaIds={
                  activeModule === 'taste'
                    ? selectedAromaIds
                    : activeModule === 'solar'
                    ? activeSolarTerm.defaultAromaIds
                    : []
                }
                headline={stage3DHeadline}
                subline={stage3DSubline}
              />
            )}

            {activeModule === 'radar' && radarCenterMode === 'map' && (
              <RadarMapView
                userLat={userCoords.lat}
                userLng={userCoords.lng}
                stores={filteredStores}
                selectedStoreId={selectedStore?.id ?? null}
                onSelectStore={handleSelectStore}
                locationLabel={locationLabel}
              />
            )}

            {activeModule === 'treasure' && (
              <TreasureHuntStage
                store={selectedStore}
                combo={selectedCombo}
                userLat={userCoords.lat}
                userLng={userCoords.lng}
                profile={profile}
                checkedItemIds={checkedItemIds}
                onToggleItem={handleToggleTreasureItem}
                onResetChecks={() => setCheckedItemIds([])}
                onGoToCommunity={() => switchModule('community')}
                onReportSafety={handleReportSafety}
                mobilityLabel={mobilityLabel}
                onBackToRadar={() => switchModule('radar')}
                voiceEnabled={voiceEnabled}
                soundEnabled={soundEnabled}
              />
            )}

            {activeModule === 'community' && (
              <div className="mb-4">
                <CaregiverPanel
                  caregivers={caregivers}
                  onAddCaregiver={(name, relation) =>
                    setCaregivers((prev) => [...prev, { id: `cg-${Date.now()}`, name, relation }])
                  }
                  onRemoveCaregiver={(id) => setCaregivers((prev) => prev.filter((c) => c.id !== id))}
                  checkins={safetyCheckins}
                  onReport={handleReportSafety}
                  onClearCheckins={() => setSafetyCheckins([])}
                />
              </div>
            )}

            {activeModule === 'community' && (
              <CommunityStage
                groups={communityGroups}
                joinedGroupIds={joinedGroupIds}
                onToggleJoin={handleToggleJoinGroup}
                onAddCheckin={handleAddCheckin}
                onCreateGroup={handleCreateGroup}
                onDeleteGroup={handleDeleteGroup}
                selectedStore={selectedStore}
                selectedCombo={selectedCombo}
                availableCombos={storeCombos}
                seatedStores={seatedStores}
                onSelectStoreForRadar={(st) => {
                  handleSelectStore(st);
                  setRadarCenterMode('map');
                  switchModule('radar');
                }}
                voiceEnabled={voiceEnabled}
                soundEnabled={soundEnabled}
              />
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Contextual Senior Control, Nutrition & Store Combo Panels */}
        <aside className="flex flex-col gap-4 lg:max-h-[calc(100vh-132px)] lg:overflow-y-auto lg:pr-1">
          {/* ===== RIGHT PANEL: SOLAR TERM ===== */}
          {activeModule === 'solar' && (
            <>
              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">選擇節氣養生主題</h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {SOLAR_TERMS.map((term) => {
                    const active = term.id === activeSolarTerm.id;
                    return (
                      <button
                        key={term.id}
                        type="button"
                        onClick={() => {
                          playGentleChime('tap', soundEnabled);
                          setSelectedSolarId(term.id);
                          setSelectedAromaIds(term.defaultAromaIds);
                        }}
                        className={`min-h-[60px] rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-[#C83E2B] bg-[#FFF5F3]'
                            : 'border-[#D8CFC4] bg-[#FAF7F2] hover:border-[#A89B8C]'
                        }`}
                      >
                        <span className="block text-base font-bold text-[#1F1D1A]">
                          {term.name}
                        </span>
                        <span className="block text-xs text-[#575049]">{term.season}季養生</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-[#575049]">{activeSolarTerm.dateRange}</p>
                <p className="mt-1 text-base font-bold text-[#1F1D1A]">{activeSolarTerm.tagline}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#575049]">
                  {activeSolarTerm.wellnessTip}
                </p>
              </section>

              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">節氣餐盤與個人把關</h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="rounded-xl bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#575049]">估算熱量</p>
                    <p className="text-xl font-extrabold text-[#1F1D1A]">
                      {activeSolarTerm.nutritionEstimate.kcal} kcal
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F2F8F3] p-3">
                    <p className="text-xs text-[#1F4E2C]">蛋白質</p>
                    <p className="text-xl font-extrabold text-[#2E6F40]">
                      {activeSolarTerm.nutritionEstimate.proteinG} g
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#575049]">鈉含量（上限 {profile.sodiumLimitMg}）</p>
                    <p className="text-xl font-extrabold text-[#2E6F40]">
                      {activeSolarTerm.nutritionEstimate.sodiumMg} mg
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#575049]">膳食纖維</p>
                    <p className="text-xl font-extrabold text-[#1F1D1A]">
                      {activeSolarTerm.nutritionEstimate.fiberG} g
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchModule('radar')}
                  className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-[#C83E2B] px-5 py-3 text-base font-bold text-white hover:bg-[#9E2D1E]"
                >
                  <Compass className="h-5 w-5" />
                  找附近超商買這套節氣餐
                </button>
              </section>
            </>
          )}

          {/* ===== RIGHT PANEL: TASTE BUD REHAB (Background Dietary Profile Driven — NO Salt Slider) ===== */}
          {activeModule === 'taste' && (
            <>
              <section className="rounded-2xl border border-[#C8DEC9] bg-[#F2F8F3] p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-[#1F4E2C]">
                      系統自動把關您的攝取量
                    </h2>
                    <p className="mt-1 text-sm text-[#1F4E2C]">
                      不需現場自己抓鹽量，系統已依個人背景設定自動鎖定每餐鈉 ≤{' '}
                      <strong className="tabular-nums">{profile.sodiumLimitMg} mg</strong>、糖 ≤{' '}
                      <strong className="tabular-nums">{profile.sugarLimitG} g</strong>。
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#2E6F40] bg-white px-4 py-1.5 text-sm font-bold text-[#1F4E2C] hover:bg-[#E7F3E9]"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  調整個人背景攝取設定
                </button>
              </section>

              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">
                  {AROMA_SECTION.title}
                </h2>
                <p className="mt-1 text-sm text-[#575049]">
                  {AROMA_SECTION.description}：
                </p>

                <div className="mt-3 space-y-2">
                  {AROMA_BOOSTERS.map((aroma) => {
                    const active = selectedAromaIds.includes(aroma.id);
                    return (
                      <button
                        key={aroma.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleToggleAroma(aroma.id)}
                        className={`flex min-h-[60px] w-full items-start justify-between gap-3 rounded-xl border-2 p-3 text-left transition-colors ${
                          active
                            ? 'border-[#C83E2B] bg-[#FFF5F3]'
                            : 'border-[#E7DFD5] bg-[#FAF7F2] hover:border-[#BDB2A4]'
                        }`}
                      >
                        <div>
                          <p className="text-base font-bold text-[#1F1D1A]">
                            {aroma.emoji && <span className="mr-1">{aroma.emoji}</span>}
                            {aroma.name}
                            <span className="ml-2 text-xs font-medium text-[#575049]">
                              {aroma.category} · 增香 +{aroma.aromaBoost}%
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-[#575049]">{aroma.description}</p>
                        </div>
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                            active
                              ? 'bg-[#C83E2B] text-white'
                              : 'border border-[#BDB2A4] bg-white text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">味蕾復健即時成效</h2>
                <div className="mt-3 space-y-3 tabular-nums">
                  <div>
                    <div className="flex justify-between text-sm font-bold">
                      <span>自然香氣滿足度</span>
                      <span className="text-[#C83E2B]">
                        {tasteRehabMetrics.aromaSatisfaction} / 100 分
                      </span>
                    </div>
                    <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#F2ECE3]">
                      <div
                        className="h-full rounded-full bg-[#C83E2B] transition-all duration-200"
                        style={{ width: `${tasteRehabMetrics.aromaSatisfaction}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-[#F2F8F3] px-3.5 py-2.5 text-sm">
                    <span className="font-bold text-[#1F4E2C]">本餐估計鈉含量</span>
                    <span className="text-base font-extrabold text-[#2E6F40]">
                      {tasteRehabMetrics.naturalSodiumMg} mg（符合個人上限）
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => switchModule('radar')}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#2E6F40] px-4 py-2.5 text-base font-bold text-white hover:bg-[#235732]"
                  >
                    <MapPin className="h-5 w-5" />
                    去超商找符合設定的天然增香餐
                  </button>
                </div>
              </section>
            </>
          )}

          {/* ===== RIGHT PANEL: NEARBY FLAVOR RADAR ===== */}
          {activeModule === 'radar' && (
            <>
              {/* 1. One-Click Zero-Typing GPS + Demo Neighborhoods */}
              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">免打字一鍵找超商</h2>
                  <button
                    type="button"
                    onClick={() => requestLiveLocation(true)}
                    disabled={geoStatus === 'locating'}
                    className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#C83E2B] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#9E2D1E] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {geoStatus === 'locating' || loadingStores ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Compass className="h-4 w-4" />
                    )}
                    重新定位
                  </button>
                </div>

                {geoHint && <p className="mt-2 text-xs leading-relaxed text-[#575049]">{geoHint}</p>}
                {usedFallbackData && !loadingStores && (
                  <p className="mt-1 rounded-lg bg-[#FEF3C7] px-2.5 py-1.5 text-sm font-bold text-[#7C2D12]">
                    ⚠️ 網路圖資暫時查不到，目前顯示的是〔示範〕門市，不是真的店。
                  </p>
                )}

                {/* Quick Taiwanese Neighborhood Switchers */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {DEMO_NEIGHBORHOODS.map((nb) => (
                    <button
                      key={nb.id}
                      type="button"
                      onClick={() => handleSelectDemoNeighborhood(nb.id)}
                      className="min-h-[40px] rounded-lg border border-[#D8CFC4] bg-[#FAF7F2] px-2.5 py-1 text-xs font-bold text-[#1F1D1A] hover:border-[#C83E2B] whitespace-nowrap shrink-0"
                    >
                      {nb.label.split('・')[0]}·{nb.label.split('・')[1]?.slice(0, 2)}
                    </button>
                  ))}
                </div>

                {/* Physiological Accessibility Filters */}
                <div className="mt-3 border-t border-[#E7DFD5] pt-3">
                  <p className="text-xs font-bold text-[#575049]">我怎麼走過去？（會重新計算時間）</p>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {(Object.keys(MOBILITY_SPEED) as MobilityMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={mobility === m}
                        onClick={() => {
                          playGentleChime('tap', soundEnabled);
                          setMobility(m);
                        }}
                        className={`min-h-[48px] rounded-xl border text-sm font-bold whitespace-nowrap ${
                          mobility === m
                            ? 'border-[#C83E2B] bg-[#C83E2B] text-white'
                            : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                        }`}
                      >
                        {MOBILITY_SPEED[m].label}
                      </button>
                    ))}
                  </div>
                  {(mobility === 'wheelchair' || mobility === 'walker') && (
                    <p className="mt-2 rounded-lg bg-[#FEF3C7] px-2.5 py-1.5 text-sm font-bold text-[#7C2D12]">
                      多數門市的台階資訊是「未知」，第一次去建議請家人陪同或先打電話問。
                    </p>
                  )}
                  <p className="mt-3 text-xs font-bold text-[#575049]">
                    只看圖資「明確標示有」的門市（標示未知的請到店或打電話確認）
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      aria-pressed={filterSeating}
                      onClick={() => setFilterSeating((v) => !v)}
                      className={`min-h-[44px] rounded-xl border text-xs font-bold whitespace-nowrap ${
                        filterSeating
                          ? 'border-[#2E6F40] bg-[#2E6F40] text-white'
                          : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                      }`}
                    >
                      🪑 有座位
                    </button>
                    <button
                      type="button"
                      aria-pressed={filterStepFree}
                      onClick={() => setFilterStepFree((v) => !v)}
                      className={`min-h-[44px] rounded-xl border text-xs font-bold whitespace-nowrap ${
                        filterStepFree
                          ? 'border-[#2E6F40] bg-[#2E6F40] text-white'
                          : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                      }`}
                    >
                      ♿ 無階梯
                    </button>
                    <button
                      type="button"
                      aria-pressed={filterRestroom}
                      onClick={() => setFilterRestroom((v) => !v)}
                      className={`min-h-[44px] rounded-xl border text-xs font-bold whitespace-nowrap ${
                        filterRestroom
                          ? 'border-[#2E6F40] bg-[#2E6F40] text-white'
                          : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                      }`}
                    >
                      🚻 洗手間
                    </button>
                  </div>
                </div>
              </section>

              {/* 2. Nearby Stores List (Elderly Walking Time + Accessibility + Community Co-Dining Pulse) */}
              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">
                    附近超商（依慢步時間排序）
                  </h2>
                  <span className="text-xs font-bold text-[#575049] tabular-nums">
                    共 {filteredStores.length} 間
                  </span>
                </div>

                {loadingStores ? (
                  <div className="mt-4 flex items-center justify-center gap-2 py-6 text-sm font-bold text-[#575049]">
                    <Loader2 className="h-5 w-5 animate-spin text-[#C83E2B]" />
                    正在讀取 OpenStreetMap 附近超商…
                  </div>
                ) : filteredStores.length === 0 ? (
                  <div className="mt-3 rounded-xl bg-[#FAF7F2] p-4 text-center">
                    <p className="text-sm font-bold text-[#1F1D1A]">沒有同時符合所有篩選條件的門市</p>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterSeating(false);
                        setFilterStepFree(false);
                        setFilterRestroom(false);
                      }}
                      className="mt-2 min-h-[44px] rounded-lg bg-[#C83E2B] px-4 py-1.5 text-sm font-bold text-white"
                    >
                      清除篩選顯示全部門市
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 max-h-[250px] space-y-2.5 overflow-y-auto pr-1">
                    {filteredStores.map((st) => {
                      const active = selectedStore?.id === st.id;
                      const meta = CHAIN_METADATA[st.chain];
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleSelectStore(st)}
                          className={`w-full rounded-xl border-2 p-3 text-left transition-colors ${
                            active
                              ? 'border-[#C83E2B] bg-[#FFF5F3]'
                              : 'border-[#E7DFD5] bg-[#FAF7F2] hover:border-[#BDB2A4]'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="break-words text-base font-bold leading-snug text-[#1F1D1A]">
                              {st.name}
                            </span>
                            <span className="text-base font-extrabold text-[#C83E2B] tabular-nums whitespace-nowrap shrink-0">
                              {mobilityLabel}約 {st.elderlyMinutes} 分
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-[#575049] tabular-nums">
                            {meta.displayName} · 路程約 {st.walkMeters} 公尺
                          </p>
                          <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-sm font-bold">
                            {(['seating', 'stepFree', 'restroom'] as const).map((k) => {
                              const a = accessLabel(st.accessibility[k], k);
                              return (
                                <span
                                  key={k}
                                  className={
                                    a.tone === 'yes'
                                      ? 'text-[#1F4E2C]'
                                      : a.tone === 'no'
                                      ? 'text-[#9E2D1E]'
                                      : 'text-[#8A7F72]'
                                  }
                                >
                                  {a.text}
                                </span>
                              );
                            })}
                          </p>
                          {st.chain === 'FamilyMart' && st.liveProducts && st.liveProducts.length > 0 && (
                            <p className="mt-1 text-xs font-bold text-[#1C6BA0] tabular-nums">
                              全家即時庫存連線：{st.liveProducts.length} 項鮮食在架中
                            </p>
                          )}
                          {st.chain === '7-ELEVEN' && live711Items.length > 0 && (
                            <p className="mt-1 text-xs font-bold text-[#1F6E43] tabular-nums">
                              7-ELEVEN 官網即時鮮食連線：{live711Items.length} 項同步篩選
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 3. Chain-Specific & Discount-Linked Personalized Menu Combo */}
              {selectedStore && selectedCombo && (
                <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">
                      {CHAIN_METADATA[selectedStore.chain].shortBadge} 專屬客製菜單
                    </h2>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={simulateDiscount}
                      onClick={() => {
                        playGentleChime('tap', soundEnabled);
                        setSimulateDiscount((v) => !v);
                      }}
                      className={`min-h-[40px] rounded-lg border px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${
                        isDiscountWindowActive
                          ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                          : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#575049]'
                      }`}
                    >
                      {simulateDiscount
                        ? `示範：模擬${CHAIN_METADATA[selectedStore.chain].discountProgram}`
                        : isDiscountWindowActive
                        ? `現在是${CHAIN_METADATA[selectedStore.chain].discountProgram}時段`
                        : '原價時段'}
                    </button>
                  </div>

                  {/* Personal Background Dietary Profile Linkage Notice */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#F2F8F3] px-3 py-2 text-xs text-[#1F4E2C]">
                    <span className="font-bold">
                      只列出「不超過」您的設定：鈉 {profile.sodiumLimitMg}mg、糖 {profile.sugarLimitG}g、
                      預算 {profile.budgetLimitNtd} 元
                    </span>
                    <button
                      type="button"
                      onClick={() => setProfileOpen(true)}
                      className="font-extrabold text-[#C83E2B] underline whitespace-nowrap shrink-0"
                    >
                      調整
                    </button>
                  </div>

                  {/* Combo Option Switcher (Top 3 Chain-Valid Combos) */}
                  <div className="mt-3 space-y-2">
                    {storeCombos.map((c, idx) => {
                      const picked = idx === selectedComboIndex;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            playGentleChime('tap', soundEnabled);
                            setSelectedComboIndex(idx);
                          }}
                          className={`w-full rounded-xl border-2 p-3 text-left transition-colors ${
                            picked
                              ? 'border-[#2E6F40] bg-[#F2F8F3]'
                              : 'border-[#E7DFD5] bg-[#FAF7F2] hover:border-[#BDB2A4]'
                          }`}
                        >
                          {c.overLimitWarning && (
                            <p className="mb-2 rounded-lg bg-[#FEE2E2] px-2.5 py-1.5 text-sm font-bold text-[#991B1B]">
                              ⚠️ 這家店找不到完全符合您設定的組合，這是最接近的一組，建議換一家店
                            </p>
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-base font-bold leading-snug text-[#1F1D1A]">{c.title}</span>
                            <span className="text-lg font-extrabold text-[#C83E2B] tabular-nums whitespace-nowrap shrink-0">
                              {c.totalEffectivePrice} 元
                            </span>
                          </div>
                          <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-base font-bold">
                            {plainNutrition(c, profile).map((b) => (
                              <span
                                key={b.key}
                                className={
                                  b.tone === 'warn'
                                    ? 'text-[#991B1B]'
                                    : b.tone === 'good'
                                    ? 'text-[#1F4E2C]'
                                    : 'text-[#1F1D1A]'
                                }
                              >
                                {b.text}
                              </span>
                            ))}
                          </p>
                          <p className="mt-1 text-xs text-[#8A7F72] tabular-nums">
                            給家人看：鈉 {c.totalSodiumMg}mg · 糖 {c.totalSugarG}g · 蛋白質 {c.totalProteinG}g
                            {c.savedAmount > 0 ? ` · 省 ${c.savedAmount} 元` : ''}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Detailed Compliance Checklist for Selected Combo */}
                  <ul className="mt-3 space-y-1 text-xs text-[#1F4E2C]">
                    {selectedCombo.complianceNotes.slice(0, 4).filter(() => !selectedCombo.overLimitWarning).map((note, i) => (
                      <li key={i} className="flex items-center gap-1.5 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E6F40]" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={handleStartShopping}
                    className="mt-4 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#C83E2B] px-5 py-3 text-lg font-bold text-white shadow-sm transition-colors hover:bg-[#9E2D1E]"
                  >
                    <ShoppingBasket className="h-5 w-5" />
                    出發去買（語音報路＋尋寶卡）
                  </button>
                </section>
              )}

              {/* 4. Live Official Product Feed Browser (7-ELEVEN hot.aspx & FamilyMart pasmap) */}
              {selectedStore &&
                (selectedStore.chain === '7-ELEVEN' || selectedStore.chain === 'FamilyMart') && (
                  <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">
                          {selectedStore.chain === '7-ELEVEN'
                            ? '7-ELEVEN 官網即時鮮食'
                            : '全家門市即時庫存品項'}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#575049]">
                          點選符合您飲食設定的即時商品，立即重新搭配組合
                        </p>
                        <p className="mt-0.5 text-xs text-[#8A7F72]">
                          資料來源：超商官網公開頁面（原型展示用），價格與庫存以門市現場為準
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playGentleChime('tap', soundEnabled);
                          void loadStoresForCoords(userCoords.lat, userCoords.lng);
                        }}
                        disabled={loadingLiveFeeds}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold text-[#1F1D1A] hover:bg-[#EFE8DC] disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${loadingLiveFeeds ? 'animate-spin' : ''}`}
                        />
                        重新同步
                      </button>
                    </div>

                    {loadingLiveFeeds && activeStoreLiveItems.length === 0 ? (
                      <div className="mt-4 flex items-center justify-center gap-2 py-4 text-xs font-bold text-[#575049]">
                        <Loader2 className="h-4 w-4 animate-spin text-[#C83E2B]" />
                        正在同步官方即時商品資訊…
                      </div>
                    ) : activeStoreLiveItems.length === 0 ? (
                      <p className="mt-3 text-xs text-[#575049]">
                        本門市目前非即時即期庫存名單內，系統已改用該體系標準低鈉高香氣常備商品為您配餐。
                      </p>
                    ) : (
                      <div className="mt-3 max-h-[240px] space-y-2 overflow-y-auto pr-1">
                        {activeStoreLiveItems.slice(0, 12).map((item) => {
                          const check = evaluateLiveItemAgainstProfile(item, profile);
                          const isPinned = pinnedLiveItemId === item.id;
                          return (
                            <div
                              key={item.id}
                              className={`rounded-xl border p-3 ${
                                isPinned
                                  ? 'border-[#C83E2B] bg-[#FFF5F3]'
                                  : check.compatible
                                  ? 'border-[#E7DFD5] bg-[#FAF7F2]'
                                  : 'border-[#E7DFD5] bg-[#F5F2EC] opacity-75'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-[#1F1D1A]">{item.name}</p>
                                  <p className="mt-0.5 text-xs text-[#575049] tabular-nums">
                                    {item.liveCategory ? `${item.liveCategory} · ` : ''}
                                    NT${isDiscountWindowActive ? item.discountPrice : item.originalPrice}
                                    {' · '}估計 {item.kcal}kcal · 鈉 {item.sodiumMg}mg
                                    {typeof item.liveQty === 'number' ? ` · 庫存 ${item.liveQty} 份` : ''}
                                  </p>
                                  <p
                                    className={`mt-1 text-xs font-bold ${
                                      check.compatible ? 'text-[#2E6F40]' : 'text-[#9E2D1E]'
                                    }`}
                                  >
                                    {check.compatible ? `✓ ${check.reason}` : `✕ ${check.reason}`}
                                  </p>
                                </div>

                                {check.compatible && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playGentleChime('check', soundEnabled);
                                      const nextPinned = isPinned ? null : item.id;
                                      setPinnedLiveItemId(nextPinned);
                                      setSelectedComboIndex(0);
                                      if (nextPinned) {
                                        setRadarCenterMode('3d');
                                      }
                                    }}
                                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                                      isPinned
                                        ? 'bg-[#C83E2B] text-white'
                                        : 'border border-[#2E6F40] bg-white text-[#2E6F40] hover:bg-[#E7F3E9]'
                                    }`}
                                  >
                                    {isPinned ? '已納入搭配' : '選入搭配'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Direct Official Source Links */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7DFD5] pt-3 text-xs text-[#575049]">
                      <span>
                        {selectedStore.chain === '7-ELEVEN' && live711UpdatedAt
                          ? `7-ELEVEN 同步時間：${new Date(live711UpdatedAt).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' })}`
                          : selectedStore.chain === 'FamilyMart' && (selectedStore.liveUpdatedAt || liveFamilyUpdatedAt)
                          ? `全家庫存更新：${String(selectedStore.liveUpdatedAt || liveFamilyUpdatedAt).slice(11, 16)}`
                          : '官方即時商品資料連動'}
                      </span>
                      <div className="flex items-center gap-3">
                        <a
                          href="https://pasmap.family.com.tw/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#1C6BA0] underline underline-offset-2"
                        >
                          全家地圖
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <a
                          href="https://www.7-11.com.tw/freshfoods/hot.aspx"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#1F6E43] underline underline-offset-2"
                        >
                          7-11 鮮食
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </section>
                )}
            </>
          )}

          {/* ===== RIGHT PANEL: TREASURE HUNT BASKET SUMMARY ===== */}
          {activeModule === 'treasure' && selectedStore && selectedCombo && (
            <>
              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">今日採買進度與預算</h2>
                <div className="mt-3 grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="rounded-xl bg-[#FAF7F2] p-3">
                    <p className="text-xs text-[#575049]">結帳總金額</p>
                    <p className="text-2xl font-extrabold text-[#C83E2B]">
                      NT${selectedCombo.totalEffectivePrice}
                    </p>
                    {selectedCombo.savedAmount > 0 && (
                      <p className="text-xs font-bold text-[#B45309]">
                        折扣省 NT${selectedCombo.savedAmount}
                      </p>
                    )}
                  </div>
                  <div className="rounded-xl bg-[#F2F8F3] p-3">
                    <p className="text-xs text-[#1F4E2C]">已拿取品項</p>
                    <p className="text-2xl font-extrabold text-[#2E6F40]">
                      {selectedCombo.items.filter((i) => checkedItemIds.includes(i.id)).length} /{' '}
                      {selectedCombo.items.length}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[#E7DFD5] pt-3 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#575049]">總鈉含量（您的上限 {profile.sodiumLimitMg}）</span>
                    <span className="font-bold text-[#2E6F40]">{selectedCombo.totalSodiumMg} mg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#575049]">總糖分（您的上限 {profile.sugarLimitG}）</span>
                    <span className="font-bold text-[#2E6F40]">{selectedCombo.totalSugarG} g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#575049]">總蛋白質（目標 ≥ {profile.proteinTargetG}）</span>
                    <span className="font-bold text-[#2E6F40]">{selectedCombo.totalProteinG} g</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#575049]">總熱量</span>
                    <span className="font-bold text-[#1F1D1A]">{selectedCombo.totalKcal} kcal</span>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">門市貼心提醒</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#575049]">
                  {selectedStore.accessibility.seating === true
                    ? `圖資標示這間${selectedStore.name}有內用座位，買完可以坐下來趁熱吃。`
                    : selectedStore.accessibility.seating === false
                    ? `這間${selectedStore.name}沒有內用座位，結帳時可請店員幫忙加熱、給提袋。`
                    : `圖資沒有這間${selectedStore.name}的座位資訊，到店再看，或請店員幫忙加熱帶回家。`}
                </p>
                <button
                  type="button"
                  onClick={() => switchModule('radar')}
                  className="mt-4 min-h-[48px] w-full rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] px-4 py-2 text-sm font-bold text-[#1F1D1A] hover:bg-[#EFE8DC]"
                >
                  更換其他門市或套餐組合
                </button>
              </section>
            </>
          )}

          {/* ===== RIGHT PANEL: COMMUNITY CO-DINING SUMMARY ===== */}
          {activeModule === 'community' && (
            <>
              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#C83E2B]" />
                  <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">您已報名的共食團</h2>
                </div>
                {joinedGroupIds.length === 0 ? (
                  <p className="mt-2 text-sm text-[#575049]">
                    還沒報名任何共食團，點一下「我也要一起坐下來吃」就能和鄰居相約超商座位！
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {communityGroups
                      .filter((g) => joinedGroupIds.includes(g.id))
                      .map((g) => (
                        <li
                          key={g.id}
                          className="rounded-xl border border-[#C8DEC9] bg-[#F2F8F3] p-3"
                        >
                          <p className="text-base font-bold text-[#1F4E2C]">{g.name}</p>
                          <p className="mt-0.5 text-xs text-[#575049]">{g.schedule}</p>
                        </li>
                      ))}
                  </ul>
                )}
              </section>

              <section className="rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-5">
                <h2 className="font-serif text-lg font-bold text-[#1F1D1A]">為什麼鼓勵超商共食？</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#575049]">
                  研究顯示高齡者獨自用餐時容易隨便吃、蛋白質攝取不足。透過「近距尋味雷達」找到走路 5 分鐘內、平坦且有座位與洗手間的超商，和鄰居一起吃份百元低鈉熱湯餐，既活動筋骨又讓食慾大增。
                </p>
                <button
                  type="button"
                  onClick={() => switchModule('radar')}
                  className="mt-4 min-h-[48px] w-full rounded-xl bg-[#C83E2B] px-4 py-2 text-base font-bold text-white hover:bg-[#9E2D1E]"
                >
                  回到尋味雷達看附近座位超商
                </button>
              </section>
            </>
          )}
        </aside>
      </main>

      {/* Desktop Bottom Step Controls Footer */}
      <footer className="hidden lg:block border-t border-[#D8CFC4] bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 py-3">
          <button
            type="button"
            onClick={goPrev}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] px-5 py-2 text-base font-bold text-[#1F1D1A] hover:bg-[#EFE8DC] whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-5 w-5" />
            上一單元
          </button>

          <p className="text-sm font-medium text-[#575049]">
            紅蜻蜓樂齡尋味計畫 · 營養與步速時間為高齡友善參考值，實際品項以門市現場為準
          </p>

          <button
            type="button"
            onClick={goNext}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#C83E2B] px-5 py-2 text-base font-bold text-white hover:bg-[#9E2D1E] whitespace-nowrap shrink-0"
          >
            下一單元
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </footer>

      {/* Mobile Compact Thumb-Zone Bottom Bar (<= 15% viewport height) */}
      <nav
        aria-label="行動版功能切換"
        className="fixed inset-x-0 bottom-0 z-[500] grid h-16 grid-cols-5 border-t border-[#D8CFC4] bg-[#FFFFFF] lg:hidden"
      >
        {MODULES.map((m) => {
          const active = activeModule === m.id;
          const Icon =
            m.id === 'solar'
              ? Sun
              : m.id === 'taste'
              ? Leaf
              : m.id === 'radar'
              ? Compass
              : m.id === 'treasure'
              ? ShoppingBasket
              : Users;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => switchModule(m.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-bold ${
                active ? 'text-[#C83E2B]' : 'text-[#575049]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{m.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Personal Dietary Background Settings Modal */}
      <DietaryProfileModal
        open={profileOpen}
        profile={profile}
        onChange={(next) => {
          setProfile(next);
          setSelectedComboIndex(0);
        }}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}
