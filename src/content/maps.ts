/** Rows of places. Act 1 uses real coordinates (lon, lat); act 2 is a hand-placed city plan in 0..100. */
export interface Place { id: string; x: number; y: number }
export type Row = { places: Place[] } | { solemn: string; at: Place };
const p = (id: string, x: number, y: number): Place => ({ id, x, y });

export const ACTS: Row[][] = [
  [
    { places: [p('vranje', 21.9, 42.55), p('leskovac', 21.95, 43.0), p('novipazar', 20.51, 43.14)] },
    { places: [p('nis', 21.9, 43.32), p('krusevac', 21.33, 43.58), p('kraljevo', 20.69, 43.72)] },
    { solemn: 'may2023', at: p('may2023', 21.3, 43.88) },
    { places: [p('zajecar', 22.28, 43.9), p('cacak', 20.35, 43.89), p('uzice', 19.85, 43.86)] },
    { places: [p('negotin', 22.45, 44.25), p('kragujevac', 20.92, 44.01), p('valjevo', 19.89, 44.27)] },
    { solemn: 'dec2023', at: p('dec2023', 20.68, 44.36) },
    { places: [p('pozarevac', 21.19, 44.62), p('lazarevac', 20.2, 44.4), p('loznica', 19.3, 44.55)] },
    { places: [p('zrenjanin', 20.39, 45.38), p('subotica', 19.67, 46.1), p('sombor', 19.11, 45.77)] },
    { solemn: 'nov2024', at: p('novisad', 19.84, 45.26) },
    { places: [p('vrsac', 21.25, 45.12), p('indjija', 20.08, 45.05), p('mitrovica', 19.61, 44.97)] },
    { places: [p('gate', 20.42, 44.8)] },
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
    { places: [p('tower', 92, 25)] },
  ],
];
