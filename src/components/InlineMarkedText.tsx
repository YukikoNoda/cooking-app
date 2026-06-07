import styles from '../App.module.css';

type Props = {
  text: string;
};

// 対応済みの簡易マークアップだけを画面表示用の要素へ変換する。
export default function InlineMarkedText({ text }: Props) {
  const parts = text.split(/(~~.+?~~|\*\*.+?\*\*)/g).filter(Boolean);

  return (
    <>
      {parts.map((part, index) => {
        const strikeMatch = part.match(/^~~(.+?)~~$/);
        const boldMatch = part.match(/^\*\*(.+?)\*\*$/);

        if (strikeMatch)
          return (
            <span className={styles.strikeText} key={`${part}-${index}`}>
              {strikeMatch[1]}
            </span>
          );

        if (boldMatch)
          return (
            <strong className={styles.boldText} key={`${part}-${index}`}>
              {boldMatch[1]}
            </strong>
          );

        return <span key={`${part}-${index}`}>{part}</span>;
      })}
    </>
  );
}
