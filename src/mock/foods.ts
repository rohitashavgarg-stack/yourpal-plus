// The food library the trainer picks from when building a diet plan (sample data).
export type FoodCat = 'Breakfast' | 'Mains' | 'Protein' | 'Snacks' | 'Fruit' | 'Drinks';
export type Ingredient = { id: string; name: string; qty: string; unit: string; kcal: number };
export type Micro = { id: string; name: string; amount: string; unit: string };
export type LibFood = { id: string; description?: string; name: string; serving: string; kcal: number; protein: number; cat: FoodCat; mark: 'veg' | 'egg' | 'non'; vegan?: boolean; qty?: string; unit?: string; fat?: number; carbs?: number; fiber?: number; ingredients?: Ingredient[]; micros?: Micro[]; photo?: string; custom?: boolean };

export const FOOD_CATS: FoodCat[] = ['Breakfast', 'Mains', 'Protein', 'Snacks', 'Fruit', 'Drinks'];

// A food the trainer adds by hand joins the library for this session and shows first.
export function addCustomFood(v: { name: string; kcal: number; protein: number; mark: 'veg' | 'egg' | 'non'; cat: FoodCat }): LibFood {
  const f: LibFood = { id: 'cf' + (foodLibrary.length + 1) + Math.random().toString(36).slice(2, 5), name: v.name, serving: '1 serving', kcal: v.kcal, protein: v.protein, cat: v.cat, mark: v.mark };
  foodLibrary.unshift(f);
  return f;
}

