// The food library the trainer picks from when building a diet plan (sample data).
export type FoodCat = 'Breakfast' | 'Mains' | 'Protein' | 'Snacks' | 'Fruit' | 'Drinks';
export type LibFood = { id: string; name: string; serving: string; kcal: number; protein: number; cat: FoodCat; mark: 'veg' | 'egg' | 'non' };

export const FOOD_CATS: FoodCat[] = ['Breakfast', 'Mains', 'Protein', 'Snacks', 'Fruit', 'Drinks'];

// A food the trainer adds by hand joins the library for this session and shows first.
export function addCustomFood(v: { name: string; kcal: number; protein: number; mark: 'veg' | 'egg' | 'non'; cat: FoodCat }): LibFood {
  const f: LibFood = { id: 'cf' + (foodLibrary.length + 1) + Math.random().toString(36).slice(2, 5), name: v.name, serving: '1 serving', kcal: v.kcal, protein: v.protein, cat: v.cat, mark: v.mark };
  foodLibrary.unshift(f);
  return f;
}

export const foodLibrary: LibFood[] = [
  { id: 'fl1', name: 'Oats with banana', serving: '1 bowl', kcal: 320, protein: 11, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl2', name: 'Poha with peanuts', serving: '1 plate', kcal: 280, protein: 7, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl3', name: 'Moong dal chilla', serving: '2 pieces', kcal: 240, protein: 14, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl4', name: 'Vegetable upma', serving: '1 bowl', kcal: 260, protein: 6, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl5', name: 'Egg bhurji with toast', serving: '2 eggs, 2 slices', kcal: 340, protein: 20, cat: 'Breakfast', mark: 'egg' },
  { id: 'fl6', name: 'Idli with sambar', serving: '3 idlis', kcal: 250, protein: 9, cat: 'Breakfast', mark: 'veg' },
  { id: 'fl7', name: 'Dal, rice and salad', serving: '1 plate', kcal: 520, protein: 18, cat: 'Mains', mark: 'veg' },
  { id: 'fl8', name: 'Roti, paneer and vegetables', serving: '2 rotis', kcal: 480, protein: 24, cat: 'Mains', mark: 'veg' },
  { id: 'fl9', name: 'Chicken curry with rice', serving: '1 plate', kcal: 560, protein: 34, cat: 'Mains', mark: 'non' },
  { id: 'fl10', name: 'Rajma chawal', serving: '1 plate', kcal: 540, protein: 19, cat: 'Mains', mark: 'veg' },
  { id: 'fl11', name: 'Vegetable khichdi', serving: '1 bowl', kcal: 380, protein: 12, cat: 'Mains', mark: 'veg' },
  { id: 'fl12', name: 'Grilled fish with salad', serving: '150 g', kcal: 360, protein: 36, cat: 'Mains', mark: 'non' },
  { id: 'fl13', name: 'Two boiled eggs', serving: '2 eggs', kcal: 150, protein: 12, cat: 'Protein', mark: 'egg' },
  { id: 'fl14', name: 'Grilled chicken breast', serving: '150 g', kcal: 250, protein: 46, cat: 'Protein', mark: 'non' },
  { id: 'fl15', name: 'Paneer tikka', serving: '100 g', kcal: 265, protein: 18, cat: 'Protein', mark: 'veg' },
  { id: 'fl16', name: 'Whey protein shake', serving: '1 scoop', kcal: 120, protein: 24, cat: 'Protein', mark: 'veg' },
  { id: 'fl17', name: 'Greek yogurt', serving: '1 cup', kcal: 130, protein: 15, cat: 'Protein', mark: 'veg' },
  { id: 'fl18', name: 'Sprouts salad', serving: '1 bowl', kcal: 180, protein: 12, cat: 'Protein', mark: 'veg' },
  { id: 'fl19', name: 'Fruit and nuts', serving: '1 bowl', kcal: 200, protein: 5, cat: 'Snacks', mark: 'veg' },
  { id: 'fl20', name: 'Roasted chana', serving: '30 g', kcal: 110, protein: 6, cat: 'Snacks', mark: 'veg' },
  { id: 'fl21', name: 'Peanut butter toast', serving: '1 slice', kcal: 190, protein: 7, cat: 'Snacks', mark: 'veg' },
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
