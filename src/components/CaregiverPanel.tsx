import { useState } from 'react';
import { HeartHandshake, Plus, Trash2 } from 'lucide-react';
import type { CaregiverContact, SafetyCheckin } from '../types/redDragonfly';

interface CaregiverPanelProps {
  caregivers: CaregiverContact[];
  onAddCaregiver: (name: string, relation: string) => void;
  onRemoveCaregiver: (id: string) => void;
  checkins: SafetyCheckin[];
  onReport: (kind: SafetyCheckin['kind']) => void;
  onClearCheckins: () => void;
}

const KIND_META: Record<SafetyCheckin['kind'], { label: string; emoji: string; className: string }> = {
  depart: { label: '我出門了', emoji: '🚶', className: 'bg-[#06C755] hover:bg-[#05A847] text-white' },
  arrive: { label: '我到店了', emoji: '🏪', className: 'bg-[#06C755] hover:bg-[#05A847] text-white' },
  finish: { label: '我買好了', emoji: '😋', className: 'bg-[#06C755] hover:bg-[#05A847] text-white' },
  help: { label: '我需要幫忙', emoji: '🆘', className: 'bg-[#B91C1C] hover:bg-[#991B1B] text-white' },
};

const RELATION_PRESETS = ['女兒', '兒子', '媳婦', '孫子女', '社工', '鄰居'];

function formatTime(ts: number): string {
  const d = new Date(ts);
  const sameDay = new Date().toDateString() === d.toDateString();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return sameDay ? `今天 ${hm}` : `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
}

/**
 * 家人報平安：長輩一鍵把「出門／到店／買好了／需要幫忙」傳到 LINE。
 * 不需要註冊、不需要後台，也不蒐集個資；紀錄只存在這支手機。
 */
export function CaregiverPanel({
  caregivers,
  onAddCaregiver,
  onRemoveCaregiver,
  checkins,
  onReport,
  onClearCheckins,
}: CaregiverPanelProps) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('女兒');

  return (
    <section className="rounded-2xl border-2 border-[#06C755] bg-[#F0FBF4] p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <HeartHandshake className="h-6 w-6 text-[#047A35]" />
        <h2 className="font-serif text-xl font-bold text-[#1F1D1A]">跟家人報平安</h2>
      </div>
      <p className="mt-1 text-base text-[#1F1D1A]">
        按一下就會打開 LINE，選「家人報平安」群組送出。家人不用裝任何 App。
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {(Object.keys(KIND_META) as SafetyCheckin['kind'][]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onReport(k)}
            className={`flex min-h-[64px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-lg font-bold ${KIND_META[k].className}`}
          >
            <span aria-hidden="true">{KIND_META[k].emoji}</span>
            {KIND_META[k].label}
          </button>
        ))}
      </div>

      {/* 家人名單：只用來在訊息開頭稱呼，不存電話、不上傳 */}
      <div className="mt-5 rounded-xl border border-[#BFE8CF] bg-white p-4">
        <p className="text-base font-bold text-[#1F1D1A]">我的家人／照顧者</p>
        {caregivers.length === 0 ? (
          <p className="mt-1 text-sm text-[#575049]">還沒有設定。可以請家人或社工幫忙填。</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {caregivers.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 text-base">
                <span>
                  <strong>{c.name}</strong>（{c.relation}）
                </span>
                <button
                  type="button"
                  aria-label={`移除 ${c.name}`}
                  onClick={() => onRemoveCaregiver(c.id)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#575049] hover:bg-[#FAF7F2]"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onAddCaregiver(name.trim(), relation);
            setName('');
          }}
        >
          <label className="flex min-w-[120px] flex-1 flex-col text-sm font-bold text-[#575049]">
            稱呼
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例：小美"
              className="mt-1 min-h-[48px] rounded-lg border border-[#D8CFC4] px-3 text-base text-[#1F1D1A]"
            />
          </label>
          <label className="flex flex-col text-sm font-bold text-[#575049]">
            關係
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="mt-1 min-h-[48px] rounded-lg border border-[#D8CFC4] bg-white px-3 text-base text-[#1F1D1A]"
            >
              {RELATION_PRESETS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center gap-1 rounded-lg bg-[#1F1D1A] px-4 text-base font-bold text-white"
          >
            <Plus className="h-5 w-5" />
            加入
          </button>
        </form>
      </div>

      {/* 報平安紀錄 */}
      <div className="mt-4">
        <div className="flex items-center justify-between">
          <p className="text-base font-bold text-[#1F1D1A]">最近報平安紀錄</p>
          {checkins.length > 0 && (
            <button
              type="button"
              onClick={onClearCheckins}
              className="min-h-[44px] px-2 text-sm font-bold text-[#575049] underline underline-offset-4"
            >
              清除紀錄
            </button>
          )}
        </div>
        {checkins.length === 0 ? (
          <p className="mt-1 text-sm text-[#575049]">還沒有紀錄。</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {checkins.slice(0, 6).map((c) => (
              <li key={c.id} className="rounded-lg bg-white px-3 py-2 text-sm text-[#1F1D1A]">
                <span className="font-bold tabular-nums">{formatTime(c.at)}</span> · {KIND_META[c.kind].emoji}{' '}
                {KIND_META[c.kind].label}
                {c.storeName ? `（${c.storeName}）` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>

      <details className="mt-4 rounded-xl bg-white p-4 text-sm leading-relaxed text-[#1F1D1A]">
        <summary className="min-h-[44px] cursor-pointer text-base font-bold">給家人／照顧者的設定說明</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>在 LINE 建一個「家人報平安」群組，把長輩和家人都加進去。</li>
          <li>長輩第一次按報平安時，選這個群組送出；之後 LINE 會把它排在最上面。</li>
          <li>「我需要幫忙」會附上長輩目前位置的地圖連結，家人點開就能看到。</li>
          <li>如果約定時間沒收到「我買好了」，可以主動打電話關心。</li>
        </ol>
      </details>
    </section>
  );
}
