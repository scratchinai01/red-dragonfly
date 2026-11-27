import { useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageSquarePlus,
  PlusCircle,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type {
  CommunityGroup,
  NearbyStore,
  NewCommunityGroupInput,
  StoreChain,
  StoreCombo,
} from '../types/redDragonfly';
import { playGentleChime, speakSeniorVoice } from '../utils/geoAndSpeech';

interface CommunityStageProps {
  groups: CommunityGroup[];
  joinedGroupIds: string[];
  onToggleJoin: (groupId: string, groupName: string) => void;
  onAddCheckin: (
    groupId: string,
    author: string,
    storeName: string,
    dish: string,
    comment: string
  ) => void;
  onCreateGroup: (input: NewCommunityGroupInput) => string;
  onDeleteGroup: (groupId: string) => void;
  selectedStore: NearbyStore | null;
  selectedCombo: StoreCombo | null;
  availableCombos: StoreCombo[];
  seatedStores: NearbyStore[];
  onSelectStoreForRadar: (store: NearbyStore) => void;
  voiceEnabled: boolean;
  soundEnabled: boolean;
}

const CLASSIC_DISH_PRESETS = [
  '低鈉鮮菇湯＋無糖溫豆漿',
  '迷迭香舒肥雞胸＋義美無糖溫豆奶',
  '柴魚嫩豆腐＋台農烤地瓜＋溫鮮菇湯',
  '清蒸時蔬杯＋香草嫩雞胸＋無糖豆漿',
];

const NAME_PRESETS = ['巷口慢步喝湯團', '健康低鈉雞胸社', '早起溫豆漿散步會'];

const FOCUS_PRESETS = [
  '清淡低鈉高香氣 · 少鹽吃出鮮甜',
  '高蛋白無糖豆漿 · 養肌力好精神',
  '軟質好咀嚼暖胃湯 · 輕鬆無負擔',
  '友善食光百元共食 · 省錢又豐盛',
];

const SCHEDULE_PRESETS = [
  '每天早上 08:30 晨走共食',
  '每週一、三、五 11:30 午間共食',
  '每週二、四 17:15 友善食光碰面',
  '每週六 10:00 週末茶敘',
];

const CHAIN_OPTIONS: StoreChain[] = ['7-ELEVEN', 'FamilyMart', 'Hi-Life', 'OKmart'];

export function CommunityStage({
  groups,
  joinedGroupIds,
  onToggleJoin,
  onAddCheckin,
  onCreateGroup,
  onDeleteGroup,
  selectedStore,
  selectedCombo,
  availableCombos,
  seatedStores,
  onSelectStoreForRadar,
  voiceEnabled,
  soundEnabled,
}: CommunityStageProps) {
  const [activeGroupId, setActiveGroupId] = useState<string>(groups[0]?.id ?? 'grp-light-health');
  const [authorName, setAuthorName] = useState('王伯伯（自己）');
  const [commentText, setCommentText] = useState('');
  const [justPosted, setJustPosted] = useState(false);

  // Create-your-own 共食圈 form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCreator, setNewCreator] = useState('王伯伯');
  const [newFocus, setNewFocus] = useState(FOCUS_PRESETS[0]);
  const [newSchedule, setNewSchedule] = useState(SCHEDULE_PRESETS[2]);
  const [newChain, setNewChain] = useState<StoreChain>(selectedStore?.chain ?? '7-ELEVEN');
  const [newStoreName, setNewStoreName] = useState(
    selectedStore?.name || seatedStores[0]?.name || '巷口有座位便利商店'
  );
  const [newDish, setNewDish] = useState(selectedCombo?.title || '低鈉鮮菇湯＋無糖溫豆漿');
  const [newHostNote, setNewHostNote] = useState('');
  const [createError, setCreateError] = useState('');
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId) || groups[0];

  // Build deduplicated existing combo choices: current store combos first, then community & classic healthy combos
  const storeComboOptions = availableCombos.map((c) => ({
    value: c.title,
    label: `${c.title}（NT$${c.totalEffectivePrice} · 鈉 ${c.totalSodiumMg}mg）`,
  }));
  const seenDishValues = new Set(storeComboOptions.map((o) => o.value));
  const extraDishOptions: { value: string; label: string }[] = [];
  for (const grp of groups) {
    if (grp.favoriteDish && !seenDishValues.has(grp.favoriteDish)) {
      seenDishValues.add(grp.favoriteDish);
      extraDishOptions.push({
        value: grp.favoriteDish,
        label: `${grp.favoriteDish}（${grp.name}）`,
      });
    }
  }
  for (const preset of CLASSIC_DISH_PRESETS) {
    if (!seenDishValues.has(preset)) {
      seenDishValues.add(preset);
      extraDishOptions.push({ value: preset, label: preset });
    }
  }
  const selectedDropdownDish = seenDishValues.has(newDish) ? newDish : '__custom__';

  const openCreateForm = () => {
    playGentleChime('tap', soundEnabled);
    setCreateError('');
    setNewChain(selectedStore?.chain ?? seatedStores[0]?.chain ?? '7-ELEVEN');
    setNewStoreName(selectedStore?.name || seatedStores[0]?.name || '巷口有座位便利商店');
    setNewDish(selectedCombo?.title || '低鈉鮮菇湯＋無糖溫豆漿');
    setShowCreateForm(true);
    if (voiceEnabled) {
      speakSeniorVoice('請幫您的新共食圈取個親切的名字，也可以直接點選範例按鈕快速填入喔！', true);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setCreateError('請先輸入共食圈名稱，或點選下方的快速名稱範例。');
      return;
    }

    const createdId = onCreateGroup({
      name: newName.trim(),
      creatorName: newCreator.trim() || '王伯伯',
      focus: newFocus.trim() || FOCUS_PRESETS[0],
      schedule: newSchedule.trim() || SCHEDULE_PRESETS[2],
      favoriteDish: newDish.trim() || selectedCombo?.title || '低鈉鮮菇湯＋無糖溫豆漿',
      preferredChain: newChain,
      meetupStoreName: newStoreName.trim() || selectedStore?.name || '巷口有座位超商門市',
      hostNote: newHostNote.trim(),
    });

    const createdTitle = newName.trim();
    setActiveGroupId(createdId);
    setShowCreateForm(false);
    setNewName('');
    setNewHostNote('');
    setCreateError('');
    setCreatedBanner(`已成功成立「${createdTitle}」！鄰居現在可以加入您的共食圈一起吃飯。`);
    window.setTimeout(() => setCreatedBanner(null), 5000);
  };

  const handleSubmitCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    const cleanComment =
      commentText.trim() || '今天照著個人低鈉設定去巷口超商買，香氣很夠又不死鹹，坐著吃很舒服！';
    const storeName = activeGroup.meetupStoreName || selectedStore?.name || '巷口友善超商門市';
    const dish = selectedCombo?.title || activeGroup.favoriteDish;

    onAddCheckin(activeGroup.id, authorName.trim() || '樂齡鄰居', storeName, dish, cleanComment);
    playGentleChime('celebrate', soundEnabled);
    if (voiceEnabled) {
      speakSeniorVoice(`已幫您在${activeGroup.name}完成共食打卡，可以按「用 LINE 邀鄰居」把消息傳出去。`, true);
    }
    setCommentText('');
    setJustPosted(true);
    window.setTimeout(() => setJustPosted(false), 3500);
  };

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E7DFD5] pb-4">
        <div>
          <p className="text-sm font-medium text-[#575049]">
            空間共食心理支持 · 結合巷口有內用座位的便利商店
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-[#1F1D1A]">
            社區風味共食圈
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!activeGroup) return;
              speakSeniorVoice(
                `目前瀏覽的是${activeGroup.name}，聚會時間是${activeGroup.schedule}。${activeGroup.hostNote}`,
                true
              );
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] px-4 py-2 text-base font-bold text-[#1F1D1A] hover:bg-[#EFE8DC] whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-5 w-5 text-[#C83E2B]" />
            朗讀共食動態
          </button>

          <button
            type="button"
            onClick={() => {
              if (showCreateForm) {
                playGentleChime('tap', soundEnabled);
                setShowCreateForm(false);
              } else {
                openCreateForm();
              }
            }}
            className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2 text-base font-bold transition-colors whitespace-nowrap shrink-0 ${
              showCreateForm
                ? 'border border-[#D8CFC4] bg-[#EFE8DC] text-[#1F1D1A]'
                : 'bg-[#C83E2B] text-white hover:bg-[#9E2D1E]'
            }`}
          >
            {showCreateForm ? (
              <>
                <X className="h-5 w-5" />
                收起表單
              </>
            ) : (
              <>
                <PlusCircle className="h-5 w-5" />
                發起新共食圈
              </>
            )}
          </button>
        </div>
      </div>

      {createdBanner && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[#2E6F40] bg-[#F2F8F3] px-4 py-3 text-base font-bold text-[#1F4E2C]"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2E6F40]" />
          <span>{createdBanner}</span>
        </div>
      )}

      {/* Senior-Friendly Create Your Own 共食圈 Panel */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl border-2 border-[#C83E2B] bg-[#FFF8F6] p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1D8D2] pb-3">
            <div>
              <h3 className="font-serif text-xl font-bold text-[#1F1D1A]">
                發起我的社區共食圈
              </h3>
              <p className="mt-0.5 text-sm text-[#575049]">
                揪巷口鄰居一起去有座位的超商吃低鈉健康餐，點下方範例字卡就能快速填寫
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              aria-label="關閉發起表單"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8CFC4] bg-white text-[#575049] hover:text-[#1F1D1A]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {/* Circle Name + Quick Presets */}
            <div className="md:col-span-2">
              <label htmlFor="rd-new-grp-name" className="block text-base font-bold text-[#1F1D1A]">
                1. 共食圈名稱 <span className="text-[#C83E2B]">*</span>
              </label>
              <input
                id="rd-new-grp-name"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError('');
                }}
                placeholder="例如：大安巷口暖湯共食團"
                className="mt-1.5 min-h-[50px] w-full rounded-xl border border-[#D8CFC4] bg-white px-4 text-base text-[#1F1D1A]"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {NAME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      playGentleChime('tap', soundEnabled);
                      setNewName(preset);
                      setCreateError('');
                    }}
                    className="min-h-[40px] rounded-lg border border-[#D8CFC4] bg-white px-3 py-1 text-sm font-bold text-[#575049] hover:border-[#C83E2B] hover:text-[#C83E2B]"
                  >
                    套用：{preset}
                  </button>
                ))}
              </div>
              {createError && (
                <p className="mt-1.5 text-sm font-bold text-[#C83E2B]">{createError}</p>
              )}
            </div>

            {/* Creator Name */}
            <div>
              <label htmlFor="rd-new-creator" className="block text-base font-bold text-[#1F1D1A]">
                2. 發起人稱呼
              </label>
              <input
                id="rd-new-creator"
                type="text"
                value={newCreator}
                onChange={(e) => setNewCreator(e.target.value)}
                placeholder="例如：林阿姨、王伯伯"
                className="mt-1.5 min-h-[50px] w-full rounded-xl border border-[#D8CFC4] bg-white px-4 text-base text-[#1F1D1A]"
              />
            </div>

            {/* Signature Dish: Existing Combo Dropdown + Free-Text Input */}
            <div className="md:col-span-2">
              <label htmlFor="rd-new-dish-select" className="block text-base font-bold text-[#1F1D1A]">
                3. 推薦一起吃的餐點（可下拉選現有組合，或自行打字填入）
              </label>
              <div className="mt-1.5 grid gap-2.5 sm:grid-cols-2">
                <select
                  id="rd-new-dish-select"
                  aria-label="從現有餐點組合選擇"
                  value={selectedDropdownDish}
                  onChange={(e) => {
                    const val = e.target.value;
                    playGentleChime('tap', soundEnabled);
                    if (val === '__custom__') {
                      setNewDish('');
                    } else {
                      setNewDish(val);
                    }
                  }}
                  className="min-h-[50px] w-full rounded-xl border border-[#D8CFC4] bg-white px-3.5 text-base font-bold text-[#1F1D1A]"
                >
                  <option value="__custom__">✏️ 自行輸入餐點名稱…</option>
                  {storeComboOptions.length > 0 && (
                    <optgroup label="目前門市推薦組合">
                      {storeComboOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {extraDishOptions.length > 0 && (
                    <optgroup label="社區人氣與經典健康組合">
                      {extraDishOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>

                <input
                  id="rd-new-dish"
                  type="text"
                  aria-label="自行輸入推薦一起吃的餐點"
                  value={newDish}
                  onChange={(e) => setNewDish(e.target.value)}
                  placeholder="也可直接打字修改或輸入想吃的餐點"
                  className="min-h-[50px] w-full rounded-xl border border-[#D8CFC4] bg-white px-4 text-base text-[#1F1D1A]"
                />
              </div>
            </div>

            {/* Flavor / Health Focus */}
            <div className="md:col-span-2">
              <label htmlFor="rd-new-focus" className="block text-base font-bold text-[#1F1D1A]">
                4. 飲食與養生特色
              </label>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {FOCUS_PRESETS.map((item) => {
                  const selected = newFocus === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        playGentleChime('tap', soundEnabled);
                        setNewFocus(item);
                      }}
                      className={`min-h-[46px] rounded-xl border-2 px-3.5 py-2 text-left text-sm font-bold transition-colors ${
                        selected
                          ? 'border-[#C83E2B] bg-[#FFF5F3] text-[#C83E2B]'
                          : 'border-[#E7DFD5] bg-white text-[#1F1D1A] hover:border-[#BDB2A4]'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <input
                id="rd-new-focus"
                type="text"
                value={newFocus}
                onChange={(e) => setNewFocus(e.target.value)}
                className="mt-2 min-h-[46px] w-full rounded-xl border border-[#D8CFC4] bg-white px-3.5 text-sm text-[#1F1D1A]"
              />
            </div>

            {/* Meetup Schedule */}
            <div className="md:col-span-2">
              <label htmlFor="rd-new-schedule" className="block text-base font-bold text-[#1F1D1A]">
                5. 相約聚會時間
              </label>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {SCHEDULE_PRESETS.map((slot) => {
                  const selected = newSchedule === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        playGentleChime('tap', soundEnabled);
                        setNewSchedule(slot);
                      }}
                      className={`min-h-[46px] rounded-xl border-2 px-3.5 py-2 text-left text-sm font-bold transition-colors ${
                        selected
                          ? 'border-[#C83E2B] bg-[#FFF5F3] text-[#C83E2B]'
                          : 'border-[#E7DFD5] bg-white text-[#1F1D1A] hover:border-[#BDB2A4]'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
              <input
                id="rd-new-schedule"
                type="text"
                value={newSchedule}
                onChange={(e) => setNewSchedule(e.target.value)}
                className="mt-2 min-h-[46px] w-full rounded-xl border border-[#D8CFC4] bg-white px-3.5 text-sm text-[#1F1D1A]"
              />
            </div>

            {/* Meetup Convenience Store Picker */}
            <div className="md:col-span-2">
              <label htmlFor="rd-new-store" className="block text-base font-bold text-[#1F1D1A]">
                6. 相約超商門市（優先挑選有座位區）
              </label>
              {seatedStores.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {seatedStores.slice(0, 4).map((st) => {
                    const active = newStoreName === st.name;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          playGentleChime('tap', soundEnabled);
                          setNewStoreName(st.name);
                          setNewChain(st.chain);
                        }}
                        className={`min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-left text-sm font-bold transition-colors ${
                          active
                            ? 'border-[#2E6F40] bg-[#F2F8F3] text-[#1F4E2C]'
                            : 'border-[#E7DFD5] bg-white text-[#1F1D1A] hover:border-[#BDB2A4]'
                        }`}
                      >
                        🪑 {st.name}（走 {st.elderlyMinutes} 分）
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                <select
                  aria-label="超商體系"
                  value={newChain}
                  onChange={(e) => setNewChain(e.target.value as StoreChain)}
                  className="min-h-[48px] rounded-xl border border-[#D8CFC4] bg-white px-3 text-base font-bold text-[#1F1D1A]"
                >
                  {CHAIN_OPTIONS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch === 'FamilyMart'
                        ? '全家 FamilyMart'
                        : ch === 'Hi-Life'
                        ? '萊爾富 Hi-Life'
                        : ch}
                    </option>
                  ))}
                </select>
                <input
                  id="rd-new-store"
                  type="text"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  placeholder="輸入或點選上方門市名稱"
                  className="min-h-[48px] rounded-xl border border-[#D8CFC4] bg-white px-3.5 text-base text-[#1F1D1A] sm:col-span-2"
                />
              </div>
            </div>

            {/* Host Invitation Note */}
            <div className="md:col-span-2">
              <label htmlFor="rd-new-note" className="block text-base font-bold text-[#1F1D1A]">
                7. 給鄰居的邀請小語（選填）
              </label>
              <textarea
                id="rd-new-note"
                rows={2}
                value={newHostNote}
                onChange={(e) => setNewHostNote(e.target.value)}
                placeholder="例如：大家慢慢走過來就好，坐在靠窗位置喝湯聊天，完全不趕時間！"
                className="mt-1.5 w-full rounded-xl border border-[#D8CFC4] bg-white p-3 text-base text-[#1F1D1A]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="min-h-[50px] rounded-xl border border-[#D8CFC4] bg-white px-5 py-2 text-base font-bold text-[#575049] hover:bg-[#FAF7F2]"
            >
              先取消
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-[#C83E2B] px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#9E2D1E]"
            >
              <PlusCircle className="h-5 w-5" />
              立即成立共食圈
            </button>
          </div>
        </form>
      )}

      {groups.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-[#D8CFC4] bg-[#FAF7F2] p-5 text-center">
          <p className="text-lg font-bold text-[#1F1D1A]">附近還沒有共食團</p>
          <p className="mt-1 text-base text-[#575049]">
            按上方「發起新共食圈」，選好有座位的門市和時間，再用 LINE 傳給鄰居或社區據點。
          </p>
        </div>
      )}

      {/* Group Selector Tabs */}
      <div className="grid gap-3 md:grid-cols-3">
        {groups.map((grp) => {
          const isSelected = grp.id === activeGroup?.id;
          const isJoined = joinedGroupIds.includes(grp.id);
          return (
            <button
              key={grp.id}
              type="button"
              onClick={() => {
                playGentleChime('tap', soundEnabled);
                setActiveGroupId(grp.id);
                setConfirmDeleteId(null);
              }}
              className={`flex min-h-[108px] flex-col justify-between rounded-2xl border-2 p-4 text-left transition-colors ${
                isSelected
                  ? 'border-[#C83E2B] bg-[#FFF5F3]'
                  : 'border-[#D8CFC4] bg-[#FAF7F2] hover:border-[#A89B8C]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold text-[#1F1D1A]">{grp.name}</h3>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  {grp.isUserCreated && (
                    <span className="text-xs font-bold text-[#C83E2B] whitespace-nowrap">
                      我發起的
                    </span>
                  )}
                  {isJoined && (
                    <span className="text-xs font-bold text-[#2E6F40] whitespace-nowrap">
                      已報名參加
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-1 text-sm text-[#575049]">{grp.focus}</p>
              <p className="mt-2 text-xs font-bold text-[#1F1D1A] tabular-nums">
                {isJoined ? '您已報名' : '尚未報名'} · {grp.schedule}
              </p>
            </button>
          );
        })}
      </div>

      {activeGroup && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: Group Details + Recent Neighbor Check-ins */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-[#E7DFD5] bg-[#FAF7F2] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold text-[#1F1D1A]">{activeGroup.name}</h3>
                    {activeGroup.isUserCreated && (
                      <span className="text-xs font-bold text-[#C83E2B]">
                        由 {activeGroup.creatorName || '您'} 發起
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#575049]">
                    招牌推薦：{activeGroup.favoriteDish} · {activeGroup.schedule}
                  </p>
                  {activeGroup.meetupStoreName && (
                    <p className="mt-1 text-sm font-bold text-[#1F4E2C]">
                      🪑 相約地點：{activeGroup.meetupStoreName}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleJoin(activeGroup.id, activeGroup.name)}
                  className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-base font-bold transition-colors whitespace-nowrap shrink-0 ${
                    joinedGroupIds.includes(activeGroup.id)
                      ? 'bg-[#2E6F40] text-white hover:bg-[#235732]'
                      : 'bg-[#C83E2B] text-white hover:bg-[#9E2D1E]'
                  }`}
                >
                  {joinedGroupIds.includes(activeGroup.id) ? (
                    <>
                      <CheckCircle2 className="h-5 w-5" />
                      已報名今日共食
                    </>
                  ) : (
                    <>
                      <Users className="h-5 w-5" />
                      我也要一起坐下來吃
                    </>
                  )}
                </button>
              </div>
              <p className="mt-3 text-base text-[#1F1D1A]">{activeGroup.hostNote}</p>
              <a
                href={`https://line.me/R/share?text=${encodeURIComponent(
                  `【紅蜻蜓共食邀請】${activeGroup.name}\n時間：${activeGroup.schedule}\n地點：${
                    activeGroup.meetupStoreName || '附近有座位的超商'
                  }\n今天想吃：${activeGroup.favoriteDish}\n${activeGroup.hostNote}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#06C755] px-5 py-2.5 text-base font-bold text-white hover:bg-[#05A847]"
              >
                <MessageSquarePlus className="h-5 w-5" />
                用 LINE 邀鄰居
              </a>

              {/* Safe two-step inline disband option for user-created circles */}
              {activeGroup.isUserCreated && (
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#E7DFD5] pt-3">
                  {confirmDeleteId === activeGroup.id ? (
                    <>
                      <span className="text-sm font-bold text-[#9E2D1E]">
                        確定要解散這個共食圈嗎？
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-lg border border-[#D8CFC4] bg-white px-3 py-1 text-sm font-bold text-[#575049]"
                      >
                        保留
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const remaining = groups.find((g) => g.id !== activeGroup.id);
                          onDeleteGroup(activeGroup.id);
                          setConfirmDeleteId(null);
                          if (remaining) setActiveGroupId(remaining.id);
                        }}
                        className="min-h-[40px] rounded-lg bg-[#9E2D1E] px-3.5 py-1 text-sm font-bold text-white"
                      >
                        確認解散
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeGroup.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E7DFD5] bg-white px-3 py-1 text-sm font-bold text-[#575049] hover:border-[#C83E2B] hover:text-[#C83E2B]"
                    >
                      <Trash2 className="h-4 w-4" />
                      解散我發起的共食圈
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-base font-bold text-[#1F1D1A]">打卡紀錄（存在這支手機上）</h4>
              <div className="mt-3 space-y-3">
                {activeGroup.recentCheckins.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-xl border border-[#E7DFD5] bg-[#FFFFFF] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-[#1F1D1A]">{entry.author}</span>
                      <span className="text-[#575049]">
                        {entry.storeName} · {entry.timeAgo}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-[#2E6F40]">點選組合：{entry.dish}</p>
                    <p className="mt-1.5 text-base leading-relaxed text-[#1F1D1A]">
                      「{entry.comment}」
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Quick Check-in Form + Nearby Seated Stores */}
          <div className="space-y-4 lg:col-span-5">
            <form
              onSubmit={handleSubmitCheckin}
              className="rounded-2xl border border-[#D8CFC4] bg-[#FAF7F2] p-4 sm:p-5"
            >
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 text-[#C83E2B]" />
                <h4 className="text-lg font-bold text-[#1F1D1A]">分享今日尋味打卡</h4>
              </div>
              <p className="mt-1 text-sm text-[#575049]">
                目前帶入：{activeGroup.meetupStoreName || selectedStore?.name || '巷口門市'} ·{' '}
                {selectedCombo?.title || activeGroup.favoriteDish}
              </p>

              <div className="mt-3 space-y-3">
                <div>
                  <label htmlFor="rd-author" className="block text-sm font-bold text-[#1F1D1A]">
                    您的稱呼
                  </label>
                  <input
                    id="rd-author"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="mt-1 min-h-[48px] w-full rounded-xl border border-[#D8CFC4] bg-white px-3.5 text-base text-[#1F1D1A]"
                  />
                </div>

                <div>
                  <label htmlFor="rd-comment" className="block text-sm font-bold text-[#1F1D1A]">
                    味道與座位心得（選填）
                  </label>
                  <textarea
                    id="rd-comment"
                    rows={3}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="例如：鮮菇湯加薑絲味道很香，走四分鐘就能坐著吃！"
                    className="mt-1 w-full rounded-xl border border-[#D8CFC4] bg-white p-3 text-base text-[#1F1D1A]"
                  />
                </div>

                <button
                  type="submit"
                  className="min-h-[52px] w-full rounded-xl bg-[#C83E2B] px-5 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#9E2D1E]"
                >
                  送出打卡・邀請鄰居一起吃
                </button>

                {justPosted && (
                  <p className="text-sm font-bold text-[#2E6F40]">
                    已成功張貼到「{activeGroup.name}」！感謝您的分享。
                  </p>
                )}
              </div>
            </form>

            {/* Seated Nearby Stores Shortcut */}
            <div className="rounded-2xl border border-[#E7DFD5] bg-[#FFFFFF] p-4">
              <h4 className="text-base font-bold text-[#1F1D1A]">附近適合坐著共食的超商</h4>
              <div className="mt-2.5 space-y-2">
                {seatedStores.length === 0 && (
                  <p className="text-sm text-[#575049]">
                    附近門市的圖資都沒有標示座位資訊，建議先打電話或請家人確認。
                  </p>
                )}
                {seatedStores.slice(0, 3).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStoreForRadar(st)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-2 rounded-xl border border-[#E7DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-left hover:border-[#C83E2B]"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-base font-bold leading-snug text-[#1F1D1A]">
                        {st.name}
                      </p>
                      <p className="mt-0.5 break-words text-xs leading-relaxed text-[#575049]">
                        約 {st.elderlyMinutes} 分鐘 · 🪑 圖資標示有座位
                        {st.accessibility.restroom === true ? ' · 🚻 有廁所' : ''}
                      </p>
                    </div>
                    <MapPin className="h-5 w-5 shrink-0 text-[#C83E2B]" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
