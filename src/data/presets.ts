import {
  CanvasElement,
  GalleryDesign,
  ProObjectData,
  ScratchBlock,
  VoxelData,
  VoxelMaterialKey,
} from '../types/studio';
import { STARTER_PREVIEWS } from '../utils/previewGenerator';

export const BACKGROUND_PRESETS = [
  { name: 'Nuit Indigo', value: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #083344 100%)' },
  { name: 'Abysses Cyan', value: 'linear-gradient(135deg, #020617 0%, #0f172a 50%, #0e7490 100%)' },
  { name: 'Horizon Violet', value: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 45%, #4c1d95 100%)' },
  { name: 'Ardoise Pure', value: '#0f172a' },
  { name: 'Charbon', value: '#111827' },
  { name: 'Crépuscule', value: 'linear-gradient(135deg, #0f172a 0%, #3f1d38 55%, #9a3412 100%)' },
  { name: 'Émeraude', value: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #0f172a 100%)' },
  { name: 'Clair Minimal', value: '#f8fafc' },
];

export const CANVAS_TEMPLATES: {
  id: string;
  name: string;
  description: string;
  background: string;
  elements: CanvasElement[];
}[] = [
  {
    id: 'affiche-neon',
    name: 'Affiche Néon',
    description: 'Événement & concert moderne',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #083344 100%)',
    elements: [
      {
        id: 't1-ring',
        type: 'circle',
        label: 'Halo lumineux',
        x: 470,
        y: 80,
        width: 280,
        height: 280,
        color: '#6366f1',
        rotation: 0,
        opacity: 0.25,
      },
      {
        id: 't1-star',
        type: 'star',
        label: 'Étoile accent',
        x: 560,
        y: 165,
        width: 110,
        height: 110,
        color: '#06b6d4',
        rotation: 12,
        opacity: 0.9,
      },
      {
        id: 't1-badge',
        type: 'badge',
        label: 'Badge édition',
        x: 60,
        y: 78,
        width: 158,
        height: 36,
        color: '#6366f1',
        textColor: '#ffffff',
        text: 'ÉDITION 2026',
        fontSize: 13,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't1-title',
        type: 'title',
        label: 'Titre principal',
        x: 60,
        y: 140,
        width: 420,
        height: 130,
        color: '#f8fafc',
        text: 'NUIT\nDIGITALE',
        fontSize: 58,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't1-sub',
        type: 'text',
        label: 'Sous-titre',
        x: 60,
        y: 300,
        width: 420,
        height: 50,
        color: '#cbd5e1',
        text: 'Concert électro · Design génératif · Live 3D',
        fontSize: 18,
        rotation: 0,
        opacity: 0.9,
      },
      {
        id: 't1-bar',
        type: 'rect',
        label: 'Barre cyan',
        x: 60,
        y: 375,
        width: 220,
        height: 8,
        color: '#06b6d4',
        borderRadius: 4,
        rotation: 0,
        opacity: 1,
      },
    ],
  },
  {
    id: 'miniature',
    name: 'Miniature',
    description: 'Format vidéo percutant',
    background: 'linear-gradient(135deg, #020617 0%, #172554 55%, #312e81 100%)',
    elements: [
      {
        id: 't2-panel',
        type: 'rect',
        label: 'Accent diagonal',
        x: 470,
        y: -40,
        width: 390,
        height: 600,
        color: '#06b6d4',
        borderRadius: 0,
        rotation: 12,
        opacity: 0.2,
      },
      {
        id: 't2-badge',
        type: 'badge',
        label: 'Badge épisode',
        x: 52,
        y: 90,
        width: 150,
        height: 36,
        color: '#06b6d4',
        textColor: '#0b1120',
        text: 'NOUVEL ÉPISODE',
        fontSize: 12,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't2-title',
        type: 'title',
        label: 'Titre vidéo',
        x: 52,
        y: 150,
        width: 470,
        height: 150,
        color: '#ffffff',
        text: 'CRÉER EN 3D\nFACILEMENT',
        fontSize: 54,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't2-sub',
        type: 'text',
        label: 'Description',
        x: 52,
        y: 326,
        width: 420,
        height: 44,
        color: '#94a3b8',
        text: 'Guide complet voxels & rendu PBR en 10 minutes',
        fontSize: 18,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't2-emoji',
        type: 'emoji',
        label: 'Sticker fusée',
        x: 550,
        y: 155,
        width: 160,
        height: 160,
        color: '#ffffff',
        text: '🚀',
        fontSize: 120,
        rotation: -8,
        opacity: 1,
      },
    ],
  },
  {
    id: 'carte-gaming',
    name: 'Carte Gaming',
    description: 'Bannière tournoi & e-sport',
    background: 'linear-gradient(135deg, #090d1a 0%, #1e1b4b 50%, #0e7490 100%)',
    elements: [
      {
        id: 't3-bg-box',
        type: 'rect',
        label: 'Cadre central',
        x: 40,
        y: 40,
        width: 720,
        height: 420,
        color: '#0f172a',
        borderRadius: 16,
        rotation: 0,
        opacity: 0.72,
      },
      {
        id: 't3-badge',
        type: 'badge',
        label: 'Badge saison',
        x: 84,
        y: 96,
        width: 126,
        height: 34,
        color: '#6366f1',
        textColor: '#ffffff',
        text: 'SAISON 4',
        fontSize: 13,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't3-title',
        type: 'title',
        label: 'Titre tournoi',
        x: 84,
        y: 156,
        width: 440,
        height: 140,
        color: '#ffffff',
        text: 'ARÈNE\nPRO TOUR',
        fontSize: 56,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't3-sub',
        type: 'text',
        label: 'Détails',
        x: 84,
        y: 318,
        width: 420,
        height: 40,
        color: '#22d3ee',
        text: 'Finale mondiale · 12 équipes qualifiées',
        fontSize: 19,
        rotation: 0,
        opacity: 1,
      },
      {
        id: 't3-trophy',
        type: 'emoji',
        label: 'Trophée',
        x: 540,
        y: 160,
        width: 150,
        height: 150,
        color: '#ffffff',
        text: '🏆',
        fontSize: 112,
        rotation: 4,
        opacity: 1,
      },
    ],
  },
  {
    id: 'vierge',
    name: 'Vierge',
    description: 'Partir de zéro',
    background: '#0f172a',
    elements: [],
  },
];

export const EMOJI_STICKERS = ['🚀', '🎨', '⚡', '🏆', '💎', '🔥', '🎮', '⭐', '🧩', '🧊'];

export const SCRATCH_PRESETS: {
  id: string;
  name: string;
  description: string;
  blocks: ScratchBlock[];
}[] = [
  {
    id: 'rosace',
    name: 'Rosace',
    description: 'Motif géométrique lumineux en 18 rotations',
    blocks: [
      { id: 'r-1', type: 'clear' },
      { id: 'r-2', type: 'color', colorValue: '#06b6d4' },
      { id: 'r-3', type: 'repeat', numValue: 18 },
      { id: 'r-4', type: 'move', numValue: 55 },
      { id: 'r-5', type: 'circle', numValue: 48 },
      { id: 'r-6', type: 'move', numValue: -55 },
      { id: 'r-7', type: 'turn', numValue: 20 },
      { id: 'r-8', type: 'end_repeat' },
      { id: 'r-9', type: 'color', colorValue: '#6366f1' },
      { id: 'r-10', type: 'circle', numValue: 24 },
      { id: 'r-11', type: 'color', colorValue: '#f8fafc' },
      { id: 'r-12', type: 'text', textValue: 'Rosace StudioCrea', numValue: 18 },
    ],
  },
  {
    id: 'spirale-etoiles',
    name: "Spirale d'étoiles",
    description: 'Constellation orbitale en rotation continue',
    blocks: [
      { id: 's-1', type: 'clear' },
      { id: 's-2', type: 'repeat', numValue: 12 },
      { id: 's-3', type: 'color', colorValue: '#818cf8' },
      { id: 's-4', type: 'move', numValue: 115 },
      { id: 's-5', type: 'star', numValue: 22 },
      { id: 's-6', type: 'move', numValue: -115 },
      { id: 's-7', type: 'turn', numValue: 30 },
      { id: 's-8', type: 'end_repeat' },
      { id: 's-9', type: 'color', colorValue: '#06b6d4' },
      { id: 's-10', type: 'repeat', numValue: 6 },
      { id: 's-11', type: 'move', numValue: 58 },
      { id: 's-12', type: 'star', numValue: 14 },
      { id: 's-13', type: 'move', numValue: -58 },
      { id: 's-14', type: 'turn', numValue: 60 },
      { id: 's-15', type: 'end_repeat' },
    ],
  },
  {
    id: 'badge-neon',
    name: 'Badge néon',
    description: 'Emblème centré prêt pour export Canvas',
    blocks: [
      { id: 'b-1', type: 'clear' },
      { id: 'b-2', type: 'color', colorValue: '#6366f1' },
      { id: 'b-3', type: 'circle', numValue: 130 },
      { id: 'b-4', type: 'color', colorValue: '#0b1120' },
      { id: 'b-5', type: 'circle', numValue: 108 },
      { id: 'b-6', type: 'color', colorValue: '#06b6d4' },
      { id: 'b-7', type: 'rect', numValue: 180, numValue2: 52 },
      { id: 'b-8', type: 'color', colorValue: '#0b1120' },
      { id: 'b-9', type: 'text', textValue: 'CREATIVE LAB', numValue: 20 },
    ],
  },
];

export const HTML_SNIPPETS: {
  id: string;
  name: string;
  code: string;
}[] = [
  {
    id: 'carte-profil',
    name: 'Carte interactive',
    code: `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at top right, #1e1b4b, #0b1120 65%);
      font-family: system-ui, -apple-system, sans-serif;
      color: #f8fafc;
      padding: 20px;
    }
    .card {
      width: 100%;
      max-width: 360px;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.45);
    }
    .label {
      color: #22d3ee;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    h1 { font-size: 24px; margin: 10px 0 8px; }
    p { color: #94a3b8; font-size: 14px; line-height: 1.5; }
    .stats {
      display: flex;
      justify-content: space-between;
      margin: 22px 0;
      padding-top: 18px;
      border-top: 1px solid #1e293b;
      font-variant-numeric: tabular-nums;
    }
    .stat strong { display: block; font-size: 20px; color: #f8fafc; }
    .stat span { font-size: 12px; color: #64748b; }
    button {
      width: 100%;
      padding: 12px 16px;
      border: none;
      border-radius: 10px;
      background: #6366f1;
      color: white;
      font-weight: 600;
      cursor: pointer;
      transition: transform .15s, background .15s;
    }
    button:hover { background: #4f46e5; transform: translateY(-1px); }
  </style>
</head>
<body>
  <div class="card">
    <div class="label">StudioCrea UI</div>
    <h1>Studio Créatif 2026</h1>
    <p>Composez vos interfaces HTML, CSS et JavaScript avec aperçu isolé en direct.</p>
    <div class="stats">
      <div class="stat"><strong id="count">128</strong><span>Remixes</span></div>
      <div class="stat"><strong>4.9</strong><span>Note</span></div>
      <div class="stat"><strong>24</strong><span>Blocs</span></div>
    </div>
    <button onclick="inc()">Applaudir ce projet</button>
  </div>
  <script>
    function inc() {
      const el = document.getElementById('count');
      el.textContent = String(Number(el.textContent) + 1);
    }
  </script>
</body>
</html>`,
  },
  {
    id: 'compteur-chrono',
    name: 'Chronomètre minimal',
    code: `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #0b1120;
      color: #f8fafc;
      font-family: ui-monospace, SFMono-Regular, monospace;
    }
    .box {
      text-align: center;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 36px 44px;
    }
    .time { font-size: 48px; font-weight: 700; color: #06b6d4; margin-bottom: 24px; }
    .actions { display: flex; gap: 10px; justify-content: center; }
    button {
      padding: 10px 18px;
      border-radius: 8px;
      border: 1px solid #334155;
      background: #1e293b;
      color: #f8fafc;
      cursor: pointer;
      font-weight: 600;
    }
    .primary { background: #6366f1; border-color: #6366f1; }
  </style>
</head>
<body>
  <div class="box">
    <div class="time" id="display">00:00.0</div>
    <div class="actions">
      <button class="primary" onclick="toggle()" id="btn">Démarrer</button>
      <button onclick="reset()">Réinitialiser</button>
    </div>
  </div>
  <script>
    let t = 0, timer = null;
    const render = () => {
      const m = String(Math.floor(t / 600)).padStart(2, '0');
      const s = String(Math.floor((t % 600) / 10)).padStart(2, '0');
      const d = t % 10;
      document.getElementById('display').textContent = m + ':' + s + '.' + d;
    };
    function toggle() {
      const btn = document.getElementById('btn');
      if (timer) { clearInterval(timer); timer = null; btn.textContent = 'Démarrer'; }
      else { timer = setInterval(() => { t++; render(); }, 100); btn.textContent = 'Pause'; }
    }
    function reset() { clearInterval(timer); timer = null; t = 0; render(); document.getElementById('btn').textContent = 'Démarrer'; }
  </script>
</body>
</html>`,
  },
  {
    id: 'generateur-palette',
    name: 'Générateur de palette',
    code: `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #0b1120;
      color: #f8fafc;
      font-family: system-ui, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 20px;
      padding: 20px;
    }
    .row { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
    .swatch {
      width: 96px;
      height: 140px;
      border-radius: 12px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 10px;
      font-family: ui-monospace, monospace;
      font-size: 12px;
      font-weight: 600;
      color: white;
      text-shadow: 0 1px 4px rgba(0,0,0,0.65);
      border: 1px solid rgba(255,255,255,0.12);
    }
    button {
      padding: 10px 22px;
      background: #06b6d4;
      color: #0b1120;
      font-weight: 700;
      border: none;
      border-radius: 8px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="row" id="grid"></div>
  <button onclick="generate()">Nouvelle palette</button>
  <script>
    function generate() {
      const grid = document.getElementById('grid');
      const base = Math.floor(Math.random() * 360);
      grid.innerHTML = '';
      for (let i = 0; i < 4; i++) {
        const hue = (base + i * 32) % 360;
        const hex = 'hsl(' + hue + ', 72%, ' + (42 + i * 6) + '%)';
        const div = document.createElement('div');
        div.className = 'swatch';
        div.style.background = hex;
        div.textContent = hue + '°';
        grid.appendChild(div);
      }
    }
    generate();
  </script>
</body>
</html>`,
  },
];

export const PIXEL_PALETTE = [
  '#06b6d4', '#22d3ee', '#6366f1', '#818cf8',
  '#ef4444', '#f97316', '#facc15', '#22c55e',
  '#a855f7', '#ec4899', '#f8fafc', '#94a3b8',
  '#475569', '#78350f', '#0f172a', '#000000',
];

function createEmptyGrid(): (string | null)[] {
  return Array(256).fill(null);
}

function buildHeartGrid(): (string | null)[] {
  const art = [
    '................',
    '................',
    '...rrr....rrr...',
    '..rrrrr..rrrrr..',
    '.rrwrrrrrrrrrrr.',
    '.rwwrrrrrrrrrrr.',
    '.rrrrrrrrrrrrrr.',
    '..rrrrrrrrrrrr..',
    '..rrrrrrrrrrrr..',
    '...rrrrrrrrrr...',
    '....rrrrrrrr....',
    '.....rrrrrr.....',
    '......rrrr......',
    '.......rr.......',
    '................',
    '................',
  ];
  const map: Record<string, string | null> = {
    '.': null,
    r: '#ef4444',
    w: '#fecaca',
  };
  return art.join('').split('').map((c) => map[c] ?? null);
}

function buildDiamondSwordGrid(): (string | null)[] {
  const art = [
    '.............cc.',
    '............cdc.',
    '...........cdcc.',
    '..........cdcc..',
    '.........cdcc...',
    '........cdcc....',
    '.......cdcc.....',
    '...y..cdcc......',
    '...yycdcc.......',
    '....yycc........',
    '...byyy.........',
    '..bb.yyy........',
    '.bb...y.........',
    '.b..............',
    '................',
    '................',
  ];
  const map: Record<string, string | null> = {
    '.': null,
    c: '#06b6d4',
    d: '#67e8f9',
    y: '#f59e0b',
    b: '#92400e',
  };
  return art.join('').split('').map((c) => map[c] ?? null);
}

export const PIXEL_PRESETS = {
  heart: buildHeartGrid(),
  sword: buildDiamondSwordGrid(),
  empty: createEmptyGrid(),
};

export const VOXEL_MATERIAL_LIST: {
  key: VoxelMaterialKey;
  label: string;
  swatch: string;
}[] = [
  { key: 'grass', label: 'Herbe', swatch: '#4d9b3a' },
  { key: 'dirt', label: 'Terre', swatch: '#7c5331' },
  { key: 'stone', label: 'Pierre', swatch: '#7c858e' },
  { key: 'wood', label: 'Bois', swatch: '#9c6f3e' },
  { key: 'brick', label: 'Brique', swatch: '#a34832' },
  { key: 'leaves', label: 'Feuillage', swatch: '#2f7a38' },
  { key: 'glass', label: 'Verre', swatch: '#7dd3fc' },
  { key: 'gold', label: 'Or', swatch: '#eab308' },
  { key: 'diamond', label: 'Diamant', swatch: '#22d3ee' },
];

export function buildHouseVoxels(): VoxelData[] {
  const list: VoxelData[] = [];
  // Grass foundation
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      list.push({ x, y: 0, z, material: 'grass' });
    }
  }
  // Brick walls
  for (let y = 1; y <= 3; y++) {
    for (let x = -2; x <= 2; x++) {
      for (let z = -2; z <= 2; z++) {
        const isWall = x === -2 || x === 2 || z === -2 || z === 2;
        if (!isWall) continue;
        // Door opening at front center
        if (z === 2 && x === 0 && (y === 1 || y === 2)) continue;
        // Windows
        if (y === 2 && ((z === 2 && (x === -1 || x === 1)) || (x === 2 && z === 0) || (x === -2 && z === 0))) {
          list.push({ x, y, z, material: 'glass' });
          continue;
        }
        list.push({ x, y, z, material: 'brick' });
      }
    }
  }
  // Pitched wood roof
  for (let x = -3; x <= 3; x++) {
    for (let z = -2; z <= 2; z++) {
      list.push({ x, y: 4, z, material: 'wood' });
    }
  }
  for (let x = -2; x <= 2; x++) {
    for (let z = -1; z <= 1; z++) {
      list.push({ x, y: 5, z, material: 'wood' });
    }
  }
  for (let x = -1; x <= 1; x++) {
    list.push({ x, y: 6, z: 0, material: 'gold' });
  }
  // Door step
  list.push({ x: 0, y: 0, z: 3, material: 'stone' });
  // Small yard accent tree
  list.push({ x: 3, y: 1, z: -3, material: 'wood' });
  list.push({ x: 3, y: 2, z: -3, material: 'wood' });
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      list.push({ x: 3 + dx, y: 3, z: -3 + dz, material: 'leaves' });
    }
  }
  list.push({ x: 3, y: 4, z: -3, material: 'leaves' });
  return list;
}

