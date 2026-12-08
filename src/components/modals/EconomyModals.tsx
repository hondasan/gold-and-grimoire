import React from 'react';
import { GameAction, GameState } from '../../types/game';
import {
  MagicItemModal,
  PassingBankModal,
  StockSellModal,
  VacantBuildModal,
} from './BankModal';
import { EquipmentShopModal } from './EquipmentShopModal';
import { PlayerInspectModal } from './PlayerInspectModal';
import { ShopActionModal } from './ShopActionModal';
import { StockBoardModal } from './StockBoardModal';

export interface EconomyModalsProps {
  state: GameState;
  controlledPlayerIds: string[];
  actionHint?: string | null;
  showStockBoard: boolean;
  showStockSellModal: boolean;
  showMagicItemModal: boolean;
  inspectedPlayerId: string | null;
  onCloseStockBoard: () => void;
  onCloseStockSellModal: () => void;
  onCloseMagicItemModal: () => void;
  onCloseInspectPlayer: () => void;
  onSelectInspectPlayer?: (playerId: string) => void;
  onRequestTileSelection: (callback: (tileId: string) => void, prompt: string) => void;
  onDispatch: (action: GameAction) => void;
}

export const EconomyModals: React.FC<EconomyModalsProps> = ({
  state,
  controlledPlayerIds,
  actionHint = null,
  showStockBoard,
  showStockSellModal,
  showMagicItemModal,
  inspectedPlayerId,
  onCloseStockBoard,
  onCloseStockSellModal,
  onCloseMagicItemModal,
  onCloseInspectPlayer,
  onSelectInspectPlayer,
  onRequestTileSelection,
  onDispatch,
}) => {
  const current = state.players[state.currentPlayerIndex];
  const isMyTurn = controlledPlayerIds.includes(current?.id);

  if (showStockBoard) {
    return <StockBoardModal state={state} onClose={onCloseStockBoard} />;
  }

  if (inspectedPlayerId) {
    const canEditInherit = Boolean(
      isMyTurn &&
        current &&
        inspectedPlayerId === current.id &&
        (state.phase === 'PRE_ROLL' || state.phase === 'PASSING_BANK'),
    );
    return (
      <PlayerInspectModal
        state={state}
        playerId={inspectedPlayerId}
        canEditInherit={canEditInherit}
        onDispatch={onDispatch}
        onClose={onCloseInspectPlayer}
        onSelectPlayer={onSelectInspectPlayer}
      />
    );
  }

  if (showStockSellModal && isMyTurn && state.phase === 'PRE_ROLL') {
    return (
      <StockSellModal
        state={state}
        current={current}
        onClose={onCloseStockSellModal}
        onDispatch={onDispatch}
      />
    );
  }

  if (showMagicItemModal && isMyTurn && state.phase === 'PRE_ROLL') {
    return (
      <MagicItemModal
        key={`magic_${state.turn}_${current.id}`}
        state={state}
        current={current}
        onClose={onCloseMagicItemModal}
        onRequestTileSelection={onRequestTileSelection}
        onDispatch={onDispatch}
      />
    );
  }

  if (state.phase === 'PASSING_BANK' && state.bankPass) {
    return (
      <PassingBankModal
        key={`bank_${state.turn}_${current.id}`}
        state={state}
        current={current}
        isMyTurn={isMyTurn}
        actionHint={actionHint}
        onDispatch={onDispatch}
      />
    );
  }

  if (state.phase === 'SHOP_ACTION' && state.pendingShop) {
    return (
      <ShopActionModal
        key={`shop_${state.turn}_${current.id}_${state.pendingShop.tileId}_${state.pendingShop.mode}`}
        state={state}
        current={current}
        isMyTurn={isMyTurn}
        actionHint={actionHint}
        onDispatch={onDispatch}
      />
    );
  }

  if (state.phase === 'VACANT_BUILD' && state.pendingVacantTileId) {
    return (
      <VacantBuildModal
        key={`vacant_${state.turn}_${state.pendingVacantTileId}`}
        state={state}
        current={current}
        isMyTurn={isMyTurn}
        onDispatch={onDispatch}
      />
    );
  }

  if (state.phase === 'EQUIPMENT_SHOP' && state.pendingEquipShopType) {
    return (
      <EquipmentShopModal
        key={`equip_${state.turn}_${current.id}_${state.pendingEquipShopType}`}
        state={state}
        current={current}
        isMyTurn={isMyTurn}
        actionHint={actionHint}
        onDispatch={onDispatch}
      />
    );
  }

  return null;
};
