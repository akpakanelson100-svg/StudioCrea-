import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  DesignCategory,
  GalleryDesign,
  PageId,
  PendingCanvasImport,
  ToastMessage,
  VoxelData,
  VoxelMaterialKey,
} from '../types/studio';
import { INITIAL_DESIGNS, STARTER_PRO_OBJECTS } from '../data/presets';
import { createCategoryFallbackPreview } from '../utils/previewGenerator';
import {
  McpClientPreset,
  buildChannelMcpUrl,
  buildDefaultMcpUrl,
  extractMcpChannel,
  generateMcpChannelId,
  generateMcpToken,
} from '../utils/mcpTools';

const STORAGE_KEY_DESIGNS = 'blokstudio_designs_v1';
const STORAGE_KEY_PURCHASED = 'blokstudio_purchased_v1';
const STORAGE_KEY_MCP_CONFIG = 'studiocrea_mcp_config_v1';

const VALID_PAGES: readonly PageId[] = ['home', 'canvas', 'scratch', 'block'];
const VALID_CATEGORIES: readonly DesignCategory[] = [
  'canvas',
  'scratch',
  'html',
  'block2d',
  'block3d',
];
const VALID_VOXELS: readonly VoxelMaterialKey[] = [
  'grass',
  'dirt',
  'stone',
  'wood',
  'brick',
  'leaves',
  'glass',
  'gold',
  'diamond',
];

export interface McpConfig {
  serverName: string;
  customUrl: string;
  activeClientPreset: McpClientPreset;
  liveSyncEnabled: boolean;
}

const DEFAULT_MCP_CONFIG: McpConfig = {
  serverName: 'studiocrea-mcp',
  customUrl: buildDefaultMcpUrl(),
  activeClientPreset: 'chatgpt',
  liveSyncEnabled: false,
};

const PAGE_HASH_MAP: Record<PageId, string> = {
  home: '#accueil',
  canvas: '#canvas',
  scratch: '#scratch',
  block: '#block',
};

function parseHashToPage(): PageId {
  const hash = window.location.hash.toLowerCase();
  if (hash.startsWith('#canvas')) return 'canvas';
  if (hash.startsWith('#scratch')) return 'scratch';
  if (hash.startsWith('#block')) return 'block';
  return 'home';
}

