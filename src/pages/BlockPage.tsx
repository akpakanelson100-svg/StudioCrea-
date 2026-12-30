import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Columns2,
  Copy,
  Eraser,
  Grid,
  Grid2X2,
  Grid3X3,
  Hammer,
  Layers,
  LayoutTemplate,
  Paintbrush,
  Palette,
  RotateCcw,
  Send,
  Shapes,
  Trash2,
  Wrench,
} from 'lucide-react';
import { EditorRailItem, StudioEditorShell } from '../components/editor/StudioEditorShell';
import { Block2DEditor } from '../components/block/Block2DEditor';
import {
  MinecraftViewport,
  MinecraftViewportHandle,
  VoxelTool,
} from '../components/block/MinecraftViewport';
import {
  Pro3DViewport,
  Pro3DViewportHandle,
} from '../components/block/Pro3DViewport';
import { useStudio } from '../context/StudioContext';
import {
  PIXEL_PALETTE,
  PIXEL_PRESETS,
  STARTER_PRO_OBJECTS,
  VOXEL_MATERIAL_LIST,
  buildHouseVoxels,
  buildTowerVoxels,
  buildTreeVoxels,
} from '../data/presets';
import {
  ProObjectData,
  ProPrimitiveType,
  VoxelData,
  VoxelMaterialKey,
} from '../types/studio';

type Block2DRailTab = 'templates' | 'tools' | 'colors';
type Block3DRailTab = 'templates' | 'voxels' | 'primitives' | 'scene';

const RAIL_2D_ITEMS: EditorRailItem<Block2DRailTab>[] = [
  { id: 'templates', label: 'Modèles', icon: LayoutTemplate },
  { id: 'tools', label: 'Outils', icon: Wrench },
  { id: 'colors', label: 'Couleurs', icon: Palette },
];

const RAIL_3D_ITEMS: EditorRailItem<Block3DRailTab>[] = [
  { id: 'templates', label: 'Modèles', icon: LayoutTemplate },
  { id: 'voxels', label: 'Voxels', icon: Box },
  { id: 'primitives', label: 'Formes 3D', icon: Shapes },
  { id: 'scene', label: 'Scène 3D', icon: Layers },
];

const PRIMITIVE_LABELS: Record<ProPrimitiveType, string> = {
  box: 'Cube',
  sphere: 'Sphère',
  cylinder: 'Cylindre',
  torus: 'Tore',
};

