export type McpClientPreset = 'chatgpt' | 'claude' | 'cursor' | 'custom';

export interface McpToolDefinition {
  name:
    | 'list_designs'
    | 'navigate_page'
    | 'create_design'
    | 'open_html_project'
    | 'open_canvas_design'
    | 'open_voxel_build';
  label: string;
  description: string;
  sampleArgs: Record<string, unknown>;
}

export const STUDIO_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: 'navigate_page',
    label: 'Naviguer dans le studio',
    description: 'Ouvre Accueil, Canvas, Scratch & Web ou Block 2D/3D.',
    sampleArgs: { page: 'block' },
  },
  {
    name: 'list_designs',
    label: 'Lister les créations',
    description: 'Synchronise ou filtre la galerie de projets StudioCrea.',
    sampleArgs: { category: 'all' },
  },
  {
    name: 'create_design',
    label: 'Créer une fiche galerie',
    description: 'Ajoute une nouvelle création dans la galerie locale.',
    sampleArgs: {
      title: 'Affiche Néon Cristal',
      author: 'ChatGPT MCP',
      category: 'canvas',
      description: 'Création générée via le connecteur MCP personnalisé.',
    },
  },
  {
    name: 'open_canvas_design',
    label: 'Générer un Canvas 2D',
    description: 'Crée une affiche avec titre, sous-titre et couleurs, puis l’ouvre.',
    sampleArgs: {
      title: 'StudioCrea × IA',
      subtitle: 'Créé depuis votre MCP personnalisé',
      background: '#0f172a',
      accentColor: '#38bdf8',
    },
  },
  {
    name: 'open_html_project',
    label: 'Créer un dépôt Web',
    description: 'Injecte un projet HTML/CSS/JS dans l’éditeur façon GitHub.',
    sampleArgs: {
      title: 'Page d’accueil IA',
      description: 'Mini landing page générée par votre IA externe.',
      htmlCode: `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>StudioCrea × IA</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; min-height: 100vh; display: grid; place-items: center; background: linear-gradient(135deg, #e0f2fe, #ede9fe); color: #0f172a; }
    .card { background: rgba(255,255,255,0.68); backdrop-filter: blur(18px); border: 1px solid rgba(255,255,255,0.85); border-radius: 24px; padding: 36px; max-width: 440px; text-align: center; box-shadow: 0 20px 50px -18px rgba(37,99,235,0.28); }
    button { margin-top: 16px; border: 0; border-radius: 12px; padding: 10px 20px; background: #4f46e5; color: white; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Bonjour depuis ChatGPT MCP</h1>
    <p>Ce projet a été transmis à StudioCrea via le connecteur personnalisé.</p>
    <button onclick="this.textContent = 'Connecté !'">Tester l’interaction</button>
  </main>
</body>
</html>`,
    },
  },
  {
    name: 'open_voxel_build',
    label: 'Construire en 3D Minecraft',
    description: 'Place des blocs voxel {x, y, z, material} dans l’univers 3D.',
    sampleArgs: {
      title: 'Arche en Diamant & Or',
      voxels: [
        { x: -2, y: 0, z: 0, material: 'stone' },
        { x: -2, y: 1, z: 0, material: 'gold' },
        { x: -2, y: 2, z: 0, material: 'diamond' },
        { x: -1, y: 3, z: 0, material: 'glass' },
        { x: 0, y: 3, z: 0, material: 'diamond' },
        { x: 1, y: 3, z: 0, material: 'glass' },
        { x: 2, y: 2, z: 0, material: 'diamond' },
        { x: 2, y: 1, z: 0, material: 'gold' },
        { x: 2, y: 0, z: 0, material: 'stone' },
      ],
    },
  },
];

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateMcpChannelId(): string {
  return `sc-${randomHex(8)}`;
}

export function generateMcpToken(): string {
  return `mcp_${randomHex(18)}`;
}

export function buildDefaultMcpUrl(): string {
  if (typeof window === 'undefined') return 'http://localhost:3000/api/mcp';
  return `${window.location.origin}/api/mcp`;
}

export function buildChannelMcpUrl(channelId: string): string {
  const base = buildDefaultMcpUrl().replace(/\/$/, '');
  return `${base}/${channelId}`;
}

