import React, { useState } from 'react';
import { BookOpen, Swords, TrendingUp, Trophy } from 'lucide-react';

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
      className="fixed inset-0 z-[60] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dq-window rounded-2xl max-w-2xl w-full p-5 space-y-4 max-h-[88vh] flex flex-col"
      >
        <div className="flex items-center justify-between border-b border-white/25 pb-2.5">
          <h2 className="font-dq font-black text-lg text-amber-300 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-300" />
            イタダキ・クロニクル あそびかたガイド
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="dq-cmd font-dq px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/60 font-bold text-xs"
          >
            ▶ とじる
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'BASIC' as const, label: '🏆 基本と勝ち方', icon: Trophy },
            { id: 'STOCK' as const, label: '📈 株と増資・1株清算', icon: TrendingUp },
            { id: 'BATTLE' as const, label: '⚔️ バトル・18職業・レア武具', icon: Swords },
            { id: 'TILES' as const, label: '🗺 マスと空き地', icon: BookOpen },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`dq-cmd font-dq shrink-0 px-3 py-1.5 rounded-lg text-xs font-black border transition ${
                tab === t.id
                  ? 'bg-amber-400 text-slate-950 border-white shadow'
                  : 'bg-slate-900 text-slate-200 border-white/30 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 space-y-3 text-xs sm:text-sm text-slate-200 pr-1">
          {tab === 'BASIC' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-900 border border-amber-400/60">
                <div className="font-dq font-black text-amber-300 mb-1">🎯 勝利条件</div>
                <p className="leading-relaxed">
                  <strong className="text-white">目標資産モード</strong>：総資産（現金＋店舗＋株＋装備価値の半額）が目標額を超えた状態で「銀行」を通過・停止すると優勝！
                  <br />
                  <strong className="text-white">規定ターンモード</strong>：最終ターン終了時に総資産1位のプレイヤーが優勝！
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-sky-400/50 space-y-1.5">
                <div className="font-dq font-black text-sky-300">🧭 盤面の進み方</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>今来た方向へはUターンできません（コマの隣の矢印で進む方向が分かります）。</li>
                  <li>一本道は1マスずつ自動移動し、<strong className="text-white">分岐点に来ると停止して矢印で方向を選択</strong>します。</li>
                  <li>♠ ♥ ♦ ♣ の4マークを集めて銀行を通過すると、高額サラリー＆経験値がもらえます！</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'STOCK' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-900 border border-emerald-400/60 space-y-1.5">
                <div className="font-dq font-black text-emerald-300">💡 株で爆発的に資産を増やすコツ</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong className="text-amber-200">先に株を買ってから増資！</strong>：同じエリアの株を買ったあとに自分のお店へ増資すると、株価が上がって保有株の価値も一気に増えます。</li>
                  <li><strong className="text-amber-200">相乗り配当（20%）</strong>：誰かがお店で買い物料を払うと、そのエリアの株主全員に買い物料の20%が配当されます！（商人は受取+20%）</li>
                  <li><strong className="text-amber-200">エリア独占ボーナス</strong>：エリア内すべての店を独占すると買い物料3.4倍＆株価+15%！</li>
                  <li><strong className="text-amber-200">10株売買で相場操作</strong>：一度に10株以上買うと株価が上がり、10株以上売ると下がります（毎ラウンド緩やかに適正値へ戻ります）。</li>
                  <li><strong className="text-amber-200">資金不足時は1株単位で売却OK</strong>：支払いでお金が足りない時も、必要な分だけ1株ずつ株を売って切り抜けられます！</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'BATTLE' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-900 border border-white/30 space-y-2">
                <div className="font-dq font-black text-amber-300">⚔️ 読み合い三すくみ相性</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg bg-slate-950 border border-white/20">
                    <strong>💥 必殺とくぎ</strong> ＞ <strong>🛡 ぼうぎょ</strong>（防御を砕く！）
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-white/20">
                    <strong>⚡ カウンター</strong> ＞ <strong>💥 必殺とくぎ</strong>（倍返し！）
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-white/20">
                    <strong>⚔️ たたかう</strong> ＞ <strong>⚡ カウンター</strong>（潰す！）
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-white/20">
                    <strong>🔮 魔法バリア</strong> ＞ <strong>✨ じゅもん</strong>（軽減＆反射）
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-indigo-400/50 space-y-1.5">
                <div className="font-dq font-black text-sky-300">👑 全18職業＆激レア武具の入手</div>
                <p className="leading-relaxed">
                  基本7職（戦士・魔法使い・盗賊・僧侶・武闘家・商人・遊び人）から上級8職、さらに最上位3職（<strong className="text-amber-200">勇者・ゴッドハンド・天地雷鳴士</strong>）へ転職可能！遊び人はLv.4で賢者やスーパースターにもなれます。
                </p>
                <p className="text-amber-200">
                  ✨ 強いレア武具（SR特別品 / SSR / UR）はお店では買えません！<strong>宝箱・モンスター討伐・チャンス・カジノ特賞</strong>のラッキーで狙おう！
                </p>
              </div>
            </div>
          )}

          {tab === 'TILES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-900 border border-amber-400/50">
                <strong className="font-dq text-amber-300">🏦 銀行</strong>：4マーク達成でサラリー＆EXP、株購入、増資、転職、出張ショップ利用可能。
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-emerald-400/50">
                <strong className="font-dq text-emerald-300">🏗 空き地4施設</strong>：関所（通過料）／税務署（現金15%）／魔導塔（全回復＆呪い浄化）／ギルド支部（株＆無料転職）。
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-rose-400/50">
                <strong className="font-dq text-rose-300">⚔️ モンスター</strong>：バトル勝利で現金・EXP・非売品レア武具をドロップするチャンス！
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-fuchsia-400/50">
                <strong className="font-dq text-fuchsia-300">🎰 カジノ / 🃏 チャンス</strong>：ミニゲーム大勝で激レア武具の特賞や大逆転イベントが発動！
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
