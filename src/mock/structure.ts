// Day-by-day focus and week-by-week phases of each plan. Shared by the Plans cards and the plan editor.
export type Structure = { days: string[]; sub?: string[]; phases: { name: string; weeks: number }[] };

export const STRUCTURE: Record<string, Structure> = {
  fat4: { days: ['Push', 'Pull', '', 'Legs', 'Cardio', '', ''], sub: ['6 ex', '6 ex', '', '6 ex', '5 ex', '', ''], phases: [{ name: 'Foundation', weeks: 2 }, { name: 'Build', weeks: 3 }, { name: 'Burn', weeks: 3 }] },
  mus3: { days: ['Upper', '', 'Lower', '', 'Full', '', ''], sub: ['5 ex', '', '5 ex', '', '5 ex', '', ''], phases: [{ name: 'Base', weeks: 2 }, { name: 'Volume', weeks: 4 }, { name: 'Peak', weeks: 2 }] },
  beg3: { days: ['', 'Full', '', 'Full', '', 'Full', ''], sub: ['', '5 ex', '', '5 ex', '', '5 ex', ''], phases: [{ name: 'Learn', weeks: 3 }, { name: 'Build', weeks: 5 }] },
  sta5: { days: ['Run', 'Core', 'Intervals', '', 'Tempo', 'Long', ''], sub: ['6 ex', '6 ex', '6 ex', '', '6 ex', '5 ex', ''], phases: [{ name: 'Base', weeks: 3 }, { name: 'Speed', weeks: 3 }, { name: 'Peak', weeks: 2 }] },
  bal18: { days: ['1,800', '1,800', '1,850', '1,800', '1,800', '2,000', '1,700'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '3 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  veg18: { days: ['1,800', '1,800', '1,800', '1,850', '1,800', '1,950', '1,700'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '3 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 6 }] },
  tpl1: { days: ['Upper', 'Lower', '', 'Upper', 'Lower', '', ''], sub: ['6 ex', '6 ex', '', '6 ex', '6 ex', '', ''], phases: [{ name: 'Base', weeks: 4 }, { name: 'Strength', weeks: 4 }] },
  dr1: { days: ['Push', 'Pull', '', 'Legs', 'Cardio', '', ''], sub: ['6 ex', '6 ex', '', '6 ex', '5 ex', '', ''], phases: [{ name: 'Foundation', weeks: 2 }, { name: 'Build', weeks: 3 }, { name: 'Burn', weeks: 3 }] },
};

export type FoodItem = { id: string; name: string; kcal: number };
export type Meal = { id: string; name: string; time: string; items: FoodItem[] };

export const defaultMeals = (): Meal[] => [
  { id: 'b', name: 'Breakfast', time: '8:00 AM', items: [{ id: 'b1', name: 'Oats with banana', kcal: 320 }, { id: 'b2', name: 'Two boiled eggs', kcal: 150 }] },
  { id: 'l', name: 'Lunch', time: '1:00 PM', items: [{ id: 'l1', name: 'Dal, rice and salad', kcal: 520 }] },
  { id: 's', name: 'Snack', time: '5:00 PM', items: [{ id: 's1', name: 'Fruit and nuts', kcal: 200 }] },
  { id: 'd', name: 'Dinner', time: '8:00 PM', items: [{ id: 'd1', name: 'Roti, paneer and vegetables', kcal: 480 }] },
];
