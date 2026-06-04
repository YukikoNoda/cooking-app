import type { RecipeSheetRow } from '../types/spreadsheet';

export const sampleRecipeSheetRows: RecipeSheetRow[] = [
  {
    id: 'komatsuna-egg-sheet',
    title: '小松菜と卵の炒め物',
    description: '5分でできる栄養おかず',
    servings: 1,
    cooking_time_minutes: 8,
    ingredients: ['小松菜|100|g', '卵|1|個'].join('\n'),
    steps: [
      '1. 小松菜を3cm幅に切る',
      '2. 油を熱して卵を炒める',
      '3. 小松菜を加えて塩こしょうで味付けする',
    ].join('\n'),
    tags: '炒め物, 時短, 1人分',
    burden_tags: '10分以内, ワンパン, 切る食材少ない',
    prep_notes: ['小松菜はキッチンバサミで3cm幅に切れる', '卵は先に溶いておく'].join('\n'),
    seasoning_template: '塩こしょう + しょうゆ少し',
    tools: 'フライパン, キッチンバサミ',
  },
];
