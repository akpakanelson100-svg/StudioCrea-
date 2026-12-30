import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MCP_AUTH_TOKEN = (process.env.MCP_AUTH_TOKEN || '').trim();
const MAX_EVENTS = 40;

const ALLOWED_PAGES = ['home', 'canvas', 'scratch', 'block'] as const;
const ALLOWED_CATEGORIES = ['canvas', 'scratch', 'html', 'block2d', 'block3d'] as const;
const ALLOWED_VOXEL_MATERIALS = [
  'grass',
  'dirt',
  'stone',
  'wood',
  'brick',
  'leaves',
  'glass',
  'gold',
  'diamond',
] as const;

interface McpQueuedEvent {
  id: number;
  tool: string;
  arguments: Record<string, unknown>;
  createdAt: string;
}

const DEFAULT_CHANNEL = 'default';
const MAX_CHANNELS = 50;
const CHANNEL_ID_RE = /^[a-zA-Z0-9_-]{6,64}$/;

const channelQueues = new Map<string, McpQueuedEvent[]>();
let nextEventId = 1;

function resolveChannel(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_CHANNEL;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed === DEFAULT_CHANNEL) return DEFAULT_CHANNEL;
  return CHANNEL_ID_RE.test(trimmed) ? trimmed : null;
}

function getChannelQueue(channel: string): McpQueuedEvent[] {
  let queue = channelQueues.get(channel);
  if (!queue) {
    if (channelQueues.size >= MAX_CHANNELS) {
      const oldestKey = channelQueues.keys().next().value;
      if (oldestKey && oldestKey !== DEFAULT_CHANNEL) {
        channelQueues.delete(oldestKey);
      }
    }
    queue = [];
    channelQueues.set(channel, queue);
  }
  return queue;
}

function pushEvent(channel: string, tool: string, args: Record<string, unknown>): McpQueuedEvent {
  const queue = getChannelQueue(channel);
  const evt: McpQueuedEvent = {
    id: nextEventId++,
    tool,
    arguments: args,
    createdAt: new Date().toISOString(),
  };
  queue.push(evt);
  if (queue.length > MAX_EVENTS) {
    queue.splice(0, queue.length - MAX_EVENTS);
  }
  return evt;
}

const MCP_TOOLS = [
  {
    name: 'list_designs',
    description:
      'Demande au client StudioCrea d’afficher ou synchroniser la liste des créations disponibles dans la galerie.',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['all', ...ALLOWED_CATEGORIES],
          description: 'Filtre optionnel par catégorie.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'navigate_page',
    description:
      'Ouvre une page précise dans StudioCrea : home (Accueil), canvas (Canvas 2D), scratch (Scratch & Web), block (Block 2D/3D).',
    inputSchema: {
      type: 'object',
      properties: {
        page: {
          type: 'string',
          enum: [...ALLOWED_PAGES],
          description: 'Identifiant de la page cible.',
        },
      },
      required: ['page'],
      additionalProperties: false,
    },
  },
  {
    name: 'create_design',
    description: 'Publie une nouvelle création dans la galerie locale de StudioCrea.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Titre de la création.' },
        author: { type: 'string', description: 'Nom de l’auteur.' },
        category: {
          type: 'string',
          enum: [...ALLOWED_CATEGORIES],
          description: 'Catégorie de la création.',
        },
        description: { type: 'string', description: 'Brève description.' },
      },
      required: ['title', 'category'],
      additionalProperties: false,
    },
  },
  {
    name: 'open_html_project',
    description:
      'Crée un projet HTML/CSS/JS et l’ouvre immédiatement dans l’éditeur web façon dépôt GitHub de StudioCrea.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Nom du projet web.' },
        htmlCode: {
          type: 'string',
          description: 'Code HTML complet (peut inclure <style> et <script>).',
        },
        description: { type: 'string', description: 'Description du projet.' },
      },
      required: ['title', 'htmlCode'],
      additionalProperties: false,
    },
  },
  {
    name: 'open_canvas_design',
    description:
      'Crée une affiche ou visuel dans l’atelier Canvas 2D avec titre, sous-titre et couleur de fond.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Titre principal sur le canvas.' },
        subtitle: { type: 'string', description: 'Sous-titre optionnel.' },
        background: {
          type: 'string',
          description: 'Couleur de fond hexadécimale (ex. #0f172a).',
        },
        accentColor: {
          type: 'string',
          description: 'Couleur d’accent hexadécimale (ex. #4f46e5).',
        },
      },
      required: ['title'],
      additionalProperties: false,
    },
  },
  {
    name: 'open_voxel_build',
    description:
      'Construit et ouvre une structure Minecraft en blocs 3D dans l’atelier Block 2D/3D.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Nom de la construction 3D.' },
        voxels: {
          type: 'array',
          description: 'Liste de blocs {x, y, z, material} (max 300 blocs).',
          items: {
            type: 'object',
            properties: {
              x: { type: 'integer' },
              y: { type: 'integer' },
              z: { type: 'integer' },
              material: { type: 'string', enum: [...ALLOWED_VOXEL_MATERIALS] },
            },
            required: ['x', 'y', 'z', 'material'],
            additionalProperties: false,
          },
        },
      },
      required: ['title', 'voxels'],
      additionalProperties: false,
    },
  },
] as const;

function sanitizeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

function clampInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (rounded < min || rounded > max) return null;
  return rounded;
}

function validateToolCall(
  name: string,
  rawArgs: unknown
): { ok: true; args: Record<string, unknown> } | { ok: false; error: string } {
  const obj =
    rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)
      ? (rawArgs as Record<string, unknown>)
      : {};

  switch (name) {
    case 'list_designs': {
      const cat = typeof obj.category === 'string' ? obj.category : 'all';
      const valid = cat === 'all' || (ALLOWED_CATEGORIES as readonly string[]).includes(cat);
      if (!valid) return { ok: false, error: 'Catégorie invalide.' };
      return { ok: true, args: { category: cat } };
    }
    case 'navigate_page': {
      const page = typeof obj.page === 'string' ? obj.page : '';
      if (!(ALLOWED_PAGES as readonly string[]).includes(page)) {
        return { ok: false, error: 'Page invalide (home, canvas, scratch, block).' };
      }
      return { ok: true, args: { page } };
    }
    case 'create_design': {
      const title = sanitizeText(obj.title, 100);
      const category = typeof obj.category === 'string' ? obj.category : '';
      if (!title) return { ok: false, error: 'Le titre est requis.' };
      if (!(ALLOWED_CATEGORIES as readonly string[]).includes(category)) {
        return { ok: false, error: 'Catégorie invalide.' };
      }
      return {
        ok: true,
        args: {
          title,
          author: sanitizeText(obj.author, 60, 'Assistant IA'),
          category,
          description: sanitizeText(obj.description, 400),
        },
      };
    }
    case 'open_html_project': {
      const title = sanitizeText(obj.title, 100);
      const htmlCode = typeof obj.htmlCode === 'string' ? obj.htmlCode.slice(0, 80000) : '';
      if (!title || !htmlCode.trim()) {
        return { ok: false, error: 'title et htmlCode sont requis.' };
      }
      return {
        ok: true,
        args: {
          title,
          htmlCode,
          description: sanitizeText(obj.description, 400),
        },
      };
    }
    case 'open_canvas_design': {
      const title = sanitizeText(obj.title, 100);
      if (!title) return { ok: false, error: 'Le titre est requis.' };
      return {
        ok: true,
        args: {
          title,
          subtitle: sanitizeText(obj.subtitle, 160),
          background: sanitizeHexColor(obj.background, '#0f172a'),
          accentColor: sanitizeHexColor(obj.accentColor, '#4f46e5'),
        },
      };
    }
    case 'open_voxel_build': {
      const title = sanitizeText(obj.title, 100);
      if (!title) return { ok: false, error: 'Le titre est requis.' };
      if (!Array.isArray(obj.voxels) || obj.voxels.length === 0) {
        return { ok: false, error: 'voxels doit être un tableau non vide.' };
      }
      const cleanVoxels: Array<{ x: number; y: number; z: number; material: string }> = [];
      for (const raw of obj.voxels.slice(0, 300)) {
        if (!raw || typeof raw !== 'object') continue;
        const item = raw as Record<string, unknown>;
        const x = clampInt(item.x, -9, 9);
        const y = clampInt(item.y, 0, 18);
        const z = clampInt(item.z, -9, 9);
        const material = typeof item.material === 'string' ? item.material : '';
        if (
          x === null ||
          y === null ||
          z === null ||
          !(ALLOWED_VOXEL_MATERIALS as readonly string[]).includes(material)
        ) {
          continue;
        }
        cleanVoxels.push({ x, y, z, material });
      }
      if (cleanVoxels.length === 0) {
        return { ok: false, error: 'Aucun bloc valide (x/z entre -9 et 9, y entre 0 et 18).' };
      }
      return { ok: true, args: { title, voxels: cleanVoxels } };
    }
    default:
      return { ok: false, error: `Outil inconnu : ${name}` };
  }
}

