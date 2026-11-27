import { Check, SlidersHorizontal, X } from 'lucide-react';
import { PROFILE_PRESETS } from '../data/redDragonflyData';
import type { DietaryProfile, ProfilePresetId } from '../types/redDragonfly';

interface DietaryProfileModalProps {
  open: boolean;
  profile: DietaryProfile;
  onChange: (next: DietaryProfile) => void;
  onClose: () => void;
}

export function DietaryProfileModal({
  open,
  profile,
  onChange,
  onClose,
}: DietaryProfileModalProps) {
  if (!open) return null;

  const applyPreset = (presetId: Exclude<ProfilePresetId, 'custom'>) => {
    onChange({
      preset: presetId,
      ...PROFILE_PRESETS[presetId].values,
    });
  };

  const patchProfile = (patch: Partial<DietaryProfile>) => {
    onChange({
      ...profile,
      ...patch,
      preset: 'custom',
    });
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#1F1D1A]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#D8CFC4] bg-[#FAF7F2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7DFD5] bg-[#FFFFFF] px-6 py-4">
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="h-6 w-6 text-[#C83E2B]" />
            <div>
              <h2 id="profile-modal-title" className="font-serif text-xl font-bold text-[#1F1D1A]">
                個人飲食攝取背景設定
              </h2>
              <p className="text-sm text-[#575049]">
                設定一次即可自動套用於味蕾復健與附近超商的所有餐點組合推薦
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉設定視窗"
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A] hover:bg-[#EFE8DC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Quick Health Presets */}
          <section>
            <h3 className="text-base font-bold text-[#1F1D1A]">1. 快速套用常見保養模式</h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {(Object.keys(PROFILE_PRESETS) as Exclude<ProfilePresetId, 'custom'>[]).map((key) => {
                const item = PROFILE_PRESETS[key];
                const active = profile.preset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`flex min-h-[72px] flex-col justify-center rounded-xl border-2 p-3.5 text-left transition-colors ${
                      active
                        ? 'border-[#C83E2B] bg-[#FFF5F3]'
                        : 'border-[#D8CFC4] bg-[#FFFFFF] hover:border-[#A89B8C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-[#1F1D1A]">{item.label}</span>
                      {active && <Check className="h-5 w-5 text-[#C83E2B]" />}
                    </div>
                    <span className="mt-1 text-sm text-[#575049]">{item.summary}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Individual Intake Guardrails */}
          <section className="space-y-4 rounded-2xl border border-[#E7DFD5] bg-[#FFFFFF] p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#1F1D1A]">2. 自訂每餐攝取上限與目標</h3>

            {/* Sodium Limit */}
            <div>
              <p className="text-sm font-bold text-[#1F1D1A]">每餐鈉含量上限（由系統自動把關，不需現場調鹽）</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { val: 450, label: '嚴格 ≤ 450mg' },
                  { val: 650, label: '低鈉 ≤ 650mg' },
                  { val: 800, label: '標準 ≤ 800mg' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patchProfile({ sodiumLimitMg: opt.val })}
                    className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-sm font-bold tabular-nums ${
                      profile.sodiumLimitMg === opt.val
                        ? 'border-[#C83E2B] bg-[#C83E2B] text-white'
                        : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sugar Limit */}
            <div>
              <p className="text-sm font-bold text-[#1F1D1A]">每餐糖分上限</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { val: 8, label: '控糖 ≤ 8g' },
                  { val: 12, label: '減糖 ≤ 12g' },
                  { val: 20, label: '一般 ≤ 20g' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patchProfile({ sugarLimitG: opt.val })}
                    className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-sm font-bold tabular-nums ${
                      profile.sugarLimitG === opt.val
                        ? 'border-[#C83E2B] bg-[#C83E2B] text-white'
                        : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Protein Target */}
            <div>
              <p className="text-sm font-bold text-[#1F1D1A]">每餐蛋白質最低目標（預防肌少）</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { val: 15, label: '基礎 ≥ 15g' },
                  { val: 20, label: '穩健 ≥ 20g' },
                  { val: 25, label: '增肌 ≥ 25g' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patchProfile({ proteinTargetG: opt.val })}
                    className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-sm font-bold tabular-nums ${
                      profile.proteinTargetG === opt.val
                        ? 'border-[#2E6F40] bg-[#2E6F40] text-white'
                        : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Budget Ceiling */}
            <div>
              <p className="text-sm font-bold text-[#1F1D1A]">單餐經費預算上限</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { val: 100, label: '百元內 NT$100' },
                  { val: 120, label: '輕鬆 NT$120' },
                  { val: 150, label: '豐盛 NT$150' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => patchProfile({ budgetLimitNtd: opt.val })}
                    className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-sm font-bold tabular-nums ${
                      profile.budgetLimitNtd === opt.val
                        ? 'border-[#B45309] bg-[#B45309] text-white'
                        : 'border-[#D8CFC4] bg-[#FAF7F2] text-[#1F1D1A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Chewing & Avoidance Preferences */}
          <section className="rounded-2xl border border-[#E7DFD5] bg-[#FFFFFF] p-4 sm:p-5">
            <h3 className="text-base font-bold text-[#1F1D1A]">3. 質地需求與飲食避開條件</h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {[
                {
                  key: 'softTextureOnly' as const,
                  label: '軟質好咀嚼優先',
                  desc: '優先嫩豆腐、溫湯、蒸地瓜與舒肥嫩肉',
                },
                {
                  key: 'vegetarian' as const,
                  label: '蛋奶／植物蛋白優先',
                  desc: '超商推薦自動排除雞肉等肉品',
                },
                {
                  key: 'avoidDairy' as const,
                  label: '避開乳製品（乳糖不耐）',
                  desc: '飲品一律以無糖溫豆漿或清湯替代',
                },
                {
                  key: 'avoidSeafood' as const,
                  label: '避開海鮮魚類',
                  desc: '排除魚類主餐，保留豆蛋雞胸選項',
                },
              ].map((item) => {
                const on = profile[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => patchProfile({ [item.key]: !on })}
                    className={`flex min-h-[64px] items-start justify-between gap-3 rounded-xl border-2 p-3.5 text-left ${
                      on ? 'border-[#2E6F40] bg-[#F2F8F3]' : 'border-[#D8CFC4] bg-[#FAF7F2]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-[#1F1D1A]">{item.label}</p>
                      <p className="mt-0.5 text-xs text-[#575049]">{item.desc}</p>
                    </div>
                    <span
                      className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${
                        on
                          ? 'border-[#2E6F40] bg-[#2E6F40] text-white'
                          : 'border-[#BDB2A4] bg-white text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#E7DFD5] bg-[#FFFFFF] px-6 py-4">
          <p className="text-sm font-medium text-[#575049]">
            設定已即時儲存，系統將依此篩選附近超商商品。
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[50px] rounded-xl bg-[#C83E2B] px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#9E2D1E] whitespace-nowrap shrink-0"
          >
            套用並返回
          </button>
        </div>
      </div>
    </div>
  );
}
