export const ROULETTE_CHIP_DENOMINATIONS = [
  10, 25, 50, 100, 500, 1000,
] as const;

export const ROULETTE_WHEEL_SEQUENCE = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24,
  16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;

const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export type RouletteColor = 'green' | 'red' | 'black';

export function getRouletteNumberColor(num: number): RouletteColor {
  if (num === 0) {
    return 'green';
  }
  return RED_NUMBERS.has(num) ? 'red' : 'black';
}

export function getRouletteColorLabel(color: RouletteColor | string): string {
  if (color === 'green') {
    return 'GREEN — ZERO';
  }
  if (color === 'red') {
    return 'RED';
  }
  if (color === 'black') {
    return 'BLACK';
  }
  return 'NONE';
}

export function formatRouletteBet(betType: string): string {
  if (betType.startsWith('straight_')) {
    return `#${betType.slice(9)}`;
  }
  switch (betType) {
    case 'low':
      return '1–18';
    case 'high':
      return '19–36';
    case 'dozen1':
      return '1st 12';
    case 'dozen2':
      return '2nd 12';
    case 'dozen3':
      return '3rd 12';
    case 'col1':
      return 'Col 1';
    case 'col2':
      return 'Col 2';
    case 'col3':
      return 'Col 3';
    default:
      return betType.toUpperCase();
  }
}
