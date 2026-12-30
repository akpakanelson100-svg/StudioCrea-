import * as THREE from 'three';

export interface MinecraftPlayerRig {
  group: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  heldBlock: THREE.Mesh;
  heldBlockAnchor: THREE.Group;
  dispose: () => void;
}

function makeFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;

  // Base warm skin
  ctx.fillStyle = '#eab892';
  ctx.fillRect(0, 0, 16, 16);

  // Subtle pixel variation on skin
  ctx.fillStyle = '#e0aa81';
  ctx.fillRect(0, 14, 16, 2);
  ctx.fillRect(2, 11, 1, 1);
  ctx.fillRect(13, 12, 1, 1);

  // Hair fringe across top & sides
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, 16, 4);
  ctx.fillRect(0, 4, 2, 3);
  ctx.fillRect(14, 4, 2, 3);
  ctx.fillStyle = '#523421';
  ctx.fillRect(2, 1, 3, 1);
  ctx.fillRect(8, 0, 4, 2);
  ctx.fillRect(5, 3, 2, 1);

  // Eyebrows
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(3, 6, 3, 1);
  ctx.fillRect(10, 6, 3, 1);

  // Eyes (classic crisp white + bright indigo/blue iris)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 7, 3, 2);
  ctx.fillRect(10, 7, 3, 2);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(4, 7, 2, 2);
  ctx.fillRect(10, 7, 2, 2);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(5, 8, 1, 1);
  ctx.fillRect(10, 8, 1, 1);

  // Nose
  ctx.fillStyle = '#c98e6b';
  ctx.fillRect(7, 9, 2, 2);

  // Smile / mouth
  ctx.fillStyle = '#7c4330';
  ctx.fillRect(6, 12, 4, 1);
  ctx.fillStyle = '#d99a74';
  ctx.fillRect(5, 11, 1, 1);
  ctx.fillRect(10, 11, 1, 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeHairTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, 16, 16);
  const shades = ['#4a2e1d', '#2e1b10', '#5a3925'];
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect((i * 7) % 16, (i * 5) % 16, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeShirtTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  // Bright adventurer cyan-teal tunic
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(2, 1, 12, 11);
  ctx.fillStyle = '#0e7490';
  ctx.fillRect(0, 12, 16, 4);
  // Neckline cutout
  ctx.fillStyle = '#eab892';
  ctx.fillRect(5, 0, 6, 2);
  // Belt accent at bottom
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 14, 16, 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(6, 14, 4, 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

export function createMinecraftPlayer(
  initialHeldMaterial: THREE.Material | THREE.Material[],
  castShadow: boolean
): MinecraftPlayerRig {
  const group = new THREE.Group();
  // Bottom-center pivot: y = 0 is bottom of feet

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const faceTex = makeFaceTexture();
  const hairTex = makeHairTexture();
  const shirtTex = makeShirtTexture();
  textures.push(faceTex, hairTex, shirtTex);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeab892, roughness: 0.85, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.92, metalness: 0.0 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.84, metalness: 0.0 });
  const shirtMat = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.82, metalness: 0.0 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.80, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f4b8c, roughness: 0.88, metalness: 0.0 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.60, metalness: 0.1 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78, metalness: 0.05 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.85 });

  materials.push(skinMat, hairMat, faceMat, shirtMat, sleeveMat, pantsMat, shoeMat, packMat, buckleMat);

  // Legs (pivot at hip y = 0.72)
  const legGeo = new THREE.BoxGeometry(0.24, 0.58, 0.24);
  const shoeGeo = new THREE.BoxGeometry(0.25, 0.14, 0.28);
  geometries.push(legGeo, shoeGeo);

  const makeLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.72, 0);
    const legMesh = new THREE.Mesh(legGeo, pantsMat);
    legMesh.position.y = -0.29;
    legMesh.castShadow = castShadow;
    const shoeMesh = new THREE.Mesh(shoeGeo, shoeMat);
    shoeMesh.position.set(0, -0.65, 0.02);
    shoeMesh.castShadow = castShadow;
    legPivot.add(legMesh, shoeMesh);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  group.add(leftLeg, rightLeg);

  // Torso (y = 0.72 .. 1.38)
  const torsoGeo = new THREE.BoxGeometry(0.50, 0.66, 0.26);
  const packGeo = new THREE.BoxGeometry(0.38, 0.42, 0.14);
  const buckleGeo = new THREE.BoxGeometry(0.12, 0.08, 0.04);
  geometries.push(torsoGeo, packGeo, buckleGeo);

  const torso = new THREE.Mesh(torsoGeo, [
    sleeveMat,
    sleeveMat,
    sleeveMat,
    pantsMat,
    shirtMat, // +Z front
    sleeveMat,
  ]);
  torso.position.y = 1.05;
  torso.castShadow = castShadow;
  group.add(torso);

  // Explorer backpack on back (-Z)
  const backpack = new THREE.Mesh(packGeo, packMat);
  backpack.position.set(0, 1.08, -0.19);
  backpack.castShadow = castShadow;
  const packClasp = new THREE.Mesh(buckleGeo, buckleMat);
  packClasp.position.set(0, 1.12, -0.27);
  group.add(backpack, packClasp);

  // Arms (pivot at shoulder y = 1.32)
  const sleeveGeo = new THREE.BoxGeometry(0.22, 0.24, 0.22);
  const forearmGeo = new THREE.BoxGeometry(0.21, 0.40, 0.21);
  geometries.push(sleeveGeo, forearmGeo);

  const makeArm = (offsetX: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(offsetX, 1.32, 0);
    const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
    sleeve.position.y = -0.10;
    sleeve.castShadow = castShadow;
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.42;
    forearm.castShadow = castShadow;
    armPivot.add(sleeve, forearm);
    return armPivot;
  };

  const leftArm = makeArm(-0.36);
  const rightArm = makeArm(0.36);
  group.add(leftArm, rightArm);

  // Held mini block attached to right hand
  const heldBlockAnchor = new THREE.Group();
  heldBlockAnchor.position.set(0, -0.58, 0.22);
  heldBlockAnchor.rotation.set(0.3, Math.PI / 4, 0.1);
  const heldGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  geometries.push(heldGeo);
  const heldBlock = new THREE.Mesh(heldGeo, initialHeldMaterial);
  heldBlock.castShadow = castShadow;
  heldBlockAnchor.add(heldBlock);
  rightArm.add(heldBlockAnchor);

  // Head (pivot at neck y = 1.38)
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const headGeo = new THREE.BoxGeometry(0.48, 0.48, 0.48);
  const hairCapGeo = new THREE.BoxGeometry(0.51, 0.16, 0.51);
  geometries.push(headGeo, hairCapGeo);

  const headMesh = new THREE.Mesh(headGeo, [
    skinMat, // +X
    skinMat, // -X
    hairMat, // +Y
    skinMat, // -Y
    faceMat, // +Z face forward
    hairMat, // -Z back
  ]);
  headMesh.position.y = 0.24;
  headMesh.castShadow = castShadow;

  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.y = 0.44;
  hairCap.castShadow = castShadow;

  head.add(headMesh, hairCap);
  group.add(head);

  return {
    group,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    heldBlock,
    heldBlockAnchor,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
