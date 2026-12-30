import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Blocks,
  Code2,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  FilePlus2,
  FileText,
  FolderOpen,
  History,
  LayoutTemplate,
  MoveRight,
  Palette,
  Play,
  Plus,
  Puzzle,
  Repeat,
  Send,
  Settings,
  Shapes,
  Square,
  Trash2,
} from 'lucide-react';
import { EditorRailItem, StudioEditorShell } from '../components/editor/StudioEditorShell';
import { SCRATCH_PRESETS } from '../data/presets';
import { ScratchBlock, ScratchBlockType } from '../types/studio';
import { useStudio } from '../context/StudioContext';
import { drawStar } from '../utils/previewGenerator';
import {
  GitHubRepoEditor,
  GitHubRepoEditorHandle,
  RepoFileLang,
} from '../components/scratch/GitHubRepoEditor';

const BLOCK_META: Record<
  ScratchBlockType,
  { label: string; category: string; bg: string; border: string; group: BlockGroup }
> = {
  clear: {
    label: 'Effacer',
    category: 'Scène',
    bg: 'bg-slate-600',
    border: 'border-slate-500',
    group: 'style',
  },
  move: {
    label: 'Avancer de',
    category: 'Mouvement',
    bg: 'bg-blue-600',
    border: 'border-blue-500',
    group: 'motion',
  },
  turn: {
    label: 'Tourner de',
    category: 'Mouvement',
    bg: 'bg-blue-600',
    border: 'border-blue-500',
    group: 'motion',
  },
  color: {
    label: 'Couleur',
    category: 'Couleur',
    bg: 'bg-purple-600',
    border: 'border-purple-500',
    group: 'style',
  },
  circle: {
    label: 'Cercle rayon',
    category: 'Formes',
    bg: 'bg-cyan-600',
    border: 'border-cyan-500',
    group: 'shapes',
  },
  rect: {
    label: 'Rectangle',
    category: 'Formes',
    bg: 'bg-cyan-600',
    border: 'border-cyan-500',
    group: 'shapes',
  },
  star: {
    label: 'Étoile rayon',
    category: 'Formes',
    bg: 'bg-cyan-600',
    border: 'border-cyan-500',
    group: 'shapes',
  },
  text: {
    label: 'Texte',
    category: 'Texte',
    bg: 'bg-indigo-600',
    border: 'border-indigo-500',
    group: 'style',
  },
  repeat: {
    label: 'Répéter',
    category: 'Boucle',
    bg: 'bg-amber-600',
    border: 'border-amber-500',
    group: 'loops',
  },
  end_repeat: {
    label: 'Fin Répéter',
    category: 'Boucle',
    bg: 'bg-amber-700',
    border: 'border-amber-600',
    group: 'loops',
  },
};

type BlockGroup = 'shapes' | 'motion' | 'style' | 'loops';
type ScratchRailTab = 'templates' | 'shapes' | 'motion' | 'style' | 'loops' | 'all';
type RepoRailTab = 'files' | 'components' | 'templates' | 'views' | 'export';

const SCRATCH_RAIL_ITEMS: EditorRailItem<ScratchRailTab>[] = [
  { id: 'templates', label: 'Modèles', icon: LayoutTemplate },
  { id: 'shapes', label: 'Formes', icon: Shapes },
  { id: 'motion', label: 'Mouvement', icon: MoveRight },
  { id: 'style', label: 'Style', icon: Palette },
  { id: 'loops', label: 'Boucles', icon: Repeat },
  { id: 'all', label: 'Blocs', icon: Blocks },
];

const REPO_RAIL_ITEMS: EditorRailItem<RepoRailTab>[] = [
  { id: 'files', label: 'Fichiers', icon: FolderOpen },
  { id: 'components', label: 'Éléments', icon: Shapes },
  { id: 'templates', label: 'Modèles', icon: LayoutTemplate },
  { id: 'views', label: 'Vues', icon: Play },
  { id: 'export', label: 'Export', icon: Download },
];

const ORDERED_BLOCK_TYPES: ScratchBlockType[] = [
  'clear',
  'color',
  'circle',
  'rect',
  'star',
  'text',
  'move',
  'turn',
  'repeat',
  'end_repeat',
];

