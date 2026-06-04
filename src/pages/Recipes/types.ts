// レシピ登録フォームの全フィールドを表す型。
// 数値入力も入力途中の空文字を許容するため string で保持する。
export type RecipeForm = {
  title: string;
  description: string;
  cookingTimeMinutes: string;
  servings: string;
  tags: string;
  burdenTags: string;
  ingredients: RecipeIngredientForm[];
  prepNotes: string;
  seasoningTemplate: string;
  steps: string;
  tools: string;
};

export type RecipeIngredientForm = {
  name: string;
  quantity: string;
  unit: string;
};

export type ActiveIngredientSuggestion = {
  field: 'name' | 'unit';
  index: number;
};

export const initialIngredientForm: RecipeIngredientForm = {
  name: '',
  quantity: '1',
  unit: '個',
};

export const initialRecipeForm: RecipeForm = {
  title: '',
  description: '',
  cookingTimeMinutes: '20',
  servings: '2',
  tags: '',
  burdenTags: '',
  ingredients: [initialIngredientForm],
  prepNotes: '',
  seasoningTemplate: '',
  steps: '',
  tools: '',
};
