import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Gamepad2,
  Hammer,
  Paintbrush,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  VOXEL_MATERIAL_LIST,
  buildHouseVoxels,
  buildTowerVoxels,
  buildTreeVoxels,
} from '../../data/presets';
import { VoxelData, VoxelMaterialKey } from '../../types/studio';
import { createVoxelMaterials, VoxelMaterialBundle } from '../../utils/voxelTextures';
import { createMinecraftPlayer } from '../../utils/minecraftPlayer';
import { useStudio } from '../../context/StudioContext';

export interface MinecraftViewportHandle {
  loadVoxels: (name: string, voxels: VoxelData[]) => void;
  captureToCanvas: () => void;
}

interface MinecraftViewportProps {
  initialVoxels?: VoxelData[] | null;
  onVoxelsConsumed?: () => void;
  tool?: VoxelTool;
  onToolChange?: (tool: VoxelTool) => void;
  activeMat?: VoxelMaterialKey;
  onActiveMatChange?: (mat: VoxelMaterialKey) => void;
  onVoxelCountChange?: (count: number) => void;
  viewportRef?: React.MutableRefObject<MinecraftViewportHandle | null>;
  minimalChrome?: boolean;
}

export type VoxelTool = 'place' | 'break' | 'paint';
type ControlMode = 'orbit' | 'play';
type CameraPerspective = 'third' | 'first';

const GRID_HALF = 9;
const GROUND_Y = -0.5;
const PLAYER_HALF_W = 0.28;
const PLAYER_HEIGHT = 1.76;
const PLAYER_EYE_H = 1.58;
const GRAVITY = -22;
const JUMP_VEL = 8.4;
const WALK_SPEED = 4.6;
const SPRINT_SPEED = 7.0;

// Module-scope reusable math helpers (zero GC in loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _eyePos = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _centerNdc = new THREE.Vector2(0, 0);

function voxelKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

function makeMeadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7cb342';
  ctx.fillRect(0, 0, 64, 64);
  const shades = ['#689f38', '#8bc34a', '#74ab3b', '#609433'];
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(((i * 19) % 16) * 4, ((i * 13) % 16) * 4, 4, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

export const MinecraftViewport: React.FC<MinecraftViewportProps> = ({
  initialVoxels,
  onVoxelsConsumed,
  tool: controlledTool,
  onToolChange,
  activeMat: controlledActiveMat,
  onActiveMatChange,
  onVoxelCountChange,
  viewportRef,
  minimalChrome = false,
}) => {
  const { sendImageToCanvas, addToast } = useStudio();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [internalTool, setInternalTool] = useState<VoxelTool>('place');
  const [internalActiveMat, setInternalActiveMat] = useState<VoxelMaterialKey>('brick');
  const [voxelCount, setVoxelCount] = useState(0);
  const [controlMode, setControlMode] = useState<ControlMode>('play');
  const [perspective, setPerspective] = useState<CameraPerspective>('third');
  const [inventoryOpen, setInventoryOpen] = useState(false);

  const tool = controlledTool ?? internalTool;
  const activeMat = controlledActiveMat ?? internalActiveMat;

  const selectTool = useCallback(
    (next: VoxelTool) => {
      if (onToolChange) onToolChange(next);
      else setInternalTool(next);
    },
    [onToolChange]
  );

  const selectMaterial = useCallback(
    (key: VoxelMaterialKey) => {
      if (onActiveMatChange) onActiveMatChange(key);
      else setInternalActiveMat(key);
      if (toolRef.current === 'break') {
        if (onToolChange) onToolChange('place');
        else setInternalTool('place');
      }
    },
    [onActiveMatChange, onToolChange]
  );

  const selectMaterialRef = useRef(selectMaterial);
  selectMaterialRef.current = selectMaterial;

  const toolRef = useRef<VoxelTool>(tool);
  const activeMatRef = useRef<VoxelMaterialKey>(activeMat);
  const modeRef = useRef<ControlMode>(controlMode);
  const perspectiveRef = useRef<CameraPerspective>(perspective);

  toolRef.current = tool;
  activeMatRef.current = activeMat;
  modeRef.current = controlMode;
  perspectiveRef.current = perspective;

  // Virtual touch/button input state shared with loop
  const virtualInputRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
  });

  useEffect(() => {
    onVoxelCountChange?.(voxelCount);
  }, [voxelCount, onVoxelCountChange]);

  const sceneApiRef = useRef<{
    loadVoxels: (list: VoxelData[]) => void;
    capturePng: () => string;
    setHeldMaterial: (key: VoxelMaterialKey) => void;
    setMode: (mode: ControlMode) => void;
    setPerspective: (p: CameraPerspective) => void;
    respawnPlayer: () => void;
  } | null>(null);

  useEffect(() => {
    sceneApiRef.current?.setHeldMaterial(activeMat);
  }, [activeMat]);

  useEffect(() => {
    sceneApiRef.current?.setMode(controlMode);
  }, [controlMode]);

  useEffect(() => {
    sceneApiRef.current?.setPerspective(perspective);
  }, [perspective]);

  useEffect(() => {
    if (initialVoxels && sceneApiRef.current) {
      sceneApiRef.current.loadVoxels(initialVoxels);
      onVoxelsConsumed?.();
    }
  }, [initialVoxels, onVoxelsConsumed]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xc8e4ff);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(0xc8e4ff, 26, 70);

    const w = container.clientWidth || 500;
    const h = container.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 140);
    camera.position.set(10, 9, 13);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    // Procedural Studio Environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Daylight outdoor lighting rig
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x6b8e4e, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4de, 1.65);
    keyLight.position.set(14, 22, 12);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.38);
    rimLight.position.set(-12, 8, -12);
    scene.add(rimLight);

    // Subtle extended outdoor meadow ground so the world feels natural
    const meadowTex = makeMeadowTexture();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    meadowTex.anisotropy = maxAniso;

    const meadowGeo = new THREE.PlaneGeometry(140, 140);
    const meadowMat = new THREE.MeshStandardMaterial({
      map: meadowTex,
      roughness: 0.94,
      metalness: 0.0,
    });
    const meadow = new THREE.Mesh(meadowGeo, meadowMat);
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.y = GROUND_Y - 0.02;
    meadow.receiveShadow = !isSoftwareGl;
    scene.add(meadow);

    // Buildable grid highlight & raycast plane
    const buildSize = GRID_HALF * 2 + 1;
    const gridHelper = new THREE.GridHelper(buildSize, buildSize, 0x4d7c0f, 0x84a95a);
    gridHelper.position.y = GROUND_Y + 0.005;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.42;
    scene.add(gridHelper);

    const groundPlaneGeo = new THREE.PlaneGeometry(buildSize, buildSize);
    const groundPlaneMat = new THREE.MeshBasicMaterial({ visible: false });
    const groundPlane = new THREE.Mesh(groundPlaneGeo, groundPlaneMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = GROUND_Y;
    scene.add(groundPlane);

    // Orbit controls (active in 'orbit' mode)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.5, 0);
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 4;
    controls.maxDistance = 36;
    controls.enabled = modeRef.current === 'orbit';
    controls.update();

    // Shared voxel geometry & procedural materials
    const voxelGeo = new THREE.BoxGeometry(1, 1, 1);
    const matBundle: VoxelMaterialBundle = createVoxelMaterials(maxAniso);

    const voxelGroup = new THREE.Group();
    scene.add(voxelGroup);
    const voxelMap = new Map<string, { mesh: THREE.Mesh; data: VoxelData }>();

    // Ghost target outline box
    const ghostGeo = new THREE.BoxGeometry(1.025, 1.025, 1.025);
    const ghostEdges = new THREE.EdgesGeometry(ghostGeo);
    const ghostMat = new THREE.LineBasicMaterial({ color: 0x0f172a });
    const ghostMesh = new THREE.LineSegments(ghostEdges, ghostMat);
    ghostMesh.visible = false;
    scene.add(ghostMesh);

    // Articulated Minecraft-style playable character
    const playerRig = createMinecraftPlayer(
      matBundle.materials[activeMatRef.current],
      !isSoftwareGl
    );
    scene.add(playerRig.group);

    // Player physics & camera state
    const playerState = {
      pos: new THREE.Vector3(0, GROUND_Y, 6),
      velY: 0,
      onGround: true,
      yaw: Math.PI, // facing -Z toward starter house
      camYaw: Math.PI,
      camPitch: 0.28,
      camDist: 5.8,
      walkPhase: 0,
      swingTimer: 0,
      speed: 0,
    };

    const respawnPlayer = () => {
      playerState.pos.set(0, GROUND_Y, 6.2);
      playerState.velY = 0;
      playerState.onGround = true;
      playerState.yaw = Math.PI;
      playerState.camYaw = Math.PI;
      playerState.camPitch = 0.28;
      playerRig.group.position.copy(playerState.pos);
      playerRig.group.rotation.y = playerState.yaw;
    };
    respawnPlayer();

    const addVoxel = (
      x: number,
      y: number,
      z: number,
      material: VoxelMaterialKey,
      checkPlayerCollision = false
    ) => {
      const key = voxelKey(x, y, z);
      if (voxelMap.has(key)) return false;
      if (Math.abs(x) > GRID_HALF || Math.abs(z) > GRID_HALF || y < 0 || y > 16) return false;

      // Prevent placing block directly inside player's body (like Minecraft)
      if (checkPlayerCollision) {
        const px = playerState.pos.x;
        const py = playerState.pos.y;
        const pz = playerState.pos.z;
        const overlapX = px + PLAYER_HALF_W > x - 0.5 && px - PLAYER_HALF_W < x + 0.5;
        const overlapZ = pz + PLAYER_HALF_W > z - 0.5 && pz - PLAYER_HALF_W < z + 0.5;
        const overlapY = py + PLAYER_HEIGHT > y - 0.5 && py < y + 0.5;
        if (overlapX && overlapZ && overlapY) return false;
      }

      const mesh = new THREE.Mesh(voxelGeo, matBundle.materials[material]);
      mesh.position.set(x, y, z);
      mesh.castShadow = !isSoftwareGl && material !== 'glass';
      mesh.receiveShadow = !isSoftwareGl;
      mesh.userData = { x, y, z };
      voxelGroup.add(mesh);
      voxelMap.set(key, { mesh, data: { x, y, z, material } });
      return true;
    };

    const clearVoxels = () => {
      voxelMap.forEach(({ mesh }) => voxelGroup.remove(mesh));
      voxelMap.clear();
    };

    const loadVoxels = (list: VoxelData[]) => {
      clearVoxels();
      list.forEach((v) => addVoxel(v.x, v.y, v.z, v.material, false));
      setVoxelCount(voxelMap.size);
      respawnPlayer();
      requestRender();
    };

    // Axis collision check against voxel grid
    const collidesAt = (px: number, py: number, pz: number) => {
      const minX = Math.floor(px - PLAYER_HALF_W + 0.5);
      const maxX = Math.floor(px + PLAYER_HALF_W + 0.5);
      const minZ = Math.floor(pz - PLAYER_HALF_W + 0.5);
      const maxZ = Math.floor(pz + PLAYER_HALF_W + 0.5);
      const minY = Math.floor(py + 0.02 + 0.5);
      const maxY = Math.floor(py + PLAYER_HEIGHT - 0.02 + 0.5);
      for (let x = minX; x <= maxX; x++) {
        for (let z = minZ; z <= maxZ; z++) {
          for (let y = minY; y <= maxY; y++) {
            if (voxelMap.has(voxelKey(x, y, z))) return true;
          }
        }
      }
      return false;
    };

    // Keyboard state (AZERTY ZQSD + QWERTY WASD + Arrow keys)
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keys[e.code] = true;
      if (
        modeRef.current === 'play' &&
        (e.code === 'Space' ||
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight')
      ) {
        e.preventDefault();
      }
      if (e.code === 'KeyV' && modeRef.current === 'play') {
        const next: CameraPerspective =
          perspectiveRef.current === 'third' ? 'first' : 'third';
        setPerspective(next);
      }
      if (e.code === 'KeyE') {
        setInventoryOpen((open) => !open);
      }
      if (/^Digit[1-9]$/.test(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const matItem = VOXEL_MATERIAL_LIST[idx];
        if (matItem) {
          selectMaterialRef.current(matItem.key);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onWindowBlur = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // Raycasting helpers
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointer = (ev: PointerEvent | MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const getHitFromNdc = (ndc: THREE.Vector2) => {
      raycaster.setFromCamera(ndc, camera);
      const maxReach = modeRef.current === 'play' ? 14 : 60;
      raycaster.far = maxReach;
      const targets: THREE.Object3D[] = [...voxelGroup.children, groundPlane];
      const hits = raycaster.intersectObjects(targets, false);
      return hits[0] ?? null;
    };

    const updateGhostForHit = (hit: THREE.Intersection | null, effectiveTool: VoxelTool) => {
      if (!hit) {
        ghostMesh.visible = false;
        return;
      }
      if (effectiveTool === 'place') {
        if (hit.object === groundPlane) {
          const gx = Math.round(hit.point.x);
          const gz = Math.round(hit.point.z);
          if (Math.abs(gx) <= GRID_HALF && Math.abs(gz) <= GRID_HALF) {
            ghostMesh.position.set(gx, 0, gz);
            ghostMat.color.setHex(0x0f172a);
            ghostMesh.visible = true;
          } else {
            ghostMesh.visible = false;
          }
        } else if (hit.face) {
          const p = hit.object.position;
          const n = hit.face.normal;
          const tx = Math.round(p.x + n.x);
          const ty = Math.round(p.y + n.y);
          const tz = Math.round(p.z + n.z);
          if (Math.abs(tx) <= GRID_HALF && Math.abs(tz) <= GRID_HALF && ty >= 0 && ty <= 16) {
            ghostMesh.position.set(tx, ty, tz);
            ghostMat.color.setHex(0x0f172a);
            ghostMesh.visible = true;
          } else {
            ghostMesh.visible = false;
          }
        }
      } else if (hit.object !== groundPlane) {
        ghostMesh.position.copy(hit.object.position);
        ghostMat.color.setHex(effectiveTool === 'break' ? 0xe11d48 : 0xd97706);
        ghostMesh.visible = true;
      } else {
        ghostMesh.visible = false;
      }
    };

    const applyActionAtHit = (hit: THREE.Intersection | null, action: VoxelTool) => {
      if (!hit) return;
      let changed = false;

      if (action === 'place') {
        if (hit.object === groundPlane) {
          changed = addVoxel(
            Math.round(hit.point.x),
            0,
            Math.round(hit.point.z),
            activeMatRef.current,
            modeRef.current === 'play'
          );
        } else if (hit.face) {
          const p = hit.object.position;
          const n = hit.face.normal;
          changed = addVoxel(
            Math.round(p.x + n.x),
            Math.round(p.y + n.y),
            Math.round(p.z + n.z),
            activeMatRef.current,
            modeRef.current === 'play'
          );
        }
      } else if (action === 'break' && hit.object !== groundPlane) {
        const { x, y, z } = hit.object.userData as { x: number; y: number; z: number };
        const key = voxelKey(x, y, z);
        const entry = voxelMap.get(key);
        if (entry) {
          voxelGroup.remove(entry.mesh);
          voxelMap.delete(key);
          changed = true;
        }
      } else if (action === 'paint' && hit.object !== groundPlane) {
        const { x, y, z } = hit.object.userData as { x: number; y: number; z: number };
        const entry = voxelMap.get(voxelKey(x, y, z));
        if (entry) {
          entry.mesh.material = matBundle.materials[activeMatRef.current];
          entry.data.material = activeMatRef.current;
          changed = true;
        }
      }

      if (changed) {
        playerState.swingTimer = 0.28;
        setVoxelCount(voxelMap.size);
        requestRender();
      }
    };

    // Pointer interaction (drag camera look in play mode + click build/break)
    let isDraggingLook = false;
    let downPos = { x: 0, y: 0 };
    let lastPos = { x: 0, y: 0 };
    let lastButton = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
      lastPos = { x: ev.clientX, y: ev.clientY };
      lastButton = ev.button;
      if (modeRef.current === 'play') {
        isDraggingLook = true;
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (modeRef.current === 'play') {
        if (isDraggingLook) {
          const dx = ev.clientX - lastPos.x;
          const dy = ev.clientY - lastPos.y;
          lastPos = { x: ev.clientX, y: ev.clientY };
          playerState.camYaw -= dx * 0.0065;
          playerState.camPitch = THREE.MathUtils.clamp(
            playerState.camPitch + dy * 0.0055,
            perspectiveRef.current === 'first' ? -1.3 : -0.15,
            1.35
          );
        }
        if (perspectiveRef.current === 'third') {
          updatePointer(ev);
          updateGhostForHit(getHitFromNdc(pointer), toolRef.current);
        }
      } else {
        updatePointer(ev);
        updateGhostForHit(getHitFromNdc(pointer), toolRef.current);
        requestRender();
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      isDraggingLook = false;
      if (dist > 6) return;

      const ndc =
        modeRef.current === 'play' && perspectiveRef.current === 'first'
          ? _centerNdc
          : (updatePointer(ev), pointer);
      const hit = getHitFromNdc(ndc);

      // Minecraft-style right click = opposite action (break when placing, place when breaking)
      let effectiveTool: VoxelTool = toolRef.current;
      if (lastButton === 2) {
        effectiveTool = toolRef.current === 'break' ? 'place' : 'break';
      }
      applyActionAtHit(hit, effectiveTool);
    };

    const onContextMenu = (ev: MouseEvent) => {
      ev.preventDefault();
    };

    const onWheel = (ev: WheelEvent) => {
      if (modeRef.current === 'play' && perspectiveRef.current === 'third') {
        ev.preventDefault();
        playerState.camDist = THREE.MathUtils.clamp(
          playerState.camDist + ev.deltaY * 0.008,
          2.6,
          12.0
        );
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Scheduling (software-WebGL safe continuous loop in play mode, on-demand in orbit mode)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stepPlayer = (dt: number) => {
      const vIn = virtualInputRef.current;
      const fwd =
        (keys['KeyW'] || keys['KeyZ'] || keys['ArrowUp'] || vIn.forward ? 1 : 0) -
        (keys['KeyS'] || keys['ArrowDown'] || vIn.backward ? 1 : 0);
      const strafe =
        (keys['KeyD'] || keys['ArrowRight'] || vIn.right ? 1 : 0) -
        (keys['KeyA'] || keys['KeyQ'] || keys['ArrowLeft'] || vIn.left ? 1 : 0);
      const sprint = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
      const jumpPressed = Boolean(keys['Space'] || vIn.jump);

      // Compute camera-relative horizontal basis from camYaw
      _forward.set(-Math.sin(playerState.camYaw), 0, -Math.cos(playerState.camYaw));
      _right.set(Math.cos(playerState.camYaw), 0, -Math.sin(playerState.camYaw));
      _moveDir.set(0, 0, 0);
      if (fwd !== 0) _moveDir.addScaledVector(_forward, fwd);
      if (strafe !== 0) _moveDir.addScaledVector(_right, strafe);

      const moving = _moveDir.lengthSq() > 0.001;
      const targetSpeed = moving ? (sprint ? SPRINT_SPEED : WALK_SPEED) : 0;
      playerState.speed = THREE.MathUtils.damp(playerState.speed, targetSpeed, 14, dt);

      if (moving) {
        _moveDir.normalize();
        const moveStepX = _moveDir.x * playerState.speed * dt;
        const moveStepZ = _moveDir.z * playerState.speed * dt;

        // Resolve X then Z with world boundary clamp
        const nextX = THREE.MathUtils.clamp(
          playerState.pos.x + moveStepX,
          -GRID_HALF - 0.35,
          GRID_HALF + 0.35
        );
        if (!collidesAt(nextX, playerState.pos.y, playerState.pos.z)) {
          playerState.pos.x = nextX;
        }
        const nextZ = THREE.MathUtils.clamp(
          playerState.pos.z + moveStepZ,
          -GRID_HALF - 0.35,
          GRID_HALF + 0.35
        );
        if (!collidesAt(playerState.pos.x, playerState.pos.y, nextZ)) {
          playerState.pos.z = nextZ;
        }

        // Smoothly rotate character toward movement direction (third person)
        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetYaw - playerState.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerState.yaw += diff * Math.min(1, dt * 12);
      }

      // Gravity & jump
      if (jumpPressed && playerState.onGround) {
        playerState.velY = JUMP_VEL;
        playerState.onGround = false;
      }
      playerState.velY += GRAVITY * dt;
      const dy = playerState.velY * dt;
      const nextY = playerState.pos.y + dy;

      if (dy < 0) {
        if (nextY <= GROUND_Y) {
          playerState.pos.y = GROUND_Y;
          playerState.velY = 0;
          playerState.onGround = true;
        } else if (collidesAt(playerState.pos.x, nextY, playerState.pos.z)) {
          // Snap onto top surface of the voxel directly under feet
          const voxelTopY = Math.round(nextY + 0.5) - 0.5;
          playerState.pos.y = Math.max(GROUND_Y, voxelTopY);
          playerState.velY = 0;
          playerState.onGround = true;
        } else {
          playerState.pos.y = nextY;
          playerState.onGround = false;
        }
      } else if (dy > 0) {
        if (collidesAt(playerState.pos.x, nextY, playerState.pos.z)) {
          playerState.velY = 0;
        } else {
          playerState.pos.y = nextY;
          playerState.onGround = false;
        }
      }

      // Update player rig transform & limb animation
      playerRig.group.visible = perspectiveRef.current === 'third';
      playerRig.group.position.copy(playerState.pos);
      playerRig.group.rotation.y =
        perspectiveRef.current === 'first'
          ? playerState.camYaw + Math.PI
          : playerState.yaw;

      const t = clock.elapsedTime;
      if (playerState.speed > 0.25 && playerState.onGround) {
        playerState.walkPhase += dt * (sprint ? 14 : 10);
      } else {
        playerState.walkPhase = THREE.MathUtils.damp(playerState.walkPhase, 0, 8, dt);
      }
      const swingAmp = Math.min(0.85, (playerState.speed / WALK_SPEED) * 0.65);
      const legAngle = Math.sin(playerState.walkPhase) * swingAmp;
      playerRig.leftLeg.rotation.x = legAngle;
      playerRig.rightLeg.rotation.x = -legAngle;
      playerRig.leftArm.rotation.x = -legAngle * 0.85 + Math.sin(t * 2) * 0.03;

      // Right arm holds block + Minecraft swing animation
      let rightArmX = legAngle * 0.65 - 0.32;
      let rightArmZ = -0.06;
      if (playerState.swingTimer > 0) {
        playerState.swingTimer = Math.max(0, playerState.swingTimer - dt);
        const s = Math.sin((playerState.swingTimer / 0.28) * Math.PI);
        rightArmX -= s * 1.15;
        rightArmZ += s * 0.28;
      }
      playerRig.rightArm.rotation.x = rightArmX;
      playerRig.rightArm.rotation.z = rightArmZ;
      playerRig.head.rotation.x = THREE.MathUtils.clamp(-playerState.camPitch * 0.35, -0.4, 0.4);

      // Update camera position smoothly
      _eyePos.set(
        playerState.pos.x,
        playerState.pos.y + PLAYER_EYE_H,
        playerState.pos.z
      );

      if (perspectiveRef.current === 'first') {
        camera.position.copy(_eyePos);
        _lookDir.set(
          -Math.sin(playerState.camYaw) * Math.cos(playerState.camPitch),
          -Math.sin(playerState.camPitch),
          -Math.cos(playerState.camYaw) * Math.cos(playerState.camPitch)
        );
        _camTarget.copy(_eyePos).add(_lookDir);
        camera.lookAt(_camTarget);
        updateGhostForHit(getHitFromNdc(_centerNdc), toolRef.current);
      } else {
        const horiz = Math.cos(playerState.camPitch) * playerState.camDist;
        const vert = Math.sin(playerState.camPitch) * playerState.camDist;
        _desiredCamPos.set(
          _eyePos.x + Math.sin(playerState.camYaw) * horiz,
          Math.max(GROUND_Y + 0.6, _eyePos.y + vert + 0.4),
          _eyePos.z + Math.cos(playerState.camYaw) * horiz
        );
        camera.position.lerp(_desiredCamPos, Math.min(1, dt * 14));
        camera.lookAt(_eyePos.x, _eyePos.y - 0.12, _eyePos.z);
      }
    };

    const requestRender = () => {
      if (disposed || modeRef.current === 'play') return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);

    const playTick = () => {
      if (disposed || modeRef.current !== 'play') return;
      const dt = Math.min(0.05, clock.getDelta());
      stepPlayer(dt);
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(playTick);
      else frameId = requestAnimationFrame(playTick);
    };

    const startPlayLoop = () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderBusy = false;
      controls.enabled = false;
      clock.getDelta();
      playTick();
    };

    const startOrbitMode = () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      playerRig.group.visible = true;
      controls.enabled = true;
      camera.position.set(11, 10, 12);
      controls.target.set(0, 1.8, 0);
      controls.update();
      requestRender();
    };

    loadVoxels(initialVoxels && initialVoxels.length > 0 ? initialVoxels : buildHouseVoxels());
    if (initialVoxels) onVoxelsConsumed?.();

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
      if (modeRef.current === 'orbit') requestRender();
    });
    ro.observe(container);

    sceneApiRef.current = {
      loadVoxels,
      capturePng: () => {
        ghostMesh.visible = false;
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      setHeldMaterial: (key) => {
        playerRig.heldBlock.material = matBundle.materials[key];
      },
      setMode: (mode) => {
        if (mode === 'play') startPlayLoop();
        else startOrbitMode();
      },
      setPerspective: (p) => {
        playerRig.group.visible = p === 'third';
        if (p === 'first') {
          playerState.camPitch = THREE.MathUtils.clamp(playerState.camPitch, -1.2, 1.2);
        }
        if (modeRef.current === 'orbit') requestRender();
      },
      respawnPlayer,
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    if (modeRef.current === 'play') startPlayLoop();
    else startOrbitMode();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      playerRig.dispose();
      voxelGeo.dispose();
      ghostGeo.dispose();
      ghostEdges.dispose();
      ghostMat.dispose();
      groundPlaneGeo.dispose();
      groundPlaneMat.dispose();
      meadowGeo.dispose();
      meadowMat.dispose();
      meadowTex.dispose();
      envTex.dispose();
      matBundle.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLoadPreset = useCallback(
    (name: string, voxels: VoxelData[]) => {
      sceneApiRef.current?.loadVoxels(voxels);
      addToast(`Scène voxel « ${name} » chargée.`, 'info');
    },
    [addToast]
  );

  const handleCapture = () => {
    if (!sceneApiRef.current) return;
    const url = sceneApiRef.current.capturePng();
    sendImageToCanvas(url, 'Construction Voxel 3D', 'Minecraft 3D');
  };

  useEffect(() => {
    if (!viewportRef) return;
    viewportRef.current = {
      loadVoxels: handleLoadPreset,
      captureToCanvas: handleCapture,
    };
    return () => {
      viewportRef.current = null;
    };
  });

  const setVirtual = (
    key: 'forward' | 'backward' | 'left' | 'right' | 'jump',
    val: boolean
  ) => {
    virtualInputRef.current[key] = val;
  };

  return (
    <div className="glass-surface flex h-full flex-col overflow-hidden rounded-2xl">
      {/* Header bar */}
      <div className="glass-header flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold text-[#0f172a]">Minecraft Voxels</h2>
          <span className="text-[11px] text-slate-600 tabular-nums">· {voxelCount} blocs</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Play / Orbit mode toggle */}
          <div className="glass-subtle inline-flex items-center gap-0.5 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setControlMode('play')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                controlMode === 'play'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0f172a]'
              }`}
            >
              <Gamepad2 className="h-3 w-3" />
              Jouer
            </button>
            <button
              type="button"
              onClick={() => setControlMode('orbit')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                controlMode === 'orbit'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0f172a]'
              }`}
            >
              <Compass className="h-3 w-3" />
              Orbite
            </button>
          </div>

          {controlMode === 'play' && (
            <button
              type="button"
              onClick={() =>
                setPerspective((p) => (p === 'third' ? 'first' : 'third'))
              }
              title="Changer de vue (touche V)"
              className="glass-subtle inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-white/75 cursor-pointer transition-colors"
            >
              {perspective === 'third' ? (
                <>
                  <User className="h-3 w-3" />
                  3e pers.
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" />
                  1re pers.
                </>
              )}
            </button>
          )}

          {!minimalChrome &&
            [
              { label: 'Maison', fn: () => handleLoadPreset('Maison', buildHouseVoxels()) },
              { label: 'Arbre', fn: () => handleLoadPreset('Arbre', buildTreeVoxels()) },
              { label: 'Tour', fn: () => handleLoadPreset('Tour', buildTowerVoxels()) },
              { label: 'Vider', fn: () => handleLoadPreset('Vide', []) },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={preset.fn}
                className="glass-subtle rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-white/80 cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}

          <button
            type="button"
            onClick={handleCapture}
            className="inline-flex items-center gap-1 rounded-md bg-cyan-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-cyan-500 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
          >
            <Send className="h-3 w-3" />
            → Canvas
          </button>
        </div>
      </div>

      {/* Isolated WebGL viewport wrapper with crisp non-blur crosshair/controls */}
      <div
        className={`relative w-full flex-1 overflow-hidden bg-[#c8e4ff] ${
          minimalChrome ? 'min-h-[440px] lg:min-h-[calc(100vh-12rem)]' : 'h-[380px] sm:h-[430px]'
        }`}
      >
        <div ref={mountRef} className="absolute inset-0 cursor-crosshair touch-none" />

        {/* First-person Minecraft crosshair (no backdrop-filter over WebGL) */}
        {controlMode === 'play' && perspective === 'first' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="relative h-5 w-5">
              <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 bg-white shadow-[0_0_2px_rgba(15,23,42,0.85)]" />
              <div className="absolute bottom-0 top-0 left-1/2 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_2px_rgba(15,23,42,0.85)]" />
            </div>
          </div>
        )}

        {/* Deployable Minecraft Inventory + Hotbar (no backdrop-filter over WebGL) */}
        <div className="pointer-events-none absolute inset-x-2 bottom-2.5 flex flex-col gap-2 sm:inset-x-3 sm:bottom-3">
          {/* Expandable inventory panel */}
          {inventoryOpen && (
            <div className="pointer-events-auto mx-auto w-full max-w-[460px] rounded-2xl border border-white/85 bg-white/92 p-3.5 shadow-lg">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                <div className="flex items-center gap-2">
                  <Backpack className="h-4 w-4 text-indigo-600" />
                  <h3 className="text-xs font-semibold text-[#0f172a]">
                    Inventaire des blocs
                  </h3>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    · {VOXEL_MATERIAL_LIST.length} matériaux
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInventoryOpen(false)}
                  aria-label="Fermer l’inventaire"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Tools inside inventory */}
              <div className="mb-3 grid grid-cols-3 gap-1.5">
                {[
                  { id: 'place' as VoxelTool, label: 'Poser', icon: Box },
                  { id: 'break' as VoxelTool, label: 'Casser', icon: Hammer },
                  { id: 'paint' as VoxelTool, label: 'Peindre', icon: Paintbrush },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = tool === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => selectTool(t.id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? t.id === 'break'
                            ? 'border-rose-300 bg-rose-50 text-rose-700'
                            : 'border-cyan-400 bg-cyan-50 text-cyan-800'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Block grid (3 columns x 3 rows) */}
              <div className="grid grid-cols-3 gap-2">
                {VOXEL_MATERIAL_LIST.map((m, idx) => {
                  const active = activeMat === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => selectMaterial(m.key)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-slate-50/90 hover:border-indigo-300 hover:bg-white'
                      }`}
                    >
                      <span
                        className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-300 shadow-xs"
                        style={{ backgroundColor: m.swatch }}
                      >
                        <span className="rounded bg-black/50 px-1 font-mono text-[9px] font-bold text-white leading-none py-0.5">
                          {idx + 1}
                        </span>
                      </span>
                      <span className="truncate text-xs font-medium text-[#0f172a]">
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-center text-[11px] text-slate-500">
                Touches 1–9 pour équiper · E pour replier l’inventaire
              </p>
            </div>
          )}

          {/* Bottom row: D-pad (in play mode) + Hotbar + Deploy button */}
          <div className="flex flex-wrap items-end justify-between gap-2">
            {controlMode === 'play' ? (
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/75 bg-white/85 p-1.5 shadow-sm">
                <div className="grid grid-cols-3 gap-0.5">
                  <span />
                  <button
                    type="button"
                    aria-label="Avancer"
                    onPointerDown={() => setVirtual('forward', true)}
                    onPointerUp={() => setVirtual('forward', false)}
                    onPointerLeave={() => setVirtual('forward', false)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-700 hover:bg-indigo-100 active:bg-indigo-600 active:text-white cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <span />
                  <button
                    type="button"
                    aria-label="Gauche"
                    onPointerDown={() => setVirtual('left', true)}
                    onPointerUp={() => setVirtual('left', false)}
                    onPointerLeave={() => setVirtual('left', false)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-700 hover:bg-indigo-100 active:bg-indigo-600 active:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Reculer"
                    onPointerDown={() => setVirtual('backward', true)}
                    onPointerUp={() => setVirtual('backward', false)}
                    onPointerLeave={() => setVirtual('backward', false)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-700 hover:bg-indigo-100 active:bg-indigo-600 active:text-white cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Droite"
                    onPointerDown={() => setVirtual('right', true)}
                    onPointerUp={() => setVirtual('right', false)}
                    onPointerLeave={() => setVirtual('right', false)}
                    className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-700 hover:bg-indigo-100 active:bg-indigo-600 active:text-white cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onPointerDown={() => setVirtual('jump', true)}
                  onPointerUp={() => setVirtual('jump', false)}
                  onPointerLeave={() => setVirtual('jump', false)}
                  className="h-10 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-500 active:scale-95 cursor-pointer"
                >
                  Saut
                </button>
              </div>
            ) : (
              <span />
            )}

            {/* Compact Minecraft Hotbar with Deployable Inventory Toggle */}
            <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/80 bg-white/88 p-1 shadow-md">
              <div className="hidden md:flex items-center gap-1">
                {VOXEL_MATERIAL_LIST.slice(0, 6).map((m, idx) => {
                  const active = activeMat === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      title={`${m.label} (${idx + 1})`}
                      onClick={() => selectMaterial(m.key)}
                      className={`relative flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer ${
                        active
                          ? 'scale-105 border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/25'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-400'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded-sm border border-black/15"
                        style={{ backgroundColor: m.swatch }}
                      />
                      <span className="absolute top-0.5 left-1 font-mono text-[8px] font-bold text-slate-600 leading-none">
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setInventoryOpen((o) => !o)}
                title="Déployer / replier l’inventaire (touche E)"
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  inventoryOpen
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-white hover:bg-indigo-600'
                }`}
              >
                <Backpack className="h-3.5 w-3.5" />
                <span>Inventaire</span>
                {inventoryOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronUp className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom tools & material palette (hidden when driven by left rail) */}
      {!minimalChrome && (
        <div className="glass-header space-y-2.5 border-t p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'place' as VoxelTool, label: 'Poser', icon: Box },
              { id: 'break' as VoxelTool, label: 'Casser', icon: Hammer },
              { id: 'paint' as VoxelTool, label: 'Peindre', icon: Paintbrush },
            ].map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setInternalTool(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? t.id === 'break'
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-cyan-400 bg-cyan-50 text-cyan-700'
                      : 'border-white/70 bg-white/40 text-slate-700 hover:bg-white/65'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLoadPreset('Vide', [])}
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-white/70 bg-white/40 px-2.5 py-1.5 text-xs text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Tout vider
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {VOXEL_MATERIAL_LIST.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setInternalActiveMat(m.key)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  activeMat === m.key
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-800 font-semibold'
                    : 'border-white/70 bg-white/40 text-slate-700 hover:bg-white/65'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-sm border border-slate-300"
                  style={{ backgroundColor: m.swatch }}
                />
                {m.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
