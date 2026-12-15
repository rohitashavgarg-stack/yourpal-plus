import { foodLibrary, type LibFood } from '@/mock/foods';
import { macrosOfLib } from '@/components/DietParts';

// What the food page shows about one food: a description, macros, micronutrients, ingredients and a short recipe. Sample data:
// a few foods have their own text, the rest is worked out from their group and calories.
export type FoodDetail = {
  name: string;
  serving: string;
  mark: 'veg' | 'egg' | 'non';
  group: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  desc: string;
  micros: [string, string, number][]; // name, amount, percent of the daily value
  ing: [string, string, number][]; // name, quantity, kcal
  steps: string[];
  time: string;
  tip: string;
  estimated: boolean;
};

const OWN: Record<string, Partial<FoodDetail>> = {
  Poha: {
    desc: 'Flattened rice tempered with mustard seeds, curry leaves and peanuts. Light, quick energy for the morning.',
    micros: [['Fibre', '3 g', 11], ['Iron', '5.2 mg', 29], ['Vitamin C', '9 mg', 10], ['Calcium', '40 mg', 4], ['Sodium', '380 mg', 17], ['Potassium', '310 mg', 7]],
    ing: [['Poha (flattened rice)', '1 cup', 180], ['Peanuts', '1 tbsp', 55], ['Onion', '½', 20], ['Oil', '1 tsp', 40], ['Curry leaves, mustard, turmeric', 'to taste', 5]],
    steps: ['Rinse the poha in a strainer and let it soften for 2 minutes.', 'Heat oil, crackle mustard seeds and curry leaves, then roast the peanuts.', 'Add onion and turmeric, cook for 2 minutes.', 'Stir in the poha and salt, cover for 2 minutes. Finish with lemon.'],
    time: '15 min, serves 1',
    tip: 'Add peas or a boiled egg on the side for more protein.',
  },
};

const BY_GROUP: Record<string, { time: string; steps: string[]; tip: string; micros: [string, number, number][] }> = {
  Breakfast: { time: '15 min, serves 1', steps: ['Prepare the base and any vegetables.', 'Cook gently with a little oil and the spices.', 'Serve warm.'], tip: 'Pair it with protein, such as curd or an egg, to stay full until lunch.', micros: [['Fibre', 3, 11], ['Iron', 2.4, 13], ['Calcium', 60, 5], ['Sodium', 320, 14], ['Potassium', 280, 6]] },
  Mains: { time: '30 min, serves 2', steps: ['Cook the main ingredient until tender.', 'Prepare the base with onion, tomato and spices.', 'Combine and simmer for 10 minutes.', 'Serve with salad on the side.'], tip: 'Fill half the plate with vegetables before adding the main.', micros: [['Fibre', 5, 18], ['Iron', 3, 17], ['Calcium', 90, 7], ['Sodium', 520, 23], ['Potassium', 420, 9]] },
  Protein: { time: '10 min, serves 1', steps: ['Season the protein.', 'Cook until done through, without extra oil.', 'Rest for a minute and serve.'], tip: 'Spread protein across the day, about 20 to 30 g a meal.', micros: [['Calcium', 120, 9], ['Vitamin B12', 1.2, 50], ['Iron', 1.8, 10], ['Sodium', 180, 8], ['Potassium', 330, 7]] },
  Snacks: { time: '5 min, serves 1', steps: ['Portion it out so it is not eaten from the packet.', 'Serve with water or tea.'], tip: 'A snack is for about 150 to 250 kcal. Measure it once and you will know.', micros: [['Fibre', 2, 7], ['Vitamin E', 2.5, 17], ['Magnesium', 30, 7], ['Sodium', 90, 4], ['Potassium', 190, 4]] },
  Fruit: { time: '1 min, serves 1', steps: ['Wash and eat, with the skin where you can.'], tip: 'Whole fruit fills you more than juice for the same calories.', micros: [['Fibre', 3, 11], ['Vitamin C', 12, 13], ['Potassium', 360, 8], ['Magnesium', 27, 6], ['Sodium', 1, 0]] },
  Drinks: { time: '2 min, serves 1', steps: ['Pour or brew and serve.'], tip: 'Drinks count too. Keep sugar out where you can.', micros: [['Calcium', 110, 8], ['Potassium', 200, 4], ['Sodium', 60, 3], ['Vitamin B12', 0.5, 21]] },
};

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function foodDetail(name: string, kcalHint?: number): FoodDetail {
  const lib: LibFood | undefined = foodLibrary.find((x) => x.name === name);
  const kcal = lib?.kcal ?? kcalHint ?? 250;
  const m = lib ? macrosOfLib(lib) : { p: Math.round((kcal * 0.2) / 4), c: Math.round((kcal * 0.5) / 4), f: Math.round((kcal * 0.3) / 9) };
  const group = lib?.cat ?? 'Mains';
  const g = BY_GROUP[group] ?? BY_GROUP.Mains;
  const scale = Math.max(0.4, kcal / 300);
  // the ingredients are the words of the name: the first is the main one and carries most of the calories
  const parts = name.split(/,| with | and /).map((t) => t.trim()).filter(Boolean);
  const first = Math.round(kcal * 0.7);
  const rest = parts.length > 1 ? Math.round((kcal - first) / (parts.length - 1)) : 0;
  const ing: [string, string, number][] = parts.map((t, i) => [cap(t), i === 0 ? (lib?.serving ?? '1 serving') : i === 1 ? '1 tbsp' : 'to taste', i === 0 ? (parts.length > 1 ? first : kcal) : rest]);
  const base: FoodDetail = {
    name,
    serving: lib?.serving ?? '1 serving',
    mark: lib?.mark ?? 'veg',
    group,
    kcal,
    p: m.p,
    c: m.c,
    f: m.f,
    desc: lib?.description || name + ' as the trainer plans it: ' + kcal + ' kcal a serving, with ' + m.p + ' g protein, ' + m.c + ' g carbs and ' + m.f + ' g fat.',
    micros: g.micros.map(([l, v, pct]) => [l, (Math.round(v * scale * 10) / 10) + (l.startsWith('Vitamin') && l !== 'Vitamin C' && l !== 'Vitamin E' ? ' µg' : l === 'Fibre' ? ' g' : ' mg'), Math.min(100, Math.round(pct * scale))] as [string, string, number]),
    ing,
    steps: g.steps,
    time: g.time,
    tip: g.tip,
    estimated: !OWN[name],
  };
  return { ...base, ...(OWN[name] ?? {}) } as FoodDetail;
}
