import type { PrefixSuggestion } from '../utils/suggestionUtils';

export const BURDEN_TAG_OPTIONS = [
  '包丁なし',
  'ワンパン',
  'レンジ',
  '冷凍食材OK',
  '作り置き向け',
  '材料3つ以内',
  '彼と食べる',
] as const;

export const INGREDIENT_UNIT_SUGGESTIONS: PrefixSuggestion[] = [
  { name: '個', kana: 'こ' },
  { name: '本', kana: 'ほん' },
  { name: '枚', kana: 'まい' },
  { name: 'g', kana: 'ぐらむ' },
  { name: 'kg', kana: 'きろぐらむ' },
  { name: 'ml', kana: 'みりりっとる' },
  { name: '袋', kana: 'ふくろ' },
  { name: '丁', kana: 'ちょう' },
  { name: 'パック', kana: 'ぱっく' },
  { name: '大さじ', kana: 'おおさじ' },
  { name: '小さじ', kana: 'こさじ' },
  { name: '少々', kana: 'しょうしょう' },
  { name: '適量', kana: 'てきりょう' },
];
