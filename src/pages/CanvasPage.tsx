import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Copy,
  Download,
  Layers,
  LayoutTemplate,
  Minus,
  PaintBucket,
  Plus,
  RotateCw,
  Shapes,
  Smile,
  Square,
  Star,
  Tag,
  Trash2,
  Type,
} from 'lucide-react';
import { EditorRailItem, StudioEditorShell } from '../components/editor/StudioEditorShell';
import {
  BACKGROUND_PRESETS,
  CANVAS_TEMPLATES,
  EMOJI_STICKERS,
} from '../data/presets';
import { useStudio } from '../context/StudioContext';
import { CanvasElement, CanvasElementType } from '../types/studio';
import { drawStar } from '../utils/previewGenerator';

const CANVAS_W = 800;
const CANVAS_H = 500;

type RailTab = 'templates' | 'elements' | 'text' | 'stickers' | 'background' | 'layers';

const RAIL_ITEMS: EditorRailItem<RailTab>[] = [
  { id: 'templates', label: 'Modèles', icon: LayoutTemplate },
  { id: 'elements', label: 'Éléments', icon: Shapes },
  { id: 'text', label: 'Texte', icon: Type },
  { id: 'stickers', label: 'Stickers', icon: Smile },
  { id: 'background', label: 'Fond', icon: PaintBucket },
  { id: 'layers', label: 'Calques', icon: Layers },
];