export function extractMcpChannel(mcpUrl: string): string | null {
  try {
    const parsed = new URL(mcpUrl.trim());
    const match = parsed.pathname.match(/^\/api\/mcp\/([a-zA-Z0-9_-]{6,64})\/?$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function buildOpenApiUrl(mcpUrl: string): string {
  const clean = mcpUrl.trim().replace(/\/$/, '');
  if (/\/api\/mcp(\/[a-zA-Z0-9_-]{6,64})?$/.test(clean)) {
    return `${clean}/openapi.json`;
  }
  return `${buildDefaultMcpUrl()}/openapi.json`;
}

export function buildClientConfigSnippet(
  preset: McpClientPreset,
  serverName: string,
  mcpUrl: string,
  hasBearerToken: boolean
): string {
  const cleanName = serverName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-') || 'studiocrea-mcp';
  const cleanUrl = isSafeHttpUrl(mcpUrl) ? mcpUrl.trim() : buildDefaultMcpUrl();
  const authLine = hasBearerToken ? { Authorization: 'Bearer VOTRE_JETON_MCP' } : undefined;

  if (preset === 'chatgpt') {
    return JSON.stringify(
      {
        nom: 'StudioCrea MCP',
        transport: 'streamable-http',
        url_mcp: cleanUrl,
        openapi_actions: buildOpenApiUrl(cleanUrl),
        headers: authLine ?? { 'Content-Type': 'application/json' },
      },
      null,
      2
    );
  }

  if (preset === 'claude') {
    return JSON.stringify(
      {
        mcpServers: {
          [cleanName]: {
            url: cleanUrl,
            ...(authLine ? { headers: authLine } : {}),
          },
        },
      },
      null,
      2
    );
  }

  if (preset === 'cursor') {
    return JSON.stringify(
      {
        mcpServers: {
          [cleanName]: {
            type: 'http',
            url: cleanUrl,
            ...(authLine ? { headers: authLine } : {}),
          },
        },
      },
      null,
      2
    );
  }

  const headerPart = hasBearerToken ? ` \\\n  -H "Authorization: Bearer VOTRE_JETON_MCP"` : '';
  return `curl -X POST "${cleanUrl}" \\
  -H "Content-Type: application/json"${headerPart} \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`;
}

export function buildManualSystemPrompt(): string {
  const toolList = STUDIO_MCP_TOOLS.map(
    (t) => `- ${t.name} : ${t.description}\n  Exemple : ${JSON.stringify(t.sampleArgs)}`
  ).join('\n');

  return `Tu es connecté à StudioCrea via son MCP personnalisé.
Quand je te demande de créer, ouvrir ou modifier quelque chose dans StudioCrea, réponds UNIQUEMENT avec un bloc JSON valide au format :
{
  "tool": "NOM_DE_L_OUTIL",
  "arguments": { ... }
}

Outils disponibles :
${toolList}`;
}

export function parseManualMcpCommand(
  raw: string
): { ok: true; tool: string; arguments: Record<string, unknown> } | { ok: false; error: string } {
  const stripped = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!stripped) {
    return { ok: false, error: 'Collez une commande JSON avant d’exécuter.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripped);
  } catch {
    return { ok: false, error: 'JSON invalide. Vérifiez les accolades et les guillemets.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'La commande doit être un objet JSON.' };
  }

  const obj = parsed as Record<string, unknown>;

  // Support standard MCP JSON-RPC tools/call envelope
  if (obj.method === 'tools/call' && obj.params && typeof obj.params === 'object') {
    const params = obj.params as Record<string, unknown>;
    if (typeof params.name !== 'string') {
      return { ok: false, error: 'params.name est manquant.' };
    }
    const args =
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};
    return { ok: true, tool: params.name, arguments: args };
  }

  // Support simplified { tool, arguments } envelope
  const toolName = typeof obj.tool === 'string' ? obj.tool : typeof obj.name === 'string' ? obj.name : '';
  if (!toolName) {
    return { ok: false, error: 'Champ « tool » (ou « method: tools/call ») manquant.' };
  }

  const args =
    obj.arguments && typeof obj.arguments === 'object' && !Array.isArray(obj.arguments)
      ? (obj.arguments as Record<string, unknown>)
      : {};

  return { ok: true, tool: toolName, arguments: args };
}