export const foodLibrary: LibFood[] = [
  { id: 'fl1', name: 'Oats', serving: '1 bowl', kcal: 215, protein: 8, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl2', name: 'Poha', serving: '1 plate', kcal: 230, protein: 5, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl3', name: 'Moong dal chilla', serving: '2 pieces', kcal: 240, protein: 14, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl4', name: 'Vegetable upma', serving: '1 bowl', kcal: 260, protein: 6, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl5', name: 'Egg bhurji', serving: '2 eggs', kcal: 220, protein: 14, cat: 'Breakfast', mark: 'egg' },
  { id: 'fl6', name: 'Idli', serving: '3 idlis', kcal: 150, protein: 5, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl31', name: 'Sambar', serving: '1 bowl', kcal: 100, protein: 5, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl32', name: 'Whole wheat toast', serving: '2 slices', kcal: 140, protein: 6, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl7', name: 'Dal', serving: '1 bowl', kcal: 220, protein: 12, cat: 'Mains', mark: 'veg' },
  { id: 'fl33', name: 'Steamed rice', serving: '1 cup', kcal: 240, protein: 5, cat: 'Mains', mark: 'veg' },
  { id: 'fl34', name: 'Green salad', serving: '1 bowl', kcal: 60, protein: 2, cat: 'Mains', mark: 'veg' },
  { id: 'fl8', name: 'Roti', serving: '1 roti', kcal: 100, protein: 3, cat: 'Mains', mark: 'veg' },
  { id: 'fl35', name: 'Paneer curry', serving: '1 bowl', kcal: 200, protein: 14, cat: 'Mains', mark: 'veg' },
  { id: 'fl36', name: 'Mixed vegetables', serving: '1 bowl', kcal: 80, protein: 3, cat: 'Mains', mark: 'veg' },
  { id: 'fl9', name: 'Chicken curry', serving: '1 bowl', kcal: 320, protein: 28, cat: 'Mains', mark: 'non' },
  { id: 'fl10', name: 'Rajma', serving: '1 bowl', kcal: 230, protein: 12, cat: 'Mains', mark: 'veg' },
  { id: 'fl11', name: 'Vegetable khichdi', serving: '1 bowl', kcal: 380, protein: 12, cat: 'Mains', mark: 'veg' },
  { id: 'fl12', name: 'Grilled fish', serving: '150 g', kcal: 240, protein: 32, cat: 'Mains', mark: 'non' },
  { id: 'fl13', name: 'Boiled egg', serving: '1 egg', kcal: 75, protein: 6, cat: 'Protein', mark: 'egg' },
  { id: 'fl14', name: 'Grilled chicken breast', serving: '150 g', kcal: 250, protein: 46, cat: 'Protein', mark: 'non' },
  { id: 'fl15', name: 'Paneer tikka', serving: '100 g', kcal: 265, protein: 18, cat: 'Protein', mark: 'veg' },
  { id: 'fl16', name: 'Whey protein shake', serving: '1 scoop', kcal: 120, protein: 24, cat: 'Protein', mark: 'veg' },
  { id: 'fl17', name: 'Greek yogurt', serving: '1 cup', kcal: 130, protein: 15, cat: 'Protein', mark: 'veg' },
  { id: 'fl18', name: 'Sprouts salad', serving: '1 bowl', kcal: 180, protein: 12, cat: 'Protein', mark: 'veg' },
  { id: 'fl19', name: 'Mixed fruit', serving: '1 bowl', kcal: 100, protein: 1, cat: 'Snacks', mark: 'veg' },
  { id: 'fl37', name: 'Almonds', serving: '15 pieces', kcal: 100, protein: 4, cat: 'Snacks', mark: 'veg' },
  { id: 'fl20', name: 'Roasted chana', serving: '30 g', kcal: 110, protein: 6, cat: 'Snacks', mark: 'veg' },
  { id: 'fl21', name: 'Peanut butter', serving: '1 tbsp', kcal: 95, protein: 4, cat: 'Snacks', mark: 'veg' },
  { id: 'fl22', name: 'Makhana', serving: '1 cup', kcal: 100, protein: 3, cat: 'Snacks', mark: 'veg' },
  { id: 'fl23', name: 'Banana', serving: '1 medium', kcal: 105, protein: 1, cat: 'Fruit', mark: 'veg' },
  { id: 'fl24', name: 'Apple', serving: '1 medium', kcal: 95, protein: 0, cat: 'Fruit', mark: 'veg' },
  { id: 'fl25', name: 'Papaya', serving: '1 bowl', kcal: 60, protein: 1, cat: 'Fruit', mark: 'veg' },
  { id: 'fl26', name: 'Orange', serving: '1 medium', kcal: 62, protein: 1, cat: 'Fruit', mark: 'veg' },
  { id: 'fl27', name: 'Buttermilk', serving: '1 glass', kcal: 60, protein: 3, cat: 'Drinks', mark: 'veg' },
  { id: 'fl28', name: 'Coconut water', serving: '1 glass', kcal: 45, protein: 0, cat: 'Drinks', mark: 'veg' },
  { id: 'fl29', name: 'Milk, toned', serving: '1 glass', kcal: 120, protein: 6, cat: 'Drinks', mark: 'veg' },
  { id: 'fl30', name: 'Black coffee', serving: '1 cup', kcal: 5, protein: 0, cat: 'Drinks', mark: 'veg' },
];

export const FOOD_UNITS = ['Pieces', 'Grams', 'Cups', 'Bowls', 'Teaspoons', 'Tablespoons', 'Millilitres'];
export type DietType = 'veg' | 'egg' | 'non' | 'vegan';
export type NewFood = { description?: string; name: string; qty: string; unit: string; diet: DietType; kcal: number; protein: number; fat: number; carbs: number; fiber: number; ingredients: Ingredient[]; micros: Micro[]; photo?: string; cat: FoodCat };
const patchOf = (v: NewFood): Omit<LibFood, 'id'> => ({ description: v.description, name: v.name, serving: v.qty + ' ' + (v.qty.trim() === '1' ? v.unit.toLowerCase().replace(/s$/, '') : v.unit.toLowerCase()), qty: v.qty, unit: v.unit, kcal: v.kcal, protein: v.protein, fat: v.fat, carbs: v.carbs, fiber: v.fiber, cat: v.cat, mark: v.diet === 'vegan' ? 'veg' : v.diet, vegan: v.diet === 'vegan', ingredients: v.ingredients, micros: v.micros, photo: v.photo, custom: true });
/** A food made on the Create food page. It joins the library and shows first. */
export function createFood(v: NewFood): LibFood {
  const food: LibFood = { id: 'cf' + (foodLibrary.length + 1) + Math.random().toString(36).slice(2, 5), ...patchOf(v) };
  foodLibrary.unshift(food);
  return food;
}
/** Saves the changes to a food the trainer made. */
export function updateFood(id: string, v: NewFood) {
  const i = foodLibrary.findIndex((x) => x.id === id);
  if (i >= 0) foodLibrary[i] = { ...foodLibrary[i], ...patchOf(v) };
}
export const dietOf = (f: LibFood): DietType => (f.vegan ? 'vegan' : f.mark);

// "1 plate", "3 idlis", "150 g": how much the card starts with, the word after it, and how far the stepper goes
const PLURAL: Record<string, string> = { glass: 'glasses' };
const BASES = ['bowl', 'plate', 'cup', 'glass', 'roti', 'egg', 'idli', 'slice', 'piece', 'scoop'];
export function qtyOf(serving: string) {
  const m = /^(\d+(?:\.\d+)?)\s+(.+)$/.exec(serving.trim());
  if (!m) return null;
  const n = Number(m[1]);
  const raw = m[2].toLowerCase();
  const base = raw === 'glass' ? 'glass' : raw.replace(/s$/, '');
  // "pieces" and "eggs" style words are plural in the list: the base word is what is kept
  const word = BASES.includes(base) ? base : raw;
  const step = word === 'g' || word === 'ml' ? 10 : ['bowl', 'plate', 'cup', 'glass', 'scoop', 'tbsp', 'medium'].includes(word) ? 0.5 : 1;
  return { n, word, step, max: Math.max(n * 4, step * 10) };
}
export function fmtQty(n: number, word: string) {
  const w = BASES.includes(word) ? (n === 1 ? word : PLURAL[word] ?? word + 's') : word;
  return n + ' ' + w;
}
