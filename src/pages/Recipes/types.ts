// 詳細画面で基準人数に対して選べる材料量の倍率。
export type RecipeServingMultiplier = 0.5 | 1 | 1.5 | 2;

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
  referenceSources: string;
  seasoningTemplate: string;
  steps: string;
  tools: string;
};

export type RecipeIngredientForm = {
  formId: string;
  groupName: string;
  memo: string;
  name: string;
  quantity: string;
  unit: string;
};

export type ActiveIngredientSuggestion = {
  field: 'name' | 'unit';
  index: number;
};

// フォーム内の並び替えでReactのkeyが崩れないよう、保存しない内部IDを付ける。
function createIngredientFormId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

// 新しい材料入力行を、初期値とフォーム内ID付きで作る。
export function createIngredientForm(): RecipeIngredientForm {
  return {
    formId: createIngredientFormId(),
    groupName: '',
    memo: '',
    name: '',
    quantity: '1',
    unit: '個',
  };
}

// レシピ登録フォームを初期状態で作る。
export function createRecipeForm(): RecipeForm {
  return {
    title: '',
    description: '',
    cookingTimeMinutes: '20',
    servings: '2',
    tags: '',
    burdenTags: '',
    ingredients: [createIngredientForm()],
    prepNotes: '',
    referenceSources: '',
    seasoningTemplate: '',
    steps: '',
    tools: '',
  };
}
