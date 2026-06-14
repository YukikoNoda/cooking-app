import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';

type UseBottomSheetDragArgs = {
  onClose: () => boolean | void;
  getTransform?: (offsetY: number) => string;
};

const closeDistance = 96;
const settleMs = 200;

// 入力欄やボタン上では、ドラッグではなく本来の操作を優先する。
function shouldIgnoreDragTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return target.closest('button, input, textarea, select, a, label') !== null;
}

// ============================================
// useBottomSheetDrag: 下方向ドラッグでボトムシートを閉じる
//
// 処理の流れ:
//   1. pointer downで開始位置を記録する
//   2. 下方向の移動量だけシートを下げる
//   3. 一定距離以上なら閉じ、足りなければ元の位置へ戻す
//
// 注意:
// 入力フォームやボタン操作と競合しないよう、操作要素上のドラッグは無視する。
// ============================================
export function useBottomSheetDrag({
  onClose,
  getTransform = (offsetY) => `translateY(${offsetY}px)`,
}: UseBottomSheetDragArgs) {
  const [offsetY, setOffsetY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [settling, setSettling] = useState(false);
  const startYRef = useRef(0);
  const offsetYRef = useRef(0);
  const settleTimerRef = useRef<number | null>(null);

  // 戻りアニメーション中に再度ドラッグされた場合、古いtimerで状態が戻らないように消す。
  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current === null) return;
    window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = null;
  }, []);

  useEffect(() => clearSettleTimer, [clearSettleTimer]);

  // ドラッグ開始位置を記録する。左クリック以外のマウス操作は対象外にする。
  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (shouldIgnoreDragTarget(event.target)) return;

    event.preventDefault();
    clearSettleTimer();
    startYRef.current = event.clientY;
    setDragging(true);
    setSettling(false);
    offsetYRef.current = 0;
    setOffsetY(0);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // 指を下に動かした分だけシートを下げる。上方向は0に丸める。
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!dragging) return;
    event.preventDefault();
    const nextOffsetY = Math.max(0, event.clientY - startYRef.current);
    offsetYRef.current = nextOffsetY;
    setOffsetY(nextOffsetY);
  };

  // 一定距離以上なら閉じる。足りない場合は元の位置へ戻す。
  const handlePointerEnd = (event: PointerEvent<HTMLElement>) => {
    if (!dragging) return;
    event.preventDefault();

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (offsetYRef.current >= closeDistance) {
      const closeCanceled = onClose() === false;
      if (!closeCanceled) return;
    }

    setDragging(false);
    setSettling(true);
    offsetYRef.current = 0;
    setOffsetY(0);
    settleTimerRef.current = window.setTimeout(() => {
      setSettling(false);
      settleTimerRef.current = null;
    }, settleMs);
  };

  const sheetStyle: CSSProperties | undefined =
    dragging || settling
      ? {
          transform: getTransform(offsetY),
          transition: dragging ? 'none' : `transform ${settleMs}ms ease-out`,
        }
      : undefined;

  return {
    handleProps: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
    },
    sheetStyle,
  };
}
