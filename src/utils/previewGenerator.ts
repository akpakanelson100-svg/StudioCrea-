import { CanvasElement, DesignCategory } from '../types/studio';

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const STARTER_PREVIEWS = {
  neonPoster: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="55%" stop-color="#1e1b4b"/>
          <stop offset="100%" stop-color="#083344"/>
        </linearGradient>
        <linearGradient id="ring" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#6366f1"/>
          <stop offset="100%" stop-color="#06b6d4"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#bg)"/>
      <circle cx="480" cy="200" r="120" fill="none" stroke="url(#ring)" stroke-width="28" opacity="0.85"/>
      <circle cx="480" cy="200" r="68" fill="#06b6d4" opacity="0.18"/>
      <rect x="48" y="64" width="128" height="28" rx="6" fill="#6366f1"/>
      <text x="112" y="83" text-anchor="middle" fill="#fff" font-family="Inter, sans-serif" font-size="13" font-weight="700">ÉDITION 2026</text>
      <text x="48" y="168" fill="#f8fafc" font-family="Inter, sans-serif" font-size="48" font-weight="700">NUIT</text>
      <text x="48" y="220" fill="#22d3ee" font-family="Inter, sans-serif" font-size="48" font-weight="700">DIGITALE</text>
      <text x="48" y="266" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="17">Concert électro · Design génératif · Live 3D</text>
      <rect x="48" y="308" width="190" height="6" rx="3" fill="url(#ring)"/>
    </svg>
  `),
  gamingThumb: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="gbg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#090d1a"/>
          <stop offset="60%" stop-color="#172554"/>
          <stop offset="100%" stop-color="#312e81"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#gbg)"/>
      <polygon points="360,0 640,0 640,400 280,400" fill="#06b6d4" opacity="0.14"/>
      <polygon points="440,60 560,120 520,280 390,260" fill="#6366f1" opacity="0.45"/>
      <polygon points="475,110 535,140 510,235 440,220" fill="#22d3ee" opacity="0.8"/>
      <rect x="44" y="88" width="110" height="30" rx="4" fill="#06b6d4"/>
      <text x="99" y="108" text-anchor="middle" fill="#0b1120" font-family="Inter, sans-serif" font-size="14" font-weight="800">SAISON 4</text>
      <text x="44" y="192" fill="#fff" font-family="Inter, sans-serif" font-size="52" font-weight="800">ARÈNE</text>
      <text x="44" y="248" fill="#818cf8" font-family="Inter, sans-serif" font-size="52" font-weight="800">PRO TOUR</text>
      <text x="44" y="294" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="18">Finale mondiale · 12 équipes</text>
    </svg>
  `),
  scratchRosace: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#0b1120"/>
      <g transform="translate(320 200)" fill="none" stroke-width="2.2">
        <ellipse rx="115" ry="38" stroke="#6366f1" transform="rotate(0)" opacity="0.85"/>
        <ellipse rx="115" ry="38" stroke="#818cf8" transform="rotate(20)" opacity="0.8"/>
        <ellipse rx="115" ry="38" stroke="#06b6d4" transform="rotate(40)" opacity="0.85"/>
        <ellipse rx="115" ry="38" stroke="#22d3ee" transform="rotate(60)" opacity="0.8"/>
        <ellipse rx="115" ry="38" stroke="#6366f1" transform="rotate(80)" opacity="0.85"/>
        <ellipse rx="115" ry="38" stroke="#38bdf8" transform="rotate(100)" opacity="0.8"/>
        <ellipse rx="115" ry="38" stroke="#818cf8" transform="rotate(120)" opacity="0.85"/>
        <ellipse rx="115" ry="38" stroke="#06b6d4" transform="rotate(140)" opacity="0.8"/>
        <ellipse rx="115" ry="38" stroke="#a5b4fc" transform="rotate(160)" opacity="0.85"/>
        <circle r="18" fill="#06b6d4" opacity="0.9"/>
        <circle r="48" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="4 6" opacity="0.5"/>
      </g>
    </svg>
  `),
  scratchSpiral: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#090e1c"/>
      <g transform="translate(320 200)">
        <circle r="140" fill="none" stroke="#1e293b" stroke-width="1"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#06b6d4" transform="translate(110 -30) scale(1.2)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#6366f1" transform="translate(75 68) scale(1.1)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#38bdf8" transform="translate(-45 88) scale(1.0)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#a78bfa" transform="translate(-95 10) scale(0.95)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#22d3ee" transform="translate(-52 -68) scale(0.85)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#818cf8" transform="translate(30 -72) scale(0.75)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#facc15" transform="translate(42 -8) scale(0.65)"/>
        <polygon points="0,-18 5,-5 18,-5 8,3 12,16 0,8 -12,16 -8,3 -18,-5 -5,-5" fill="#f472b6" transform="translate(0 0) scale(0.55)"/>
      </g>
    </svg>
  `),
  htmlCard: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#0f172a"/>
      <rect x="64" y="48" width="512" height="304" rx="14" fill="#1e293b" stroke="#334155" stroke-width="2"/>
      <rect x="64" y="48" width="512" height="42" rx="14" fill="#0b1120"/>
      <rect x="64" y="74" width="512" height="16" fill="#0b1120"/>
      <circle cx="92" cy="69" r="6" fill="#ef4444"/>
      <circle cx="112" cy="69" r="6" fill="#f59e0b"/>
      <circle cx="132" cy="69" r="6" fill="#10b981"/>
      <rect x="108" y="132" width="210" height="172" rx="10" fill="#0f172a" stroke="#6366f1" stroke-width="2"/>
      <text x="132" y="176" fill="#818cf8" font-family="JetBrains Mono, monospace" font-size="14">&lt;div class="card"&gt;</text>
      <text x="148" y="206" fill="#22d3ee" font-family="JetBrains Mono, monospace" font-size="14">StudioCrea UI</text>
      <text x="132" y="236" fill="#818cf8" font-family="JetBrains Mono, monospace" font-size="14">&lt;/div&gt;</text>
      <rect x="348" y="132" width="184" height="172" rx="10" fill="#0b1120" stroke="#06b6d4" stroke-width="2"/>
      <text x="440" y="198" text-anchor="middle" fill="#f8fafc" font-family="Inter, sans-serif" font-size="22" font-weight="700">128 k</text>
      <text x="440" y="226" text-anchor="middle" fill="#94a3b8" font-family="Inter, sans-serif" font-size="13">Vues actives</text>
      <rect x="384" y="250" width="112" height="28" rx="6" fill="#6366f1"/>
    </svg>
  `),
  pixelSword: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <rect width="640" height="400" fill="#0b1120"/>
      <g transform="translate(200 80) scale(15)">
        <rect x="0" y="0" width="16" height="16" fill="#0f172a" stroke="#1e293b" stroke-width="0.2"/>
        <rect x="11" y="2" width="2" height="2" fill="#22d3ee"/>
        <rect x="10" y="3" width="2" height="2" fill="#06b6d4"/>
        <rect x="9" y="4" width="2" height="2" fill="#67e8f9"/>
        <rect x="8" y="5" width="2" height="2" fill="#06b6d4"/>
        <rect x="7" y="6" width="2" height="2" fill="#22d3ee"/>
        <rect x="6" y="7" width="2" height="2" fill="#0891b2"/>
        <rect x="5" y="8" width="2" height="2" fill="#22d3ee"/>
        <rect x="4" y="8" width="1" height="1" fill="#f59e0b"/>
        <rect x="4" y="9" width="2" height="1" fill="#d97706"/>
        <rect x="6" y="10" width="2" height="1" fill="#f59e0b"/>
        <rect x="7" y="11" width="1" height="1" fill="#d97706"/>
        <rect x="3" y="11" width="2" height="2" fill="#92400e"/>
        <rect x="2" y="12" width="2" height="2" fill="#78350f"/>
      </g>
    </svg>
  `),
  voxelHouse: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="100%" stop-color="#1e293b"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#sky)"/>
      <!-- Isometric grass platform -->
      <polygon points="320,210 510,295 320,375 130,295" fill="#166534"/>
      <polygon points="130,295 320,375 320,390 130,310" fill="#713f12"/>
      <polygon points="510,295 320,375 320,390 510,310" fill="#522c0c"/>
      <!-- Brick house body -->
      <polygon points="220,255 320,305 320,195 220,145" fill="#9a3412"/>
      <polygon points="420,255 320,305 320,195 420,145" fill="#7c2d12"/>
      <!-- Wooden door -->
      <polygon points="256,273 284,287 284,235 256,221" fill="#78350f"/>
      <!-- Glass window -->
      <polygon points="352,248 390,229 390,196 352,215" fill="#38bdf8" opacity="0.85"/>
      <!-- Roof -->
      <polygon points="320,78 442,140 320,202 198,140" fill="#b45309"/>
      <polygon points="320,96 410,141 320,186 230,141" fill="#d97706"/>
      <!-- Side tree -->
      <rect x="448" y="218" width="18" height="44" fill="#78350f"/>
      <polygon points="457,145 495,168 457,190 419,168" fill="#22c55e"/>
      <polygon points="419,168 457,190 457,225 419,203" fill="#15803d"/>
      <polygon points="495,168 457,190 457,225 495,203" fill="#166534"/>
    </svg>
  `),
  pro3dStudio: encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <defs>
        <radialGradient id="sphereG" cx="35%" cy="30%" r="65%">
          <stop offset="0%" stop-color="#e0f2fe"/>
          <stop offset="40%" stop-color="#06b6d4"/>
          <stop offset="100%" stop-color="#0c4a6e"/>
        </radialGradient>
        <linearGradient id="torusG" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#a5b4fc"/>
          <stop offset="50%" stop-color="#6366f1"/>
          <stop offset="100%" stop-color="#312e81"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="#0b1120"/>
      <g stroke="#1e293b" stroke-width="1">
        <line x1="80" y1="300" x2="560" y2="300"/>
        <line x1="120" y1="270" x2="520" y2="270"/>
        <line x1="180" y1="340" x2="260" y2="250"/>
        <line x1="320" y1="350" x2="320" y2="250"/>
        <line x1="460" y1="340" x2="380" y2="250"/>
      </g>
      <ellipse cx="320" cy="296" rx="135" ry="22" fill="#000" opacity="0.45"/>
      <ellipse cx="320" cy="186" rx="112" ry="44" fill="none" stroke="url(#torusG)" stroke-width="24" transform="rotate(-18 320 186)"/>
      <circle cx="320" cy="180" r="64" fill="url(#sphereG)"/>
      <rect x="210" y="254" width="220" height="28" rx="6" fill="#334155" stroke="#475569"/>
    </svg>
  `),
};

