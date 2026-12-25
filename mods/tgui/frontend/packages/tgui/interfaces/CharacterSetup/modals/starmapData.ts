// Auto-generated canonical astrogation geometry derived from mods/starmap_background/code/starmap.svg.
// Clean native vector data for TGUI CharacterSetup StarMapModal (zero runtime SVG fetch).

export type StarMapFactionId =
  | 'scg'
  | 'gcc'
  | 'frontier'
  | 'tajara'
  | 'skrell'
  | 'resomi'
  | 'pu'
  | 'vox'
  | 'unathi'
  | 'forbidden'
  | 'neutral';

export type StarMapNodeKind = 'hub' | 'colony' | 'frontier' | 'hazard' | 'special' | 'minor';

export type StarMapNode = {
  x: number;
  y: number;
  name: string;
  group: StarMapFactionId;
  kind: StarMapNodeKind;
  key?: string;
  major?: boolean;
  capital?: boolean;
  tx?: number;
};

export type StarMapTerritory = {
  faction: StarMapFactionId;
  d: string;
  transform?: string;
};

export type StarMapBorder = {
  faction: StarMapFactionId;
  d: string;
  dashed: boolean;
  transform: string;
};

export type StarMapSectorLabel = {
  text: string;
  sub?: string;
  x: number;
  y: number;
  faction: StarMapFactionId;
};

export const STARMAP_VIEWBOX = {
  x: 0,
  y: 40,
  width: 1210,
  height: 1110,
};

export const STARMAP_SOL_ORIGIN = { x: 600, y: 600 };

export const STARMAP_RANGE_RINGS = [
  { r: 100.6, label: '10 LY' },
  { r: 299.3, label: '30 LY' },
  { r: 495.9, label: '50 LY' },
];

export const STARMAP_FACTION_META: Record<
  Exclude<StarMapFactionId, 'forbidden' | 'neutral'>,
  { label: string; short: string; color: string; match: string[] }
> = {
  scg: { label: 'Sol Central Govt', short: 'SCG', color: '#4c88c4', match: ['SCG'] },
  gcc: { label: 'Gilgamesh Confed.', short: 'GCC', color: '#b55454', match: ['GCC'] },
  frontier: { label: 'Frontier Alliance', short: 'Frontier', color: '#4b8f68', match: ['Frontier Alliance'] },
  tajara: { label: 'Tajara (Adhomai)', short: 'Tajara', color: '#8672b8', match: ['Tajara'] },
  skrell: { label: 'Skrellian Empire', short: 'Skrell', color: '#b4ab52', match: ['Skrellian Empire'] },
  resomi: { label: 'Resomi (Sirisai)', short: 'Resomi', color: '#97a1ad', match: ['Resomi'] },
  pu: { label: 'Positronic Union', short: 'PU', color: '#4ca172', match: ['Positronic Union'] },
  vox: { label: 'Vox Shoals', short: 'Vox', color: '#bf7b42', match: ['Vox'] },
  unathi: { label: 'Unathi (Moghes)', short: 'Unathi', color: '#7f9e52', match: ['Unathi'] },
};

