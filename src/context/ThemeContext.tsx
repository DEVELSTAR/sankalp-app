import React, { createContext, useContext, useEffect, useState } from 'react';

export type PaletteId = 'paper' | 'dusk';

export interface PaletteMeta {
  id: PaletteId;
  label: string;
  modeLabel: string;
  isDark: boolean;
  swatchBg: string;
  swatchAccent: string;
}

export const PALETTES: PaletteMeta[] = [
  {
    id: 'paper',
    label: 'Warm Paper',
    modeLabel: 'Light',
    isDark: false,
    swatchBg: '#f4efe6',
    swatchAccent: '#46735a',
  },
  {
    id: 'dusk',
    label: 'Dusk Calm',
    modeLabel: 'Dark',
    isDark: true,
    swatchBg: '#191722',
    swatchAccent: '#7aa899',
  },
];

interface ThemeContextValue {
  palette: PaletteId;
  setPalette: (id: PaletteId) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  palette: 'paper',
  setPalette: () => {},
  toggleTheme: () => {},
  isDark: false,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPalette] = useState<PaletteId>(() => {
    const saved = localStorage.getItem('sankalp_palette');
    if (saved === 'dusk' || saved === 'slate') {
      return 'dusk';
    }
    return 'paper';
  });

  const meta = PALETTES.find((p) => p.id === palette) || PALETTES[0];

  const toggleTheme = () => {
    setPalette((prev) => (prev === 'paper' ? 'dusk' : 'paper'));
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-palette', palette);
    if (meta.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('sankalp_palette', palette);
  }, [palette, meta.isDark]);

  return (
    <ThemeContext.Provider value={{ palette, setPalette, toggleTheme, isDark: meta.isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