const REPO_ELEMENT_SNIPPETS: {
  id: string;
  label: string;
  desc: string;
  lang: 'html' | 'css' | 'js';
  code: string;
}[] = [
  {
    id: 'btn-action',
    label: 'Bouton cristallin',
    desc: 'Bouton interactif HTML',
    lang: 'html',
    code: '<button type="button" class="btn-glass">Cliquer ici</button>',
  },
  {
    id: 'card-section',
    label: 'Carte contenu',
    desc: 'Bloc titre + texte',
    lang: 'html',
    code: '<section class="info-card">\n    <h2>Nouvelle section</h2>\n    <p>Ajoutez votre contenu ici.</p>\n  </section>',
  },
  {
    id: 'badge-inline',
    label: 'Titre principal',
    desc: 'En-tête H2 centré',
    lang: 'html',
    code: '<h2>Titre de la section</h2>',
  },
  {
    id: 'css-glass',
    label: 'Style Liquid Glass',
    desc: 'Effet verre translucide',
    lang: 'css',
    code: `.info-card {\n  margin-top: 16px;\n  padding: 20px;\n  border-radius: 16px;\n  background: rgba(255, 255, 255, 0.72);\n  backdrop-filter: blur(14px);\n  border: 1px solid rgba(255, 255, 255, 0.9);\n}`,
  },
  {
    id: 'css-btn',
    label: 'Style bouton',
    desc: 'Dégradé bleu-indigo',
    lang: 'css',
    code: `.btn-glass {\n  margin-top: 14px;\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 10px;\n  color: #fff;\n  font-weight: 600;\n  background: linear-gradient(135deg, #4f46e5, #06b6d4);\n  cursor: pointer;\n}`,
  },
  {
    id: 'js-click',
    label: 'Événement clic JS',
    desc: 'Réagit au clic bouton',
    lang: 'js',
    code: `document.querySelectorAll('.btn-glass').forEach((btn) => {\n  btn.addEventListener('click', () => {\n    btn.textContent = 'Activé !';\n  });\n});`,
  },
];

const REPO_TEMPLATE_OPTIONS = [
  { id: 'carte-interactive', label: 'Carte interactive', desc: 'HTML + CSS + JS prisme' },
  { id: 'compteur-minimal', label: 'Compteur minimal', desc: 'Interactions rapides JS' },
  { id: 'palette-prisme', label: 'Générateur de palette', desc: 'Dégradés & copie hex' },
];

interface CompiledStep {
  block: ScratchBlock;
}

function compileBlocks(blocks: ScratchBlock[]): CompiledStep[] {
  const result: CompiledStep[] = [];

  const walk = (start: number, end: number): void => {
    let idx = start;
    while (idx < end) {
      const b = blocks[idx];
      if (b.type === 'repeat') {
        const count = Math.max(1, Math.min(72, Math.round(b.numValue ?? 4)));
        let depth = 1;
        let j = idx + 1;
        while (j < end && depth > 0) {
          if (blocks[j].type === 'repeat') depth++;
          else if (blocks[j].type === 'end_repeat') depth--;
          j++;
        }
        const bodyEnd = depth === 0 ? j - 1 : j;
        for (let c = 0; c < count; c++) {
          walk(idx + 1, bodyEnd);
          if (result.length > 1500) return;
        }
        idx = j;
      } else if (b.type === 'end_repeat') {
        idx++;
      } else {
        result.push({ block: b });
        idx++;
      }
      if (result.length > 1500) return;
    }
  };

  walk(0, blocks.length);
  return result;
}

function computeIndentLevels(blocks: ScratchBlock[]): number[] {
  let depth = 0;
  return blocks.map((b) => {
    if (b.type === 'end_repeat') {
      depth = Math.max(0, depth - 1);
      return depth;
    }
    const level = depth;
    if (b.type === 'repeat') depth++;
    return level;
  });
}