export const STARMAP_TERRITORIES: StarMapTerritory[] = [
  {
    "faction": "scg",
    "d": "m 430.1,701.6 h 70.5 l 39.4,40 c 43.2,-0.7 86.9,1.5 130.1,0.3 l 40.5,-40.4 h 19 v -2.1 l -7.5,-9 8.5,-8.8 V 670.6 L 700.6,641 v -40.6 l 39.7,-39.7 h 9.8 l 10.3,-10.3 v -59.8 l 21,-21 V 449.5 L 771.3,439.4 H 701 L 640.9,379.3 H 620.9 L 571.1,329.5 h -71.2 l -29.8,29.8 h -39.9 l -10.8,10.8 v 31 l 30,30.1 v 119.2 l -69.8,69.8 v 31.3 z"
  },
  {
    "faction": "scg",
    "d": "m 332.4,373.4 -27.6,0 -63.4,-63.5 v -20.2 l 22.4,-22.5 30.6,0 v 21.8 l 37.9,38 z"
  },
  {
    "faction": "gcc",
    "d": "m 730.6,681.7 h 9.1 l 8.9,8.9 -8.9,8.9 h -10.1 m 0,0 v 2.1 h -19 l -40.5,40.4 39.5,39.7 h 50.4 l 18.8,18.8 -29,29 h -50 l -10.5,10.5 v 11.4 l 30.2,30.2 h 51.5 l 30.3,-30.3 v -20 l 30.1,-30.2 v -20.2 l 19.9,-19.9 v -70.2 l 10.1,-10.1 v -80.9 l -59.9,-60 v -29.2 l 9.8,-9.8 v -21.1 l -10.2,-10.2 -19.9,0.1 -21,21 v 59.8 l -10.3,10.3 h -9.8 l -39.7,39.7 v 40.6 l 30,29.6 v 11.1"
  },
  {
    "faction": "gcc",
    "d": "m 294.5,267.2 v 21.8 l 37.9,38 v 46.3 h 22.5 l 48.7,-48.7 V 301.7 L 369.2,267.3 Z"
  },
  {
    "faction": "frontier",
    "d": "M 227.7,378.3 120.6,485.4 H 77.9 L 12.5,550.9 v 26.4 L 155.5,720.4 v 37.9 l 9.5,9.5 h 42.1 l 71.5,-71.5 v -16.4 l 75.3,-75.4 h 30.9 l 25.8,-26 V 547.8 L 365.5,502.7 V 420.5 L 342.4,397.4 H 294.9 L 275.8,378.3 Z m -32.7,231.4 h 38 l 17.5,17.5 v 37 l -14.4,14.4 h -43.5 l -16,-16 c 0,-11.5 0,-23 0,-34.4 z"
  },
  {
    "faction": "tajara",
    "d": "m 891.8,490.4 h 30.3 l 10.2,10.2 h 30.7 l 26.6,-26.7 v -21 l -5.4,-5.4 h -25.9 l -9.1,-9.1 h -59.3 l -8.4,8.4 v 33.3 z"
  },
  {
    "faction": "skrell",
    "d": "m 965.6,387.2 h 104.7 l 42.9,-42.9 h 8.1 l 6.9,-6.9 h 4.8 l 7.5,-7.6 v -18.1 l 22,-22.1 v -60.2 l 37.5,-37.5 V -0.5 H 608.6 V 19.6 l -23,23 v 10.3 l 10.9,10.9 v 47.2 l 83.9,83.9 v 12.6 l 20.1,20.1 v 22.2 l 21.5,21.5 h 81.1 l 23,23.1 h 20.1 l 26.8,26.9 h 26.9 z"
  },
  {
    "faction": "resomi",
    "d": "m 1184.4,584 h 15.6 l 0,-392 -37.5,37.5 v 60.2 l -22,22.1 v 18.1 l -7.5,7.6 h -4.8 l -6.9,6.9 h -8.1 l -42.9,42.9 h -6.1 l -8.8,8.8 v 35 l 54.3,54.3 h 31.2 l 5.5,5.5 v 13 l 6,6 v 51.3 l 19.2,19.2 h 9.4 z"
  },
  {
    "faction": "pu",
    "d": "m 389.4,169 0,11.4 -9.9,5.7 0,12.9 21.1,-12.1 0,-24.3 z m -33.1,-6.4 0,24.3 21.1,12.1 0,-12.9 -9.9,-5.7 0,-11.4 z m 43.2,-1.6 -21.1,-12.2 -21,12.2 11.1,6.4 9.9,-5.7 9.9,5.7 z m -21,3.8 8.3,4.8 v 9.4 l -8.1,4.7 -8,-4.7 v -9.6 z",
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "forbidden",
    "d": "m 492.5,52.5 2.7,2.7 h 11.1 l 9.8,9.8 h 7.7 l 8.7,8.7 3,5.2 4,4 h 18.5 l 4.9,-4.9 h 3 l 4.1,-4.1 h 7.4 l 6.4,-6.4 v -7.9 l 4.4,-4.4 -2.6,-2.6 V 42.6 L 608.6,19.6 V -0.5 H 489.7 L 480.5,8.7 V 29.7 l 11.7,11.7 z"
  },
  {
    "faction": "vox",
    "d": "M 410.3,779.8 H 448.9 V 850.9 H 410.3 Z"
  }
];