export const BlockPage: React.FC = () => {
  const { remixedDesign, clearRemixedDesign, addToast } = useStudio();
  const [subTab, setSubTab] = useState<'2d' | '3d'>('3d');
  const [layout3d, setLayout3d] = useState<'split' | 'minecraft' | 'pro'>('split');

  // Rail active states
  const [rail2d, setRail2d] = useState<Block2DRailTab | null>('colors');
  const [rail3d, setRail3d] = useState<Block3DRailTab | null>('voxels');

  // Block 2D lifted state
  const [grid, setGrid] = useState<(string | null)[]>(() => [...PIXEL_PRESETS.sword]);
  const [tool2d, setTool2d] = useState<'paint' | 'erase'>('paint');
  const [color2d, setColor2d] = useState('#06b6d4');
  const [showGrid, setShowGrid] = useState(true);
  const capture2dRef = useRef<(() => void) | null>(null);

  // Block 3D Minecraft lifted state
  const [voxelTool, setVoxelTool] = useState<VoxelTool>('place');
  const [activeMat, setActiveMat] = useState<VoxelMaterialKey>('brick');
  const minecraftRef = useRef<MinecraftViewportHandle | null>(null);

  // Block 3D Pro PBR lifted state
  const [proObjects, setProObjects] = useState<ProObjectData[]>(() =>
    STARTER_PRO_OBJECTS.map((o) => ({
      ...o,
      position: [...o.position],
      scale: [...o.scale],
    }))
  );
  const [proSelectedId, setProSelectedId] = useState<string | null>(
    STARTER_PRO_OBJECTS[1].id
  );
  const [wireframe, setWireframe] = useState(false);
  const proRef = useRef<Pro3DViewportHandle | null>(null);

  const [pendingVoxels, setPendingVoxels] = useState<VoxelData[] | null>(null);
  const [pendingProObjects, setPendingProObjects] = useState<ProObjectData[] | null>(null);

  const selectedProObj = proObjects.find((o) => o.id === proSelectedId) ?? null;

  useEffect(() => {
    if (!remixedDesign) return;
    if (remixedDesign.category === 'block2d' && remixedDesign.payload.pixelGrid) {
      setSubTab('2d');
      setGrid([...remixedDesign.payload.pixelGrid]);
      clearRemixedDesign();
    } else if (remixedDesign.category === 'block3d' && remixedDesign.payload.block3d) {
      setSubTab('3d');
      const b3d = remixedDesign.payload.block3d;
      if (b3d.mode) setLayout3d(b3d.mode);
      if (b3d.voxels) setPendingVoxels(b3d.voxels);
      if (b3d.proObjects) setPendingProObjects(b3d.proObjects);
      clearRemixedDesign();
    }
  }, [remixedDesign, clearRemixedDesign]);

  const addProPrimitive = (type: ProPrimitiveType) => {
    const id = `pro-${type}-${Date.now()}`;
    const palette = ['#06b6d4', '#6366f1', '#f59e0b', '#10b981', '#e2e8f0'];
    const color = palette[proObjects.length % palette.length];
    const next: ProObjectData = {
      id,
      name: `${PRIMITIVE_LABELS[type]} ${proObjects.length + 1}`,
      type,
      position: [Number(((proObjects.length % 3) - 1) * 1.4), 0.9, 0],
      scale: [1, 1, 1],
      rotationY: 0,
      color,
      metalness: 0.45,
      roughness: 0.28,
    };
    setProObjects((prev) => [...prev, next]);
    setProSelectedId(id);
    if (layout3d === 'minecraft') setLayout3d('split');
    addToast(`${PRIMITIVE_LABELS[type]} ajouté à la scène Pro 3D.`, 'info');
  };

  const updateSelectedPro = (patch: Partial<ProObjectData>) => {
    if (!proSelectedId) return;
    setProObjects((prev) =>
      prev.map((o) => (o.id === proSelectedId ? { ...o, ...patch } : o))
    );
  };

  const duplicateSelectedPro = () => {
    if (!selectedProObj) return;
    const copy: ProObjectData = {
      ...selectedProObj,
      id: `pro-${Date.now()}`,
      name: `${selectedProObj.name} (copie)`,
      position: [
        selectedProObj.position[0] + 0.8,
        selectedProObj.position[1],
        selectedProObj.position[2] + 0.4,
      ],
      scale: [...selectedProObj.scale],
    };
    setProObjects((prev) => [...prev, copy]);
    setProSelectedId(copy.id);
    addToast('Objet 3D dupliqué.', 'info');
  };

  const deleteSelectedPro = () => {
    if (!proSelectedId) return;
    setProObjects((prev) => {
      const remaining = prev.filter((o) => o.id !== proSelectedId);
      setProSelectedId(remaining[0]?.id ?? null);
      return remaining;
    });
  };

  const handleLoadVoxelPreset = (name: string, voxels: VoxelData[]) => {
    if (layout3d === 'pro') setLayout3d('split');
    if (minecraftRef.current) {
      minecraftRef.current.loadVoxels(name, voxels);
    } else {
      setPendingVoxels(voxels);
    }
  };

  const toolbarLeft = (
    <>
      <div className="glass-subtle inline-flex items-center gap-1 rounded-xl p-1">
        <button
          type="button"
          onClick={() => setSubTab('2d')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === '2d'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0f172a]'
          }`}
        >
          <Grid2X2 className="h-3.5 w-3.5" />
          Block 2D
        </button>
        <button
          type="button"
          onClick={() => setSubTab('3d')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === '3d'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0f172a]'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          Block 3D
        </button>
      </div>

      {subTab === '3d' && (
        <div className="glass-subtle inline-flex flex-wrap items-center gap-1 rounded-xl p-1">
          {[
            { id: 'split' as const, label: 'Double vue', icon: Columns2 },
            { id: 'minecraft' as const, label: 'Minecraft', icon: Box },
            { id: 'pro' as const, label: 'Pro 3D', icon: Shapes },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = layout3d === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLayout3d(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'liquid-glass-pill text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:text-[#0f172a]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </>
  );

  const toolbarRight =
    subTab === '2d' ? (
      <>
        <button
          type="button"
          onClick={() => setShowGrid((s) => !s)}
          className={`glass-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
            showGrid ? 'text-indigo-700 font-semibold' : 'text-slate-600'
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          Grille
        </button>
        <button
          type="button"
          onClick={() => capture2dRef.current?.()}
          className="glow-rainbow-blue-sm inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          → Canvas
        </button>
      </>
    ) : (
      <>
        <button
          type="button"
          onClick={() => setWireframe((w) => !w)}
          className={`glass-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
            wireframe ? 'text-indigo-700 font-semibold' : 'text-slate-700'
          }`}
        >
          <Grid className="h-3.5 w-3.5" />
          Fil de fer
        </button>
        <button
          type="button"
          onClick={() => proRef.current?.resetCamera()}
          className="glass-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white/70 cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </>
    );

  const drawer2d = (
    <>
      {rail2d === 'templates' && (
        <div className="space-y-2.5">
          {[
            { name: 'Cœur', data: PIXEL_PRESETS.heart },
            { name: 'Épée diamant', data: PIXEL_PRESETS.sword },
          ].map((tpl) => (
            <button
              key={tpl.name}
              type="button"
              onClick={() => {
                setGrid([...tpl.data]);
                addToast(`Modèle « ${tpl.name} » chargé.`, 'info');
              }}
              className="w-full rounded-xl border border-white/70 bg-white/45 px-3.5 py-3 text-left text-xs font-semibold text-[#0f172a] hover:border-indigo-400 hover:bg-white/75 cursor-pointer transition-colors"
            >
              {tpl.name}
              <span className="mt-0.5 block text-[11px] font-normal text-slate-500">
                Pixel art 16 × 16
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setGrid([...PIXEL_PRESETS.empty]);
              addToast('Grille vidée.', 'info');
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/75 px-3 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Vider la grille
          </button>
        </div>
      )}

      {rail2d === 'tools' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTool2d('paint')}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-5 text-xs font-semibold transition-colors cursor-pointer ${
                tool2d === 'paint'
                  ? 'border-cyan-400 bg-cyan-50/75 text-cyan-800'
                  : 'border-white/70 bg-white/45 text-slate-700 hover:bg-white/75'
              }`}
            >
              <Paintbrush className="h-5 w-5" />
              Peindre
            </button>
            <button
              type="button"
              onClick={() => setTool2d('erase')}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-5 text-xs font-semibold transition-colors cursor-pointer ${
                tool2d === 'erase'
                  ? 'border-rose-300 bg-rose-50/75 text-rose-700'
                  : 'border-white/70 bg-white/45 text-slate-700 hover:bg-white/75'
              }`}
            >
              <Eraser className="h-5 w-5" />
              Gomme
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowGrid((s) => !s)}
            className="flex w-full items-center justify-between rounded-xl border border-white/70 bg-white/45 px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-white/75 cursor-pointer"
          >
            <span>Afficher la grille</span>
            <span className="font-semibold text-indigo-700">
              {showGrid ? 'Oui' : 'Non'}
            </span>
          </button>
        </div>
      )}

      {rail2d === 'colors' && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-2">
            {PIXEL_PALETTE.map((swatch) => (
              <button
                key={swatch}
                type="button"
                title={swatch}
                onClick={() => {
                  setColor2d(swatch);
                  setTool2d('paint');
                }}
                className={`h-10 rounded-xl border transition-transform hover:scale-105 cursor-pointer ${
                  color2d === swatch && tool2d === 'paint'
                    ? 'border-white ring-2 ring-indigo-500'
                    : 'border-white/70'
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
          </div>
          <label className="flex items-center justify-between rounded-xl border border-white/70 bg-white/45 px-3.5 py-2.5 text-xs font-medium text-slate-700">
            <span>Couleur libre</span>
            <input
              type="color"
              value={color2d}
              onChange={(e) => {
                setColor2d(e.target.value);
                setTool2d('paint');
              }}
              className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
            />
          </label>
        </div>
      )}
    </>
  );

  const drawer3d = (
    <>
      {rail3d === 'templates' && (
        <div className="space-y-2.5">
          {[
            { label: 'Maison voxel', desc: 'Structure bois & brique', fn: () => handleLoadVoxelPreset('Maison', buildHouseVoxels()) },
            { label: 'Arbre', desc: 'Tronc & feuillage', fn: () => handleLoadVoxelPreset('Arbre', buildTreeVoxels()) },
            { label: 'Tour médiévale', desc: 'Pierre & créneaux', fn: () => handleLoadVoxelPreset('Tour', buildTowerVoxels()) },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={preset.fn}
              className="w-full rounded-xl border border-white/70 bg-white/45 px-3.5 py-3 text-left transition-all hover:border-indigo-400 hover:bg-white/75 cursor-pointer"
            >
              <p className="text-xs font-semibold text-[#0f172a]">{preset.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{preset.desc}</p>
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleLoadVoxelPreset('Vide', [])}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/75 px-3 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Vider les voxels
          </button>
        </div>
      )}

      {rail3d === 'voxels' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: 'place' as VoxelTool, label: 'Poser', icon: Box },
              { id: 'break' as VoxelTool, label: 'Casser', icon: Hammer },
              { id: 'paint' as VoxelTool, label: 'Peindre', icon: Paintbrush },
            ].map((t) => {
              const Icon = t.icon;
              const active = voxelTool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setVoxelTool(t.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? t.id === 'break'
                        ? 'border-rose-300 bg-rose-50/80 text-rose-700'
                        : 'border-cyan-400 bg-cyan-50/80 text-cyan-800'
                      : 'border-white/70 bg-white/45 text-slate-700 hover:bg-white/75'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {VOXEL_MATERIAL_LIST.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setActiveMat(m.key);
                  if (voxelTool === 'break') setVoxelTool('place');
                }}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  activeMat === m.key
                    ? 'border-indigo-400 bg-indigo-50/80 text-indigo-900 font-semibold'
                    : 'border-white/70 bg-white/45 text-slate-700 hover:bg-white/75'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-md border border-slate-300 shrink-0"
                  style={{ backgroundColor: m.swatch }}
                />
                <span className="truncate">{m.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {rail3d === 'primitives' && (
        <div className="grid grid-cols-2 gap-2.5">
          {(['box', 'sphere', 'cylinder', 'torus'] as ProPrimitiveType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => addProPrimitive(type)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/45 py-5 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:bg-white/80 hover:text-indigo-700 transition-colors cursor-pointer"
            >
              <Box className="h-6 w-6 text-indigo-600" />
              {PRIMITIVE_LABELS[type]}
            </button>
          ))}
        </div>
      )}

      {rail3d === 'scene' && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-600">
              Hiérarchie Pro 3D · <span className="tabular-nums">{proObjects.length}</span>
            </p>
            <div className="max-h-40 space-y-1 overflow-y-auto pr-0.5">
              {proObjects.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setProSelectedId(o.id)}
                  className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    proSelectedId === o.id
                      ? 'border-indigo-400 bg-indigo-50/80 text-indigo-900 font-semibold'
                      : 'border-white/70 bg-white/45 text-slate-700 hover:bg-white/75'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-slate-300 shrink-0"
                    style={{ backgroundColor: o.color }}
                  />
                  <span className="truncate">{o.name}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedProObj ? (
            <div className="space-y-3 border-t border-white/60 pt-3 text-[11px]">
              <div className="grid grid-cols-3 gap-1.5">
                {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                  <label key={axis} className="block text-slate-600">
                    Pos {axis}
                    <input
                      type="number"
                      step={0.1}
                      value={Number(selectedProObj.position[idx].toFixed(2))}
                      onChange={(e) => {
                        const next = [...selectedProObj.position] as [number, number, number];
                        next[idx] = Number(e.target.value);
                        updateSelectedPro({ position: next });
                      }}
                      className="glass-input mt-0.5 w-full rounded px-1.5 py-1 font-mono tabular-nums text-[#0f172a] focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              <label className="block text-slate-600">
                Échelle ({selectedProObj.scale[0].toFixed(1)})
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.1}
                  value={selectedProObj.scale[0]}
                  onChange={(e) => {
                    const s = Number(e.target.value);
                    updateSelectedPro({ scale: [s, s, s] });
                  }}
                  className="mt-1 w-full"
                />
              </label>

              <label className="block text-slate-600">
                Rotation Y ({selectedProObj.rotationY}°)
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedProObj.rotationY}
                  onChange={(e) => updateSelectedPro({ rotationY: Number(e.target.value) })}
                  className="mt-1 w-full"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-white/70 bg-white/45 px-2.5 py-1.5 text-slate-700">
                <span>Couleur</span>
                <input
                  type="color"
                  value={selectedProObj.color}
                  onChange={(e) => updateSelectedPro({ color: e.target.value })}
                  className="h-5 w-8 cursor-pointer rounded border-0 bg-transparent"
                />
              </label>

              <label className="block text-slate-600">
                Métal ({selectedProObj.metalness.toFixed(2)})
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selectedProObj.metalness}
                  onChange={(e) => updateSelectedPro({ metalness: Number(e.target.value) })}
                  className="mt-0.5 w-full"
                />
              </label>

              <label className="block text-slate-600">
                Rugosité ({selectedProObj.roughness.toFixed(2)})
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={selectedProObj.roughness}
                  onChange={(e) => updateSelectedPro({ roughness: Number(e.target.value) })}
                  className="mt-0.5 w-full"
                />
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={duplicateSelectedPro}
                  className="glass-subtle inline-flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-slate-700 hover:bg-white/80 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Dupliquer
                </button>
                <button
                  type="button"
                  onClick={deleteSelectedPro}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50/80 py-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Supprimer
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Sélectionnez un objet pour ajuster ses propriétés.
            </p>
          )}
        </div>
      )}
    </>
  );

  if (subTab === '2d') {
    return (
      <StudioEditorShell
        railItems={RAIL_2D_ITEMS}
        activeRail={rail2d}
        onSelectRail={setRail2d}
        drawerContent={drawer2d}
        toolbarLeft={toolbarLeft}
        toolbarRight={toolbarRight}
      >
        <Block2DEditor
          grid={grid}
          onChangeGrid={setGrid}
          tool={tool2d}
          color={color2d}
          showGrid={showGrid}
          captureRef={capture2dRef}
        />
      </StudioEditorShell>
    );
  }

  return (
    <StudioEditorShell
      railItems={RAIL_3D_ITEMS}
      activeRail={rail3d}
      onSelectRail={setRail3d}
      drawerContent={drawer3d}
      toolbarLeft={toolbarLeft}
      toolbarRight={toolbarRight}
      stageClassName="flex flex-1 flex-col p-3 sm:p-5"
    >
      <div
        className={`grid flex-1 grid-cols-1 gap-4 ${
          layout3d === 'split' ? 'xl:grid-cols-2' : ''
        }`}
      >
        {(layout3d === 'split' || layout3d === 'minecraft') && (
          <MinecraftViewport
            initialVoxels={pendingVoxels}
            onVoxelsConsumed={() => setPendingVoxels(null)}
            tool={voxelTool}
            onToolChange={setVoxelTool}
            activeMat={activeMat}
            onActiveMatChange={setActiveMat}
            viewportRef={minecraftRef}
            minimalChrome
          />
        )}
        {(layout3d === 'split' || layout3d === 'pro') && (
          <Pro3DViewport
            initialObjects={pendingProObjects}
            onObjectsConsumed={() => setPendingProObjects(null)}
            objects={proObjects}
            onObjectsChange={setProObjects}
            selectedId={proSelectedId}
            onSelectId={setProSelectedId}
            wireframe={wireframe}
            onWireframeChange={setWireframe}
            viewportRef={proRef}
            minimalChrome
          />
        )}
      </div>
    </StudioEditorShell>
  );
};
