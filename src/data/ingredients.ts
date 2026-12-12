export type IngredientCategory = 'base' | 'sweetener' | 'chocolate' | 'nuts' | 'fruit' | 'seeds';

export type PieceShape =
  | 'oatCluster'
  | 'honeyDrop'
  | 'chocChunk'
  | 'nutAlmondPecan'
  | 'blueberry'
  | 'strawberrySlice'
  | 'coconutFlake'
  | 'seedBlend';

export interface IngredientSpec {
  id: string;
  name: string;
  shortName: string;
  category: IngredientCategory;
  servingLabel: string;
  weightGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fiber: number;
  fat: number;
  sugar: number;
  price: number;
  benefits: string;
  highlights: string[];
  primaryColor: string;
  secondaryColor: string;
  vesselStyle: 'ceramicDish' | 'honeyJar' | 'woodScoop' | 'pinchBowl' | 'glassCup';
  pieceShape: PieceShape;
  maxServings: number;
}

export const INGREDIENTS: IngredientSpec[] = [
  {
    id: 'oats',
    name: 'Slow-Roasted Oat Clusters',
    shortName: 'Oats',
    category: 'base',
    servingLabel: '45g scoop',
    weightGrams: 45,
    calories: 170,
    protein: 6.0,
    carbs: 29.0,
    fiber: 4.5,
    fat: 3.2,
    sugar: 0.8,
    price: 2.25,
    benefits: 'Golden slow-baked whole-grain clusters rich in prebiotic beta-glucan fiber for gut health.',
    highlights: ['4.5g prebiotic fiber', 'Slow-roasted crunch', 'Zero refined sugar'],
    primaryColor: '#CE9E62',
    secondaryColor: '#A8753B',
    vesselStyle: 'woodScoop',
    pieceShape: 'oatCluster',
    maxServings: 4,
  },
  {
    id: 'honey',
    name: 'Raw Wildflower Honey',
    shortName: 'Honey',
    category: 'sweetener',
    servingLabel: '18g drizzle',
    weightGrams: 18,
    calories: 56,
    protein: 0.1,
    carbs: 15.0,
    fiber: 0.0,
    fat: 0.0,
    sugar: 14.8,
    price: 1.50,
    benefits: 'Unfiltered raw blossom nectar with natural enzymes, antioxidants, and clean floral warmth.',
    highlights: ['Unfiltered raw nectar', 'Natural antioxidants', 'No refined sugar'],
    primaryColor: '#E59417',
    secondaryColor: '#B56006',
    vesselStyle: 'honeyJar',
    pieceShape: 'honeyDrop',
    maxServings: 3,
  },
  {
    id: 'chocolate',
    name: '70% Artisan Cacao Chunks',
    shortName: 'Cacao',
    category: 'chocolate',
    servingLabel: '22g chunks',
    weightGrams: 22,
    calories: 124,
    protein: 1.8,
    carbs: 9.8,
    fiber: 2.4,
    fat: 9.0,
    sugar: 5.8,
    price: 1.95,
    benefits: 'Single-origin dark cacao shards rich in flavanols, magnesium, and deep roasted cocoa notes.',
    highlights: ['70% pure cacao', 'Rich in magnesium', 'Antioxidant flavanols'],
    primaryColor: '#361F15',
    secondaryColor: '#21110A',
    vesselStyle: 'ceramicDish',
    pieceShape: 'chocChunk',
    maxServings: 3,
  },
  {
    id: 'nuts',
    name: 'Roasted Almonds & Pecans',
    shortName: 'Nuts',
    category: 'nuts',
    servingLabel: '28g handful',
    weightGrams: 28,
    calories: 178,
    protein: 4.8,
    carbs: 4.9,
    fiber: 3.1,
    fat: 16.4,
    sugar: 1.2,
    price: 2.40,
    benefits: 'Small-batch dry-roasted almonds and pecans packed with vitamin E and heart-healthy fats.',
    highlights: ['Vitamin E powerhouse', 'Heart-healthy fats', 'Oven-roasted crunch'],
    primaryColor: '#986239',
    secondaryColor: '#D6B07B',
    vesselStyle: 'woodScoop',
    pieceShape: 'nutAlmondPecan',
    maxServings: 3,
  },
  {
    id: 'blueberry',
    name: 'Wild Blueberries & Blackberries',
    shortName: 'Berries',
    category: 'fruit',
    servingLabel: '16g scoop',
    weightGrams: 16,
    calories: 52,
    protein: 0.5,
    carbs: 12.6,
    fiber: 2.2,
    fat: 0.2,
    sugar: 8.6,
    price: 1.85,
    benefits: 'Plump antioxidant-rich forest berries bursting with anthocyanins for cellular and brain health.',
    highlights: ['High anthocyanins', 'Zero added sugar', 'Bright berry burst'],
    primaryColor: '#24294A',
    secondaryColor: '#485185',
    vesselStyle: 'pinchBowl',
    pieceShape: 'blueberry',
    maxServings: 3,
  },
  {
    id: 'strawberry',
    name: 'Ruby Strawberry Slices',
    shortName: 'Strawberry',
    category: 'fruit',
    servingLabel: '14g slices',
    weightGrams: 14,
    calories: 46,
    protein: 0.8,
    carbs: 10.8,
    fiber: 2.1,
    fat: 0.2,
    sugar: 7.4,
    price: 1.75,
    benefits: 'Sun-ripened whole strawberry slices packed with vitamin C and crisp natural tang.',
    highlights: ['Rich in vitamin C', '100% pure fruit', 'Zero preservatives'],
    primaryColor: '#C42830',
    secondaryColor: '#F3C8C2',
    vesselStyle: 'pinchBowl',
    pieceShape: 'strawberrySlice',
    maxServings: 3,
  },
  {
    id: 'coconut',
    name: 'Toasted Coconut Ribbons',
    shortName: 'Coconut',
    category: 'base',
    servingLabel: '20g flakes',
    weightGrams: 20,
    calories: 132,
    protein: 1.3,
    carbs: 4.8,
    fiber: 3.2,
    fat: 12.6,
    sugar: 1.4,
    price: 1.45,
    benefits: 'Crisp organic coconut ribbons from coastal harvests providing clean MCT fuel and fiber.',
    highlights: ['Natural MCT energy', '3.2g dietary fiber', 'Toasted aroma'],
    primaryColor: '#F5EDE0',
    secondaryColor: '#C79B62',
    vesselStyle: 'ceramicDish',
    pieceShape: 'coconutFlake',
    maxServings: 3,
  },
  {
    id: 'seeds',
    name: 'Pepita & Chia Seed Blend',
    shortName: 'Seeds',
    category: 'seeds',
    servingLabel: '20g spoon',
    weightGrams: 20,
    calories: 108,
    protein: 4.6,
    carbs: 4.2,
    fiber: 3.4,
    fat: 8.2,
    sugar: 0.3,
    price: 1.60,
    benefits: 'Roasted pumpkin pepitas and black chia loaded with plant omega-3s, zinc, and iron.',
    highlights: ['Plant omega-3s', '4.6g complete protein', 'Zinc & iron dense'],
    primaryColor: '#4E6B47',
    secondaryColor: '#2B2D30',
    vesselStyle: 'glassCup',
    pieceShape: 'seedBlend',
    maxServings: 3,
  },
];

