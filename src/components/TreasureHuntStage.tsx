import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Navigation,
  ShoppingBasket,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { CHAIN_METADATA } from '../data/redDragonflyData';
import type { DietaryProfile, NearbyStore, StoreCombo } from '../types/redDragonfly';
import {
  accessLabel,
  buildExternalNavUrl,
  getBearingDirectionZh,
  playGentleChime,
  speakSeniorVoice,
} from '../utils/geoAndSpeech';

interface TreasureHuntStageProps {
  store: NearbyStore | null;
  combo: StoreCombo | null;
  userLat: number;
  userLng: number;
  profile: DietaryProfile;
  checkedItemIds: string[];
  onToggleItem: (itemId: string, itemName: string) => void;
  onResetChecks: () => void;
  onGoToCommunity: () => void;
  /** 傳 LINE 跟家人報平安：出門／到店／吃完 */
  onReportSafety: (kind: 'depart' | 'arrive' | 'finish' | 'help') => void;
  mobilityLabel: string;
  onBackToRadar: () => void;
  voiceEnabled: boolean;
  soundEnabled: boolean;
}

export function TreasureHuntStage({
  store,
  combo,
  userLat,
  userLng,
  profile,
  checkedItemIds,
  onToggleItem,
  onResetChecks,
  onGoToCommunity,
  onReportSafety,
  mobilityLabel,
  onBackToRadar,
  voiceEnabled,
  soundEnabled,
}: TreasureHuntStageProps) {
  const [phase, setPhase] = useState<'route' | 'hunt'>('route');
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  if (!store || !combo) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-8 text-center">
        <ShoppingBasket className="h-12 w-12 text-[#C83E2B]" />
        <h2 className="mt-4 font-serif text-2xl font-bold text-[#1F1D1A]">尚未選定要前往的超商門市</h2>
        <p className="mt-2 max-w-md text-base text-[#575049]">
          請先在「近距尋味雷達」挑選一間巷口門市與為您客製的營養組合，再開啟尋寶卡。
        </p>
        <button
          type="button"
          onClick={onBackToRadar}
          className="mt-6 min-h-[52px] rounded-xl bg-[#C83E2B] px-6 py-3 text-base font-bold text-white transition-colors hover:bg-[#9E2D1E]"
        >
          回到近距尋味雷達
        </button>
      </div>
    );
  }

  const directionZh = getBearingDirectionZh(userLat, userLng, store.lat, store.lng);
  const navUrl = buildExternalNavUrl(store.lat, store.lng, store.name);
  const chainMeta = CHAIN_METADATA[store.chain];
  const checkedCount = combo.items.filter((i) => checkedItemIds.includes(i.id)).length;
  const allDone = combo.items.length > 0 && checkedCount === combo.items.length;

  const speakRouteGuide = () => {
    playGentleChime('tap', soundEnabled);
    const facilities: string[] = [];
    if (store.accessibility.stepFree === true) facilities.push('圖資標示門口無階梯');
    if (store.accessibility.seating === true) facilities.push('圖資標示有內用座位');
    if (store.accessibility.restroom === true) facilities.push('圖資標示有洗手間');
    if (facilities.length === 0) facilities.push('這間店的座位和廁所資訊不確定，出門前可以先上個廁所');
    const itemList = combo.items.map((x) => x.shortLabel).join('、');
    speakSeniorVoice(
      `現在為您語音報路。請從目前位置往${directionZh}方向慢慢走，大約 ${store.elderlyMinutes} 分鐘就會抵達${store.name}。${facilities.join('，')}。今天要買的 ${combo.items.length} 樣食物是：${itemList}，總金額 ${combo.totalEffectivePrice} 元。`,
      true
    );
  };

  const handleArrived = () => {
    playGentleChime('check', soundEnabled);
    setPhase('hunt');
    onReportSafety('arrive');
    if (voiceEnabled) {
      const names = combo.items.map((i) => i.shortLabel).join('和');
      speakSeniorVoice(
        `歡迎抵達${store.name}！超商尋寶卡已打開，今天只要照著大照片拿${names}，拿完一項點一下打勾就可以了。`,
        true
      );
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto rounded-2xl border border-[#D8CFC4] bg-[#FFFFFF] p-4 sm:p-6">
      {/* Phase Switcher: Walking Guide vs Store Treasure Hunt Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7DFD5] pb-4">
        <div>
          <p className="text-sm font-medium text-[#575049]">
            {chainMeta.displayName} · {mobilityLabel}約 {store.elderlyMinutes} 分鐘 · {store.address}
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold text-[#1F1D1A]">{store.name}</h2>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-[#F2ECE3] p-1">
          <button
            type="button"
            onClick={() => setPhase('route')}
            className={`min-h-[48px] rounded-lg px-4 py-2 text-base font-bold transition-colors whitespace-nowrap shrink-0 ${
              phase === 'route'
                ? 'bg-[#FFFFFF] text-[#C83E2B] shadow-sm'
                : 'text-[#575049] hover:text-[#1F1D1A]'
            }`}
          >
            1. 語音報路
          </button>
          <button
            type="button"
            onClick={() => setPhase('hunt')}
            className={`min-h-[48px] rounded-lg px-4 py-2 text-base font-bold transition-colors whitespace-nowrap shrink-0 ${
              phase === 'hunt'
                ? 'bg-[#C83E2B] text-white shadow-sm'
                : 'text-[#575049] hover:text-[#1F1D1A]'
            }`}
          >
            2. 超商尋寶卡 ({checkedCount}/{combo.items.length})
          </button>
        </div>
      </div>

      {phase === 'route' ? (
        <div className="flex flex-1 flex-col justify-between gap-5">
          <div className="rounded-2xl border border-[#E7DFD5] bg-[#FAF7F2] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-base font-bold text-[#575049]">生活化步行導引</span>
              <span className="text-2xl font-extrabold tabular-nums text-[#C83E2B]">
                {mobilityLabel}約 {store.elderlyMinutes} 分鐘
              </span>
            </div>
            <p className="mt-3 text-lg leading-relaxed text-[#1F1D1A]">
              從您現在的位置往 <strong className="text-[#C83E2B]">{directionZh}方向</strong> 走約{' '}
              <strong className="tabular-nums">{store.walkMeters} 公尺</strong>，即可抵達{' '}
              <strong>{store.name}</strong>。
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-base font-medium text-[#1F1D1A]">
              {(['seating', 'stepFree', 'restroom'] as const).map((k) => (
                <span key={k}>{accessLabel(store.accessibility[k], k).text}</span>
              ))}
            </div>
            <p className="mt-2 text-sm text-[#575049]">
              「未知」代表地圖資料沒有標示，不代表沒有；出門前先上個廁所比較安心。
            </p>
            <button
              type="button"
              onClick={() => onReportSafety('depart')}
              className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#06C755] px-5 py-3 text-lg font-bold text-white hover:bg-[#05A847]"
            >
              📣 告訴家人：我出門了
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={speakRouteGuide}
              className="flex min-h-[58px] items-center justify-center gap-2.5 rounded-xl border-2 border-[#C83E2B] bg-[#FFF5F3] px-5 py-3 text-lg font-bold text-[#C83E2B] transition-colors hover:bg-[#FDE8E4]"
            >
              <Volume2 className="h-6 w-6" />
              語音報路給我聽
            </button>

            <a
              href={navUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[58px] items-center justify-center gap-2.5 rounded-xl border border-[#D8CFC4] bg-[#FFFFFF] px-5 py-3 text-lg font-bold text-[#1F1D1A] transition-colors hover:bg-[#F2ECE3]"
            >
              <Navigation className="h-5 w-5 text-[#2E6F40]" />
              開啟手機地圖導航
              <ExternalLink className="h-4 w-4 text-[#575049]" />
            </a>
          </div>

          <button
            type="button"
            onClick={handleArrived}
            className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#2E6F40] px-6 py-3.5 text-xl font-bold text-white transition-colors hover:bg-[#235732]"
          >
            <ShoppingBasket className="h-6 w-6" />
            我到門市了・開啟超大圖「超商尋寶卡」
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          {/* Personalized Dietary Profile Guardrail Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C8DEC9] bg-[#F2F8F3] px-4 py-3 text-sm sm:text-base">
            <p className="font-bold text-[#1F4E2C]">
              已依您的背景設定客製：鈉 {combo.totalSodiumMg}mg（上限 {profile.sodiumLimitMg}mg）· 糖{' '}
              {combo.totalSugarG}g · 蛋白 {combo.totalProteinG}g · 總計 NT${combo.totalEffectivePrice}
            </p>
            <button
              type="button"
              onClick={speakRouteGuide}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#2E6F40] bg-white px-3 py-1.5 text-sm font-bold text-[#2E6F40] hover:bg-[#E7F3E9] whitespace-nowrap shrink-0"
            >
              <Volume2 className="h-4 w-4" />
              朗讀清單
            </button>
          </div>

          {/* Giant Real-Photo Product Cards */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {combo.items.map((item, idx) => {
              const checked = checkedItemIds.includes(item.id);
              const priceNow =
                combo.hasDiscountApplied && item.discountEligible
                  ? item.discountPrice
                  : item.originalPrice;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleItem(item.id, item.shortLabel)}
                  aria-pressed={checked}
                  className={`group flex flex-col overflow-hidden rounded-2xl border-2 text-left transition-all ${
                    checked
                      ? 'border-[#2E6F40] bg-[#F2F8F3]'
                      : 'border-[#D8CFC4] bg-[#FFFFFF] hover:border-[#C83E2B]'
                  }`}
                >
                  {/* Large 4:3 Real Product Photo with Zero-Broken-Image Fallback */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2ECE3]">
                    {!failedImgs[item.id] ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImgs((prev) => ({ ...prev, [item.id]: true }))}
                        className={`h-full w-full object-cover transition-transform duration-200 ${
                          checked ? 'opacity-75 grayscale-[25%]' : 'group-hover:scale-[1.03]'
                        }`}
                      />
                    ) : item.fallbackImage ? (
                      <img
                        src={item.fallbackImage}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full object-cover transition-transform duration-200 ${
                          checked ? 'opacity-75 grayscale-[25%]' : 'group-hover:scale-[1.03]'
                        }`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#EFE8DC] p-4 text-center">
                        <ShoppingBasket className="h-10 w-10 text-[#C83E2B]" />
                        <span className="mt-2 text-lg font-bold text-[#1F1D1A]">{item.shortLabel}</span>
                      </div>
                    )}

                    {/* Top-left order number + checked state */}
                    <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg bg-[#1F1D1A]/85 px-3 py-1 text-sm font-bold text-white">
                      <span>第 {idx + 1} 樣</span>
                      {checked && <span>· 已拿取</span>}
                    </div>

                    {combo.hasDiscountApplied && item.discountEligible && (
                      <div className="absolute right-3 top-3 rounded-lg bg-[#B45309] px-2.5 py-1 text-xs font-bold text-white">
                        {chainMeta.discountProgram}
                      </div>
                    )}
                  </div>

                  {/* Large Senior-Readable Product Info */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="text-xl font-bold leading-snug text-[#1F1D1A]">{item.name}</h3>
                      {item.isLive && (
                        <p className="mt-1 text-xs font-bold text-[#2E6F40]">
                          官方即時商品
                          {typeof item.liveQty === 'number' ? ` · 門市即時庫存 ${item.liveQty} 份` : ''}
                        </p>
                      )}
                      <p className="mt-1.5 text-sm font-bold text-[#9E2D1E]">
                        貨架位置：{item.shelfZone}
                      </p>
                      <p className="mt-1 text-sm text-[#575049]">{item.flavorNote}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E7DFD5] pt-3">
                      <div className="tabular-nums">
                        <span className="text-xl font-extrabold text-[#1F1D1A]">NT${priceNow}</span>
                        {priceNow < item.originalPrice && (
                          <span className="ml-2 text-sm text-[#575049] line-through">
                            NT${item.originalPrice}
                          </span>
                        )}
                      </div>

                      <div
                        className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-3.5 py-2 text-base font-bold ${
                          checked
                            ? 'bg-[#2E6F40] text-white'
                            : 'bg-[#FAF7F2] text-[#1F1D1A] border border-[#D8CFC4]'
                        }`}
                      >
                        {checked ? (
                          <>
                            <CheckCircle2 className="h-5 w-5" />
                            已放購物籃
                          </>
                        ) : (
                          <>
                            <Circle className="h-5 w-5 text-[#575049]" />
                            點一下打勾
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* All Items Collected Celebration + Community Co-Dining Invitation */}
          {allDone ? (
            <div className="mt-2 rounded-2xl border-2 border-[#2E6F40] bg-[#EEF7F0] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-2 text-lg font-extrabold text-[#1F4E2C]">
                    <Sparkles className="h-5 w-5 text-[#2E6F40]" />
                    太棒了！今天的尋寶清單全部拿齊囉！
                  </p>
                  <p className="mt-1 text-base text-[#1F1D1A]">
                    本餐共 NT${combo.totalEffectivePrice}
                    {combo.savedAmount > 0 ? `（友善折扣省下 NT$${combo.savedAmount}）` : ''}
                    。結帳時可以請店員幫忙加熱。
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetChecks}
                    className="min-h-[48px] rounded-xl border border-[#2E6F40] bg-white px-4 py-2 text-base font-bold text-[#2E6F40] hover:bg-[#E2F2E6]"
                  >
                    重新勾選
                  </button>
                  <button
                    type="button"
                    onClick={() => onReportSafety('finish')}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#06C755] px-5 py-2.5 text-base font-bold text-white hover:bg-[#05A847]"
                  >
                    📣 告訴家人：我買好了
                  </button>
                  <button
                    type="button"
                    onClick={onGoToCommunity}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#C83E2B] px-5 py-2.5 text-base font-bold text-white hover:bg-[#9E2D1E]"
                  >
                    <Users className="h-5 w-5" />
                    邀鄰居一起吃
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#575049]">
              <span>還差 {combo.items.length - checkedCount} 樣商品，拿完點一下圖片就會打勾。</span>
              <a
                href={navUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#C83E2B] underline underline-offset-4"
              >
                需要路線？開啟手機步行導航
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
