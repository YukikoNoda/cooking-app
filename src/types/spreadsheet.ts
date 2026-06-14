export type SpreadsheetCellValue = string | number | boolean | null | undefined;

export type RecipeSheetRow = {
  id?: SpreadsheetCellValue;
  title?: SpreadsheetCellValue;
  description?: SpreadsheetCellValue;
  servings?: SpreadsheetCellValue;
  cooking_time_minutes?: SpreadsheetCellValue;
  ingredients?: SpreadsheetCellValue;
  steps?: SpreadsheetCellValue;
  tags?: SpreadsheetCellValue;
  burden_tags?: SpreadsheetCellValue;
  prep_notes?: SpreadsheetCellValue;
  reference_sources?: SpreadsheetCellValue;
  seasoning_template?: SpreadsheetCellValue;
  tools?: SpreadsheetCellValue;
  image_url?: SpreadsheetCellValue;
  last_cooked_at?: SpreadsheetCellValue;
  created_at?: SpreadsheetCellValue;
  updated_at?: SpreadsheetCellValue;
};