function timingSafeMatch(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isAuthorized(req: Request): boolean {
  if (!MCP_AUTH_TOKEN) return true;
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length).trim();
  return timingSafeMatch(MCP_AUTH_TOKEN, token);
}

function requireMcpAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isAuthorized(req)) {
    res.status(401).json({
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message: 'Authentification requise (en-tête Authorization: Bearer invalide ou manquant).',
      },
      id: null,
    });
    return;
  }
  next();
}

function getBaseUrl(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (envUrl && /^https?:\/\//i.test(envUrl)) return envUrl;
  const protoHeader = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const proto = protoHeader.split(',')[0].trim();
  const host = ((req.headers['x-forwarded-host'] as string) || req.headers.host || `localhost:${PORT}`)
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function buildOpenApiSpec(baseUrl: string, endpointPath = '/api/mcp') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'StudioCrea Custom MCP Bridge',
      version: '1.0.0',
      description:
        'Connecteur MCP personnalisé permettant à ChatGPT ou toute IA externe de piloter StudioCrea (galerie, Canvas 2D, Scratch/Web et constructions Minecraft 3D).',
    },
    servers: [{ url: baseUrl }],
    paths: {
      [endpointPath]: {
        post: {
          operationId: 'mcpJsonRpc',
          summary: 'Point de terminaison MCP JSON-RPC 2.0',
          description: 'Accepte initialize, ping, tools/list et tools/call.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    jsonrpc: { type: 'string', enum: ['2.0'] },
                    id: { type: ['string', 'number', 'null'] },
                    method: {
                      type: 'string',
                      enum: ['initialize', 'ping', 'tools/list', 'tools/call'],
                    },
                    params: { type: 'object' },
                  },
                  required: ['jsonrpc', 'method'],
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Réponse JSON-RPC 2.0 MCP.',
            },
          },
        },
      },
    },
  };
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Handle CORS safely for MCP endpoints (no wildcard when auth token is configured)
  app.use(['/api/mcp', '/.well-known/mcp.json'], (req, res, next) => {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
    const isSameHost =
      typeof origin === 'string' &&
      host.length > 0 &&
      (() => {
        try {
          return new URL(origin).host === host.split(',')[0].trim();
        } catch {
          return false;
        }
      })();

    if (!MCP_AUTH_TOKEN && origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else if (isSameHost && origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,Mcp-Session-Id');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/.well-known/mcp.json', (req, res) => {
    const baseUrl = getBaseUrl(req);
    res.json({
      name: 'studiocrea-mcp',
      title: 'StudioCrea MCP Personnalisé',
      version: '1.0.0',
      protocolVersion: '2025-03-26',
      transport: 'streamable-http',
      endpoint: `${baseUrl}/api/mcp`,
      openapi: `${baseUrl}/api/mcp/openapi.json`,
      authRequired: Boolean(MCP_AUTH_TOKEN),
      tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    });
  });

  const handleOpenApi = (req: Request, res: Response) => {
    const channel = resolveChannel(req.params.channelId);
    if (!channel) {
      res.status(400).json({ error: 'Identifiant de canal MCP invalide.' });
      return;
    }
    const endpointPath = channel === DEFAULT_CHANNEL ? '/api/mcp' : `/api/mcp/${channel}`;
    res.json(buildOpenApiSpec(getBaseUrl(req), endpointPath));
  };

  const handleInfo = (req: Request, res: Response) => {
    const channel = resolveChannel(req.params.channelId);
    if (!channel) {
      res.status(400).json({ error: 'Identifiant de canal MCP invalide.' });
      return;
    }
    const baseUrl = getBaseUrl(req);
    const endpointPath = channel === DEFAULT_CHANNEL ? '/api/mcp' : `/api/mcp/${channel}`;
    res.json({
      name: 'studiocrea-mcp',
      version: '1.0.0',
      protocolVersion: '2025-03-26',
      transport: 'streamable-http',
      endpoint: `${baseUrl}${endpointPath}`,
      channel,
      authRequired: Boolean(MCP_AUTH_TOKEN),
      tools: MCP_TOOLS,
    });
  };

  const handleJsonRpc = (req: Request, res: Response) => {
    const channel = resolveChannel(req.params.channelId);
    if (!channel) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32602, message: 'Identifiant de canal MCP invalide.' },
        id: null,
      });
      return;
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32600, message: 'Requête JSON-RPC invalide.' },
        id: null,
      });
      return;
    }

    const id = body.id !== undefined ? body.id : null;
    const method = typeof body.method === 'string' ? body.method : '';
    const params =
      body.params && typeof body.params === 'object' && !Array.isArray(body.params)
        ? (body.params as Record<string, unknown>)
        : {};

    if (method === 'notifications/initialized') {
      res.status(202).end();
      return;
    }

    if (method === 'ping') {
      res.json({ jsonrpc: '2.0', id, result: {} });
      return;
    }

    if (method === 'initialize') {
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-03-26',
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: 'studiocrea-mcp',
            title: 'StudioCrea MCP Personnalisé',
            version: '1.0.0',
          },
          instructions:
            'Utilisez les outils list_designs, navigate_page, create_design, open_html_project, open_canvas_design et open_voxel_build pour piloter StudioCrea.',
        },
      });
      return;
    }

    if (method === 'tools/list') {
      res.json({
        jsonrpc: '2.0',
        id,
        result: { tools: MCP_TOOLS },
      });
      return;
    }

    if (method === 'tools/call') {
      const toolName = typeof params.name === 'string' ? params.name : '';
      const validation = validateToolCall(toolName, params.arguments);
      if (!validation.ok) {
        res.json({
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: validation.error }],
          },
        });
        return;
      }

      const evt = pushEvent(channel, toolName, validation.args);
      res.json({
        jsonrpc: '2.0',
        id,
        result: {
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  status: 'queued',
                  eventId: evt.id,
                  tool: evt.tool,
                  message: `Action « ${evt.tool} » transmise à StudioCrea.`,
                },
                null,
                2
              ),
            },
          ],
        },
      });
      return;
    }

    res.status(404).json({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Méthode MCP non prise en charge : ${method}` },
    });
  };

  const handleGetEvents = (req: Request, res: Response) => {
    const channel = resolveChannel(req.params.channelId);
    if (!channel) {
      res.status(400).json({ error: 'Identifiant de canal MCP invalide.' });
      return;
    }
    const queue = getChannelQueue(channel);
    const afterRaw = Number(req.query.after ?? 0);
    const after = Number.isFinite(afterRaw) && afterRaw > 0 ? Math.floor(afterRaw) : 0;
    const events = queue.filter((evt) => evt.id > after);
    res.json({
      events,
      latestId: queue.length > 0 ? queue[queue.length - 1].id : after,
      channel,
      authRequired: Boolean(MCP_AUTH_TOKEN),
    });
  };

  const handleClearEvents = (req: Request, res: Response) => {
    const channel = resolveChannel(req.params.channelId);
    if (!channel) {
      res.status(400).json({ error: 'Identifiant de canal MCP invalide.' });
      return;
    }
    const queue = channelQueues.get(channel);
    if (queue) queue.length = 0;
    res.json({ cleared: true });
  };

  // Default routes
  app.get('/api/mcp/openapi.json', handleOpenApi);
  app.get('/api/mcp/events', requireMcpAuth, handleGetEvents);
  app.post('/api/mcp/events/clear', requireMcpAuth, handleClearEvents);
  app.get('/api/mcp', handleInfo);
  app.post('/api/mcp', requireMcpAuth, handleJsonRpc);

  // Channel-scoped regenerated MCP URL routes
  app.get('/api/mcp/:channelId/openapi.json', handleOpenApi);
  app.get('/api/mcp/:channelId/events', requireMcpAuth, handleGetEvents);
  app.post('/api/mcp/:channelId/events/clear', requireMcpAuth, handleClearEvents);
  app.get('/api/mcp/:channelId', handleInfo);
  app.post('/api/mcp/:channelId', requireMcpAuth, handleJsonRpc);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Route introuvable.' });
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Build introuvable. Lancez npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudioCrea server running on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start StudioCrea server:', err);
  process.exit(1);
});