export function buildTreeVoxels(): VoxelData[] {
  const list: VoxelData[] = [];
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      list.push({ x, y: 0, z, material: Math.abs(x) + Math.abs(z) <= 2 ? 'dirt' : 'grass' });
    }
  }
  for (let y = 1; y <= 4; y++) {
    list.push({ x: 0, y, z: 0, material: 'wood' });
  }
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      if (Math.abs(x) === 2 && Math.abs(z) === 2) continue;
      list.push({ x, y: 4, z, material: 'leaves' });
      list.push({ x, y: 5, z, material: 'leaves' });
    }
  }
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) {
      list.push({ x, y: 6, z, material: 'leaves' });
    }
  }
  list.push({ x: 0, y: 7, z: 0, material: 'diamond' });
  return list;
}

export function buildTowerVoxels(): VoxelData[] {
  const list: VoxelData[] = [];
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      list.push({ x, y: 0, z, material: 'stone' });
    }
  }
  for (let y = 1; y <= 7; y++) {
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && z === 0) continue;
        if (y === 4 && (x === 0 || z === 0)) {
          list.push({ x, y, z, material: 'glass' });
        } else {
          list.push({ x, y, z, material: 'stone' });
        }
      }
    }
  }
  // Battlements
  for (const [x, z] of [
    [-2, -2], [0, -2], [2, -2],
    [-2, 0], [2, 0],
    [-2, 2], [0, 2], [2, 2],
  ]) {
    list.push({ x, y: 8, z, material: 'brick' });
  }
  list.push({ x: 0, y: 8, z: 0, material: 'diamond' });
  list.push({ x: 0, y: 9, z: 0, material: 'gold' });
  return list;
}