export const CanvasPage: React.FC = () => {
  const {
    remixedDesign,
    clearRemixedDesign,
    pendingCanvasImport,
    clearPendingCanvasImport,
    addToast,
  } = useStudio();

  const [background, setBackground] = useState<string>(CANVAS_TEMPLATES[0].background);
  const [elements, setElements] = useState<CanvasElement[]>(() =>
    CANVAS_TEMPLATES[0].elements.map((el) => ({ ...el }))
  );
  const [selectedId, setSelectedId] = useState<string | null>(
    CANVAS_TEMPLATES[0].elements[3]?.id ?? null
  );
  const [activeRail, setActiveRail] = useState<RailTab | null>('templates');
  const [imageCacheVersion, setImageCacheVersion] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragStateRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const selectedElement = elements.find((el) => el.id === selectedId) ?? null;

  useEffect(() => {
    if (remixedDesign?.category === 'canvas' && remixedDesign.payload.canvas) {
      const { background: bg, elements: els } = remixedDesign.payload.canvas;
      setBackground(bg);
      const cloned = els.map((e) => ({ ...e, id: `${e.id}-${Date.now()}` }));
      setElements(cloned);
      setSelectedId(cloned[cloned.length - 1]?.id ?? null);
      clearRemixedDesign();
    }
  }, [remixedDesign, clearRemixedDesign]);

  useEffect(() => {
    if (!pendingCanvasImport) return;
    const { dataUrl, label } = pendingCanvasImport;
    const img = new Image();
    img.onload = () => {
      const maxW = 360;
      const maxH = 300;
      const ratio = Math.min(maxW / (img.width || 1), maxH / (img.height || 1), 1.5);
      const w = Math.max(80, Math.round((img.width || 240) * ratio));
      const h = Math.max(80, Math.round((img.height || 240) * ratio));
      const newId = `img-${Date.now()}`;
      imageCacheRef.current.set(dataUrl, img);
      setElements((prev) => [
        ...prev,
        {
          id: newId,
          type: 'image',
          label: label || 'Image importée',
          x: Math.round((CANVAS_W - w) / 2),
          y: Math.round((CANVAS_H - h) / 2),
          width: w,
          height: h,
          color: '#ffffff',
          rotation: 0,
          opacity: 1,
          imageSrc: dataUrl,
        },
      ]);
      setSelectedId(newId);
      setImageCacheVersion((v) => v + 1);
    };
    img.onerror = () => {
      addToast("Impossible de charger l'image importée.", 'error');
    };
    img.src = dataUrl;
    clearPendingCanvasImport();
  }, [pendingCanvasImport, clearPendingCanvasImport, addToast]);

  useEffect(() => {
    elements.forEach((el) => {
      if (el.type === 'image' && el.imageSrc && !imageCacheRef.current.has(el.imageSrc)) {
        const img = new Image();
        img.onload = () => {
          imageCacheRef.current.set(el.imageSrc!, img);
          setImageCacheVersion((v) => v + 1);
        };
        img.src = el.imageSrc;
      }
    });
  }, [elements]);

  const drawScene = useCallback(
    (includeSelection: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      if (background.startsWith('linear-gradient')) {
        const colors = background.match(/#[0-9a-fA-F]{3,8}/g) || ['#0f172a', '#1e1b4b'];
        const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
        colors.forEach((c, idx) => {
          grad.addColorStop(colors.length === 1 ? 0 : idx / (colors.length - 1), c);
        });
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = background;
      }
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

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
          const outer = Math.min(el.width, el.height) / 2;
          drawStar(ctx, 0, 0, 5, outer, outer * 0.46);
          ctx.fill();
        } else if (el.type === 'badge') {
          ctx.fillStyle = el.color;
          ctx.beginPath();
          ctx.roundRect(
            -el.width / 2,
            -el.height / 2,
            el.width,
            el.height,
            Math.min(el.height / 2, 18)
          );
          ctx.fill();
          ctx.fillStyle = el.textColor || '#ffffff';
          ctx.font = `700 ${el.fontSize || 14}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text || 'BADGE', 0, 1, el.width - 16);
        } else if (el.type === 'title' || el.type === 'text') {
          ctx.fillStyle = el.color;
          const size = el.fontSize || (el.type === 'title' ? 48 : 18);
          ctx.font = `${el.type === 'title' ? '700' : '400'} ${size}px Inter, sans-serif`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          const lines = (el.text || '').split('\n');
          const lineHeight = size * 1.18;
          lines.forEach((line, i) => {
            ctx.fillText(line, -el.width / 2, -el.height / 2 + i * lineHeight, el.width);
          });
        } else if (el.type === 'emoji') {
          ctx.font = `${el.fontSize || Math.min(el.width, el.height) * 0.8}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(el.text || '🚀', 0, 4);
        } else if (el.type === 'image' && el.imageSrc) {
          const cached = imageCacheRef.current.get(el.imageSrc);
          if (cached && cached.complete) {
            ctx.drawImage(cached, -el.width / 2, -el.height / 2, el.width, el.height);
          }
        }

        if (includeSelection && el.id === selectedId) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#6366f1';
          ctx.lineWidth = 2;
          ctx.strokeRect(-el.width / 2 - 3, -el.height / 2 - 3, el.width + 6, el.height + 6);
          const corners = [
            [-el.width / 2 - 3, -el.height / 2 - 3],
            [el.width / 2 + 3, -el.height / 2 - 3],
            [-el.width / 2 - 3, el.height / 2 + 3],
            [el.width / 2 + 3, el.height / 2 + 3],
          ];
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#4f46e5';
          ctx.lineWidth = 2;
          corners.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
        ctx.restore();
      }
    },
    [background, elements, selectedId, imageCacheVersion]
  );

  useEffect(() => {
    drawScene(true);
  }, [drawScene]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const hitTestElement = (x: number, y: number, el: CanvasElement) => {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const rad = (-el.rotation * Math.PI) / 180;
    const dx = x - cx;
    const dy = y - cy;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    return (
      lx >= -el.width / 2 - 8 &&
      lx <= el.width / 2 + 8 &&
      ly >= -el.height / 2 - 8 &&
      ly <= el.height / 2 + 8
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      if (hitTestElement(x, y, el)) {
        setSelectedId(el.id);
        dragStateRef.current = {
          id: el.id,
          startX: x,
          startY: y,
          origX: el.x,
          origY: el.y,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }
    setSelectedId(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    const nx = Math.round(drag.origX + (x - drag.startX));
    const ny = Math.round(drag.origY + (y - drag.startY));
    setElements((prev) =>
      prev.map((el) => (el.id === drag.id ? { ...el, x: nx, y: ny } : el))
    );
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const addElement = (type: CanvasElementType, emoji?: string) => {
    const id = `${type}-${Date.now()}`;
    const presets: Record<Exclude<CanvasElementType, 'image'>, CanvasElement> = {
      title: {
        id,
        type: 'title',
        label: 'Titre',
        x: 160,
        y: 150,
        width: 420,
        height: 76,
        color: '#f8fafc',
        text: 'Votre titre ici',
        fontSize: 48,
        rotation: 0,
        opacity: 1,
      },
      text: {
        id,
        type: 'text',
        label: 'Texte',
        x: 180,
        y: 250,
        width: 360,
        height: 44,
        color: '#cbd5e1',
        text: 'Ajoutez un sous-titre ou un message.',
        fontSize: 20,
        rotation: 0,
        opacity: 1,
      },
      rect: {
        id,
        type: 'rect',
        label: 'Rectangle',
        x: 290,
        y: 180,
        width: 220,
        height: 130,
        color: '#4f46e5',
        borderRadius: 14,
        rotation: 0,
        opacity: 0.95,
      },
      circle: {
        id,
        type: 'circle',
        label: 'Cercle',
        x: 325,
        y: 175,
        width: 150,
        height: 150,
        color: '#0891b2',
        rotation: 0,
        opacity: 0.95,
      },
      star: {
        id,
        type: 'star',
        label: 'Étoile',
        x: 335,
        y: 185,
        width: 130,
        height: 130,
        color: '#f59e0b',
        rotation: 0,
        opacity: 1,
      },
      badge: {
        id,
        type: 'badge',
        label: 'Badge',
        x: 315,
        y: 100,
        width: 170,
        height: 42,
        color: '#4f46e5',
        textColor: '#ffffff',
        text: 'NOUVEAU',
        fontSize: 14,
        rotation: 0,
        opacity: 1,
      },
      emoji: {
        id,
        type: 'emoji',
        label: `Sticker ${emoji || '🚀'}`,
        x: 345,
        y: 195,
        width: 110,
        height: 110,
        color: '#ffffff',
        text: emoji || '🚀',
        fontSize: 84,
        rotation: 0,
        opacity: 1,
      },
    };
    if (type === 'image') return;
    setElements((prev) => [...prev, presets[type]]);
    setSelectedId(id);
  };

  const updateSelected = (patch: Partial<CanvasElement>) => {
    if (!selectedId) return;
    setElements((prev) =>
      prev.map((el) => (el.id === selectedId ? { ...el, ...patch } : el))
    );
  };

  const duplicateSelected = () => {
    if (!selectedElement) return;
    const copy: CanvasElement = {
      ...selectedElement,
      id: `${selectedElement.type}-${Date.now()}`,
      label: `${selectedElement.label} (copie)`,
      x: selectedElement.x + 24,
      y: selectedElement.y + 24,
    };
    setElements((prev) => [...prev, copy]);
    setSelectedId(copy.id);
    addToast('Élément dupliqué.', 'info');
  };

  const deleteElement = (id: string) => {
    setElements((prev) => prev.filter((el) => el.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const moveLayer = (id: string, dir: 'up' | 'down') => {
    setElements((prev) => {
      const idx = prev.findIndex((el) => el.id === id);
      if (idx === -1) return prev;
      const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  };

  const applyTemplate = (templateId: string) => {
    const tpl = CANVAS_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setBackground(tpl.background);
    const cloned = tpl.elements.map((el) => ({ ...el, id: `${el.id}-${Date.now()}` }));
    setElements(cloned);
    setSelectedId(cloned[0]?.id ?? null);
    addToast(`Modèle « ${tpl.name} » appliqué.`, 'info');
  };

  const handleExportPng = () => {
    drawScene(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const link = document.createElement('a');
      link.download = `blokstudio-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      addToast('Image PNG téléchargée !');
    }
    drawScene(true);
  };

  const hasText =
    selectedElement &&
    (selectedElement.type === 'title' ||
      selectedElement.type === 'text' ||
      selectedElement.type === 'badge' ||
      selectedElement.type === 'emoji');

  const toggleRail = (tab: RailTab) => {
    setActiveRail((prev) => (prev === tab ? null : tab));
  };

  const drawerContent = (
    <>
      {activeRail === 'templates' && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          {CANVAS_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="group overflow-hidden rounded-xl border border-white/80 bg-white/60 text-left transition-all hover:border-indigo-400 hover:bg-white/85 hover:shadow-sm cursor-pointer"
            >
              <div
                className="h-20 w-full border-b border-white/70"
                style={{ background: tpl.background }}
              />
              <div className="p-2.5">
                <p className="text-xs font-semibold text-[#0f172a]">{tpl.name}</p>
                <p className="text-[11px] text-slate-500">{tpl.description}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {activeRail === 'elements' && (
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { type: 'rect' as CanvasElementType, label: 'Rectangle', icon: Square },
            { type: 'circle' as CanvasElementType, label: 'Cercle', icon: Circle },
            { type: 'star' as CanvasElementType, label: 'Étoile', icon: Star },
            { type: 'badge' as CanvasElementType, label: 'Badge', icon: Tag },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.type}
                type="button"
                onClick={() => addElement(btn.type)}
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/80 bg-white/60 py-5 text-xs font-medium text-slate-700 hover:border-indigo-400 hover:bg-white/85 hover:text-indigo-700 transition-colors cursor-pointer"
              >
                <Icon className="h-6 w-6 text-indigo-600" />
                {btn.label}
              </button>
            );
          })}
        </div>
      )}

      {activeRail === 'text' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => addElement('title')}
            className="flex w-full items-center justify-between rounded-xl border border-white/80 bg-white/60 px-4 py-4 text-left hover:border-indigo-400 hover:bg-white/85 cursor-pointer transition-colors"
          >
            <span className="text-xl font-bold text-[#0f172a]">Ajouter un titre</span>
            <Plus className="h-4 w-4 text-slate-500" />
          </button>
          <button
            type="button"
            onClick={() => addElement('text')}
            className="flex w-full items-center justify-between rounded-xl border border-white/80 bg-white/60 px-4 py-3 text-left hover:border-indigo-400 hover:bg-white/85 cursor-pointer transition-colors"
          >
            <span className="text-sm text-slate-700">Ajouter un texte</span>
            <Plus className="h-4 w-4 text-slate-500" />
          </button>
          <button
            type="button"
            onClick={() => addElement('badge')}
            className="flex w-full items-center justify-between rounded-xl border border-white/80 bg-white/60 px-4 py-3 text-left hover:border-indigo-400 hover:bg-white/85 cursor-pointer transition-colors"
          >
            <span className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-bold text-white">
              BADGE
            </span>
            <Plus className="h-4 w-4 text-slate-500" />
          </button>
        </div>
      )}

      {activeRail === 'stickers' && (
        <div className="grid grid-cols-4 gap-2">
          {EMOJI_STICKERS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => addElement('emoji', emoji)}
              className="flex h-14 items-center justify-center rounded-xl border border-white/80 bg-white/60 text-2xl hover:border-indigo-400 hover:bg-white/90 transition-colors cursor-pointer"
              title={`Ajouter ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {activeRail === 'background' && (
        <div className="space-y-4">
          <label className="flex items-center justify-between rounded-xl border border-white/80 bg-white/60 px-3.5 py-2.5 text-xs font-medium text-slate-700">
            <span>Couleur personnalisée</span>
            <input
              type="color"
              value={background.startsWith('#') ? background : '#0f172a'}
              onChange={(e) => setBackground(e.target.value)}
              className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
            />
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            {BACKGROUND_PRESETS.map((bg) => (
              <button
                key={bg.name}
                type="button"
                onClick={() => setBackground(bg.value)}
                className={`group overflow-hidden rounded-xl border transition-all cursor-pointer ${
                  background === bg.value
                    ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                    : 'border-white/80 hover:border-slate-300'
                }`}
              >
                <div className="h-14 w-full" style={{ background: bg.value }} />
                <div className="bg-white/75 px-2 py-1.5 text-left text-[11px] text-slate-700 border-t border-white/70">
                  {bg.name}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {activeRail === 'layers' && (
        <div className="space-y-2">
          {elements.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Aucun calque pour le moment.
            </p>
          ) : (
            [...elements].reverse().map((el) => {
              const active = el.id === selectedId;
              return (
                <div
                  key={el.id}
                  onClick={() => setSelectedId(el.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors ${
                    active
                      ? 'border-indigo-400 bg-indigo-50/80 text-indigo-900'
                      : 'border-white/80 bg-white/60 text-slate-700 hover:bg-white/85'
                  }`}
                >
                  <span className="truncate font-medium">
                    {el.type === 'title' || el.type === 'text' || el.type === 'badge'
                      ? el.text?.replace(/\n/g, ' ') || el.label
                      : el.label}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayer(el.id, 'up');
                      }}
                      title="Monter"
                      className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayer(el.id, 'down');
                      }}
                      title="Descendre"
                      className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteElement(el.id);
                      }}
                      title="Supprimer"
                      className="rounded p-1 text-slate-500 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </>
  );

  const toolbarLeft = !selectedElement ? (
    <span className="text-xs text-slate-600">
      Cliquez sur un élément pour le modifier, ou ajoutez-en un depuis la barre de gauche.
    </span>
  ) : (
    <>
      {hasText && (
        <input
          type="text"
          value={(selectedElement.text || '').replace(/\n/g, ' ')}
          onChange={(e) => updateSelected({ text: e.target.value })}
          aria-label="Texte sélectionné"
          placeholder="Texte..."
          className="glass-input w-40 rounded-lg px-2.5 py-1.5 text-xs text-[#0f172a] focus:outline-none sm:w-48"
        />
      )}

      {selectedElement.type !== 'image' && selectedElement.type !== 'emoji' && (
        <label
          title="Couleur"
          className="glass-subtle flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-700 cursor-pointer"
        >
          <input
            type="color"
            value={selectedElement.color}
            onChange={(e) => updateSelected({ color: e.target.value })}
            className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
          />
        </label>
      )}

      {selectedElement.type === 'badge' && (
        <label
          title="Couleur du texte"
          className="glass-subtle flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-700 cursor-pointer"
        >
          <span>Aa</span>
          <input
            type="color"
            value={selectedElement.textColor || '#ffffff'}
            onChange={(e) => updateSelected({ textColor: e.target.value })}
            className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
          />
        </label>
      )}

      {hasText && (
        <div className="glass-subtle inline-flex items-center rounded-lg">
          <button
            type="button"
            onClick={() =>
              updateSelected({ fontSize: Math.max(10, (selectedElement.fontSize || 20) - 4) })
            }
            aria-label="Réduire la taille"
            className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[34px] text-center font-mono text-xs tabular-nums text-[#0f172a]">
            {selectedElement.fontSize || 20}
          </span>
          <button
            type="button"
            onClick={() =>
              updateSelected({ fontSize: Math.min(140, (selectedElement.fontSize || 20) + 4) })
            }
            aria-label="Agrandir la taille"
            className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <label
        title="Opacité"
        className="glass-subtle hidden sm:inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-700"
      >
        <span>Opacité</span>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={selectedElement.opacity}
          onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
          className="w-16"
        />
      </label>

      <button
        type="button"
        onClick={() =>
          updateSelected({ rotation: (selectedElement.rotation + 15) % 360 })
        }
        title="Pivoter (+15°)"
        className="glass-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-white/80 cursor-pointer"
      >
        <RotateCw className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={() => moveLayer(selectedElement.id, 'up')}
        title="Mettre devant"
        className="glass-subtle rounded-lg p-1.5 text-slate-700 hover:bg-white/80 cursor-pointer"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => moveLayer(selectedElement.id, 'down')}
        title="Mettre derrière"
        className="glass-subtle rounded-lg p-1.5 text-slate-700 hover:bg-white/80 cursor-pointer"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={duplicateSelected}
        title="Dupliquer"
        className="glass-subtle rounded-lg p-1.5 text-slate-700 hover:bg-white/80 cursor-pointer"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => deleteElement(selectedElement.id)}
        title="Supprimer"
        className="rounded-lg border border-rose-200/80 bg-rose-50/85 p-1.5 text-rose-600 hover:bg-rose-100 cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </>
  );

  const toolbarRight = (
    <button
      type="button"
      onClick={handleExportPng}
      className="glow-rainbow-blue-sm inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
    >
      <Download className="h-3.5 w-3.5" />
      Exporter PNG
    </button>
  );

  return (
    <StudioEditorShell
      railItems={RAIL_ITEMS}
      activeRail={activeRail}
      onSelectRail={(id) => {
        if (id === activeRail) toggleRail(id as RailTab);
        else setActiveRail(id);
      }}
      drawerContent={drawerContent}
      toolbarLeft={toolbarLeft}
      toolbarRight={toolbarRight}
    >
      <div className="glow-rainbow-blue-lg w-full max-w-[800px] overflow-hidden rounded-xl ring-1 ring-white/80">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block h-auto w-full touch-none cursor-grab active:cursor-grabbing"
        />
      </div>
      <p className="mt-4 text-xs text-slate-600 tabular-nums">
        800 × 500 px · Glissez librement vos éléments sur la toile
      </p>
    </StudioEditorShell>
  );
};
