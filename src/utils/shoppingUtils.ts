import type {
  IngredientQuantity,
  Recipe,
  RecipeIngredient,
  ShoppingItem,
  StockItem,
} from '../types/domain';

// 比較用に食材名の空白をならす。
function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

// ストックにないレシピ食材だけを返す。
export function findMissingIngredients(recipe: Recipe, stockItems: StockItem[]) {
  const stockNames = new Set(stockItems.map((item) => normalizeName(item.ingredientName)));

  return recipe.ingredients.filter((ingredient) => !stockNames.has(normalizeName(ingredient.name)));
}

// 人数調整後の端数を、買い物メモとして読みやすい桁数に丸める。
function formatQuantity(quantity: IngredientQuantity) {
  if (typeof quantity === 'string') return quantity;

  return Number.isInteger(quantity) ? String(quantity) : String(Math.round(quantity * 100) / 100);
}

// 食材名・量・単位を共有文で読みやすい形にする。
export function formatIngredientText({
  name,
  quantity,
  unit,
}: {
  name: string;
  quantity?: IngredientQuantity;
  unit?: string;
}) {
  if (quantity === undefined || unit === undefined) return name;
  return `${name} ${formatQuantity(quantity)}${unit ? unit : ''}`;
}

// 買い出しリストに同名の食材があるかを返す。
export function hasShoppingItem(shoppingItems: ShoppingItem[], name: string) {
  return shoppingItems.some((item) => normalizeName(item.name) === normalizeName(name));
}

// 足りない食材を1件だけ買い出しリストへ追加する。
export function addIngredientToShopping(
  shoppingItems: ShoppingItem[],
  ingredient: RecipeIngredient
) {
  if (hasShoppingItem(shoppingItems, ingredient.name)) {
    return {
      added: false,
      nextShoppingItems: shoppingItems,
    };
  }

  return {
    added: true,
    nextShoppingItems: [
      ...shoppingItems,
      {
        id: crypto.randomUUID(),
        name: ingredient.name,
        quantity: ingredient.quantity,
        unit: ingredient.unit,
        checked: false,
      },
    ],
  };
}

// 不足食材を買い出しリストへ追加する。既に同名項目があれば重複させない。
export function addMissingIngredientsToShopping(
  shoppingItems: ShoppingItem[],
  recipe: Recipe,
  stockItems: StockItem[]
) {
  const shoppingNames = new Set(shoppingItems.map((item) => normalizeName(item.name)));
  const missingIngredients = findMissingIngredients(recipe, stockItems);
  const newItems: ShoppingItem[] = missingIngredients
    .filter((ingredient) => !shoppingNames.has(normalizeName(ingredient.name)))
    .map((ingredient) => ({
      id: crypto.randomUUID(),
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
      checked: false,
    }));

  return {
    nextShoppingItems: [...shoppingItems, ...newItems],
    addedCount: newItems.length,
    missingCount: missingIngredients.length,
  };
}

// 複数レシピ分の不足食材をまとめて買い出しリストへ追加する。
export function addMissingIngredientsForRecipes(
  shoppingItems: ShoppingItem[],
  recipes: Recipe[],
  stockItems: StockItem[]
) {
  return recipes.reduce(
    (result, recipe) => {
      const nextResult = addMissingIngredientsToShopping(
        result.nextShoppingItems,
        recipe,
        stockItems
      );

      return {
        nextShoppingItems: nextResult.nextShoppingItems,
        addedCount: result.addedCount + nextResult.addedCount,
        missingCount: result.missingCount + nextResult.missingCount,
      };
    },
    {
      nextShoppingItems: shoppingItems,
      addedCount: 0,
      missingCount: 0,
    }
  );
}
