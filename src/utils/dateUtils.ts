const dayMilliseconds = 1000 * 60 * 60 * 24;

// 日付だけを比較するため、時刻差で期限表示がぶれないよう正午に寄せる。
function toDateOnly(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12);
}

// 賞味期限までの残り日数を返す。
export function daysUntilExpiry(dateText: string, baseDate = new Date()) {
  const today = toDateOnly(baseDate);
  const expiry = toDateOnly(new Date(dateText));

  return Math.ceil((expiry.getTime() - today.getTime()) / dayMilliseconds);
}

// 残り日数に応じた表示ラベルを返す。
export function expiryLabel(days: number) {
  if (days <= 0) return '期限切れ';
  if (days === 1) return '明日まで';
  return `あと${days}日`;
}
