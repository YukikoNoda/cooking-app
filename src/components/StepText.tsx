import styles from '../App.module.css';
import InlineMarkedText from './InlineMarkedText';

type StepLine =
  | {
      body: string;
      number: string;
      type: 'numbered';
    }
  | {
      body: string;
      type: 'plain';
    };

type Props = {
  text: string;
};

// 手順テキストの各行を、明示番号付き行と通常行に分ける。
function parseStepLine(line: string): StepLine {
  const numberedMatch = line.match(/^(\d+)[.)、．]\s*(.+)$/);
  if (!numberedMatch) return { body: line, type: 'plain' };

  return {
    body: numberedMatch[2].trim(),
    number: numberedMatch[1],
    type: 'numbered',
  };
}

// 入力された手順を、明示番号がある行だけ番号バッジ付きで表示する。
export default function StepText({ text }: Props) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(parseStepLine);

  return (
    <div className={styles.stepText}>
      {lines.map((line, index) =>
        line.type === 'numbered' ? (
          <div className={styles.stepItem} key={`${line.number}-${line.body}-${index}`}>
            <span className={styles.stepNumber}>{line.number}</span>
            <span className={styles.stepItemText}>
              <InlineMarkedText text={line.body} />
            </span>
          </div>
        ) : (
          <p className={styles.stepLine} key={`${line.body}-${index}`}>
            <InlineMarkedText text={line.body} />
          </p>
        )
      )}
    </div>
  );
}
