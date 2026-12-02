export const drinks = [
  'espresso',
  'americano',
  'flat-white',
  'latte',
  'cappuccino',
  'mocha',
] as const;

export const sizes = ['small', 'medium', 'large'] as const;

export const milks = ['whole', 'semi-skimmed', 'oat', 'almond'] as const;

export type Drink = (typeof drinks)[number];
export type Size = (typeof sizes)[number];
export type Milk = (typeof milks)[number];

export interface MenuItem {
  id: Drink;
  name: string;
  description: string;
  // prices are held in pence to avoid floating point rounding issues
  pricesPence: Record<Size, number>;
}

export const currency = 'GBP';

export const menu: readonly MenuItem[] = [
  {
    id: 'espresso',
    name: 'Espresso',
    description: 'A short, intense shot of our house blend',
    pricesPence: { small: 220, medium: 250, large: 280 },
  },
  {
    id: 'americano',
    name: 'Americano',
    description: 'Espresso topped up with hot water',
    pricesPence: { small: 280, medium: 310, large: 340 },
  },
  {
    id: 'flat-white',
    name: 'Flat White',
    description: 'A double shot with velvety steamed milk',
    pricesPence: { small: 330, medium: 360, large: 390 },
  },
  {
    id: 'latte',
    name: 'Latte',
    description: 'Espresso with lots of steamed milk and a little foam',
    pricesPence: { small: 340, medium: 370, large: 400 },
  },
  {
    id: 'cappuccino',
    name: 'Cappuccino',
    description: 'Espresso with steamed milk and a thick layer of foam',
    pricesPence: { small: 340, medium: 370, large: 400 },
  },
  {
    id: 'mocha',
    name: 'Mocha',
    description: 'A latte with rich dark chocolate',
    pricesPence: { small: 380, medium: 410, large: 440 },
  },
];

export function getPricePence(drink: Drink, size: Size): number {
  const item = menu.find((menuItem) => menuItem.id === drink);
  if (!item) throw new Error(`${drink} is not on the menu`);

  return item.pricesPence[size];
}
