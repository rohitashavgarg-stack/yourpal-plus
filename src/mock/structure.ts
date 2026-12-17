// Day-by-day focus and week-by-week phases of each plan. Shared by the Plans cards and the plan editor.
export type Structure = { days: string[]; sub?: string[]; phases: { name: string; weeks: number }[] };

export const STRUCTURE: Record<string, Structure> = {
  fat4: { days: ['Push', 'Pull', '', 'Legs', 'Cardio', '', ''], sub: ['6 ex', '6 ex', '', '6 ex', '5 ex', '', ''], phases: [{ name: 'Foundation', weeks: 2 }, { name: 'Build', weeks: 3 }, { name: 'Burn', weeks: 3 }] },
  mus3: { days: ['Upper', '', 'Lower', '', 'Full', '', ''], sub: ['5 ex', '', '5 ex', '', '5 ex', '', ''], phases: [{ name: 'Base', weeks: 2 }, { name: 'Volume', weeks: 4 }, { name: 'Peak', weeks: 2 }] },
  beg3: { days: ['', 'Full', '', 'Full', '', 'Full', ''], sub: ['', '5 ex', '', '5 ex', '', '5 ex', ''], phases: [{ name: 'Learn', weeks: 3 }, { name: 'Build', weeks: 5 }] },
  sta5: { days: ['Run', 'Core', 'Intervals', '', 'Tempo', 'Long', ''], sub: ['6 ex', '6 ex', '6 ex', '', '6 ex', '5 ex', ''], phases: [{ name: 'Base', weeks: 3 }, { name: 'Speed', weeks: 3 }, { name: 'Peak', weeks: 2 }] },
  bal18: { days: ['1,800', '1,800', '1,850', '1,800', '1,800', '2,000', '1,700'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '3 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  veg18: { days: ['1,800', '1,800', '1,800', '1,850', '1,800', '1,950', '1,700'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '3 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 6 }] },
  mus25: { days: ['2,500', '2,500', '2,500', '2,500', '2,500', '2,500', '2,500'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  gain22: { days: ['2,200', '2,200', '2,200', '2,200', '2,200', '2,200', '2,200'], sub: ['5 meals', '5 meals', '5 meals', '5 meals', '5 meals', '5 meals', '5 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  keto16: { days: ['1,600', '1,600', '1,600', '1,600', '1,600', '1,600', '1,600'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  diab18: { days: ['1,800', '1,800', '1,800', '1,800', '1,800', '1,800', '1,800'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  heart17: { days: ['1,700', '1,700', '1,700', '1,700', '1,700', '1,700', '1,700'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  maint20: { days: ['2,000', '2,000', '2,000', '2,000', '2,000', '2,000', '2,000'], sub: ['4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals', '4 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  vegan19: { days: ['1,900', '1,900', '1,900', '1,900', '1,900', '1,900', '1,900'], sub: ['5 meals', '5 meals', '5 meals', '5 meals', '5 meals', '5 meals', '5 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  sport26: { days: ['2,600', '2,600', '2,600', '2,600', '2,600', '2,600', '2,600'], sub: ['5 meals', '5 meals', '5 meals', '5 meals', '5 meals', '5 meals', '5 meals'], phases: [{ name: 'Settle in', weeks: 2 }, { name: 'Steady', weeks: 4 }, { name: 'Maintain', weeks: 2 }] },
  tpl1: { days: ['Upper', 'Lower', '', 'Upper', 'Lower', '', ''], sub: ['6 ex', '6 ex', '', '6 ex', '6 ex', '', ''], phases: [{ name: 'Base', weeks: 4 }, { name: 'Strength', weeks: 4 }] },
  dr1: { days: ['Push', 'Pull', '', 'Legs', 'Cardio', '', ''], sub: ['6 ex', '6 ex', '', '6 ex', '5 ex', '', ''], phases: [{ name: 'Foundation', weeks: 2 }, { name: 'Build', weeks: 3 }, { name: 'Burn', weeks: 3 }] },
};

export type FoodItem = { id: string; name: string; kcal: number; p?: number; c?: number; f?: number; por?: number; mark?: 'veg' | 'egg' | 'non'; serving?: string }; // kcal and macros are for one serving; por is how many servings
export type Meal = { id: string; name: string; time: string; items: FoodItem[]; note?: string; workout?: string };

export const defaultMeals = (): Meal[] => [
  { id: 'b', name: 'Breakfast', time: '8:00 AM', items: [{ id: 'b1', name: 'Oats', kcal: 215 }, { id: 'b2', name: 'Banana', kcal: 105 }, { id: 'b3', name: 'Boiled egg', kcal: 75, por: 2 }] },
  { id: 'l', name: 'Lunch', time: '1:00 PM', items: [{ id: 'l1', name: 'Dal', kcal: 220 }, { id: 'l2', name: 'Steamed rice', kcal: 240 }, { id: 'l3', name: 'Green salad', kcal: 60 }] },
  { id: 's', name: 'Snack', time: '5:00 PM', items: [{ id: 's1', name: 'Mixed fruit', kcal: 100 }, { id: 's2', name: 'Almonds', kcal: 100 }] },
  { id: 'd', name: 'Dinner', time: '8:00 PM', items: [{ id: 'd1', name: 'Roti', kcal: 100, por: 2 }, { id: 'd2', name: 'Paneer curry', kcal: 200 }, { id: 'd3', name: 'Mixed vegetables', kcal: 80 }] },
];