function safeHex(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

interface StudioContextValue {
  activePage: PageId;
  navigate: (page: PageId) => void;
  designs: GalleryDesign[];
  purchasedIds: string[];
  addDesign: (design: Omit<GalleryDesign, 'id' | 'remixCount' | 'createdAt'>) => void;
  purchaseDesign: (designId: string) => void;
  remixDesign: (design: GalleryDesign) => void;
  remixedDesign: GalleryDesign | null;
  clearRemixedDesign: () => void;
  pendingCanvasImport: PendingCanvasImport | null;
  sendImageToCanvas: (dataUrl: string, label: string, source: string) => void;
  clearPendingCanvasImport: () => void;
  isPublishModalOpen: boolean;
  openPublishModal: () => void;
  closePublishModal: () => void;
  isMcpModalOpen: boolean;
  openMcpModal: () => void;
  closeMcpModal: () => void;
  mcpConfig: McpConfig;
  updateMcpConfig: (patch: Partial<McpConfig>) => void;
  mcpToken: string;
  setMcpToken: (token: string) => void;
  regenerateMcpCredentials: () => { url: string; token: string };
  executeMcpAction: (
    tool: string,
    rawArgs: Record<string, unknown>
  ) => { ok: boolean; message: string };
  toasts: ToastMessage[];
  addToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageId>(() => parseHashToPage());
  const [designs, setDesigns] = useState<GalleryDesign[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DESIGNS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fall back to starter designs
    }
    return INITIAL_DESIGNS;
  });
  const [purchasedIds, setPurchasedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PURCHASED);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [mcpConfig, setMcpConfig] = useState<McpConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_MCP_CONFIG);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            serverName:
              typeof parsed.serverName === 'string' && parsed.serverName.trim()
                ? parsed.serverName
                : DEFAULT_MCP_CONFIG.serverName,
            customUrl:
              typeof parsed.customUrl === 'string' && parsed.customUrl.trim()
                ? parsed.customUrl
                : buildDefaultMcpUrl(),
            activeClientPreset: ['chatgpt', 'claude', 'cursor', 'custom'].includes(
              parsed.activeClientPreset
            )
              ? parsed.activeClientPreset
              : 'chatgpt',
            liveSyncEnabled: Boolean(parsed.liveSyncEnabled),
          };
        }
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_MCP_CONFIG;
  });
  // Keep bearer token strictly in memory (never written to localStorage/sessionStorage)
  const [mcpToken, setMcpToken] = useState('');
  const [remixedDesign, setRemixedDesign] = useState<GalleryDesign | null>(null);
  const [pendingCanvasImport, setPendingCanvasImport] = useState<PendingCanvasImport | null>(null);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isMcpModalOpen, setIsMcpModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastEventIdRef = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DESIGNS, JSON.stringify(designs));
    } catch {
      // Storage quota exceeded - ignore gracefully
    }
  }, [designs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PURCHASED, JSON.stringify(purchasedIds));
    } catch {
      // Ignore storage error
    }
  }, [purchasedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MCP_CONFIG, JSON.stringify(mcpConfig));
    } catch {
      // Ignore storage error
    }
  }, [mcpConfig]);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parseHashToPage());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const navigate = useCallback((page: PageId) => {
    setActivePage(page);
    const targetHash = PAGE_HASH_MAP[page];
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const addDesign = useCallback(
    (input: Omit<GalleryDesign, 'id' | 'remixCount' | 'createdAt'>) => {
      const created: GalleryDesign = {
        ...input,
        id: `design-${Date.now()}`,
        remixCount: 0,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setDesigns((prev) => [created, ...prev]);
      addToast(`« ${created.title} » publié dans la galerie.`);
    },
    [addToast]
  );

  const purchaseDesign = useCallback(
    (designId: string) => {
      setPurchasedIds((prev) => (prev.includes(designId) ? prev : [...prev, designId]));
      const found = designs.find((d) => d.id === designId);
      addToast(
        found
          ? `« ${found.title} » débloqué ! Vous pouvez maintenant le remixer.`
          : 'Création débloquée avec succès.',
        'success'
      );
    },
    [designs, addToast]
  );

  const remixDesign = useCallback(
    (design: GalleryDesign) => {
      setDesigns((prev) =>
        prev.map((d) => (d.id === design.id ? { ...d, remixCount: d.remixCount + 1 } : d))
      );
      setRemixedDesign(design);

      let target: PageId = 'canvas';
      if (design.category === 'scratch' || design.category === 'html') target = 'scratch';
      else if (design.category === 'block2d' || design.category === 'block3d') target = 'block';
      navigate(target);
      addToast(`Remix chargé : « ${design.title} »`, 'info');
    },
    [navigate, addToast]
  );

  const clearRemixedDesign = useCallback(() => {
    setRemixedDesign(null);
  }, []);

  const sendImageToCanvas = useCallback(
    (dataUrl: string, label: string, source: string) => {
      setPendingCanvasImport({
        dataUrl,
        label,
        source,
        timestamp: Date.now(),
      });
      navigate('canvas');
      addToast(`Image importée dans Canvas depuis ${source}.`, 'success');
    },
    [navigate, addToast]
  );

  const clearPendingCanvasImport = useCallback(() => {
    setPendingCanvasImport(null);
  }, []);

  const updateMcpConfig = useCallback((patch: Partial<McpConfig>) => {
    setMcpConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const regenerateMcpCredentials = useCallback(() => {
    const channelId = generateMcpChannelId();
    const url = buildChannelMcpUrl(channelId);
    const token = generateMcpToken();
    lastEventIdRef.current = 0;
    setMcpConfig((prev) => ({ ...prev, customUrl: url }));
    setMcpToken(token);
    return { url, token };
  }, []);

  const executeMcpAction = useCallback(
    (tool: string, rawArgs: Record<string, unknown>): { ok: boolean; message: string } => {
      if (tool === 'navigate_page') {
        const page = String(rawArgs.page ?? '') as PageId;
        if (!VALID_PAGES.includes(page)) {
          return { ok: false, message: 'Page cible invalide (home, canvas, scratch, block).' };
        }
        navigate(page);
        return { ok: true, message: `Navigation vers ${page}.` };
      }

      if (tool === 'list_designs') {
        const category = String(rawArgs.category ?? 'all');
        const filtered =
          category === 'all' ? designs : designs.filter((d) => d.category === category);
        return {
          ok: true,
          message: `${filtered.length} création(s) disponible(s) dans la galerie.`,
        };
      }

      if (tool === 'create_design') {
        const title = String(rawArgs.title ?? '').trim().slice(0, 100);
        const category = String(rawArgs.category ?? '') as DesignCategory;
        if (!title || !VALID_CATEGORIES.includes(category)) {
          return { ok: false, message: 'Titre et catégorie valide requis pour create_design.' };
        }
        addDesign({
          title,
          author: String(rawArgs.author ?? 'Assistant IA').trim().slice(0, 60) || 'Assistant IA',
          category,
          description:
            String(rawArgs.description ?? '').trim().slice(0, 400) ||
            'Création ajoutée via le connecteur MCP personnalisé.',
          isPaid: false,
          price: 0,
          preview: createCategoryFallbackPreview(title, category),
          payload: {},
        });
        return { ok: true, message: `Création « ${title} » ajoutée à la galerie.` };
      }

      if (tool === 'open_html_project') {
        const title = String(rawArgs.title ?? '').trim().slice(0, 100);
        const htmlCode = typeof rawArgs.htmlCode === 'string' ? rawArgs.htmlCode.slice(0, 80000) : '';
        if (!title || !htmlCode.trim()) {
          return { ok: false, message: 'title et htmlCode sont requis pour open_html_project.' };
        }
        const created: GalleryDesign = {
          id: `mcp-html-${Date.now()}`,
          title,
          author: 'IA MCP',
          category: 'html',
          description:
            String(rawArgs.description ?? '').trim().slice(0, 400) ||
            'Projet web transmis via MCP.',
          isPaid: false,
          price: 0,
          remixCount: 0,
          preview: createCategoryFallbackPreview(title, 'html'),
          createdAt: new Date().toISOString().slice(0, 10),
          payload: { htmlCode },
        };
        setDesigns((prev) => [created, ...prev]);
        setRemixedDesign(created);
        navigate('scratch');
        return { ok: true, message: `Projet web « ${title} » ouvert dans l’éditeur.` };
      }

      if (tool === 'open_canvas_design') {
        const title = String(rawArgs.title ?? '').trim().slice(0, 100);
        if (!title) return { ok: false, message: 'Le champ title est requis.' };
        const subtitle = String(rawArgs.subtitle ?? '').trim().slice(0, 160);
        const background = safeHex(rawArgs.background, '#0f172a');
        const accentColor = safeHex(rawArgs.accentColor, '#4f46e5');
        const created: GalleryDesign = {
          id: `mcp-canvas-${Date.now()}`,
          title,
          author: 'IA MCP',
          category: 'canvas',
          description: subtitle || 'Affiche créée via MCP personnalisé.',
          isPaid: false,
          price: 0,
          remixCount: 0,
          preview: createCategoryFallbackPreview(title, 'canvas'),
          createdAt: new Date().toISOString().slice(0, 10),
          payload: {
            canvas: {
              background,
              elements: [
                {
                  id: `el-bg-${Date.now()}`,
                  type: 'rect',
                  label: 'Carte accent',
                  x: 80,
                  y: 120,
                  width: 640,
                  height: 280,
                  color: accentColor,
                  rotation: 0,
                  opacity: 0.22,
                  borderRadius: 28,
                },
                {
                  id: `el-title-${Date.now()}`,
                  type: 'title',
                  label: 'Titre principal',
                  x: 110,
                  y: 190,
                  width: 580,
                  height: 76,
                  color: 'transparent',
                  textColor: '#ffffff',
                  text: title,
                  fontSize: 46,
                  rotation: 0,
                  opacity: 1,
                },
                ...(subtitle
                  ? [
                      {
                        id: `el-sub-${Date.now()}`,
                        type: 'text' as const,
                        label: 'Sous-titre',
                        x: 110,
                        y: 285,
                        width: 580,
                        height: 44,
                        color: 'transparent',
                        textColor: '#e2e8f0',
                        text: subtitle,
                        fontSize: 22,
                        rotation: 0,
                        opacity: 0.92,
                      },
                    ]
                  : []),
              ],
            },
          },
        };
        setDesigns((prev) => [created, ...prev]);
        setRemixedDesign(created);
        navigate('canvas');
        return { ok: true, message: `Canvas « ${title} » ouvert dans l’éditeur.` };
      }

      if (tool === 'open_voxel_build') {
        const title = String(rawArgs.title ?? '').trim().slice(0, 100);
        const rawVoxels = Array.isArray(rawArgs.voxels) ? rawArgs.voxels : [];
        const voxels: VoxelData[] = [];
        for (const item of rawVoxels.slice(0, 300)) {
          if (!item || typeof item !== 'object') continue;
          const v = item as Record<string, unknown>;
          const x = Number(v.x);
          const y = Number(v.y);
          const z = Number(v.z);
          const material = String(v.material ?? '') as VoxelMaterialKey;
          if (
            Number.isFinite(x) &&
            Number.isFinite(y) &&
            Number.isFinite(z) &&
            VALID_VOXELS.includes(material)
          ) {
            voxels.push({
              x: Math.max(-9, Math.min(9, Math.round(x))),
              y: Math.max(0, Math.min(18, Math.round(y))),
              z: Math.max(-9, Math.min(9, Math.round(z))),
              material,
            });
          }
        }
        if (!title || voxels.length === 0) {
          return { ok: false, message: 'title et au moins un bloc voxel valide sont requis.' };
        }
        const created: GalleryDesign = {
          id: `mcp-voxel-${Date.now()}`,
          title,
          author: 'IA MCP',
          category: 'block3d',
          description: `Structure Minecraft (${voxels.length} blocs) transmise via MCP.`,
          isPaid: false,
          price: 0,
          remixCount: 0,
          preview: createCategoryFallbackPreview(title, 'block3d'),
          createdAt: new Date().toISOString().slice(0, 10),
          payload: {
            block3d: {
              mode: 'minecraft',
              voxels,
              proObjects: STARTER_PRO_OBJECTS,
            },
          },
        };
        setDesigns((prev) => [created, ...prev]);
        setRemixedDesign(created);
        navigate('block');
        return { ok: true, message: `Structure 3D « ${title} » chargée (${voxels.length} blocs).` };
      }

      return { ok: false, message: `Outil MCP inconnu : ${tool}` };
    },
    [addDesign, designs, navigate]
  );

  // Poll built-in /api/mcp[/channel]/events queue when live sync is enabled
  useEffect(() => {
    if (!mcpConfig.liveSyncEnabled) return;
    let cancelled = false;
    const channelId = extractMcpChannel(mcpConfig.customUrl);
    const eventsPath = channelId ? `/api/mcp/${channelId}/events` : '/api/mcp/events';

    const poll = async () => {
      try {
        const headers: Record<string, string> = {};
        if (mcpToken.trim()) {
          headers.Authorization = `Bearer ${mcpToken.trim()}`;
        }
        const res = await fetch(`${eventsPath}?after=${lastEventIdRef.current}`, { headers });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          events?: Array<{ id: number; tool: string; arguments: Record<string, unknown> }>;
          latestId?: number;
        };
        if (Array.isArray(data.events) && data.events.length > 0) {
          for (const evt of data.events) {
            if (evt.id > lastEventIdRef.current) {
              lastEventIdRef.current = evt.id;
              const outcome = executeMcpAction(evt.tool, evt.arguments);
              addToast(outcome.message, outcome.ok ? 'info' : 'warning');
            }
          }
        } else if (typeof data.latestId === 'number' && data.latestId > lastEventIdRef.current) {
          lastEventIdRef.current = data.latestId;
        }
      } catch {
        // Silent retry on transient polling failure
      }
    };

    const timer = window.setInterval(poll, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [mcpConfig.liveSyncEnabled, mcpConfig.customUrl, mcpToken, executeMcpAction, addToast]);

  const openPublishModal = useCallback(() => setIsPublishModalOpen(true), []);
  const closePublishModal = useCallback(() => setIsPublishModalOpen(false), []);
  const openMcpModal = useCallback(() => setIsMcpModalOpen(true), []);
  const closeMcpModal = useCallback(() => setIsMcpModalOpen(false), []);

  return (
    <StudioContext.Provider
      value={{
        activePage,
        navigate,
        designs,
        purchasedIds,
        addDesign,
        purchaseDesign,
        remixDesign,
        remixedDesign,
        clearRemixedDesign,
        pendingCanvasImport,
        sendImageToCanvas,
        clearPendingCanvasImport,
        isPublishModalOpen,
        openPublishModal,
        closePublishModal,
        isMcpModalOpen,
        openMcpModal,
        closeMcpModal,
        mcpConfig,
        updateMcpConfig,
        mcpToken,
        setMcpToken,
        regenerateMcpCredentials,
        executeMcpAction,
        toasts,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio doit être utilisé dans StudioProvider');
  return ctx;
}
