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

export const RECIPE_TAG_GROUPS = [
  {
    label: 'ジャンル',
    options: ['和食', '洋食', '中華', '韓国風', 'エスニック'],
  },
  {
    label: '料理タイプ',
    options: ['炒め物', '煮物', '焼き物', '汁物・スープ', 'サラダ', '丼', '麺'],
  },
  {
    label: '主役食材',
    options: ['肉', '魚', '卵', '野菜', '豆腐', 'きのこ'],
  },
  {
    label: '味の方向',
    options: ['さっぱり', 'こってり', '甘辛', 'ピリ辛', 'やさしい味'],
  },
] as const;

export const TOOL_OPTIONS = [
  'フライパン',
  '鍋',
  '電子レンジ',
  '耐熱ボウル',
  'キッチンバサミ',
  'スライサー',
  '包丁',
  'まな板',
  'トースター',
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
