// Gradient and mesh backdrops for the screenshot beautifier, kept apart from the drawing code.

/** Two or three color stops. Saturated so the backdrop looks lively. */
export type GradientStops = readonly string[];
/** `angle` follows CSS: 135 runs from the top-left to the bottom-right, 180 from top to bottom. */
export interface GradientBackground {
  colors: GradientStops;
  angle?: number;
}

const diagonal = (...colors: string[]): GradientBackground => ({ colors });
const vertical = (...colors: string[]): GradientBackground => ({ colors, angle: 180 });

export const gradientPresets: readonly GradientBackground[] = [
  diagonal('#4f8bff', '#7a5cff', '#d16ad8'),
  diagonal('#ff7a3d', '#ff2d78', '#7a2dff'),
  diagonal('#f05bd7', '#7b1fa2', '#2a0a6b'),
  diagonal('#f7d6e6', '#e3a7c0', '#8e6bbf'),
  diagonal('#8ef0c8', '#c6c1f5', '#7a6cf0'),
  diagonal('#f5e3ef', '#e7b8e6', '#c9a6f0'),
  diagonal('#5ec5f0', '#f0a07a'),
  diagonal('#7b8cf5', '#4b4fb8'),
  diagonal('#ff2d55', '#a72dff'),
  diagonal('#12c2e9', '#c471ed', '#f64f59'),
  diagonal('#ff3d77', '#ff7a3d', '#ffc23d'),
  diagonal('#00c6ff', '#0072ff'),
  diagonal('#fc466b', '#3f5efb'),
  diagonal('#00d2a0', '#00a3ff'),
  diagonal('#11998e', '#38ef7d'),
  diagonal('#f7971e', '#ffd200'),
  diagonal('#8e2de2', '#4a00e0'),
  vertical('#14143a', '#2b3a8f', '#4fa3e8'),
  vertical('#020617', '#0b2a6b', '#5fb4f0'),
  vertical('#2a1b5e', '#8a3b8f', '#ff9a3d'),
  vertical('#1e293b', '#475569', '#cbd5e1'),
  vertical('#3b1d0b', '#8a4a1a', '#c27a3a'),
  vertical('#7a1440', '#c2335e', '#f7b3c0'),
  vertical('#0f3d2e', '#2f855a', '#a7f3d0'),
];

/** The same gradient as CSS for swatches. */
export function gradientCss({ colors, angle = 135 }: GradientBackground) {
  return `linear-gradient(${angle}deg, ${colors.join(', ')})`;
}

/**
 * A base color with soft color glows on top, like a wallpaper. Each glow is
 * [x, y, radius, color]: x and y are shares of the output's width and height, the radius a share
 * of its longer side.
 */
export interface MeshBackground {
  base: string;
  glows: readonly (readonly [number, number, number, string])[];
}

