import React from 'react';
import {
  Backpack,
  Crown,
  Flame,
  Hammer,
  Shield,
  Sparkles,
  Sword,
  Swords,
  X,
} from 'lucide-react';
import {
  getArmor,
  getAttackSpell,
  getDefenseSpell,
  getEquipmentSpecialBadge,
  getItemRarity,
  getWeapon,
} from '../../data/items';
import { JOBS } from '../../data/jobs';
import { calculatePlayerAssetBreakdown } from '../../engine/economy';
import {
  calculateCombatPower,
  getEffectiveStats,
  getPowerRank,
} from '../../engine/rpg';
import { GameState } from '../../types/game';
import { CharPortrait } from '../CharPortrait';

interface PlayerInspectModalProps {
  state: GameState;
  playerId: string;
  onClose: () => void;
  onSelectPlayer?: (playerId: string) => void;
}

export const PlayerInspectModal: React.FC<PlayerInspectModalProps> = ({
  state,
  playerId,
  onClose,
  onSelectPlayer,
}) => {
  const p = state.players.find((pl) => pl.id === playerId);
  if (!p) return null;

  const eff = getEffectiveStats(p);
  const power = calculateCombatPower(p);
  const rank = getPowerRank(power);
  const breakdown = calculatePlayerAssetBreakdown(state, p.id);
  const ownedShopCount = state.tileOrder.filter(
    (tid) => state.tiles[tid].ownerId === p.id && state.tiles[tid].type === 'SHOP',
  ).length;
  const totalShares = Object.values(p.stocks).reduce((sum, n) => sum + n, 0);
  const w = getWeapon(p.weaponId);
  const a = getArmor(p.armorId);
  const as = getAttackSpell(p.attackSpellId);
  const ds = getDefenseSpell(p.defenseSpellId);
  const savedW = p.darkLordSavedWeaponId ? getWeapon(p.darkLordSavedWeaponId) : null;
  const savedA = p.darkLordSavedArmorId ? getArmor(p.darkLordSavedArmorId) : null;

  const expPct = Math.max(0, Math.min(100, (p.exp / Math.max(1, p.nextExp)) * 100));

  const equipBonusHp = a?.hpBonus ?? 0;
  const equipBonusAt = w?.atBonus ?? 0;
  const equipBonusDf = a?.dfBonus ?? 0;
  const equipBonusMg = (w?.mgBonus ?? 0) + (a?.mgBonus ?? 0);
  const equipBonusSp = w?.spBonus ?? 0;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="dq-window-gold rounded-2xl max-w-xl w-full p-5 space-y-3 max-h-[92vh] overflow-y-auto bg-[var(--bg-surface)]"
      >
        {onSelectPlayer && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {state.players.map((pl) => {
              const isActive = pl.id === p.id;
              const plPow = calculateCombatPower(pl);
              const plRank = getPowerRank(plPow);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onSelectPlayer(pl.id)}
                  className={`px-2.5 py-2 rounded-xl border text-left transition flex items-center gap-2 min-w-0 ${
                    isActive
                      ? 'bg-amber-400 text-slate-950 border-white font-black shadow'
                      : 'bg-[var(--bg-elevated)] hover:bg-slate-800 border-slate-600/80 text-slate-200 font-bold'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/70"
                    style={{ backgroundColor: pl.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{pl.name}</div>
                    <div
                      className={`text-[11px] font-dq font-black tabular-nums truncate ${
                        isActive ? 'text-slate-900' : 'text-[var(--text-gold)]'
                      }`}
                    >
                      Lv{pl.level} 戦力{plPow}[{plRank.rank}]
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-start justify-between border-b border-white/20 pb-3 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <CharPortrait
              characterId={p.characterId}
              jobId={p.jobId}
              playerColor={p.color}
              isDarkLord={p.darkLordTurns > 0}
              size="md"
              animated
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-dq font-black text-lg text-[var(--text-gold)] truncate">
                  {p.name}
                </h2>
                <span
                  className={`font-dq px-2.5 py-0.5 rounded-lg text-xs sm:text-sm font-black tabular-nums shadow inline-flex items-center gap-1 ${rank.badgeClass}`}
                >
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  戦闘力 {power} [{rank.rank}]
                </span>
                {p.darkLordTurns > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-purple-800 border border-fuchsia-300/70 text-[11px] font-bold text-white inline-flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-fuchsia-200" />
                    魔王覚醒中
                  </span>
                )}
              </div>
              <div className="text-xs font-bold text-sky-300 mt-1">
                {JOBS[p.jobId].name}{' '}
                <span className="font-dq text-amber-200 tabular-nums">Lv.{p.level}</span>
                <span className="text-slate-300 ml-1.5 tabular-nums">
                  (次Lvまであと {Math.max(0, p.nextExp - p.exp)} EXP)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full bg-slate-800 rounded-full overflow-hidden border border-white/20">
                <div className="h-full bg-amber-400" style={{ width: `${expPct}%` }} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-slate-800 border border-[var(--border-gold)]/70 font-bold text-xs inline-flex items-center gap-1 min-h-[36px]"
          >
            <X className="w-4 h-4" />
            とじる
          </button>
        </div>

        {p.darkLordTurns > 0 && (
          <div className="rounded-xl p-3 bg-purple-950/75 border border-fuchsia-400/70 text-xs space-y-1">
            <div className="font-dq font-black text-fuchsia-200 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-fuchsia-300 shrink-0" />
              魔王の加護（全ステ1.7倍・2ダイス・毎ターンHP12%回復）
            </div>
            <div className="text-xs text-purple-200">
              {(p.darkLordElapsedTurns ?? 0) < 3
                ? `契約保証中（経過 ${p.darkLordElapsedTurns ?? 0}/3ターン ・ 3ターン後から毎ターン50%で自然解除）`
                : '解除抽選フェーズ（ターン終了時に50%で自然解除・反動あり）'}
              {(savedW || savedA) &&
                ` ／ 退避中の元装備: ${savedW?.name ?? 'なし'}・${savedA?.name ?? 'なし'}`}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center bg-[var(--bg-elevated)] p-2.5 rounded-xl border border-[var(--border-gold)]/40">
          <div>
            <div className="text-[11px] text-slate-400 font-bold">総資産</div>
            <div className="font-dq font-black text-base tabular-nums text-[var(--text-gold)]">
              {breakdown.total.toLocaleString()}G
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-bold">現金</div>
            <div className="font-dq font-black text-base tabular-nums text-white">
              {p.cash.toLocaleString()}G
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-bold">所有店舗</div>
            <div className="font-dq font-black text-base tabular-nums text-sky-300">
              {ownedShopCount}軒
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 font-bold">保有株</div>
            <div className="font-dq font-black text-base tabular-nums text-emerald-300">
              {totalShares}株
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5 text-center bg-[var(--bg-elevated)] p-2.5 rounded-xl border border-slate-700/80">
          {[
            {
              label: 'HP',
              main: `${eff.hp}/${eff.maxHp}`,
              sub: `基${p.stats.maxHp}${equipBonusHp > 0 ? `+${equipBonusHp}` : ''}`,
              cls: 'text-emerald-300',
            },
            {
              label: 'ちから',
              main: String(eff.at),
              sub: `基${p.stats.at}${equipBonusAt > 0 ? `+${equipBonusAt}` : ''}`,
              cls: 'text-rose-300',
            },
            {
              label: 'まもり',
              main: String(eff.df),
              sub: `基${p.stats.df}${equipBonusDf > 0 ? `+${equipBonusDf}` : ''}`,
              cls: 'text-sky-300',
            },
            {
              label: 'まりょく',
              main: String(eff.mg),
              sub: `基${p.stats.mg}${equipBonusMg > 0 ? `+${equipBonusMg}` : ''}`,
              cls: 'text-purple-300',
            },
            {
              label: 'すばやさ',
              main: String(eff.sp),
              sub: `基${p.stats.sp}${equipBonusSp > 0 ? `+${equipBonusSp}` : ''}`,
              cls: 'text-amber-300',
            },
          ].map((st) => (
            <div
              key={st.label}
              className="bg-[var(--bg-surface)] rounded-lg py-1.5 px-1 border border-slate-700/60"
            >
              <div className="text-[11px] font-bold text-slate-400">{st.label}</div>
              <div className={`font-dq font-black text-sm sm:text-base tabular-nums ${st.cls}`}>
                {st.main}
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums truncate">
                {st.sub}
                {p.darkLordTurns > 0 ? '×1.7' : ''}
              </div>
            </div>
          ))}
        </div>

        <div className="text-xs bg-[var(--bg-elevated)] p-3 rounded-xl border border-slate-700/80">
          <span className="font-bold text-[var(--text-gold)]">
            特性「{JOBS[p.jobId].passiveName}」:
          </span>
          <span className="text-slate-200 ml-1">{JOBS[p.jobId].passiveDesc}</span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-dq font-black text-sm text-sky-300 flex items-center gap-1.5">
            <Swords className="w-4 h-4" />
            装備・呪文詳細
          </div>
          {(
            [
              { label: '武器', icon: Sword, eq: w, fallback: 'なし（素手）' },
              { label: '防具', icon: Shield, eq: a, fallback: 'なし（普段着）' },
              {
                label: '攻撃呪文',
                icon: Flame,
                eq: as,
                fallback: '魔力弾（標準・威力16）',
              },
              {
                label: '防御呪文',
                icon: Sparkles,
                eq: ds,
                fallback: '基本障壁（軽減65%・反射20%）',
              },
            ] as const
          ).map(({ label, icon: Icon, eq, fallback }) => {
            const r = eq ? getItemRarity(eq) : null;
            const badge = eq ? getEquipmentSpecialBadge(eq) : null;
            const bonusChips: string[] = [];
            if (eq?.kind === 'WEAPON') {
              if (eq.atBonus) bonusChips.push(`AT+${eq.atBonus}`);
              if (eq.mgBonus) bonusChips.push(`MG+${eq.mgBonus}`);
              if (eq.spBonus) bonusChips.push(`SP+${eq.spBonus}`);
            } else if (eq?.kind === 'ARMOR') {
              if (eq.dfBonus) bonusChips.push(`DF+${eq.dfBonus}`);
              if (eq.hpBonus) bonusChips.push(`HP+${eq.hpBonus}`);
              if (eq.mgBonus) bonusChips.push(`MG+${eq.mgBonus}`);
            } else if (eq?.kind === 'ATTACK_SPELL') {
              bonusChips.push(`威力${eq.power}`);
            } else if (eq?.kind === 'DEFENSE_SPELL') {
              bonusChips.push(`軽減${Math.round(eq.reductionRatio * 100)}%`);
              bonusChips.push(`反射${Math.round(eq.reflectRatio * 100)}%`);
            }

            return (
              <div
                key={label}
                className={`p-3 rounded-xl bg-[var(--bg-elevated)] border space-y-1 ${
                  r ? r.borderClass : 'border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-400 shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </span>
                    {r && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 ${r.badgeClass}`}
                      >
                        {r.label}
                      </span>
                    )}
                    <span className="font-bold text-amber-200 truncate">
                      {eq ? eq.name : fallback}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    {bonusChips.map((chip) => (
                      <span
                        key={chip}
                        className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-slate-700 text-[11px] font-bold text-emerald-300 tabular-nums"
                      >
                        {chip}
                      </span>
                    ))}
                    {badge && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {badge}
                      </span>
                    )}
                  </div>
                </div>
                {eq && <div className="text-xs text-slate-300 leading-snug">{eq.flavor}</div>}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-[var(--bg-elevated)] border border-slate-700/80 p-3 text-xs text-slate-200 flex flex-wrap items-center gap-2">
          <span className="font-bold text-sky-300 inline-flex items-center gap-1">
            <Backpack className="w-4 h-4" />
            所持道具・状態:
          </span>
          <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-slate-700 inline-flex items-center gap-1 tabular-nums">
            <Shield className="w-3.5 h-3.5 text-sky-300" />
            魔封シールド: {p.shieldCharges}回
          </span>
          {p.halfPriceInvestReady && (
            <span className="px-2 py-0.5 rounded bg-emerald-600/25 border border-emerald-400/70 text-emerald-200 font-bold inline-flex items-center gap-1">
              <Hammer className="w-3.5 h-3.5" />
              次回増資半額
            </span>
          )}
          <span className="tabular-nums">道具 {p.items.length}/8</span>
          <span className="tabular-nums">フィールド魔法 {p.fieldSpells.length}種</span>
        </div>
      </div>
    </div>
  );
};
