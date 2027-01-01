/** Rows of places. Act 1 uses real coordinates (lon, lat); act 2 is a hand-placed city plan in 0..100 (x runs east, y runs south) that is drawn turned, with east at the top. */
export interface Place { id: string; x: number; y: number }
export type Row = { places: Place[] } | { solemn: string; at: Place };
const p = (id: string, x: number, y: number): Place => ({ id, x, y });

export const ACTS: Row[][] = [
  [
    { places: [p('vranje', 21.9, 42.5), p('leskovac', 22.05, 42.98), p('novipazar', 20.51, 43.16)] },
    { places: [p('nis', 21.9, 43.4), p('krusevac', 21.33, 43.55), p('kraljevo', 20.72, 43.66)] },
    { solemn: 'may2023', at: p('may2023', 21.38, 43.95) },
    { places: [p('zajecar', 22.28, 43.88), p('cacak', 20.3, 43.94), p('uzice', 19.82, 43.84)] },
    { places: [p('negotin', 22.45, 44.24), p('kragujevac', 20.92, 44.05), p('valjevo', 19.89, 44.27)] },
    { solemn: 'dec2023', at: p('dec2023', 20.84, 44.44) },
    { places: [p('pozarevac', 21.25, 44.64), p('lazarevac', 20.3, 44.38), p('loznica', 19.25, 44.53)] },
    { places: [p('zrenjanin', 20.42, 45.4), p('subotica', 19.67, 46.08), p('sombor', 19.14, 45.74)] },
    { solemn: 'nov2024', at: p('novisad', 19.84, 45.32) },
    { places: [p('vrsac', 21.25, 45.12), p('indjija', 20.1, 45.04), p('mitrovica', 19.5, 44.96)] },
    { places: [p('gate', 20.55, 44.8)] },
  ],
  [
    { places: [p('zemun', 24, 20), p('blokovi', 12, 52), p('ada', 26, 82)] },
    { places: [p('dramska', 31, 36), p('savacentar', 33, 57), p('banovo', 47, 84)] },
    { solemn: 'nov2024b', at: p('nov2024b', 41, 45) },
    { places: [p('kalemegdan', 48, 24), p('waterfront', 47, 58), p('autokomanda', 62, 80)] },
    { places: [p('dorcol', 60, 20), p('generalstab', 57, 63), p('vozdovac', 75, 84)] },
    { places: [p('trg', 60, 37), p('slavija', 67, 65), p('vracar', 80, 68)] },
    { solemn: 'mar2025', at: p('mar2025', 70, 52) },
    { places: [p('karaburma', 85, 13), p('pravni', 83, 40), p('tasmajdan', 82, 53)] },
    { places: [p('radio', 74, 28), p('loyalist', 72, 40), p('vlada', 92, 54)] },
    { places: [p('tower', 97, 25)] },
  ],
];
