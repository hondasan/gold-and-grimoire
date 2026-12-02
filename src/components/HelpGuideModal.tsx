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
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-5 shadow-2xl border-4 border-sky-400 space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between">
          <h2 className="font-black text-lg text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-600" />
            イタダキ・クロニクル 遊び方ガイド
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs"
          >
            閉じる
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'BASIC' as const, label: '🏆 基本と勝ち方', icon: Trophy },
            { id: 'STOCK' as const, label: '📈 株と増資のコツ', icon: TrendingUp },
            { id: 'BATTLE' as const, label: '⚔️ バトルと転職', icon: Swords },
            { id: 'TILES' as const, label: '🗺 マスと空き地', icon: BookOpen },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-black transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-100 text-slate-700 hover:bg-sky-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 space-y-3 text-xs sm:text-sm text-slate-700 pr-1">
          {tab === 'BASIC' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300">
                <div className="font-black text-amber-900 mb-1">🎯 勝利条件</div>
                <p>
                  <strong>目標資産モード</strong>：総資産（現金＋店舗＋株＋装備価値の半額）が目標額を超えた状態で「銀行」を通過・停止すると優勝！
                  <br />
                  <strong>規定ターンモード</strong>：最終ターン終了時に総資産1位のプレイヤーが優勝！
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 space-y-1.5">
                <div className="font-black text-sky-900">🧭 盤面の進み方</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li>今来た方向へはUターンできません（コマの隣の矢印で進む方向が分かります）。</li>
                  <li>一本道は1マスずつ自動移動し、<strong>分岐点に来ると停止して矢印で方向を選択</strong>します。</li>
                  <li>♠ ♥ ♦ ♣ の4マークを集めて銀行を通過すると、高額サラリー＆経験値がもらえます！</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'STOCK' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div className="font-black text-emerald-900">💡 株で爆発的に資産を増やすコツ</div>
                <ul className="list-disc pl-4 space-y-1">
                  <li><strong>先に株を買ってから増資！</strong>：同じエリアの株を買ったあとに自分のお店へ増資すると、株価が上がって保有株の価値も一気に増えます。</li>
                  <li><strong>相乗り配当（20%）</strong>：誰かがお店で買い物料を払うと、そのエリアの株主全員に買い物料の20%が配当されます！ライバルの独占エリアに相乗りするのも強力。</li>
                  <li><strong>エリア独占ボーナス</strong>：エリア内すべての店を独占すると買い物料3.2倍＆株価+15%！</li>
                  <li><strong>10株売買で相場操作</strong>：一度に10株以上買うと株価が上がり、10株以上売ると下がります。</li>
                  <li><strong>呪いで底値買い</strong>：店舗が呪われるとエリア株価が急落。安い時に買い占めて浄化を待つのも手！</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'BATTLE' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-slate-900 text-white space-y-2">
                <div className="font-black text-amber-300">⚔️ 読み合い三すくみ相性</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-xl bg-white/10">
                    <strong>💥 必殺技</strong> ＞ <strong>🛡 防御</strong>（防御を粉砕！）
                  </div>
                  <div className="p-2 rounded-xl bg-white/10">
                    <strong>⚡ カウンター</strong> ＞ <strong>💥 必殺技</strong>（倍返し！）
                  </div>
                  <div className="p-2 rounded-xl bg-white/10">
                    <strong>⚔️ 通常攻撃</strong> ＞ <strong>⚡ カウンター</strong>（潰す！）
                  </div>
                  <div className="p-2 rounded-xl bg-white/10">
                    <strong>🔮 魔法障壁</strong> ＞ <strong>✨ 攻撃魔法</strong>（軽減＆反射）
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1">
                <div className="font-black text-indigo-900">👑 レベルアップと上位職</div>
                <p>
                  モンスター討伐・お店購入・増資・銀行サラリーで経験値が入り、職業ごとのランダム成長で強くなります！Lv.4以上になったら銀行・ギルド支部で上位職（ナイト／賢者／ニンジャ等）や最上位「勇者」へ転職しよう。
                </p>
              </div>
            </div>
          )}

          {tab === 'TILES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                <strong>🏦 銀行</strong>：4マーク達成でサラリー＆EXP、株購入、増資、転職、出張武具ショップ利用可能。
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <strong>🏗 空き地4施設</strong>：関所（通過料）／税務署（現金15%）／魔導塔（全回復＆呪い浄化）／ギルド支部（株＆無料転職）。
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                <strong>⚔️ モンスター</strong>：バトル勝利で現金・EXP・高確率で武具やアイテムをドロップ！
              </div>
              <div className="p-2.5 rounded-xl bg-fuchsia-50 border border-fuchsia-200">
                <strong>🎰 カジノ / 🃏 チャンス</strong>：ミニゲームや30種のイベントで一攫千金！
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
