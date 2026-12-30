import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Copy,
  RotateCcw,
  Send,
  Trash2,
  Grid,
} from 'lucide-react';
import { STARTER_PRO_OBJECTS } from '../../data/presets';
import { ProObjectData, ProPrimitiveType } from '../../types/studio';
import { useStudio } from '../../context/StudioContext';

export interface Pro3DViewportHandle {
  resetCamera: () => void;
  captureToCanvas: () => void;
}

interface Pro3DViewportProps {
  initialObjects?: ProObjectData[] | null;
  onObjectsConsumed?: () => void;
  objects?: ProObjectData[];
  onObjectsChange?: React.Dispatch<React.SetStateAction<ProObjectData[]>>;
  selectedId?: string | null;
  onSelectId?: React.Dispatch<React.SetStateAction<string | null>>;
  wireframe?: boolean;
  onWireframeChange?: React.Dispatch<React.SetStateAction<boolean>>;
  viewportRef?: React.MutableRefObject<Pro3DViewportHandle | null>;
  minimalChrome?: boolean;
}

const PRIMITIVE_LABELS: Record<ProPrimitiveType, string> = {
  box: 'Cube',
  sphere: 'Sphère',
  cylinder: 'Cylindre',
  torus: 'Tore',
};

export const Pro3DViewport: React.FC<Pro3DViewportProps> = ({
  initialObjects,
  onObjectsConsumed,
  objects: controlledObjects,
  onObjectsChange,
  selectedId: controlledSelectedId,
  onSelectId,
  wireframe: controlledWireframe,
  onWireframeChange,
  viewportRef,
  minimalChrome = false,
}) => {
  const { sendImageToCanvas, addToast } = useStudio();
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [internalObjects, setInternalObjects] = useState<ProObjectData[]>(() =>
    STARTER_PRO_OBJECTS.map((o) => ({
      ...o,
      position: [...o.position],
      scale: [...o.scale],
    }))
  );
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    STARTER_PRO_OBJECTS[1].id
  );
  const [internalWireframe, setInternalWireframe] = useState(false);

  const objects = controlledObjects ?? internalObjects;
  const setObjects = onObjectsChange ?? setInternalObjects;
  const selectedId = controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;
  const setSelectedId = onSelectId ?? setInternalSelectedId;
  const wireframe = controlledWireframe ?? internalWireframe;
  const setWireframe = onWireframeChange ?? setInternalWireframe;

  const selectedObj = objects.find((o) => o.id === selectedId) ?? null;

  const sceneApiRef = useRef<{
    syncObjects: (list: ProObjectData[], selected: string | null, wire: boolean) => void;
    resetCamera: () => void;
    capturePng: () => string;
  } | null>(null);

  const onSelectFrom3DRef = useRef<(id: string | null) => void>(() => {});
  onSelectFrom3DRef.current = (id) => setSelectedId(id);

  useEffect(() => {
    if (initialObjects && initialObjects.length > 0) {
      const cloned = initialObjects.map((o, idx) => ({
        ...o,
        id: `${o.id}-${idx}-${Date.now()}`,
        position: [...o.position] as [number, number, number],
        scale: [...o.scale] as [number, number, number],
      }));
      setObjects(cloned);
      setSelectedId(cloned[0]?.id ?? null);
      onObjectsConsumed?.();
    }
  }, [initialObjects, onObjectsConsumed]);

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
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.Fog(0xf1f5f9, 20, 46);

    const w = container.clientWidth || 500;
    const h = container.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(4.8, 3.6, 5.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.8);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6366f1, 0.75);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.1, 0);
    controls.minDistance = 2.2;
    controls.maxDistance = 24;
    controls.update();

    // Ground grid & soft receiving floor
    const gridHelper = new THREE.GridHelper(16, 16, 0x94a3b8, 0xcbd5e1);
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    const floorGeo = new THREE.PlaneGeometry(16, 16);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.9,
      metalness: 0.05,
      transparent: true,
      opacity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const geometries: Record<ProPrimitiveType, THREE.BufferGeometry> = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sphere: new THREE.SphereGeometry(0.6, 32, 24),
      cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 32),
      torus: new THREE.TorusGeometry(0.8, 0.22, 20, 48),
    };

    const objGroup = new THREE.Group();
    scene.add(objGroup);
    const meshMap = new Map<string, THREE.Mesh>();

    let selectionHelper: THREE.BoxHelper | null = null;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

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

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        if (selectionHelper) selectionHelper.update();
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

    const syncObjects = (list: ProObjectData[], selected: string | null, wire: boolean) => {
      const validIds = new Set(list.map((o) => o.id));
      meshMap.forEach((mesh, id) => {
        if (!validIds.has(id)) {
          objGroup.remove(mesh);
          (mesh.material as THREE.Material).dispose();
          meshMap.delete(id);
        }
      });

      list.forEach((item) => {
        let mesh = meshMap.get(item.id);
        if (!mesh) {
          const mat = new THREE.MeshStandardMaterial({
            color: item.color,
            metalness: item.metalness,
            roughness: item.roughness,
            wireframe: wire,
          });
          mesh = new THREE.Mesh(geometries[item.type], mat);
          mesh.castShadow = !isSoftwareGl;
          mesh.receiveShadow = !isSoftwareGl;
          mesh.userData = { id: item.id };
          objGroup.add(mesh);
          meshMap.set(item.id, mesh);
        } else {
          if (mesh.geometry !== geometries[item.type]) {
            mesh.geometry = geometries[item.type];
          }
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.color.set(item.color);
          mat.metalness = item.metalness;
          mat.roughness = item.roughness;
          mat.wireframe = wire;
        }
        mesh.position.set(item.position[0], item.position[1], item.position[2]);
        mesh.scale.set(item.scale[0], item.scale[1], item.scale[2]);
        mesh.rotation.y = THREE.MathUtils.degToRad(item.rotationY);
      });

      if (selectionHelper) {
        scene.remove(selectionHelper);
        selectionHelper.dispose();
        selectionHelper = null;
      }
      if (selected && meshMap.has(selected)) {
        const target = meshMap.get(selected)!;
        selectionHelper = new THREE.BoxHelper(target, 0x4f46e5);
        scene.add(selectionHelper);
      }
      requestRender();
    };

    // Click to select object in 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };
    const onUp = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(objGroup.children, false);
      if (hits[0]) {
        onSelectFrom3DRef.current(hits[0].object.userData.id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
      requestRender();
    });
    ro.observe(container);

    sceneApiRef.current = {
      syncObjects,
      resetCamera: () => {
        camera.position.set(4.8, 3.6, 5.6);
        controls.target.set(0, 1.1, 0);
        controls.update();
        requestRender();
      },
      capturePng: () => {
        if (selectionHelper) selectionHelper.visible = false;
        renderer.render(scene, camera);
        const url = renderer.domElement.toDataURL('image/png');
        if (selectionHelper) selectionHelper.visible = true;
        requestRender();
        return url;
      },
    };

    syncObjects(objects, selectedId, wireframe);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (selectionHelper) selectionHelper.dispose();
      meshMap.forEach((m) => (m.material as THREE.Material).dispose());
      Object.values(geometries).forEach((g) => g.dispose());
      floorGeo.dispose();
      floorMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    sceneApiRef.current?.syncObjects(objects, selectedId, wireframe);
  }, [objects, selectedId, wireframe]);

  const addPrimitive = (type: ProPrimitiveType) => {
    const id = `pro-${type}-${Date.now()}`;
    const palette = ['#06b6d4', '#6366f1', '#f59e0b', '#10b981', '#e2e8f0'];
    const color = palette[objects.length % palette.length];
    const next: ProObjectData = {
      id,
      name: `${PRIMITIVE_LABELS[type]} ${objects.length + 1}`,
      type,
      position: [Number(((objects.length % 3) - 1) * 1.4), 0.9, 0],
      scale: [1, 1, 1],
      rotationY: 0,
      color,
      metalness: 0.45,
      roughness: 0.28,
    };
    setObjects((prev) => [...prev, next]);
    setSelectedId(id);
  };

  const updateSelected = (patch: Partial<ProObjectData>) => {
    if (!selectedId) return;
    setObjects((prev) =>
      prev.map((o) => (o.id === selectedId ? { ...o, ...patch } : o))
    );
  };

  const duplicateSelected = () => {
    if (!selectedObj) return;
    const copy: ProObjectData = {
      ...selectedObj,
      id: `pro-${Date.now()}`,
      name: `${selectedObj.name} (copie)`,
      position: [
        selectedObj.position[0] + 0.8,
        selectedObj.position[1],
        selectedObj.position[2] + 0.4,
      ],
      scale: [...selectedObj.scale],
    };
    setObjects((prev) => [...prev, copy]);
    setSelectedId(copy.id);
    addToast('Objet 3D dupliqué.', 'info');
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    setObjects((prev) => {
      const remaining = prev.filter((o) => o.id !== selectedId);
      setSelectedId(remaining[0]?.id ?? null);
      return remaining;
    });
  };

  const handleCapture = () => {
    if (!sceneApiRef.current) return;
    const url = sceneApiRef.current.capturePng();
    sendImageToCanvas(url, 'Modèle Pro 3D PBR', 'Pro 3D');
  };

  useEffect(() => {
    if (!viewportRef) return;
    viewportRef.current = {
      resetCamera: () => sceneApiRef.current?.resetCamera(),
      captureToCanvas: handleCapture,
    };
    return () => {
      viewportRef.current = null;
    };
  });

  return (
    <div className="glass-surface flex h-full flex-col overflow-hidden rounded-2xl">
      {/* Header bar */}
      <div className="glass-header flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold text-[#0f172a]">Côté Pro 3D (PBR)</h2>
          <span className="text-[11px] text-slate-600 tabular-nums">· {objects.length} objets</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!minimalChrome &&
            (['box', 'sphere', 'cylinder', 'torus'] as ProPrimitiveType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => addPrimitive(type)}
                className="glass-subtle rounded-md px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-white/80 cursor-pointer transition-colors"
              >
                + {PRIMITIVE_LABELS[type]}
              </button>
            ))}
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            title="Mode fil de fer"
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
              wireframe
                ? 'border-indigo-400 bg-indigo-50/80 text-indigo-700'
                : 'border-white/70 bg-white/40 text-slate-700 hover:bg-white/70'
            }`}
          >
            <Grid className="h-3 w-3" />
            Fil de fer
          </button>
          <button
            type="button"
            onClick={() => sceneApiRef.current?.resetCamera()}
            title="Réinitialiser la caméra"
            className="glass-subtle inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-700 hover:bg-white/80 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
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

      {/* Isolated WebGL viewport */}
      <div
        ref={mountRef}
        className={`relative w-full flex-1 bg-[#f1f5f9] ${
          minimalChrome ? 'min-h-[440px] lg:min-h-[calc(100vh-12rem)]' : 'h-[380px] sm:h-[430px]'
        }`}
      />

      {/* Bottom Outliner + Inspector (hidden when driven by left rail) */}
      {!minimalChrome && (
        <div className="glass-header grid grid-cols-1 gap-3 border-t p-3 md:grid-cols-[170px_minmax(0,1fr)]">
          {/* Scene Outliner */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600">Hiérarchie</p>
            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {objects.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedId(o.id)}
                  className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left text-[11px] cursor-pointer transition-colors ${
                    selectedId === o.id
                      ? 'border-blue-400 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-white/70 bg-white/40 text-slate-700 hover:bg-white/70'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0 border border-slate-300"
                    style={{ backgroundColor: o.color }}
                  />
                  <span className="truncate">{o.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Transform & PBR Inspector */}
          {!selectedObj ? (
            <p className="self-center text-xs text-slate-500">
              Sélectionnez un objet dans la scène ou la hiérarchie.
            </p>
          ) : (
            <div className="space-y-2.5 text-[11px]">
              <div className="grid grid-cols-3 gap-2">
                {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                  <label key={axis} className="block text-slate-600">
                    Pos {axis}
                    <input
                      type="number"
                      step={0.1}
                      value={Number(selectedObj.position[idx].toFixed(2))}
                      onChange={(e) => {
                        const next = [...selectedObj.position] as [number, number, number];
                        next[idx] = Number(e.target.value);
                        updateSelected({ position: next });
                      }}
                      className="glass-input mt-0.5 w-full rounded px-2 py-1 font-mono tabular-nums text-[#0f172a] focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 items-end">
                <label className="block text-slate-600">
                  Échelle ({selectedObj.scale[0].toFixed(1)})
                  <input
                    type="range"
                    min={0.2}
                    max={3}
                    step={0.1}
                    value={selectedObj.scale[0]}
                    onChange={(e) => {
                      const s = Number(e.target.value);
                      updateSelected({ scale: [s, s, s] });
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-slate-600">
                  Rot Y ({selectedObj.rotationY}°)
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selectedObj.rotationY}
                    onChange={(e) => updateSelected({ rotationY: Number(e.target.value) })}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="glass-subtle flex items-center justify-between rounded px-2 py-1 text-slate-700">
                  <span>Couleur</span>
                  <input
                    type="color"
                    value={selectedObj.color}
                    onChange={(e) => updateSelected({ color: e.target.value })}
                    className="h-5 w-7 cursor-pointer bg-transparent border-0"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex-1 text-slate-600">
                  Métal ({selectedObj.metalness.toFixed(2)})
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={selectedObj.metalness}
                    onChange={(e) => updateSelected({ metalness: Number(e.target.value) })}
                    className="mt-0.5 w-full"
                  />
                </label>
                <label className="flex-1 text-slate-600">
                  Rugosité ({selectedObj.roughness.toFixed(2)})
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={selectedObj.roughness}
                    onChange={(e) => updateSelected({ roughness: Number(e.target.value) })}
                    className="mt-0.5 w-full"
                  />
                </label>
                <div className="flex items-center gap-1.5 pt-2">
                  <button
                    type="button"
                    onClick={duplicateSelected}
                    title="Dupliquer"
                    className="glass-subtle rounded-md p-1.5 text-slate-700 hover:bg-white/80 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    title="Supprimer"
                    className="rounded-md border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
