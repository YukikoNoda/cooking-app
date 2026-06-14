import type { ReactNode } from 'react';
import { useBottomSheetDrag } from '../hooks/useBottomSheetDrag';
import styles from './BottomSheet.module.css';

type BottomSheetProps = {
  ariaLabel: string;
  children: ReactNode;
  onClose: () => boolean | void;
  title?: string;
};

// ============================================
// BottomSheet: 共通の下部シート
//
// 処理の流れ:
//   1. 背面オーバーレイクリックで閉じる
//   2. ハンドルとヘッダーの下方向ドラッグで閉じる
//   3. 本文は各画面から渡された内容を表示する
//
// 注意:
// フォーム入力中の操作とドラッグが競合しないよう、ドラッグ判定はhook側で制御する。
// ============================================
function BottomSheet({ ariaLabel, children, onClose, title }: BottomSheetProps) {
  const { handleProps, sheetStyle } = useBottomSheetDrag({
    onClose,
    getTransform: (offsetY) => `translate(-50%, ${offsetY}px)`,
  });

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <section
        className={styles.sheet}
        aria-label={ariaLabel}
        style={sheetStyle}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.handle} {...handleProps} />
        {title && (
          <header className={styles.header} {...handleProps}>
            <h2 className={styles.title}>{title}</h2>
            <button
              className={styles.closeButton}
              type="button"
              aria-label="閉じる"
              onClick={onClose}
            >
              ×
            </button>
          </header>
        )}
        <div className={styles.body}>{children}</div>
      </section>
    </div>
  );
}

export default BottomSheet;