export const meshPresets: readonly MeshBackground[] = [
  // Vivid
  {
    base: '#1b1f5e',
    glows: [
      [0.1, 0.15, 0.65, '#4f8bff'],
      [0.9, 0.2, 0.6, '#d16ad8'],
      [0.5, 1, 0.6, '#22d3ee'],
    ],
  },
  {
    base: '#ff6a3d',
    glows: [
      [0.05, 0.1, 0.7, '#ff2d78'],
      [0.95, 0.95, 0.7, '#ffc53d'],
      [0.95, 0.05, 0.5, '#a72dff'],
    ],
  },
  {
    base: '#0b3d91',
    glows: [
      [0.15, 0.85, 0.7, '#00c6ff'],
      [0.85, 0.15, 0.6, '#7a5cff'],
      [0.95, 0.95, 0.45, '#38ef7d'],
    ],
  },
  {
    base: '#fbc2eb',
    glows: [
      [0.1, 0.9, 0.65, '#ff5f9e'],
      [0.9, 0.1, 0.65, '#8f7cff'],
      [0.85, 0.95, 0.5, '#5ee7df'],
    ],
  },
  {
    base: '#0f9b8e',
    glows: [
      [0.15, 0.15, 0.65, '#d4fc79'],
      [0.9, 0.85, 0.65, '#38bdf8'],
      [0.85, 0.1, 0.45, '#34d399'],
    ],
  },
  {
    base: '#0c0a24',
    glows: [
      [0.15, 0.25, 0.6, '#6d28d9'],
      [0.9, 0.8, 0.6, '#e0457b'],
      [0.8, 0.1, 0.45, '#2563eb'],
    ],
  },
  // Dark bokeh: smaller glows on a near-black base
  {
    base: '#120a2e',
    glows: [
      [0.2, 0.3, 0.4, '#6d28d9'],
      [0.75, 0.25, 0.35, '#22d3ee'],
      [0.4, 0.85, 0.4, '#2563eb'],
      [0.85, 0.8, 0.3, '#c026d3'],
    ],
  },
  {
    base: '#1a0b1f',
    glows: [
      [0.2, 0.2, 0.4, '#7e22ce'],
      [0.7, 0.3, 0.3, '#e11d48'],
      [0.75, 0.85, 0.45, '#f97316'],
      [0.15, 0.85, 0.35, '#4c1d95'],
    ],
  },
  {
    base: '#03141c',
    glows: [
      [0.2, 0.75, 0.45, '#0e7490'],
      [0.8, 0.2, 0.35, '#2dd4bf'],
      [0.5, 0.5, 0.3, '#1d4ed8'],
      [0.9, 0.9, 0.35, '#0891b2'],
    ],
  },
  {
    base: '#0d0620',
    glows: [
      [0.3, 0.35, 0.4, '#7c3aed'],
      [0.8, 0.75, 0.4, '#a21caf'],
      [0.85, 0.2, 0.3, '#4338ca'],
      [0.2, 0.9, 0.3, '#db2777'],
    ],
  },
  {
    base: '#06121f',
    glows: [
      [0.55, 0.45, 0.3, '#93c5fd'],
      [0.2, 0.25, 0.45, '#1e3a8a'],
      [0.85, 0.15, 0.3, '#38bdf8'],
      [0.3, 0.9, 0.35, '#0f766e'],
    ],
  },
  {
    base: '#1a0612',
    glows: [
      [0.25, 0.3, 0.4, '#be185d'],
      [0.8, 0.35, 0.4, '#7c3aed'],
      [0.5, 0.9, 0.4, '#e11d48'],
      [0.15, 0.85, 0.25, '#f472b6'],
    ],
  },
  {
    base: '#1a0d03',
    glows: [
      [0.2, 0.3, 0.45, '#b45309'],
      [0.85, 0.3, 0.35, '#facc15'],
      [0.6, 0.85, 0.4, '#ea580c'],
      [0.1, 0.9, 0.35, '#78350f'],
    ],
  },
  // Light pastel
  {
    base: '#fff7ed',
    glows: [
      [0.15, 0.15, 0.5, '#fdba74'],
      [0.85, 0.3, 0.45, '#f9a8d4'],
      [0.4, 0.95, 0.45, '#fde047'],
      [0.9, 0.9, 0.4, '#fbcfe8'],
    ],
  },
  {
    base: '#fff1f2',
    glows: [
      [0.2, 0.3, 0.45, '#fda4af'],
      [0.8, 0.2, 0.45, '#fbcfe8'],
      [0.5, 0.9, 0.5, '#fecdd3'],
    ],
  },
  {
    base: '#eef2ff',
    glows: [
      [0.2, 0.2, 0.5, '#c7d2fe'],
      [0.85, 0.85, 0.5, '#ddd6fe'],
      [0.1, 0.9, 0.4, '#bae6fd'],
      [0.9, 0.1, 0.35, '#f5d0fe'],
    ],
  },
  {
    base: '#f0f9ff',
    glows: [
      [0.15, 0.2, 0.5, '#bae6fd'],
      [0.85, 0.3, 0.45, '#e0f2fe'],
      [0.5, 0.9, 0.45, '#c7d2fe'],
    ],
  },
  {
    base: '#ede9fe',
    glows: [
      [0.2, 0.2, 0.6, '#ddd6fe'],
      [0.85, 0.85, 0.6, '#fbcfe8'],
      [0.8, 0.1, 0.4, '#e0e7ff'],
    ],
  },
  {
    base: '#f5f5f0',
    glows: [
      [0.3, 0.25, 0.6, '#ffffff'],
      [0.85, 0.85, 0.6, '#e7e5e4'],
    ],
  },
  { base: '#0a0a0a', glows: [[0.5, 0, 0.8, '#3f3f46']] },
];

/** The same mesh as CSS for swatches; ellipse radii in % match the canvas on a square swatch. */
export function meshCss({ base, glows }: MeshBackground) {
  const layers = glows.map(
    ([x, y, r, color]) =>
      `radial-gradient(${r * 100}% ${r * 100}% at ${x * 100}% ${y * 100}%, ${color}, ${color}00)`,
  );
  return [...layers, base].join(', ');
}