export function createCategoryFallbackPreview(title: string, category: DesignCategory): string {
  const palette: Record<DesignCategory, [string, string, string]> = {
    canvas: ['#1e1b4b', '#6366f1', 'Canvas 2D'],
    scratch: ['#083344', '#06b6d4', 'Blocs Scratch'],
    html: ['#172554', '#38bdf8', 'Studio HTML'],
    block2d: ['#3b0764', '#a855f7', 'Block 2D'],
    block3d: ['#064e3b', '#10b981', 'Block 3D'],
  };
  const [dark, accent, label] = palette[category];
  const safeTitle = title.replace(/[<>&"']/g, '');
  return encodeSvg(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
      <defs>
        <linearGradient id="fb" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0b1120"/>
          <stop offset="100%" stop-color="${dark}"/>
        </linearGradient>
      </defs>
      <rect width="640" height="400" fill="url(#fb)"/>
      <rect x="44" y="44" width="552" height="312" rx="16" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.4"/>
      <text x="320" y="176" text-anchor="middle" fill="${accent}" font-family="Inter, sans-serif" font-size="16" font-weight="600">${label}</text>
      <text x="320" y="220" text-anchor="middle" fill="#f8fafc" font-family="Inter, sans-serif" font-size="30" font-weight="700">${safeTitle.slice(0, 26)}</text>
    </svg>
  `);
}

export function renderCanvasToDataUrl(
  background: string,
  elements: CanvasElement[],
  width = 800,
  height = 500
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Fill solid or CSS linear-gradient background
  if (background.startsWith('linear-gradient')) {
    const colors = background.match(/#[0-9a-fA-F]{3,8}/g) || ['#0f172a', '#1e1b4b'];
    const grad = ctx.createLinearGradient(0, 0, width, height);
    colors.forEach((c, idx) => {
      grad.addColorStop(colors.length === 1 ? 0 : idx / (colors.length - 1), c);
    });
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = background;
  }
  ctx.fillRect(0, 0, width, height);

  for (const el of elements) {
    ctx.save();
    ctx.globalAlpha = el.opacity;
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);

    if (el.type === 'rect') {
      ctx.fillStyle = el.color;
      const r = Math.min(el.borderRadius ?? 8, el.width / 2, el.height / 2);
      ctx.beginPath();
      ctx.roundRect(-el.width / 2, -el.height / 2, el.width, el.height, r);
      ctx.fill();
    } else if (el.type === 'circle') {
      ctx.fillStyle = el.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, el.width / 2, el.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (el.type === 'star') {
      ctx.fillStyle = el.color;
      drawStar(ctx, 0, 0, 5, Math.min(el.width, el.height) / 2, Math.min(el.width, el.height) / 4.2);
      ctx.fill();
    } else if (el.type === 'badge') {
      ctx.fillStyle = el.color;
      ctx.beginPath();
      ctx.roundRect(-el.width / 2, -el.height / 2, el.width, el.height, Math.min(el.height / 2, 18));
      ctx.fill();
      ctx.fillStyle = el.textColor || '#ffffff';
      ctx.font = `700 ${el.fontSize || 16}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.text || 'BADGE', 0, 1);
    } else if (el.type === 'title' || el.type === 'text') {
      ctx.fillStyle = el.color;
      ctx.font = `${el.type === 'title' ? '700' : '400'} ${el.fontSize || (el.type === 'title' ? 42 : 20)}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = (el.text || '').split('\n');
      const lh = (el.fontSize || 24) * 1.2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, -el.width / 2, -el.height / 2 + idx * lh, el.width);
      });
    } else if (el.type === 'emoji') {
      ctx.font = `${el.fontSize || Math.min(el.width, el.height) * 0.85}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.text || '🚀', 0, 4);
    }
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
}
