import * as THREE from 'three';
import { VoxelMaterialKey } from '../types/studio';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makePixelCanvas(
  seed: number,
  draw: (ctx: CanvasRenderingContext2D, rng: () => number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, seededRandom(seed));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function noisyFill(
  ctx: CanvasRenderingContext2D,
  rng: () => number,
  colors: string[],
  yStart = 0,
  yEnd = 16
) {
  for (let y = yStart; y < yEnd; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export interface VoxelMaterialBundle {
  materials: Record<VoxelMaterialKey, THREE.Material | THREE.Material[]>;
  textures: THREE.Texture[];
  dispose: () => void;
}

export function createVoxelMaterials(maxAnisotropy = 4): VoxelMaterialBundle {
  const textures: THREE.Texture[] = [];
  const register = (tex: THREE.CanvasTexture) => {
    tex.anisotropy = Math.max(1, maxAnisotropy);
    textures.push(tex);
    return tex;
  };

  // Grass top, dirt bottom, grass-side
  const grassTopTex = register(
    makePixelCanvas(101, (ctx, rng) => {
      noisyFill(ctx, rng, ['#4d9b3a', '#5aa844', '#3f852e', '#65b54e']);
    })
  );
  const dirtTex = register(
    makePixelCanvas(102, (ctx, rng) => {
      noisyFill(ctx, rng, ['#7c5331', '#6e4728', '#8a5d38', '#5e3c22']);
    })
  );
  const grassSideTex = register(
    makePixelCanvas(103, (ctx, rng) => {
      noisyFill(ctx, rng, ['#7c5331', '#6e4728', '#8a5d38', '#5e3c22']);
      for (let x = 0; x < 16; x++) {
        const overhang = 3 + Math.floor(rng() * 3);
        noisyFill(ctx, rng, ['#4d9b3a', '#5aa844', '#3f852e'], 0, 1);
        for (let y = 0; y < overhang; y++) {
          ctx.fillStyle = rng() > 0.35 ? '#4d9b3a' : '#3f852e';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    })
  );

  const stoneTex = register(
    makePixelCanvas(104, (ctx, rng) => {
      noisyFill(ctx, rng, ['#7c858e', '#6d757e', '#8b949d', '#626a73']);
    })
  );

  const woodTex = register(
    makePixelCanvas(105, (ctx, rng) => {
      for (let y = 0; y < 16; y++) {
        const plankEdge = y % 4 === 0;
        for (let x = 0; x < 16; x++) {
          if (plankEdge) {
            ctx.fillStyle = '#5c3c1e';
          } else {
            ctx.fillStyle = rng() > 0.5 ? '#9c6f3e' : '#8a5f32';
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    })
  );

  const brickTex = register(
    makePixelCanvas(106, (ctx, rng) => {
      noisyFill(ctx, rng, ['#a34832', '#943f2b', '#b5523a', '#8c3b28']);
      ctx.fillStyle = '#cbd5e1';
      for (let y = 0; y < 16; y += 4) {
        ctx.fillRect(0, y, 16, 1);
        const offset = (y / 4) % 2 === 0 ? 0 : 4;
        for (let x = offset; x < 16; x += 8) {
          ctx.fillRect(x, y, 1, 4);
        }
      }
    })
  );

  const leavesTex = register(
    makePixelCanvas(107, (ctx, rng) => {
      noisyFill(ctx, rng, ['#2f7a38', '#25632d', '#3e9447', '#1e5224']);
    })
  );

  const glassTex = register(
    makePixelCanvas(108, (ctx) => {
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(0, 0, 16, 16);
      ctx.clearRect(1, 1, 14, 14);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(3, 3, 2, 1);
      ctx.fillRect(2, 4, 2, 1);
      ctx.fillRect(11, 11, 2, 1);
    })
  );

  const goldTex = register(
    makePixelCanvas(109, (ctx, rng) => {
      noisyFill(ctx, rng, ['#eab308', '#facc15', '#ca8a04', '#fde047']);
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 15, 15);
    })
  );

  const diamondTex = register(
    makePixelCanvas(110, (ctx, rng) => {
      noisyFill(ctx, rng, ['#22d3ee', '#06b6d4', '#67e8f9', '#0891b2']);
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(3, 3, 3, 2);
      ctx.fillRect(10, 9, 2, 3);
    })
  );

  const grassSideMat = new THREE.MeshStandardMaterial({ map: grassSideTex, roughness: 0.9, metalness: 0.0 });
  const grassTopMat = new THREE.MeshStandardMaterial({ map: grassTopTex, roughness: 0.92, metalness: 0.0 });
  const dirtMat = new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.95, metalness: 0.0 });

  const materials: Record<VoxelMaterialKey, THREE.Material | THREE.Material[]> = {
    grass: [grassSideMat, grassSideMat, grassTopMat, dirtMat, grassSideMat, grassSideMat],
    dirt: dirtMat,
    stone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88, metalness: 0.05 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82, metalness: 0.0 }),
    brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85, metalness: 0.02 }),
    leaves: new THREE.MeshStandardMaterial({ map: leavesTex, roughness: 0.9, metalness: 0.0 }),
    glass: new THREE.MeshStandardMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
    }),
    gold: new THREE.MeshStandardMaterial({ map: goldTex, roughness: 0.25, metalness: 0.88 }),
    diamond: new THREE.MeshStandardMaterial({ map: diamondTex, roughness: 0.18, metalness: 0.45 }),
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    Object.values(materials).forEach((m) => {
      if (Array.isArray(m)) {
        Array.from(new Set(m)).forEach((sub) => sub.dispose());
      } else {
        m.dispose();
      }
    });
  };

  return { materials, textures, dispose };
}