export interface MixSelection {
  [ingredientId: string]: number;
}

export interface NutritionSummary {
  totalWeightGrams: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFiber: number;
  totalFat: number;
  totalSugar: number;
  totalPrice: number;
  totalServings: number;
}

export function calculateNutrition(selection: MixSelection): NutritionSummary {
  const summary: NutritionSummary = {
    totalWeightGrams: 0,
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalFiber: 0,
    totalFat: 0,
    totalSugar: 0,
    totalPrice: 0,
    totalServings: 0,
  };

  for (const item of INGREDIENTS) {
    const count = selection[item.id] || 0;
    if (count <= 0) continue;
    summary.totalServings += count;
    summary.totalWeightGrams += item.weightGrams * count;
    summary.totalCalories += item.calories * count;
    summary.totalProtein += item.protein * count;
    summary.totalCarbs += item.carbs * count;
    summary.totalFiber += item.fiber * count;
    summary.totalFat += item.fat * count;
    summary.totalSugar += item.sugar * count;
    summary.totalPrice += item.price * count;
  }

  return {
    ...summary,
    totalProtein: Math.round(summary.totalProtein * 10) / 10,
    totalCarbs: Math.round(summary.totalCarbs * 10) / 10,
    totalFiber: Math.round(summary.totalFiber * 10) / 10,
    totalFat: Math.round(summary.totalFat * 10) / 10,
    totalSugar: Math.round(summary.totalSugar * 10) / 10,
    totalPrice: Math.round(summary.totalPrice * 100) / 100,
  };
}