function FileLangIcon({ lang }: { lang: RepoFileLang }) {
  if (lang === 'json') return <FileJson className="h-4 w-4 text-amber-600 shrink-0" />;
  if (lang === 'md') return <FileText className="h-4 w-4 text-slate-600 shrink-0" />;
  if (lang === 'css') return <FileCode2 className="h-4 w-4 text-indigo-600 shrink-0" />;
  if (lang === 'js') return <FileCode2 className="h-4 w-4 text-amber-500 shrink-0" />;
  return <FileCode2 className="h-4 w-4 text-cyan-600 shrink-0" />;
}

export const ScratchPage: React.FC = () => {
  const { remixedDesign, clearRemixedDesign, sendImageToCanvas, addToast } = useStudio();
  const [subTab, setSubTab] = useState<'blocks' | 'html'>('blocks');
  const [scratchRail, setScratchRail] = useState<ScratchRailTab | null>('shapes');
  const [repoRail, setRepoRail] = useState<RepoRailTab | null>('components');

  // Scratch blocks state
  const [blocks, setBlocks] = useState<ScratchBlock[]>(() =>
    SCRATCH_PRESETS[0].blocks.map((b) => ({ ...b }))
  );
  const [speed, setSpeed] = useState(25);
  const [isRunning, setIsRunning] = useState(false);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // GitHub Repo Editor state synced from child ref
  const repoRef = useRef<GitHubRepoEditorHandle | null>(null);
  const [repoMeta, setRepoMeta] = useState<{
    files: { id: string; name: string; language: RepoFileLang }[];
    activeTab: 'code' | 'preview' | 'commits' | 'settings';
    selectedFileId: string | null;
    repoName: string;
  }>({ files: [], activeTab: 'code', selectedFileId: null, repoName: '' });

  const [importedHtml, setImportedHtml] = useState<{
    title: string;
    code: string;
    token: number;
  } | null>(null);

  const stopExecution = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsRunning(false);
    setActiveBlockId(null);
  }, []);

  const executeStepOnContext = (
    ctx: CanvasRenderingContext2D,
    state: { x: number; y: number; angle: number; color: string },
    block: ScratchBlock
  ) => {
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    switch (block.type) {
      case 'clear':
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(0, 0, w, h);
        state.x = w / 2;
        state.y = h / 2;
        state.angle = 0;
        break;
      case 'move': {
        const dist = block.numValue ?? 40;
        const rad = (state.angle * Math.PI) / 180;
        state.x += Math.cos(rad) * dist;
        state.y += Math.sin(rad) * dist;
        break;
      }
      case 'turn':
        state.angle += block.numValue ?? 30;
        break;
      case 'color':
        state.color = block.colorValue || '#06b6d4';
        break;
      case 'circle': {
        const r = Math.max(2, block.numValue ?? 32);
        ctx.save();
        ctx.strokeStyle = state.color;
        ctx.fillStyle = state.color;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(state.x, state.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.14;
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'rect': {
        const rw = Math.max(4, block.numValue ?? 100);
        const rh = Math.max(4, block.numValue2 ?? 48);
        ctx.save();
        ctx.translate(state.x, state.y);
        ctx.rotate((state.angle * Math.PI) / 180);
        ctx.fillStyle = state.color;
        ctx.beginPath();
        ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 8);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'star': {
        const r = Math.max(4, block.numValue ?? 20);
        ctx.save();
        ctx.translate(state.x, state.y);
        ctx.rotate((state.angle * Math.PI) / 180);
        ctx.fillStyle = state.color;
        drawStar(ctx, 0, 0, 5, r, r * 0.45);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'text': {
        const txt = block.textValue || 'StudioCrea';
        const size = Math.max(10, Math.min(72, block.numValue ?? 18));
        ctx.save();
        ctx.fillStyle = state.color;
        ctx.font = `700 ${size}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, state.x, state.y);
        ctx.restore();
        break;
      }
      default:
        break;
    }
  };

  const renderInstant = useCallback((sourceBlocks: ScratchBlock[]) => {
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      angle: 0,
      color: '#06b6d4',
    };
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const steps = compileBlocks(sourceBlocks);
    for (const s of steps) {
      executeStepOnContext(ctx, state, s.block);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'blocks') {
      renderInstant(blocks);
    }
  }, [subTab, blocks, renderInstant]);

  useEffect(() => {
    if (!remixedDesign) return;
    if (remixedDesign.category === 'scratch' && remixedDesign.payload.scratchBlocks) {
      setSubTab('blocks');
      const nextBlocks = remixedDesign.payload.scratchBlocks.map((b, idx) => ({
        ...b,
        id: `${b.id}-${idx}-${Date.now()}`,
      }));
      setBlocks(nextBlocks);
      window.setTimeout(() => renderInstant(nextBlocks), 40);
      clearRemixedDesign();
    } else if (remixedDesign.category === 'html' && remixedDesign.payload.htmlCode) {
      setSubTab('html');
      setImportedHtml({
        title: remixedDesign.title,
        code: remixedDesign.payload.htmlCode,
        token: Date.now(),
      });
      clearRemixedDesign();
    }
  }, [remixedDesign, clearRemixedDesign, renderInstant]);

  useEffect(() => {
    return () => stopExecution();
  }, [stopExecution]);

  const runAnimated = () => {
    stopExecution();
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const steps = compileBlocks(blocks);
    if (steps.length === 0) return;

    const state = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      angle: 0,
      color: '#06b6d4',
    };
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    setIsRunning(true);
    let idx = 0;

    const tick = () => {
      if (idx >= steps.length) {
        setIsRunning(false);
        setActiveBlockId(null);
        timerRef.current = null;
        return;
      }
      const step = steps[idx];
      setActiveBlockId(step.block.id);
      executeStepOnContext(ctx, state, step.block);
      idx++;
      const delay = Math.max(4, Math.round(220 - speed * 2));
      timerRef.current = window.setTimeout(tick, delay);
    };

    tick();
  };

  const addBlock = (type: ScratchBlockType) => {
    const base: ScratchBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
    };
    if (type === 'repeat') base.numValue = 6;
    if (type === 'move') base.numValue = 50;
    if (type === 'turn') base.numValue = 60;
    if (type === 'color') base.colorValue = '#06b6d4';
    if (type === 'circle') base.numValue = 36;
    if (type === 'rect') {
      base.numValue = 120;
      base.numValue2 = 44;
    }
    if (type === 'star') base.numValue = 22;
    if (type === 'text') {
      base.textValue = 'StudioCrea';
      base.numValue = 20;
    }
    setBlocks((prev) => [...prev, base]);
  };

  const updateBlock = (id: string, patch: Partial<ScratchBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const deleteBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const loadPreset = (presetId: string) => {
    stopExecution();
    const preset = SCRATCH_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const cloned = preset.blocks.map((b, i) => ({ ...b, id: `${b.id}-${i}-${Date.now()}` }));
    setBlocks(cloned);
    addToast(`Script « ${preset.name} » chargé.`, 'info');
  };

  const handleSendToCanvas = () => {
    const canvas = scratchCanvasRef.current;
    if (!canvas) return;
    sendImageToCanvas(canvas.toDataURL('image/png'), 'Création Scratch', 'Scratch');
  };

  const handleImportConsumed = useCallback(() => {
    setImportedHtml(null);
  }, []);

  const handleRepoMetaChange = useCallback(
    (meta: {
      files: { id: string; name: string; language: RepoFileLang }[];
      activeTab: 'code' | 'preview' | 'commits' | 'settings';
      selectedFileId: string | null;
      repoName: string;
    }) => {
      setRepoMeta(meta);
    },
    []
  );

  const indents = computeIndentLevels(blocks);

  const toolbarLeft = (
    <>
      <div className="glass-subtle inline-flex items-center gap-1 rounded-xl p-1">
        <button
          type="button"
          onClick={() => setSubTab('blocks')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'blocks'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0f172a]'
          }`}
        >
          <Puzzle className="h-3.5 w-3.5" />
          Blocs Scratch
        </button>
        <button
          type="button"
          onClick={() => setSubTab('html')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            subTab === 'html'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-[#0f172a]'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Dépôt Web
        </button>
      </div>

      {subTab === 'blocks' ? (
        <label className="glass-subtle hidden sm:inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700">
          <span>Vitesse</span>
          <input
            type="range"
            min={5}
            max={105}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="w-20"
          />
        </label>
      ) : (
        repoMeta.repoName && (
          <span className="text-xs font-medium text-slate-600 truncate max-w-[200px]">
            {repoMeta.repoName} · {repoMeta.files.length} fichier{repoMeta.files.length > 1 ? 's' : ''}
          </span>
        )
      )}
    </>
  );

  const toolbarRight =
    subTab === 'blocks' ? (
      <>
        {isRunning ? (
          <button
            type="button"
            onClick={stopExecution}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Square className="h-3.5 w-3.5" />
            Arrêter
          </button>
        ) : (
          <button
            type="button"
            onClick={runAnimated}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Exécuter
          </button>
        )}
        <button
          type="button"
          onClick={handleSendToCanvas}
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
          onClick={() => repoRef.current?.runPreview(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Aperçu
        </button>
        <button
          type="button"
          onClick={() => repoRef.current?.downloadZip()}
          className="glow-rainbow-blue-sm inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileArchive className="h-3.5 w-3.5" />
          ZIP
        </button>
      </>
    );

  const scratchDrawerContent = (
    <>
      {scratchRail === 'templates' && (
        <div className="space-y-2.5">
          {SCRATCH_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadPreset(preset.id)}
              className="w-full rounded-xl border border-white/80 bg-white/60 p-3 text-left transition-all hover:border-indigo-400 hover:bg-white/85 cursor-pointer"
            >
              <p className="text-xs font-semibold text-[#0f172a]">{preset.name}</p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {preset.blocks.length} blocs prêts à exécuter
              </p>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              stopExecution();
              setBlocks([]);
              addToast('Script vidé.', 'info');
            }}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/80 px-3 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Vider le script
          </button>
        </div>
      )}

      {scratchRail && scratchRail !== 'templates' && (
        <div className="space-y-2">
          {ORDERED_BLOCK_TYPES.filter((type) =>
            scratchRail === 'all' ? true : BLOCK_META[type].group === scratchRail
          ).map((type) => {
            const meta = BLOCK_META[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => addBlock(type)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold text-white transition-transform hover:translate-x-0.5 cursor-pointer shadow-xs ${meta.bg} ${meta.border}`}
              >
                <span>{meta.label}</span>
                <span className="inline-flex items-center gap-1 text-[10px] opacity-90">
                  {meta.category}
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );

  const repoDrawerContent = (
    <>
      {repoRail === 'files' && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => repoRef.current?.startNewFile()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer transition-colors"
          >
            <FilePlus2 className="h-4 w-4" />
            Nouveau fichier
          </button>
          <div className="space-y-1.5 pt-1">
            {repoMeta.files.map((file) => {
              const active = repoMeta.selectedFileId === file.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => repoRef.current?.openFileById(file.id, true)}
                  className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-indigo-400 bg-indigo-50/85 text-indigo-900 font-semibold'
                      : 'border-white/80 bg-white/60 text-slate-700 hover:bg-white/85'
                  }`}
                >
                  <FileLangIcon lang={file.language} />
                  <span className="truncate font-mono">{file.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {repoRail === 'components' && (
        <div className="space-y-2">
          {REPO_ELEMENT_SNIPPETS.map((snippet) => (
            <button
              key={snippet.id}
              type="button"
              onClick={() =>
                repoRef.current?.insertSnippet(snippet.lang, snippet.code, snippet.label)
              }
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/80 bg-white/60 px-3.5 py-2.5 text-left transition-all hover:border-indigo-400 hover:bg-white/90 cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0f172a] truncate">{snippet.label}</p>
                <p className="text-[11px] text-slate-500 truncate">{snippet.desc}</p>
              </div>
              <span className="font-mono text-[10px] font-semibold text-indigo-600 shrink-0">
                {snippet.lang.toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      )}

      {repoRail === 'templates' && (
        <div className="space-y-2.5">
          {REPO_TEMPLATE_OPTIONS.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => repoRef.current?.loadTemplate(tpl.id)}
              className="w-full rounded-xl border border-white/80 bg-white/60 p-3 text-left transition-all hover:border-indigo-400 hover:bg-white/90 cursor-pointer"
            >
              <p className="text-xs font-semibold text-[#0f172a]">{tpl.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{tpl.desc}</p>
            </button>
          ))}
        </div>
      )}

      {repoRail === 'views' && (
        <div className="space-y-2">
          {[
            { id: 'code' as const, label: 'Code source', icon: Code2 },
            { id: 'preview' as const, label: 'Aperçu en direct', icon: Play },
            { id: 'commits' as const, label: 'Historique Commits', icon: History },
            { id: 'settings' as const, label: 'Paramètres dépôt', icon: Settings },
          ].map((v) => {
            const Icon = v.icon;
            const active = repoMeta.activeTab === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => repoRef.current?.setTab(v.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-400 bg-indigo-50/85 text-indigo-900 font-semibold'
                    : 'border-white/80 bg-white/60 text-slate-700 hover:bg-white/90'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {v.label}
              </button>
            );
          })}
        </div>
      )}

      {repoRail === 'export' && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => repoRef.current?.downloadZip()}
            className="flex w-full items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-3 text-left text-xs font-semibold text-indigo-900 hover:bg-indigo-100/80 cursor-pointer transition-colors"
          >
            <div>
              <p>Archive ZIP séparée</p>
              <p className="mt-0.5 text-[11px] font-normal text-indigo-700">
                HTML, CSS et JS distincts
              </p>
            </div>
            <FileArchive className="h-4 w-4 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => repoRef.current?.downloadHtml()}
            className="flex w-full items-center justify-between rounded-xl border border-white/80 bg-white/65 px-3.5 py-3 text-left text-xs font-semibold text-slate-800 hover:bg-white/90 cursor-pointer transition-colors"
          >
            <div>
              <p>Fichier unique .html</p>
              <p className="mt-0.5 text-[11px] font-normal text-slate-500">
                Tout compilé dans une page
              </p>
            </div>
            <Download className="h-4 w-4 shrink-0" />
          </button>
        </div>
      )}
    </>
  );

  if (subTab === 'blocks') {
    return (
      <StudioEditorShell
        railItems={SCRATCH_RAIL_ITEMS}
        activeRail={scratchRail}
        onSelectRail={setScratchRail}
        drawerContent={scratchDrawerContent}
        toolbarLeft={toolbarLeft}
        toolbarRight={toolbarRight}
        stageClassName="flex flex-1 flex-col p-4 sm:p-6"
      >
        <div className="mx-auto grid w-full max-w-[1280px] flex-1 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_440px]">
          {/* Script actif */}
          <div className="glass-surface flex flex-col overflow-hidden rounded-2xl">
            <div className="glass-header flex items-center justify-between gap-2 border-b px-4 py-3">
              <h2 className="text-xs font-semibold text-[#0f172a]">
                Script actif · <span className="tabular-nums text-slate-600">{blocks.length} bloc{blocks.length > 1 ? 's' : ''}</span>
              </h2>
              <button
                type="button"
                onClick={() => renderInstant(blocks)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer"
              >
                Rendu instantané
              </button>
            </div>

            <div className="max-h-[580px] flex-1 space-y-2 overflow-y-auto bg-white/45 p-4">
              {blocks.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-600">
                  Ajoutez des blocs depuis la barre d’éléments à gauche pour composer votre script.
                </p>
              ) : (
                blocks.map((block, idx) => {
                  const meta = BLOCK_META[block.type];
                  const isActive = activeBlockId === block.id;
                  return (
                    <div
                      key={block.id}
                      style={{ marginLeft: `${indents[idx] * 20}px` }}
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs text-white transition-all shadow-xs ${meta.bg} ${
                        isActive ? 'ring-2 ring-cyan-400 border-white' : meta.border
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{meta.label}</span>

                        {block.type === 'color' && (
                          <input
                            type="color"
                            value={block.colorValue || '#06b6d4'}
                            onChange={(e) => updateBlock(block.id, { colorValue: e.target.value })}
                            className="h-6 w-8 cursor-pointer rounded border border-white/40 bg-transparent"
                          />
                        )}

                        {(block.type === 'repeat' ||
                          block.type === 'move' ||
                          block.type === 'turn' ||
                          block.type === 'circle' ||
                          block.type === 'star') && (
                          <input
                            type="number"
                            value={block.numValue ?? 0}
                            onChange={(e) =>
                              updateBlock(block.id, { numValue: Number(e.target.value) })
                            }
                            className="w-16 rounded bg-black/25 px-2 py-0.5 font-mono tabular-nums text-white border border-white/30 focus:outline-none"
                          />
                        )}

                        {block.type === 'rect' && (
                          <>
                            <input
                              type="number"
                              value={block.numValue ?? 100}
                              onChange={(e) =>
                                updateBlock(block.id, { numValue: Number(e.target.value) })
                              }
                              aria-label="Largeur rectangle"
                              className="w-14 rounded bg-black/25 px-2 py-0.5 font-mono tabular-nums text-white border border-white/30"
                            />
                            <span className="opacity-80">×</span>
                            <input
                              type="number"
                              value={block.numValue2 ?? 48}
                              onChange={(e) =>
                                updateBlock(block.id, { numValue2: Number(e.target.value) })
                              }
                              aria-label="Hauteur rectangle"
                              className="w-14 rounded bg-black/25 px-2 py-0.5 font-mono tabular-nums text-white border border-white/30"
                            />
                          </>
                        )}

                        {block.type === 'text' && (
                          <>
                            <input
                              type="text"
                              value={block.textValue ?? ''}
                              onChange={(e) =>
                                updateBlock(block.id, { textValue: e.target.value })
                              }
                              className="w-32 rounded bg-black/25 px-2 py-0.5 text-white border border-white/30"
                            />
                            <input
                              type="number"
                              value={block.numValue ?? 18}
                              aria-label="Taille texte"
                              onChange={(e) =>
                                updateBlock(block.id, { numValue: Number(e.target.value) })
                              }
                              className="w-14 rounded bg-black/25 px-2 py-0.5 font-mono tabular-nums text-white border border-white/30"
                            />
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveBlock(idx, -1)}
                          title="Monter"
                          className="rounded p-1 hover:bg-black/20 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveBlock(idx, 1)}
                          title="Descendre"
                          className="rounded p-1 hover:bg-black/20 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlock(block.id)}
                          title="Supprimer"
                          className="rounded p-1 hover:bg-rose-500/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Rendu en direct */}
          <div className="glass-surface flex flex-col overflow-hidden rounded-2xl">
            <div className="glass-header flex items-center justify-between border-b px-4 py-3">
              <h2 className="text-xs font-semibold text-[#0f172a]">Rendu en direct</h2>
              <span className="text-[11px] text-slate-500 tabular-nums">420 × 380 px</span>
            </div>
            <div className="flex flex-1 flex-col items-center justify-center p-5">
              <canvas
                ref={scratchCanvasRef}
                width={420}
                height={380}
                className="glow-rainbow-blue-lg h-auto w-full rounded-xl ring-1 ring-white/80"
              />
              <p className="mt-4 text-xs text-slate-600">
                Cliquez sur Exécuter pour animer chaque étape
              </p>
            </div>
          </div>
        </div>
      </StudioEditorShell>
    );
  }

  return (
    <StudioEditorShell
      railItems={REPO_RAIL_ITEMS}
      activeRail={repoRail}
      onSelectRail={setRepoRail}
      drawerContent={repoDrawerContent}
      toolbarLeft={toolbarLeft}
      toolbarRight={toolbarRight}
      stageClassName="flex flex-1 flex-col p-3 sm:p-5"
    >
      <div className="w-full min-w-0 flex-1">
        <GitHubRepoEditor
          ref={repoRef}
          importedHtml={importedHtml}
          onImportConsumed={handleImportConsumed}
          onRepoMetaChange={handleRepoMetaChange}
        />
      </div>
    </StudioEditorShell>
  );
};