export const STARMAP_BORDERS: StarMapBorder[] = [
  {
    "faction": "gcc",
    "d": "m 486.4,466.3 v 1.4 h -12.7 l -27,26.9 26.4,26.5 h 33.6 l 12.5,12.5 -19.3,19.3 h -33.3 l -7,7 v 7.6 l 20.2,20.1 h 34.3 l 20.2,-20.2 V 554.1 l 20.1,-20.1 v -13.5 l 13.2,-13.2 v -46.7 l 6.8,-6.8 v -53.9 l -39.9,-39.9 v -19.5 l 6.5,-6.5 v -14.1 l -6.8,-6.8 -13.2,0.1 -14,14 v 39.8 l -6.9,6.9 h -6.5 l -26.5,26.5 v 27 l 20,19.7 v 7.4",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "gcc",
    "d": "m 487.1,454.5 h 6.1 l 5.9,5.9 -5.9,5.9 h -6.7",
    "dashed": true,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "scg",
    "d": "M 520.9,313.2 V 299.7 l -6.7,-6.7 H 467.3 l -40,-40 h -13.4 l -33.2,-33.2 h -47.4 l -19.9,19.9 h -26.6 l -7.2,7.2 v 20.7 l 20,20 v 79.4 l -46.5,46.5 v 20.9 l 33.6,33.4 h 47 l 26.3,26.7 86.7,0.2",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "scg",
    "d": "m 446.8,494.6 27,-26.9 h 12.7 v -1.4 l -5,-6 5.7,-5.9 v -7.4 L 467.1,427.3 v -27 l 26.5,-26.5 h 6.5 l 6.9,-6.9 v -39.8 l 14,-14",
    "dashed": true,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "tajara",
    "d": "m 594.5,327 h 20.2 l 6.8,6.8 h 20.4 l 17.8,-17.8 v -14 l -3.6,-3.6 h -17.3 l -6,-6 h -39.5 l -5.6,5.6 v 22.2 z",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "forbidden",
    "d": "m 326.4,0 -6.1,6.1 v 14 l 7.8,7.8 0.2,7.4 1.8,1.8 h 7.4 l 6.6,6.6 h 5.1 l 5.8,5.8 2,3.5 2.7,2.7 h 12.3 l 3.2,-3.2 h 2 l 2.7,-2.7 h 5 l 4.2,-4.2 V 40.3",
    "dashed": true,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "skrell",
    "d": "m 397.7,74.3 55.9,55.9 v 8.4 l 13.4,13.4 v 14.8 l 14.3,14.3 H 535.4 l 15.4,15.4 h 13.4 l 17.9,17.9 h 18 l 43.8,43.9 h 69.8 l 28.6,-28.6 h 5.4 l 4.6,-4.6 h 3.2 L 760.3,220.1 V 208 l 14.7,-14.7 V 153.2 l 25,-25",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "skrell",
    "d": "m 405.7,0 v 13.4 l -15.3,15.3 v 6.9 l 7.3,7.3 v 31.4",
    "dashed": true,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "resomi",
    "d": "m 709.5,258.3 -5.9,5.9 v 23.3 l 36.2,36.2 h 20.8 l 3.7,3.7 v 8.7 l 4,4 v 34.2 l 12.8,12.8 h 6.3 l 2.3,2.4 H 800",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "resomi",
    "d": "m 800,128.2 -25,25 v 40.1 L 760.3,208 v 12.1 l -5,5 h -3.2 l -4.6,4.6 h -5.4 l -28.6,28.6 h -4",
    "dashed": true,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "frontier",
    "d": "M 151.8,252.3 80.4,323.7 H 51.9 L 8.3,367.3 v 17.6 l 95.3,95.3 v 25.2 l 6.3,6.3 h 28.1 l 47.6,-47.6 v -10.9 l 50.2,-50.2 H 256.5 l 17.2,-17.3 V 365.3 L 243.7,335.2 V 280.5 L 228.3,265.1 H 196.6 L 183.9,252.3 Z M 130,406.4 h 25.4 l 11.6,11.6 v 24.6 l -9.6,9.6 H 128.4 L 117.7,441.6 c 0,-7.6 0,-15.3 0,-22.9 z",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "gcc",
    "d": "m 196.3,178.3 v 14.5 l 25.3,25.3 v 30.9 h 15 l 32.4,-32.4 v -15.3 l -22.9,-22.9 z",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "vox",
    "d": "m 448.9,850.9 v -71.1 h -38.6 v 71.1 z",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971) matrix(0.6667,0,0,0.6661,0,0.3312)"
  },
  {
    "faction": "scg",
    "d": "m 196.3,178.3 v 14.5 l 25.3,25.3 v 30.8",
    "dashed": true,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  },
  {
    "faction": "scg",
    "d": "m 221.6,249 -18.4,0 -42.3,-42.3 V 193.3 l 15,-15 20.4,0",
    "dashed": false,
    "transform": "matrix(1.5,0,0,1.5012,0,-0.4971)"
  }
];

