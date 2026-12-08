import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  Compass,
  Map,
  Swords,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'BASIC' | 'STOCK' | 'BATTLE' | 'TILES'>('BASIC');

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dq-window-gold rounded-2xl max-w-2xl w-full p-5 space-y-4 max-h-[88vh] flex flex-col bg-[var(--bg-surface)]"
      >
        <div className="flex items-center justify-between border-b border-white/20 pb-2.5">
          <h2 className="font-dq font-black text-lg text-[var(--text-gold)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-300" />
            イタダキ・クロニクル あそびかたガイド
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="dq-cmd px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/70 font-bold text-xs inline-flex items-center gap-1 min-h-[36px]"
          >
            <X className="w-4 h-4" />
            とじる
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'BASIC' as const, label: '基本と勝利条件', Icon: Trophy },
            { id: 'STOCK' as const, label: '株・増資・配当', Icon: TrendingUp },
            { id: 'BATTLE' as const, label: 'バトル・27職業', Icon: Swords },
            { id: 'TILES' as const, label: 'マスと空き地', Icon: Map },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`dq-cmd shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold border transition inline-flex items-center gap-1.5 min-h-[38px] ${
                tab === id
                  ? 'bg-amber-400 text-slate-950 border-white shadow font-black'
                  : 'bg-[var(--bg-elevated)] text-slate-200 border-slate-700 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 space-y-3 text-xs sm:text-sm text-slate-200 pr-1">
          {tab === 'BASIC' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-gold)]/50">
                <div className="font-dq font-black text-[var(--text-gold)] mb-1 inline-flex items-center gap-1.5">
                  <Target className="w-4 h-4" />
                  勝利条件
                </div>
                <p className="leading-relaxed">
                  <strong className="text-white">目標資産モード</strong>：総資産（現金＋店舗＋株＋装備価値の半額）が目標額を超えた状態で「銀行」を通過・停止すると優勝します。
                  <br />
                  <strong className="text-white">規定ターンモード</strong>：最終ターン終了時に総資産1位のプレイヤーが優勝します。
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-sky-400/50 space-y-1.5">
                <div className="font-dq font-black text-sky-300 inline-flex items-center gap-1.5">
                  <Compass className="w-4 h-4" />
                  盤面の進み方
                </div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>今来た方向へはUターンできません（コマの隣の矢印で進行方向を確認できます）。</li>
                  <li>一本道は自動移動し、<strong className="text-white">分岐点では停止して盤面上の方向矢印から選択</strong>します。</li>
                  <li>♠ ♥ ♦ ♣ の4マークを集めて銀行を通過すると、サラリー（順位補正あり）＆経験値が獲得できます。</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'STOCK' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-emerald-400/50 space-y-1.5">
                <div className="font-dq font-black text-emerald-300 inline-flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4" />
                  株で資産を増やすコツ
                </div>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong className="text-amber-200">先に株を買ってから増資</strong>：同じエリアの株を買ったあとに自分のお店へ増資すると、株価が上がって保有株の評価益も増加します。</li>
                  <li><strong className="text-amber-200">相乗り配当（上限25%）</strong>：誰かがお店で買い物料を払うと、エリア株主全員に保有株数比率に応じた配当（合計最大25%上限）が支払われます。</li>
                  <li><strong className="text-amber-200">連鎖＆増資上限倍率</strong>：同エリア所有数に応じて買い物料倍率（1軒1.0倍 / 2軒1.4倍 / 3軒2.0倍 / 4軒+2.8倍）と増資上限倍率（2.0 / 2.8 / 4.0 / 5.2倍）が上昇します。</li>
                  <li><strong className="text-amber-200">10株売買で相場変動</strong>：10株以上買うと株価が上がり、10株以上売ると下がります。</li>
                  <li><strong className="text-amber-200">資金不足時は1株単位で売却可能</strong>：支払い不足時も必要な分だけ株を売却できます。</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'BATTLE' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-slate-700 space-y-2">
                <div className="font-dq font-black text-[var(--text-gold)] inline-flex items-center gap-1.5">
                  <Swords className="w-4 h-4" />
                  読み合い三すくみ相性
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-slate-700">
                    <strong className="text-rose-300">必殺とくぎ</strong> ＞ <strong className="text-sky-300">ぼうぎょ</strong>（防御を砕く）
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-slate-700">
                    <strong className="text-amber-300">カウンター</strong> ＞ <strong className="text-rose-300">必殺とくぎ</strong>（倍返し）
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-slate-700">
                    <strong className="text-blue-200">たたかう</strong> ＞ <strong className="text-amber-300">カウンター</strong>（反撃を潰す）
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-slate-700">
                    <strong className="text-violet-300">魔法バリア</strong> ＞ <strong className="text-purple-300">じゅもん</strong>（軽減＆反射）
                  </div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-indigo-400/50 space-y-1.5">
                <div className="font-dq font-black text-sky-300">全27職業＆激レア武具の入手</div>
                <p className="leading-relaxed">
                  基本職・上級職・最上位職に加え、宝箱・カジノ・チャンスで「さとり／設計図」を入手すると隠し職3種が解放されます（<strong className="text-amber-200">Lv5以上で転職可能</strong>）。
                </p>
                <p className="text-amber-200">
                  非売品レア武具（SR特別品 / SSR / UR）は宝箱・モンスター討伐・チャンス・カジノ特賞（純利益1,000G以上・1試合最大2回）で獲得できます。
                </p>
              </div>
            </div>
          )}

          {tab === 'TILES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-amber-400/50">
                <strong className="font-dq text-[var(--text-gold)]">銀行</strong>：4マーク達成でサラリー＆EXP、株購入、増資、転職、出張ショップ利用可能。
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-emerald-400/50">
                <strong className="font-dq text-emerald-300 inline-flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  空き地4施設
                </strong>：関所（30〜120G通過料）／税務署（現金12%・上限450G）／魔導塔（全回復＆呪い・駐留浄化）／ギルド支部（株＆無料転職）。
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-rose-400/50">
                <strong className="font-dq text-rose-300">モンスター</strong>：バトル勝利で現金・EXP・非売品レア武具ドロップの機会。試合進行度に応じて時代（Era）が進行。
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-fuchsia-400/50">
                <strong className="font-dq text-fuchsia-300">カジノ / チャンス</strong>：変動倍率ハイ＆ロー、45/45/10ルーレット、スロット、レースで一攫千金が狙えます。
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
