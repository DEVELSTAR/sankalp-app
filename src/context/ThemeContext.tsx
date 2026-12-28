import React, { createContext, useContext, useEffect, useState } from 'react';

export type PaletteId = 'indigo' | 'jade';

export interface PaletteMeta {
  id: PaletteId;
  label: string;
  modeLabel: 'Light' | 'Dark';
  isDark: boolean;
  swatchBg: string;
  swatchSurface: string;
  swatchAccent: string;
}

export const PALETTES: PaletteMeta[] = [
  {
    id: 'indigo',
    label: 'Alabaster Indigo',
    modeLabel: 'Light',
    isDark: false,
    swatchBg: '#F3F5FA',
    swatchSurface: '#FFFFFF',
    swatchAccent: '#3B5BDB',
  },
  {
    id: 'jade',
    label: 'Midnight Jade',
    modeLabel: 'Dark',
    isDark: true,
    swatchBg: '#0C1216',
    swatchSurface: '#131D22',
    swatchAccent: '#34D399',
  },
];

interface ThemeContextValue {
  palette: PaletteId;
  paletteMeta: PaletteMeta;
  setPalette: (id: PaletteId) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  palette: 'indigo',
  paletteMeta: PALETTES[0],
  setPalette: () => {},
  toggleTheme: () => {},
  isDark: false,
});

function resolveInitialPalette(): PaletteId {
  const saved = localStorage.getItem('sankalp_palette');
  if (saved === 'jade' || saved === 'obsidian' || saved === 'dusk' || saved === 'slate') {
    return 'jade';
  }
  return 'indigo';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPalette] = useState<PaletteId>(resolveInitialPalette);

  const paletteMeta = PALETTES.find((p) => p.id === palette) || PALETTES[0];

  const toggleTheme = () => {
    setPalette((prev) => (prev === 'indigo' ? 'jade' : 'indigo'));
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-palette', palette);
    if (paletteMeta.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('sankalp_palette', palette);
  }, [palette, paletteMeta.isDark]);

  return (
    <ThemeContext.Provider
      value={{
        palette,
        paletteMeta,
        setPalette,
        toggleTheme,
        isDark: paletteMeta.isDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