export const STARMAP_GATEWAYS_ACTIVE = "m 600.5,600.6 -64.9,-68.1 113.9,-36.1 z M 568.5,727.6 512.5,662.6 404.5,633.5 419.5,781.7 298.5,703.7 404.5,633.5 M 649.5,496.4 567.6,271.5 773.6,447.4 l 139,13.9 34,12.2 M 419.5,781.7 512.5,662.6 m 88,-61.9 -88,61.9 225,29.1 M 496.5,525.5 535.6,532.6 488.4,383.3 649.5,496.4 773.6,447.4 750.5,551.5 649.5,496.4 737.5,691.7 568.5,727.6 723.5,737.6 737.5,691.7 825.5,672.7 788.5,491.4 737.5,691.7 M 733.5,874.8 723.5,737.6 825.5,672.7 M 302.5,328.3 390.5,318.2";

export const STARMAP_GATEWAYS_CLOSED = "m 535.6,532.6 -135.1,-70.2 88,-79 m 278,21 -109.4,-8.9 m -256.6,66.9 -142.9,101.2 m 45,-235.2 98,134 -9.9,-144.1";

export const STARMAP_SECTOR_LABELS: StarMapSectorLabel[] = [
  {
    "text": "SCG",
    "sub": "SOL CENTRAL",
    "x": 600,
    "y": 658,
    "faction": "scg"
  },
  {
    "text": "GCC",
    "sub": "GILGAMESH",
    "x": 755,
    "y": 585,
    "faction": "gcc"
  },
  {
    "text": "FRONTIER",
    "sub": "ALLIANCE",
    "x": 245,
    "y": 540,
    "faction": "frontier"
  },
  {
    "text": "SKRELL",
    "sub": "EMPIRE",
    "x": 965,
    "y": 155,
    "faction": "skrell"
  },
  {
    "text": "TAJARA",
    "sub": "ADHOMAI",
    "x": 942,
    "y": 495,
    "faction": "tajara"
  },
  {
    "text": "RESOMI",
    "sub": "SIRISAI",
    "x": 1120,
    "y": 465,
    "faction": "resomi"
  },
  {
    "text": "PU",
    "x": 568,
    "y": 215,
    "faction": "pu"
  },
  {
    "text": "FORBIDDEN",
    "sub": "SECTOR",
    "x": 525,
    "y": 120,
    "faction": "forbidden"
  },
  {
    "text": "UNATHI",
    "x": 489,
    "y": 344,
    "faction": "unathi"
  }
];

export const STARMAP_EXTRA_STARS: { x: number; y: number; kind: StarMapNodeKind }[] = [{"x":1031.5,"y":329.6,"kind":"colony"},{"x":815.5,"y":750.7,"kind":"frontier"},{"x":941.4,"y":81.7,"kind":"special"},{"x":23.2,"y":522.9,"kind":"hazard"}];

