import type { PrefixSuggestion } from '../utils/suggestionUtils';

export const INGREDIENT_UNITS = [
  '個',
  '本',
  '枚',
  'g',
  'kg',
  'ml',
  '袋',
  '丁',
  'パック',
  'cc',
] as const;

export const INGREDIENT_UNIT_SUGGESTIONS: PrefixSuggestion[] = [
  { name: '個', kana: 'こ' },
  { name: '本', kana: 'ほん' },
  { name: '枚', kana: 'まい' },
  { name: 'g', kana: 'ぐらむ' },
  { name: 'kg', kana: 'きろぐらむ' },
  { name: 'ml', kana: 'みりりっとる' },
  { name: 'cc', kana: 'しーしー' },
  { name: '袋', kana: 'ふくろ' },
  { name: '丁', kana: 'ちょう' },
  { name: 'パック', kana: 'ぱっく' },
  { name: '大さじ', kana: 'おおさじ' },
  { name: '小さじ', kana: 'こさじ' },
  { name: 'カップ', kana: 'かっぷ' },
];