export const STARTER_PRO_OBJECTS: ProObjectData[] = [
  {
    id: 'pro-base',
    name: 'Socle principal',
    type: 'cylinder',
    position: [0, 0.25, 0],
    scale: [2.4, 0.5, 2.4],
    rotationY: 0,
    color: '#334155',
    metalness: 0.65,
    roughness: 0.35,
  },
  {
    id: 'pro-core',
    name: 'Sphère centrale',
    type: 'sphere',
    position: [0, 1.55, 0],
    scale: [1.1, 1.1, 1.1],
    rotationY: 0,
    color: '#06b6d4',
    metalness: 0.85,
    roughness: 0.16,
  },
  {
    id: 'pro-ring',
    name: 'Anneau orbital',
    type: 'torus',
    position: [0, 1.55, 0],
    scale: [1.15, 1.15, 1.15],
    rotationY: 35,
    color: '#6366f1',
    metalness: 0.78,
    roughness: 0.22,
  },
  {
    id: 'pro-pillar',
    name: 'Cube satellite',
    type: 'box',
    position: [1.9, 0.75, 0.6],
    scale: [0.55, 0.55, 0.55],
    rotationY: 28,
    color: '#e2e8f0',
    metalness: 0.9,
    roughness: 0.18,
  },
];

export const INITIAL_DESIGNS: GalleryDesign[] = [
  {
    id: 'design-neon-poster',
    title: 'Affiche Nuit Digitale',
    author: 'Camille Laurent',
    category: 'canvas',
    description: 'Composition graphique contrastée prête à personnaliser pour vos événements électro ou tech.',
    isPaid: false,
    price: 0,
    remixCount: 142,
    preview: STARTER_PREVIEWS.neonPoster,
    createdAt: '2026-12-10',
    payload: {
      canvas: {
        background: CANVAS_TEMPLATES[0].background,
        elements: CANVAS_TEMPLATES[0].elements,
      },
    },
  },
  {
    id: 'design-voxel-house',
    title: 'Maison Voxel & Jardin',
    author: 'Théo Mercier',
    category: 'block3d',
    description: 'Architecture en briques avec toit bois, fenêtres vitrées et arbre sculpté bloc par bloc.',
    isPaid: false,
    price: 0,
    remixCount: 218,
    preview: STARTER_PREVIEWS.voxelHouse,
    createdAt: '2026-12-12',
    payload: {
      block3d: {
        mode: 'minecraft',
        voxels: buildHouseVoxels(),
      },
    },
  },
  {
    id: 'design-pro-sculpture',
    title: 'Sculpture Orbitale PBR',
    author: 'Lina Benali',
    category: 'block3d',
    description: 'Ensemble 3D métallique avec matériaux physiques calibrés, anneau indigo et sphère cyan.',
    isPaid: true,
    price: 12,
    remixCount: 64,
    preview: STARTER_PREVIEWS.pro3dStudio,
    createdAt: '2026-12-14',
    payload: {
      block3d: {
        mode: 'pro',
        proObjects: STARTER_PRO_OBJECTS,
      },
    },
  },
  {
    id: 'design-scratch-rosace',
    title: 'Rosace Algorithmique',
    author: 'Noah Dupont',
    category: 'scratch',
    description: 'Script de boucle Scratch générant une rosace cyan et indigo symétrique en 18 étapes.',
    isPaid: false,
    price: 0,
    remixCount: 189,
    preview: STARTER_PREVIEWS.scratchRosace,
    createdAt: '2026-12-15',
    payload: {
      scratchPreset: 'rosace',
      scratchBlocks: SCRATCH_PRESETS[0].blocks,
    },
  },
  {
    id: 'design-html-card',
    title: 'Pack Carte UI Interactive',
    author: 'Inès Moreau',
    category: 'html',
    description: 'Composant HTML/CSS/JS sombre avec compteur interactif et typographie tabulaire.',
    isPaid: true,
    price: 7,
    remixCount: 93,
    preview: STARTER_PREVIEWS.htmlCard,
    createdAt: '2026-12-16',
    payload: {
      htmlCode: HTML_SNIPPETS[0].code,
    },
  },
  {
    id: 'design-pixel-sword',
    title: 'Épée Diamant 16×16',
    author: 'Hugo Petit',
    category: 'block2d',
    description: 'Sprite pixel art détaillé en nuances de cyan et ambre, prêt pour intégration Canvas.',
    isPaid: false,
    price: 0,
    remixCount: 304,
    preview: STARTER_PREVIEWS.pixelSword,
    createdAt: '2026-12-18',
    payload: {
      pixelGrid: PIXEL_PRESETS.sword,
    },
  },
  {
    id: 'design-gaming-thumb',
    title: 'Miniature Arène Pro Tour',
    author: 'Lucas Bernard',
    category: 'canvas',
    description: 'Format 16:10 percutant pensé pour tournois e-sport, streams et vidéos gaming.',
    isPaid: true,
    price: 9,
    remixCount: 117,
    preview: STARTER_PREVIEWS.gamingThumb,
    createdAt: '2026-12-19',
    payload: {
      canvas: {
        background: CANVAS_TEMPLATES[2].background,
        elements: CANVAS_TEMPLATES[2].elements,
      },
    },
  },
  {
    id: 'design-scratch-spiral',
    title: "Spirale d'Étoiles",
    author: 'Chloé Girard',
    category: 'scratch',
    description: 'Double orbite stellaire réalisée uniquement avec les blocs Mouvement, Tourner et Étoile.',
    isPaid: false,
    price: 0,
    remixCount: 156,
    preview: STARTER_PREVIEWS.scratchSpiral,
    createdAt: '2026-12-20',
    payload: {
      scratchPreset: 'spirale-etoiles',
      scratchBlocks: SCRATCH_PRESETS[1].blocks,
    },
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  canvas: 'Canvas',
  scratch: 'Scratch',
  html: 'HTML',
  block2d: 'Block 2D',
  block3d: 'Block 3D',
};