export const STARMAP_SYSTEMS: StarMapNode[] = [
  {
    "x": 912.5,
    "y": 461.3,
    "name": "Zamsiin-Ir",
    "group": "tajara",
    "kind": "colony",
    "key": "ZamsiinIr",
    "major": true,
    "capital": true
  },
  {
    "x": 946.5,
    "y": 473.5,
    "name": "Sii'rahn-Ir",
    "group": "tajara",
    "kind": "colony",
    "key": "SiirahnIr",
    "major": true
  },
  {
    "x": 488.4,
    "y": 383.3,
    "name": "Uzo-Esa",
    "group": "unathi",
    "kind": "colony",
    "key": "UzoEsa",
    "major": true,
    "capital": true
  },
  {
    "x": 830.5,
    "y": 422.3,
    "name": "Novoslavia",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 848.5,
    "y": 476.6,
    "name": "Ursa",
    "group": "gcc",
    "kind": "colony",
    "key": "Ursa",
    "major": true
  },
  {
    "x": 788.5,
    "y": 491.4,
    "name": "Valy",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 766.4,
    "y": 522.5,
    "name": "Kvasvezda",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 770.4,
    "y": 551.6,
    "name": "Providence",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 757.6,
    "y": 633.5,
    "name": "Gagarin",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 737.5,
    "y": 652.5,
    "name": "Miracallie",
    "group": "gcc",
    "kind": "frontier"
  },
  {
    "x": 825.5,
    "y": 672.7,
    "name": "Gilgamesh",
    "group": "gcc",
    "kind": "colony",
    "key": "Gilgamesh",
    "major": true,
    "capital": true
  },
  {
    "x": 791.3,
    "y": 703.5,
    "name": "Sestris",
    "group": "gcc",
    "kind": "colony",
    "key": "Sestris",
    "major": true
  },
  {
    "x": 789.5,
    "y": 708.6,
    "name": "Bratis",
    "group": "gcc",
    "kind": "colony",
    "key": "Bratis",
    "major": true
  },
  {
    "x": 723.5,
    "y": 737.6,
    "name": "Altair",
    "group": "gcc",
    "kind": "frontier",
    "key": "Altair",
    "major": true
  },
  {
    "x": 810.3,
    "y": 788.6,
    "name": "Fomalhaut",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 764.4,
    "y": 764.5,
    "name": "B. Berenices",
    "group": "gcc",
    "kind": "frontier"
  },
  {
    "x": 811.8,
    "y": 808.3,
    "name": "Belaya",
    "group": "gcc",
    "kind": "minor"
  },
  {
    "x": 765.4,
    "y": 859.8,
    "name": "Kopeychik",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 733.5,
    "y": 874.8,
    "name": "Vega",
    "group": "gcc",
    "kind": "frontier"
  },
  {
    "x": 716.4,
    "y": 833.6,
    "name": "Antarova",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 693.5,
    "y": 830.7,
    "name": "Notrius",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 677.4,
    "y": 882.6,
    "name": "Tullius",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 378.4,
    "y": 682.5,
    "name": "Mirania",
    "group": "gcc",
    "kind": "colony",
    "key": "Mirania",
    "major": true
  },
  {
    "x": 352.6,
    "y": 326.6,
    "name": "Nouveaulyon",
    "group": "gcc",
    "kind": "colony"
  },
  {
    "x": 357.6,
    "y": 347.3,
    "name": "Tyannani",
    "group": "gcc",
    "kind": "colony",
    "key": "Tyannani",
    "major": true
  },
  {
    "x": 390.5,
    "y": 318.7,
    "name": "Denebola",
    "group": "gcc",
    "kind": "colony",
    "key": "Denebola",
    "major": true
  },
  {
    "x": 357.5,
    "y": 305.6,
    "name": "Visser",
    "group": "gcc",
    "kind": "colony",
    "key": "Visser",
    "major": true
  },
  {
    "x": 356.4,
    "y": 285.7,
    "name": "Chardaan",
    "group": "gcc",
    "kind": "colony",
    "key": "Chardaan",
    "major": true
  },
  {
    "x": 404.5,
    "y": 633.5,
    "name": "Theia",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 470.5,
    "y": 284.2,
    "name": "Alexander",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 512.5,
    "y": 662.6,
    "name": "Tau Ceti",
    "group": "scg",
    "kind": "colony",
    "key": "TauCeti",
    "major": true
  },
  {
    "x": 766.5,
    "y": 404.3,
    "name": "Rose",
    "group": "scg",
    "kind": "hazard"
  },
  {
    "x": 298.5,
    "y": 703.7,
    "name": "Nyx",
    "group": "scg",
    "kind": "colony",
    "key": "Nyx",
    "major": true
  },
  {
    "x": 419.5,
    "y": 781.7,
    "name": "B. Venaticorum",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 463.6,
    "y": 280.5,
    "name": "Trajan",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 600.5,
    "y": 600.6,
    "name": "Sol",
    "group": "scg",
    "kind": "hub",
    "key": "Sol",
    "major": true,
    "capital": true
  },
  {
    "x": 492.3,
    "y": 320.5,
    "name": "Gracie's Star",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 773.6,
    "y": 447.4,
    "name": "Victor's Star",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 632.5,
    "y": 571.5,
    "name": "Alpha Centauri",
    "group": "scg",
    "kind": "colony",
    "key": "AlphaCentauri",
    "major": true
  },
  {
    "x": 562.5,
    "y": 727.5,
    "name": "Kruger",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 444.6,
    "y": 684.4,
    "name": "Groombridge",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 529.5,
    "y": 558.5,
    "name": "Lalande",
    "group": "scg",
    "kind": "frontier"
  },
  {
    "x": 649.5,
    "y": 496.4,
    "name": "Helios",
    "group": "scg",
    "kind": "colony",
    "key": "Helios",
    "major": true
  },
  {
    "x": 648.4,
    "y": 457.7,
    "name": "Innes' Star",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 529.5,
    "y": 532.6,
    "name": "Sirius",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 489.4,
    "y": 525.5,
    "name": "Procyon",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 481.7,
    "y": 525.5,
    "name": "Luyten's Star",
    "group": "scg",
    "kind": "frontier"
  },
  {
    "x": 525.5,
    "y": 467.4,
    "name": "Kapteyn's Star",
    "group": "scg",
    "kind": "frontier"
  },
  {
    "x": 445,
    "y": 386.8,
    "name": "B. Wilo",
    "group": "scg",
    "kind": "minor"
  },
  {
    "x": 520.4,
    "y": 354.5,
    "name": "Quanrain",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 316.4,
    "y": 368.6,
    "name": "Gessshire",
    "group": "scg",
    "kind": "colony",
    "key": "Gessshire",
    "major": true
  },
  {
    "x": 278.7,
    "y": 336.6,
    "name": "Yuklid",
    "group": "scg",
    "kind": "colony",
    "key": "Yuklid",
    "major": true
  },
  {
    "x": 302.5,
    "y": 328.3,
    "name": "Lordania",
    "group": "scg",
    "kind": "colony",
    "key": "Lordania",
    "major": true
  },
  {
    "x": 267.4,
    "y": 297.7,
    "name": "Gavil",
    "group": "scg",
    "kind": "colony",
    "key": "Gavil",
    "major": true
  },
  {
    "x": 655.5,
    "y": 636.6,
    "name": "Barnard's Star",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 691.4,
    "y": 652.5,
    "name": "Lacaille",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 261.7,
    "y": 315.6,
    "name": "Lucinaer",
    "group": "scg",
    "kind": "colony",
    "key": "Lucinaer",
    "major": true
  },
  {
    "x": 750.5,
    "y": 551.5,
    "name": "Paetheno",
    "group": "scg",
    "kind": "colony"
  },
  {
    "x": 77.4,
    "y": 795.5,
    "name": "Typhonia",
    "group": "scg",
    "kind": "colony",
    "key": "Typhonia",
    "major": true
  },
  {
    "x": 46.4,
    "y": 537.4,
    "name": "Al-Kidr",
    "group": "frontier",
    "kind": "colony",
    "key": "AlKidr",
    "major": true
  },
  {
    "x": 257.5,
    "y": 563.6,
    "name": "Copernicus",
    "group": "frontier",
    "kind": "colony",
    "key": "Copernicus",
    "major": true
  },
  {
    "x": 228.5,
    "y": 570.8,
    "name": "Castor",
    "group": "frontier",
    "kind": "colony",
    "key": "Castor",
    "major": true
  },
  {
    "x": 183.5,
    "y": 744.6,
    "name": "Capella",
    "group": "frontier",
    "kind": "colony"
  },
  {
    "x": 185.5,
    "y": 511.5,
    "name": "Lyncis",
    "group": "frontier",
    "kind": "frontier"
  },
  {
    "x": 230.5,
    "y": 468.4,
    "name": "Pollux",
    "group": "frontier",
    "kind": "colony",
    "key": "Pollux",
    "major": true
  },
  {
    "x": 387.6,
    "y": 568.7,
    "name": "Cor",
    "group": "frontier",
    "kind": "colony",
    "key": "Cor",
    "major": true
  },
  {
    "x": 334.5,
    "y": 407.7,
    "name": "Senavus",
    "group": "frontier",
    "kind": "colony",
    "key": "Senavus",
    "major": true
  },
  {
    "x": 254.5,
    "y": 394.6,
    "name": "Porrima",
    "group": "frontier",
    "kind": "colony",
    "key": "Porrima",
    "major": true
  },
  {
    "x": 252.5,
    "y": 233.4,
    "name": "Orelbyn",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 346.4,
    "y": 241.6,
    "name": "Piscium",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 466.5,
    "y": 222.5,
    "name": "Locutus",
    "group": "neutral",
    "kind": "special",
    "key": "Locutus",
    "major": true,
    "capital": true
  },
  {
    "x": 368.5,
    "y": 121.5,
    "name": "Joron",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 352.4,
    "y": 251.6,
    "name": "Miuolnir",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 646.5,
    "y": 192.6,
    "name": "Sincalair's Star",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 400.4,
    "y": 462.3,
    "name": "D. Pavonis",
    "group": "neutral",
    "kind": "hazard"
  },
  {
    "x": 398.5,
    "y": 479.5,
    "name": "Kestalia",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 422.6,
    "y": 473.8,
    "name": "Phiros",
    "group": "neutral",
    "kind": "colony",
    "key": "Phiros",
    "major": true
  },
  {
    "x": 408.6,
    "y": 349.6,
    "name": "D. Irosi",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 445.5,
    "y": 367.9,
    "name": "Wythe",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 147.5,
    "y": 835.5,
    "name": "T. Usae Majoris",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 300.5,
    "y": 821.5,
    "name": "I. Persei",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 333.5,
    "y": 877.8,
    "name": "Ava's Star",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 297.5,
    "y": 890.2,
    "name": "Gamma Cephei",
    "group": "neutral",
    "kind": "frontier",
    "key": "GCepheus",
    "major": true
  },
  {
    "x": 283.9,
    "y": 905.6,
    "name": "Upsilon Andromedae",
    "group": "neutral",
    "kind": "frontier",
    "key": "IAndromeda",
    "major": true
  },
  {
    "x": 454.4,
    "y": 1068.8,
    "name": "Swehead",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 470.5,
    "y": 1112.4,
    "name": "Alderamin",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 724.5,
    "y": 1024.5,
    "name": "I. Pegasi",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 827.5,
    "y": 1035.8,
    "name": "Roboute",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 947.5,
    "y": 1055.7,
    "name": "A. Herculis",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 946.5,
    "y": 959.5,
    "name": "B. Aquilae",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 1086.5,
    "y": 920.3,
    "name": "Tristram",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 898.5,
    "y": 803.4,
    "name": "Arcturus",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 908.4,
    "y": 761.6,
    "name": "Barstow",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 939.5,
    "y": 646.9,
    "name": "Bedran",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 1109.6,
    "y": 744.4,
    "name": "Scorpii",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 907.5,
    "y": 385.4,
    "name": "Roebust",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 807.5,
    "y": 386.3,
    "name": "Renenet",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 829.5,
    "y": 354.4,
    "name": "B. Virgins",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 837.5,
    "y": 393.4,
    "name": "XX-168",
    "group": "neutral",
    "kind": "colony",
    "key": "XX168",
    "major": true
  },
  {
    "x": 785.5,
    "y": 369.6,
    "name": "B. Hidri",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 759.6,
    "y": 359.5,
    "name": "Ran",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 789.5,
    "y": 307.6,
    "name": "Evergreen",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 788.4,
    "y": 328.4,
    "name": "Adriel",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 818.5,
    "y": 313.5,
    "name": "Z. Tucanae",
    "group": "neutral",
    "kind": "minor"
  },
  {
    "x": 393.6,
    "y": 739.7,
    "name": "Lohikar",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 340.8,
    "y": 740.9,
    "name": "Rowtree",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 1000.5,
    "y": 413.5,
    "name": "Ciocie",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 1124.5,
    "y": 504.3,
    "name": "Gaunt",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 453.4,
    "y": 763.6,
    "name": "Baldulys",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 437.4,
    "y": 782.5,
    "name": "Van Maanen's Star",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 346.9,
    "y": 740.9,
    "name": "Dartactur",
    "group": "neutral",
    "kind": "colony"
  },
  {
    "x": 737.5,
    "y": 691.7,
    "name": "Galilei",
    "group": "neutral",
    "kind": "colony",
    "key": "Galilei",
    "major": true
  },
  {
    "x": 789.5,
    "y": 447.7,
    "name": "Klaudof",
    "group": "neutral",
    "kind": "colony",
    "key": "Klaudof",
    "major": true
  },
  {
    "x": 119.5,
    "y": 422.4,
    "name": "Tauri",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 165.4,
    "y": 380.4,
    "name": "R. Cancri",
    "group": "neutral",
    "kind": "frontier"
  },
  {
    "x": 213.5,
    "y": 650.5,
    "name": "Charybdis",
    "group": "neutral",
    "kind": "special"
  },
  {
    "x": 429.6,
    "y": 814.5,
    "name": "Parslevist",
    "group": "vox",
    "kind": "hazard"
  },
  {
    "x": 567.6,
    "y": 271.5,
    "name": "Kernel",
    "group": "pu",
    "kind": "colony",
    "key": "Kernel",
    "major": true,
    "capital": true
  },
  {
    "x": 1029.1,
    "y": 372.1,
    "name": "Qarr'Go'I",
    "group": "skrell",
    "kind": "minor"
  },
  {
    "x": 1027.5,
    "y": 352.6,
    "name": "Qo'lqo",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 1037.6,
    "y": 328,
    "name": "Xi'Krro",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 992.5,
    "y": 334.6,
    "name": "Qrri'Vol",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 1101.5,
    "y": 324.4,
    "name": "Qela'Oga",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 1122.6,
    "y": 224.6,
    "name": "Vol'Ogi",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 947.6,
    "y": 302.2,
    "name": "Go'Kal",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 900.4,
    "y": 267.4,
    "name": "Garra'Koa",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 864.5,
    "y": 280.6,
    "name": "Qoa'lo",
    "group": "skrell",
    "kind": "colony",
    "key": "QoaLo",
    "major": true
  },
  {
    "x": 781.5,
    "y": 246.2,
    "name": "Harr'Kelm",
    "group": "skrell",
    "kind": "colony",
    "key": "HarrKelm",
    "major": true
  },
  {
    "x": 738.5,
    "y": 240.5,
    "name": "A. Mensae",
    "group": "skrell",
    "kind": "minor"
  },
  {
    "x": 796.4,
    "y": 218.7,
    "name": "Xal'Kla",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 721.5,
    "y": 212.4,
    "name": "Kel'Xi",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 779.6,
    "y": 186.6,
    "name": "Loga'Qa",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 722.5,
    "y": 125.4,
    "name": "Me'Xrro",
    "group": "skrell",
    "kind": "hazard"
  },
  {
    "x": 812.5,
    "y": 166.7,
    "name": "Qerr'Ogo",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 815.5,
    "y": 121.6,
    "name": "Qal'Ixi",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 823.6,
    "y": 236.7,
    "name": "Qolo'Do'I",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 850.5,
    "y": 259.6,
    "name": "Garr'Qol",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 877.6,
    "y": 228.5,
    "name": "Kal'Oa",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 908.6,
    "y": 181.5,
    "name": "Xo'Qla",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 933.7,
    "y": 245.6,
    "name": "Mo'Gi",
    "group": "skrell",
    "kind": "colony"
  },
  {
    "x": 1000.5,
    "y": 220.4,
    "name": "Qerr'Valis",
    "group": "skrell",
    "kind": "colony",
    "key": "QerrValis",
    "major": true,
    "capital": true
  },
  {
    "x": 1109.5,
    "y": 385.5,
    "name": "M. Arae",
    "group": "resomi",
    "kind": "minor"
  },
  {
    "x": 1157.6,
    "y": 326.4,
    "name": "Set",
    "group": "resomi",
    "kind": "colony"
  },
  {
    "x": 1150.9,
    "y": 434.1,
    "name": "A'Neech",
    "group": "resomi",
    "kind": "minor",
    "key": "ANeech",
    "major": true,
    "capital": true
  },
  {
    "x": 429.6,
    "y": 815.3,
    "name": "Vox Territory",
    "group": "vox",
    "kind": "hazard",
    "key": "Vox",
    "major": true,
    "capital": true
  }
];
