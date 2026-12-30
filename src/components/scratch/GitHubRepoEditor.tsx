import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Columns2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileArchive,
  FileCode2,
  FileJson,
  FilePlus2,
  FileText,
  GitBranch,
  GitCommitHorizontal,
  GitFork,
  History,
  Monitor,
  Play,
  RotateCcw,
  Settings,
  Smartphone,
  Star,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import { useStudio } from '../../context/StudioContext';

export type RepoFileLang = 'html' | 'css' | 'js' | 'md' | 'json';

export interface RepoFile {
  id: string;
  name: string;
  language: RepoFileLang;
  content: string;
  lastMessage: string;
  updatedAt: string;
}

interface RepoCommit {
  id: string;
  sha: string;
  message: string;
  detail?: string;
  author: string;
  branch: string;
  createdAt: string;
  snapshot: RepoFile[];
}

interface RepoTemplate {
  id: string;
  label: string;
  name: string;
  description: string;
  files: Omit<RepoFile, 'id' | 'updatedAt'>[];
}

const STORAGE_KEY = 'blokstudio_github_repo_v1';

const REPO_TEMPLATES: RepoTemplate[] = [
  {
    id: 'carte-interactive',
    label: 'Carte interactive',
    name: 'carte-interactive',
    description: 'Mini projet Web complet (HTML, CSS, JS) avec thèmes arc-en-ciel interactifs.',
    files: [
      {
        name: 'index.html',
        language: 'html',
        lastMessage: 'Structure HTML initiale',
        content: `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <title>Carte interactive</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <main class="card">
      <span class="tag">HTML · CSS · JS</span>
      <h1>Bienvenue sur StudioCrea</h1>
      <p>Modifiez les fichiers du dépôt puis cliquez sur <strong>Play</strong> pour prévisualiser.</p>
      <button id="boostBtn" type="button">Changer le thème</button>
      <p id="status" class="status">Thème actif : Océan arc-en-ciel</p>
    </main>
    <script src="script.js"></script>
  </body>
</html>`,
      },
      {
        name: 'style.css',
        language: 'css',
        lastMessage: 'Ajout des styles et lueur bleu arc-en-ciel',
        content: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  font-family: Inter, system-ui, sans-serif;
  background: linear-gradient(135deg, #eef6ff 0%, #f5f3ff 50%, #ecfeff 100%);
  color: #0f172a;
}

.card {
  width: min(440px, 100%);
  padding: 32px;
  border-radius: 20px;
  background: #ffffff;
  border: 1px solid #dbe4f0;
  text-align: center;
  box-shadow:
    0 18px 42px -12px rgba(37, 99, 235, 0.24),
    -10px 10px 28px -14px rgba(34, 211, 238, 0.26),
    10px 12px 30px -14px rgba(168, 85, 247, 0.22);
  transition: transform 0.25s ease;
}

.card:hover {
  transform: translateY(-2px);
}

.tag {
  display: inline-block;
  margin-bottom: 14px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #2563eb;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}

h1 {
  font-size: 26px;
  margin-bottom: 10px;
}

p {
  font-size: 14px;
  line-height: 1.55;
  color: #475569;
}

button {
  margin-top: 22px;
  padding: 11px 22px;
  border: 0;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  color: #ffffff;
  background: linear-gradient(90deg, #0ea5e9, #4f46e5, #9333ea);
  cursor: pointer;
  box-shadow: 0 8px 20px -6px rgba(79, 70, 229, 0.45);
}

button:hover {
  filter: brightness(1.06);
}

.status {
  margin-top: 14px;
  font-size: 12px;
  color: #64748b;
}`,
      },
      {
        name: 'script.js',
        language: 'js',
        lastMessage: 'Interaction JavaScript des thèmes',
        content: `const themes = [
  {
    name: 'Océan arc-en-ciel',
    bg: 'linear-gradient(135deg, #eef6ff 0%, #f5f3ff 50%, #ecfeff 100%)',
    btn: 'linear-gradient(90deg, #0ea5e9, #4f46e5, #9333ea)',
  },
  {
    name: 'Aurore boréale',
    bg: 'linear-gradient(135deg, #ecfeff 0%, #f0fdf4 50%, #eef2ff 100%)',
    btn: 'linear-gradient(90deg, #06b6d4, #10b981, #3b82f6)',
  },
  {
    name: 'Pastel prisme',
    bg: 'linear-gradient(135deg, #fdf2f8 0%, #eef2ff 50%, #eff6ff 100%)',
    btn: 'linear-gradient(90deg, #ec4899, #6366f1, #0ea5e9)',
  },
];

let index = 0;
const btn = document.getElementById('boostBtn');
const status = document.getElementById('status');

if (btn && status) {
  btn.addEventListener('click', () => {
    index = (index + 1) % themes.length;
    const t = themes[index];
    document.body.style.background = t.bg;
    btn.style.background = t.btn;
    status.textContent = 'Thème actif : ' + t.name;
  });
}`,
      },
      {
        name: 'README.md',
        language: 'md',
        lastMessage: 'Initial commit',
        content: `# carte-interactive

Un dépôt Web complet prêt à être modifié directement dans StudioCrea.

## Contenu du dépôt
- \`index.html\` — Structure de la page
- \`style.css\` — Mise en page et effets de lueur bleu arc-en-ciel
- \`script.js\` — Interactions dynamiques au clic

## Comment tester
1. Ouvrez un fichier dans la liste ci-dessus et cliquez sur **Modifier**.
2. Cliquez sur **Play** (ou \`Ctrl + Entrée\`) pour voir votre rendu en direct.
3. Enregistrez vos changements avec **Valider le commit** pour garder l'historique.`,
      },
    ],
  },
  {
    id: 'compteur-minimal',
    label: 'Compteur minimal',
    name: 'compteur-minimal',
    description: 'Compteur interactif épuré avec HTML sémantique, CSS moderne et JS.',
    files: [
      {
        name: 'index.html',
        language: 'html',
        lastMessage: 'Structure du compteur',
        content: `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <title>Compteur minimal</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <section class="panel">
      <h1>Compteur</h1>
      <div id="count" class="value">0</div>
      <div class="actions">
        <button id="minus" type="button">−</button>
        <button id="reset" type="button" class="ghost">Reset</button>
        <button id="plus" type="button" class="primary">+</button>
      </div>
    </section>
    <script src="script.js"></script>
  </body>
</html>`,
      },
      {
        name: 'style.css',
        language: 'css',
        lastMessage: 'Styles du panneau',
        content: `body {
  min-height: 100vh;
  margin: 0;
  display: grid;
  place-items: center;
  font-family: Inter, system-ui, sans-serif;
  background: #f6f8fa;
  color: #1f2328;
}

.panel {
  padding: 36px 40px;
  border-radius: 18px;
  background: #fff;
  border: 1px solid #d0d7de;
  text-align: center;
  box-shadow: 0 14px 34px -14px rgba(59, 130, 246, 0.25);
}

h1 {
  margin: 0 0 12px;
  font-size: 16px;
  color: #64748b;
  font-weight: 600;
}

.value {
  font-size: 64px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  margin-bottom: 24px;
  background: linear-gradient(90deg, #0284c7, #4f46e5, #9333ea);
  -webkit-background-clip: text;
  color: transparent;
}

.actions {
  display: flex;
  gap: 10px;
  justify-content: center;
}

button {
  min-width: 54px;
  height: 44px;
  padding: 0 16px;
  border-radius: 10px;
  border: 1px solid #d0d7de;
  background: #ffffff;
  color: #0f172a;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
}

button.ghost { font-size: 13px; }
button.primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }`,
      },
      {
        name: 'script.js',
        language: 'js',
        lastMessage: 'Logique incrémentation / reset',
        content: `let value = 0;
const countEl = document.getElementById('count');
const update = () => { if (countEl) countEl.textContent = String(value); };

document.getElementById('plus')?.addEventListener('click', () => { value += 1; update(); });
document.getElementById('minus')?.addEventListener('click', () => { value -= 1; update(); });
document.getElementById('reset')?.addEventListener('click', () => { value = 0; update(); });`,
      },
      {
        name: 'README.md',
        language: 'md',
        lastMessage: 'Initial commit',
        content: `# compteur-minimal

Un petit compteur réactif en HTML, CSS et JavaScript pur.

## Fonctionnalités
- Incrémenter / décrémenter
- Remise à zéro instantanée`,
      },
    ],
  },
  {
    id: 'palette-prisme',
    label: 'Générateur de palette',
    name: 'palette-prisme',
    description: 'Générateur de palettes HSL aléatoires prêt à être personnalisé.',
    files: [
      {
        name: 'index.html',
        language: 'html',
        lastMessage: 'Structure grille de couleurs',
        content: `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <title>Palette Prisme</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <main class="wrap">
      <header>
        <h1>Palette Prisme</h1>
        <button id="shuffle" type="button">Générer</button>
      </header>
      <div id="grid" class="grid"></div>
    </main>
    <script src="script.js"></script>
  </body>
</html>`,
      },
      {
        name: 'style.css',
        language: 'css',
        lastMessage: 'Grille responsive',
        content: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 20px;
  font-family: Inter, system-ui, sans-serif;
  background: #f8fafc;
  color: #0f172a;
}

.wrap {
  width: min(560px, 100%);
  padding: 24px;
  background: #fff;
  border-radius: 18px;
  border: 1px solid #d0d7de;
  box-shadow: 0 14px 36px -14px rgba(14, 165, 233, 0.25);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

h1 { margin: 0; font-size: 20px; }

button {
  border: 0;
  border-radius: 10px;
  padding: 9px 16px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(90deg, #06b6d4, #4f46e5);
  cursor: pointer;
}

.grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.swatch {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  text-align: center;
  font-size: 11px;
  font-family: monospace;
}

.swatch-color { height: 92px; }
.swatch-label { padding: 8px 4px; background: #fff; }`,
      },
      {
        name: 'script.js',
        language: 'js',
        lastMessage: 'Génération aléatoire HSL',
        content: `const grid = document.getElementById('grid');

function randomHsl() {
  const hue = Math.floor(Math.random() * 360);
  const sat = 72 + Math.floor(Math.random() * 18);
  const lig = 55 + Math.floor(Math.random() * 14);
  return 'hsl(' + hue + ', ' + sat + '%, ' + lig + '%)';
}

function render() {
  if (!grid) return;
  grid.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const color = randomHsl();
    const card = document.createElement('div');
    card.className = 'swatch';
    card.innerHTML =
      '<div class="swatch-color" style="background:' + color + '"></div>' +
      '<div class="swatch-label">' + color + '</div>';
    grid.appendChild(card);
  }
}

document.getElementById('shuffle')?.addEventListener('click', render);
render();`,
      },
      {
        name: 'README.md',
        language: 'md',
        lastMessage: 'Initial commit',
        content: `# palette-prisme

Générateur instantané de palettes de couleurs harmonieuses.`,
      },
    ],
  },
];

const LANG_INFO: Record<
  RepoFileLang,
  { label: string; color: string; iconColor: string; barColor: string }
> = {
  html: {
    label: 'HTML',
    color: 'text-orange-700 bg-orange-50 border-orange-200',
    iconColor: 'text-orange-500',
    barColor: '#e34c26',
  },
  css: {
    label: 'CSS',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    iconColor: 'text-blue-500',
    barColor: '#264de4',
  },
  js: {
    label: 'JavaScript',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    iconColor: 'text-amber-500',
    barColor: '#f1e05a',
  },
  md: {
    label: 'Markdown',
    color: 'text-slate-700 bg-slate-100 border-slate-200',
    iconColor: 'text-slate-500',
    barColor: '#64748b',
  },
  json: {
    label: 'JSON',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    iconColor: 'text-emerald-500',
    barColor: '#10b981',
  },
};

function makeSha(): string {
  return Math.random().toString(16).slice(2, 9);
}

function nowIso(): string {
  return new Date().toISOString();
}

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return 'à l’instant';
  if (diffSec < 60) return `il y a ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `il y a ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  return `il y a ${diffD} j`;
}

function detectLang(name: string): RepoFileLang | null {
  const lower = name.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.js')) return 'js';
  if (lower.endsWith('.md')) return 'md';
  if (lower.endsWith('.json')) return 'json';
  return null;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cloneFiles(list: RepoFile[]): RepoFile[] {
  return list.map((f) => ({ ...f }));
}

function buildFilesFromTemplate(tpl: RepoTemplate): {
  files: RepoFile[];
  commits: RepoCommit[];
} {
  const ts = nowIso();
  const files: RepoFile[] = tpl.files.map((f, i) => ({
    ...f,
    id: `f-${tpl.id}-${i}-${Date.now()}`,
    updatedAt: ts,
  }));
  const commits: RepoCommit[] = [
    {
      id: `c-init-${Date.now()}`,
      sha: makeSha(),
      message: 'Initial commit',
      detail: `Création du dépôt ${tpl.name} avec HTML, CSS et JS.`,
      author: 'blokstudio',
      branch: 'main',
      createdAt: ts,
      snapshot: cloneFiles(files),
    },
  ];
  return { files, commits };
}

function bundleRepo(files: RepoFile[], preferredHtmlName?: string): string {
  const htmlFiles = files.filter((f) => f.language === 'html');
  const mainHtml =
    htmlFiles.find((f) => f.name === preferredHtmlName) ||
    htmlFiles.find((f) => f.name.toLowerCase() === 'index.html') ||
    htmlFiles[0];

  let html =
    mainHtml?.content || '<!doctype html><html lang="fr"><head></head><body></body></html>';

  const cssFiles = files.filter((f) => f.language === 'css');
  const jsFiles = files.filter((f) => f.language === 'js');

  for (const css of cssFiles) {
    const safe = escapeRegExp(css.name);
    html = html.replace(
      new RegExp(`<link\\b[^>]*href=["'](?:\\.\\/)?${safe}["'][^>]*\\/?>`, 'gi'),
      ''
    );
  }
  for (const js of jsFiles) {
    const safe = escapeRegExp(js.name);
    html = html.replace(
      new RegExp(`<script\\b[^>]*src=["'](?:\\.\\/)?${safe}["'][^>]*>\\s*<\\/script>`, 'gi'),
      ''
    );
  }

  const combinedCss = cssFiles.map((f) => `/* ${f.name} */\n${f.content}`).join('\n\n');
  const combinedJs = jsFiles.map((f) => `// ${f.name}\n${f.content}`).join('\n\n');

  if (combinedCss.trim()) {
    const tag = `<style>\n${combinedCss}\n</style>`;
    html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${tag}\n</head>`) : `${tag}\n${html}`;
  }
  if (combinedJs.trim()) {
    const tag = `<script>\n${combinedJs}\n</script>`;
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${tag}\n</body>`) : `${html}\n${tag}`;
  }
  return html;
}

function FileIcon({ lang }: { lang: RepoFileLang }) {
  const cls = `h-4 w-4 shrink-0 ${LANG_INFO[lang].iconColor}`;
  if (lang === 'md') return <FileText className={cls} />;
  if (lang === 'json') return <FileJson className={cls} />;
  return <FileCode2 className={cls} />;
}

interface PersistedRepoState {
  repoName: string;
  description: string;
  branch: string;
  branches: string[];
  starred: boolean;
  starsCount: number;
  forksCount: number;
  files: RepoFile[];
  commits: RepoCommit[];
}

function loadInitialRepo(): PersistedRepoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedRepoState;
      if (Array.isArray(parsed.files) && parsed.files.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const tpl = REPO_TEMPLATES[0];
  const { files, commits } = buildFilesFromTemplate(tpl);
  return {
    repoName: tpl.name,
    description: tpl.description,
    branch: 'main',
    branches: ['main'],
    starred: false,
    starsCount: 12,
    forksCount: 3,
    files,
    commits,
  };
}

export interface GitHubRepoEditorHandle {
  openFileById: (id: string, editMode?: boolean) => void;
  startNewFile: () => void;
  loadTemplate: (tplId: string) => void;
  setTab: (tab: 'code' | 'preview' | 'commits' | 'settings') => void;
  runPreview: (switchToPreviewTab?: boolean) => void;
  insertSnippet: (lang: 'html' | 'css' | 'js', snippet: string, label: string) => void;
  downloadHtml: () => void;
  downloadZip: () => void;
}

interface GitHubRepoEditorProps {
  importedHtml?: { title: string; code: string; token: number } | null;
  onImportConsumed?: () => void;
  onRepoMetaChange?: (meta: { files: { id: string; name: string; language: RepoFileLang }[]; activeTab: 'code' | 'preview' | 'commits' | 'settings'; selectedFileId: string | null; repoName: string }) => void;
}

export const GitHubRepoEditor = forwardRef<GitHubRepoEditorHandle, GitHubRepoEditorProps>(({
  importedHtml,
  onImportConsumed,
  onRepoMetaChange,
}, ref) => {
  const { addToast } = useStudio();
  const initial = useMemo(() => loadInitialRepo(), []);

  const [repoName, setRepoName] = useState(initial.repoName);
  const [description, setDescription] = useState(initial.description);
  const [branch, setBranch] = useState(initial.branch);
  const [branches, setBranches] = useState<string[]>(initial.branches);
  const [starred, setStarred] = useState(initial.starred);
  const [starsCount, setStarsCount] = useState(initial.starsCount);
  const [forksCount, setForksCount] = useState(initial.forksCount);
  const [files, setFiles] = useState<RepoFile[]>(initial.files);
  const [commits, setCommits] = useState<RepoCommit[]>(initial.commits);

  // Navigation & view state (GitHub Repos UX)
  const [repoTab, setRepoTab] = useState<'code' | 'preview' | 'commits' | 'settings'>('code');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [isEditingFile, setIsEditingFile] = useState(false);
  const [draftContent, setDraftContent] = useState('');
  const [splitWithPreview, setSplitWithPreview] = useState(true);
  const [commitMessage, setCommitMessage] = useState('');
  const [commitDetail, setCommitDetail] = useState('');

  // Menus / inline modals
  const [showCodeMenu, setShowCodeMenu] = useState(false);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [isAddingFile, setIsAddingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileLang, setNewFileLang] = useState<RepoFileLang>('js');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  // Live Preview state (Play button)
  const [previewCode, setPreviewCode] = useState<string>(() => bundleRepo(initial.files));
  const [iframeKey, setIframeKey] = useState(0);
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [lastPreviewSig, setLastPreviewSig] = useState<string>(() =>
    JSON.stringify(initial.files.map((f) => [f.name, f.content]))
  );

  // Settings form state
  const [settingsName, setSettingsName] = useState(initial.repoName);
  const [settingsDesc, setSettingsDesc] = useState(initial.description);

  const gutterRef = useRef<HTMLDivElement | null>(null);

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? null;
  const readmeFile = files.find((f) => f.name.toLowerCase() === 'readme.md') ?? null;
  const latestCommit = commits[0] ?? null;

  // Build effective files including unsaved draft for Play preview & dirty check
  const effectiveFiles = useMemo(() => {
    if (!selectedFile || !isEditingFile) return files;
    return files.map((f) =>
      f.id === selectedFile.id ? { ...f, content: draftContent } : f
    );
  }, [draftContent, files, isEditingFile, selectedFile]);

  const effectiveSig = useMemo(
    () => JSON.stringify(effectiveFiles.map((f) => [f.name, f.content])),
    [effectiveFiles]
  );
  const hasUnrunChanges = effectiveSig !== lastPreviewSig;
  const hasUncommittedEdit = Boolean(
    selectedFile && isEditingFile && draftContent !== selectedFile.content
  );

  // Persist repository to localStorage
  useEffect(() => {
    try {
      const payload: PersistedRepoState = {
        repoName,
        description,
        branch,
        branches,
        starred,
        starsCount,
        forksCount,
        files,
        commits: commits.slice(0, 25),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [branch, branches, commits, description, files, forksCount, repoName, starred, starsCount]);

  // Keep settings inputs synced when repo changes
  useEffect(() => {
    setSettingsName(repoName);
    setSettingsDesc(description);
  }, [repoName, description]);

  // Handle Remix import from Gallery
  useEffect(() => {
    if (!importedHtml) return;
    const slug =
      importedHtml.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'projet-remix';
    const ts = nowIso();
    const nextFiles: RepoFile[] = [
      {
        id: `remix-html-${Date.now()}`,
        name: 'index.html',
        language: 'html',
        content: importedHtml.code,
        lastMessage: `Import depuis la galerie : ${importedHtml.title}`,
        updatedAt: ts,
      },
      {
        id: `remix-css-${Date.now() + 1}`,
        name: 'style.css',
        language: 'css',
        content: '/* Ajoutez vos styles CSS personnalisés ici */\n',
        lastMessage: 'Feuille de style prête',
        updatedAt: ts,
      },
      {
        id: `remix-js-${Date.now() + 2}`,
        name: 'script.js',
        language: 'js',
        content: '// Ajoutez votre code JavaScript ici\n',
        lastMessage: 'Script prêt',
        updatedAt: ts,
      },
      {
        id: `remix-md-${Date.now() + 3}`,
        name: 'README.md',
        language: 'md',
        content: `# ${slug}\n\nRemix de **${importedHtml.title}** depuis la galerie StudioCrea.`,
        lastMessage: 'Initial commit',
        updatedAt: ts,
      },
    ];
    setRepoName(slug);
    setDescription(`Remix de « ${importedHtml.title} »`);
    setFiles(nextFiles);
    setCommits([
      {
        id: `c-remix-${Date.now()}`,
        sha: makeSha(),
        message: `Import de « ${importedHtml.title} »`,
        author: 'blokstudio',
        branch,
        createdAt: ts,
        snapshot: cloneFiles(nextFiles),
      },
    ]);
    setSelectedFileId(nextFiles[0].id);
    setDraftContent(nextFiles[0].content);
    setIsEditingFile(true);
    setRepoTab('code');
    setPreviewCode(bundleRepo(nextFiles, 'index.html'));
    setLastPreviewSig(JSON.stringify(nextFiles.map((f) => [f.name, f.content])));
    setIframeKey((k) => k + 1);
    onImportConsumed?.();
  }, [branch, importedHtml, onImportConsumed]);

  // Language breakdown computed from real file character sizes
  const languageStats = useMemo(() => {
    const counts: Partial<Record<RepoFileLang, number>> = {};
    let total = 0;
    for (const f of files) {
      if (f.language === 'md') continue;
      const len = Math.max(1, f.content.trim().length);
      counts[f.language] = (counts[f.language] || 0) + len;
      total += len;
    }
    if (total === 0) return [];
    return (Object.entries(counts) as [RepoFileLang, number][])
      .map(([lang, size]) => ({
        lang,
        pct: Math.round((size / total) * 1000) / 10,
      }))
      .sort((a, b) => b.pct - a.pct);
  }, [files]);

  const openFile = (file: RepoFile, editMode = false) => {
    setSelectedFileId(file.id);
    setDraftContent(file.content);
    setIsEditingFile(editMode);
    setCommitMessage(`Mise à jour de ${file.name}`);
    setCommitDetail('');
    setRepoTab('code');
  };

  const runPreview = useCallback(
    (switchToPreviewTab = false) => {
      const preferred = selectedFile?.language === 'html' ? selectedFile.name : undefined;
      setPreviewCode(bundleRepo(effectiveFiles, preferred));
      setLastPreviewSig(effectiveSig);
      setIframeKey((k) => k + 1);
      if (switchToPreviewTab) {
        setRepoTab('preview');
      } else if (repoTab === 'code' && selectedFile && isEditingFile && !splitWithPreview) {
        setSplitWithPreview(true);
      }
    },
    [effectiveFiles, effectiveSig, isEditingFile, repoTab, selectedFile, splitWithPreview]
  );

  const handleCommitFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    const msg = commitMessage.trim() || `Mise à jour de ${selectedFile.name}`;
    const ts = nowIso();
    const nextFiles = files.map((f) =>
      f.id === selectedFile.id
        ? { ...f, content: draftContent, lastMessage: msg, updatedAt: ts }
        : f
    );
    setFiles(nextFiles);
    setCommits((prev) => [
      {
        id: `c-${Date.now()}`,
        sha: makeSha(),
        message: msg,
        detail: commitDetail.trim() || undefined,
        author: 'blokstudio',
        branch,
        createdAt: ts,
        snapshot: cloneFiles(nextFiles),
      },
      ...prev,
    ]);
    setCommitDetail('');
    setIsEditingFile(false);
    setPreviewCode(bundleRepo(nextFiles, selectedFile.language === 'html' ? selectedFile.name : undefined));
    setLastPreviewSig(JSON.stringify(nextFiles.map((f) => [f.name, f.content])));
    setIframeKey((k) => k + 1);
    addToast(`Commit enregistré sur « ${branch} ».`);
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newFileName.trim().replace(/\s+/g, '-').replace(/^\.+/, '');
    if (!raw) {
      addToast('Veuillez saisir un nom de fichier.', 'warning');
      return;
    }
    let finalName = raw;
    let lang = detectLang(raw);
    if (!lang) {
      lang = newFileLang;
      finalName = `${raw}.${newFileLang}`;
    }
    if (files.some((f) => f.name.toLowerCase() === finalName.toLowerCase())) {
      addToast(`Le fichier « ${finalName} » existe déjà.`, 'warning');
      return;
    }
    const content =
      lang === 'html'
        ? `<!doctype html>\n<html lang="fr">\n  <head>\n    <meta charset="UTF-8" />\n    <title>${finalName}</title>\n  </head>\n  <body>\n    <h1>${finalName}</h1>\n  </body>\n</html>`
        : lang === 'css'
        ? `/* ${finalName} */\n`
        : lang === 'js'
        ? `// ${finalName}\nconsole.log('${finalName} prêt');\n`
        : lang === 'json'
        ? `{\n  "name": "${repoName}",\n  "version": "1.0.0"\n}\n`
        : `# ${finalName.replace(/\.md$/i, '')}\n\nNotes du dépôt.\n`;

    const ts = nowIso();
    const created: RepoFile = {
      id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: finalName,
      language: lang,
      content,
      lastMessage: `Création de ${finalName}`,
      updatedAt: ts,
    };
    const nextFiles = [...files, created];
    setFiles(nextFiles);
    setCommits((prev) => [
      {
        id: `c-${Date.now()}`,
        sha: makeSha(),
        message: `Création de ${finalName}`,
        author: 'blokstudio',
        branch,
        createdAt: ts,
        snapshot: cloneFiles(nextFiles),
      },
      ...prev,
    ]);
    setNewFileName('');
    setIsAddingFile(false);
    openFile(created, true);
    addToast(`Fichier « ${finalName} » ajouté au dépôt.`);
  };

  const handleDeleteFile = (file: RepoFile) => {
    if (file.language === 'html' && files.filter((f) => f.language === 'html').length === 1) {
      addToast('Le dépôt doit conserver au moins un fichier HTML.', 'warning');
      return;
    }
    const nextFiles = files.filter((f) => f.id !== file.id);
    const ts = nowIso();
    setFiles(nextFiles);
    setCommits((prev) => [
      {
        id: `c-${Date.now()}`,
        sha: makeSha(),
        message: `Suppression de ${file.name}`,
        author: 'blokstudio',
        branch,
        createdAt: ts,
        snapshot: cloneFiles(nextFiles),
      },
      ...prev,
    ]);
    if (selectedFileId === file.id) {
      setSelectedFileId(null);
      setIsEditingFile(false);
    }
    setPreviewCode(bundleRepo(nextFiles));
    setLastPreviewSig(JSON.stringify(nextFiles.map((f) => [f.name, f.content])));
    setIframeKey((k) => k + 1);
    addToast(`Fichier « ${file.name} » supprimé.`, 'info');
  };

  const handleRestoreCommit = (commit: RepoCommit) => {
    const restored = cloneFiles(commit.snapshot);
    setFiles(restored);
    setSelectedFileId(null);
    setIsEditingFile(false);
    setPreviewCode(bundleRepo(restored));
    setLastPreviewSig(JSON.stringify(restored.map((f) => [f.name, f.content])));
    setIframeKey((k) => k + 1);
    setRepoTab('code');
    addToast(`Dépôt restauré au commit ${commit.sha}.`);
  };

  const handleLoadTemplate = (tplId: string) => {
    const tpl = REPO_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    const { files: nextFiles, commits: nextCommits } = buildFilesFromTemplate(tpl);
    setRepoName(tpl.name);
    setDescription(tpl.description);
    setFiles(nextFiles);
    setCommits(nextCommits);
    setSelectedFileId(null);
    setIsEditingFile(false);
    setShowCodeMenu(false);
    setPreviewCode(bundleRepo(nextFiles));
    setLastPreviewSig(JSON.stringify(nextFiles.map((f) => [f.name, f.content])));
    setIframeKey((k) => k + 1);
    setRepoTab('code');
    addToast(`Modèle « ${tpl.label} » chargé.`, 'info');
  };

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newBranchName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9/_-]+/g, '-');
    if (!cleaned) return;
    if (!branches.includes(cleaned)) {
      setBranches((prev) => [...prev, cleaned]);
    }
    setBranch(cleaned);
    setNewBranchName('');
    setShowBranchMenu(false);
    addToast(`Branche active : « ${cleaned} ».`);
  };

  const handleDownloadBundled = () => {
    const bundled = bundleRepo(effectiveFiles);
    const blob = new Blob([bundled], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${repoName || 'blokstudio-repo'}.html`;
    a.click();
    URL.revokeObjectURL(url);
    setShowCodeMenu(false);
    addToast('Dépôt téléchargé en .html !');
  };

  const handleDownloadZip = async () => {
    if (isZipping) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      for (const file of effectiveFiles) {
        zip.file(file.name, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${repoName || 'blokstudio-repo'}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setShowCodeMenu(false);
      addToast(
        `Archive ZIP téléchargée (${effectiveFiles.length} fichier${effectiveFiles.length > 1 ? 's' : ''}) !`
      );
    } catch {
      addToast("Impossible de générer l'archive ZIP.", 'error');
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopy = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
      addToast(message, 'info');
    } catch {
      addToast('Copie impossible dans ce navigateur.', 'warning');
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runPreview(false);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${target.value.slice(0, start)}  ${target.value.slice(end)}`;
      setDraftContent(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  // Sync metadata upward for the unified left element rail
  useEffect(() => {
    onRepoMetaChange?.({
      files: files.map((f) => ({ id: f.id, name: f.name, language: f.language })),
      activeTab: repoTab,
      selectedFileId,
      repoName,
    });
  }, [files, repoTab, selectedFileId, repoName, onRepoMetaChange]);

  useImperativeHandle(ref, () => ({
    openFileById: (id: string, editMode = true) => {
      const target = files.find((f) => f.id === id);
      if (target) openFile(target, editMode);
    },
    startNewFile: () => {
      setRepoTab('code');
      setSelectedFileId(null);
      setIsEditingFile(false);
      setIsAddingFile(true);
    },
    loadTemplate: (tplId: string) => {
      handleLoadTemplate(tplId);
    },
    setTab: (tab) => {
      setRepoTab(tab);
      if (tab === 'preview') {
        runPreview(true);
      }
    },
    runPreview: (switchToPreviewTab = false) => {
      runPreview(switchToPreviewTab);
    },
    insertSnippet: (lang, snippet, label) => {
      const target =
        files.find((f) => f.language === lang) ??
        files.find((f) => f.name.toLowerCase() === (lang === 'html' ? 'index.html' : lang === 'css' ? 'style.css' : 'script.js'));
      if (!target) {
        addToast(`Aucun fichier ${lang.toUpperCase()} trouvé dans ce dépôt.`, 'warning');
        return;
      }
      const baseContent =
        selectedFileId === target.id && isEditingFile ? draftContent : target.content;
      let nextContent = baseContent;
      if (lang === 'html' && /<\/body>/i.test(baseContent)) {
        nextContent = baseContent.replace(/<\/body>/i, `  ${snippet}\n</body>`);
      } else {
        nextContent = `${baseContent.replace(/\s*$/, '')}\n\n${snippet}\n`;
      }
      setSelectedFileId(target.id);
      setDraftContent(nextContent);
      setIsEditingFile(true);
      setSplitWithPreview(true);
      setCommitMessage(`Ajout de « ${label} » dans ${target.name}`);
      setRepoTab('code');
      const previewFiles = files.map((f) =>
        f.id === target.id ? { ...f, content: nextContent } : f
      );
      setPreviewCode(bundleRepo(previewFiles, target.language === 'html' ? target.name : undefined));
      setLastPreviewSig(JSON.stringify(previewFiles.map((f) => [f.name, f.content])));
      setIframeKey((k) => k + 1);
      addToast(`« ${label} » inséré dans ${target.name}.`, 'info');
    },
    downloadHtml: () => {
      handleDownloadBundled();
    },
    downloadZip: () => {
      void handleDownloadZip();
    },
  }));

  const renderMarkdownSimple = (md: string) => {
    const lines = md.split('\n');
    return lines.map((line, idx) => {
      if (line.startsWith('# ')) {
        return (
          <h1
            key={idx}
            className="mb-3 border-b border-[#d0d7de] pb-2 text-2xl font-bold text-[#1f2328]"
          >
            {line.slice(2)}
          </h1>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h2
            key={idx}
            className="mb-2 mt-5 border-b border-[#eaeef2] pb-1.5 text-lg font-semibold text-[#1f2328]"
          >
            {line.slice(3)}
          </h2>
        );
      }
      if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
        return (
          <li key={idx} className="ml-5 list-disc text-sm leading-6 text-[#1f2328]">
            {line.replace(/^(-\s|\d+\.\s)/, '')}
          </li>
        );
      }
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }
      return (
        <p key={idx} className="text-sm leading-6 text-[#1f2328]">
          {line}
        </p>
      );
    });
  };

  const codeLineNumbers = useMemo(() => {
    const source = isEditingFile ? draftContent : selectedFile?.content || '';
    const count = Math.max(1, source.split('\n').length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [draftContent, isEditingFile, selectedFile?.content]);

  return (
    <section className="glass-surface overflow-hidden rounded-3xl">
      {/* Subtle blue-rainbow top hairline */}
      <div aria-hidden="true" className="rainbow-hairline h-[2px] w-full opacity-75" />

      {/* GitHub Repository Top Header */}
      <div className="glass-header px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Repo identity */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <BookOpen className="h-4 w-4 text-slate-500 shrink-0" />
            <button
              type="button"
              onClick={() => {
                setRepoTab('code');
                setSelectedFileId(null);
                setIsEditingFile(false);
              }}
              className="text-lg font-normal text-blue-600 hover:underline cursor-pointer"
            >
              blokstudio
            </button>
            <span className="text-lg text-slate-400">/</span>
            <button
              type="button"
              onClick={() => {
                setRepoTab('code');
                setSelectedFileId(null);
                setIsEditingFile(false);
              }}
              className="truncate text-lg font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              {repoName}
            </button>
            <span className="rounded-full border border-[#d0d7de] bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Public
            </span>
          </div>

          {/* Repo header action buttons (Star, Fork, Play) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStarred((s) => !s);
                setStarsCount((c) => (starred ? c - 1 : c + 1));
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#d0d7de] bg-white px-3 py-1.5 text-xs font-medium text-[#1f2328] hover:bg-[#f3f4f6] cursor-pointer transition-colors"
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  starred ? 'fill-amber-400 text-amber-500' : 'text-slate-500'
                }`}
              />
              {starred ? 'Suivi' : 'Étoile'}
              <span className="ml-0.5 rounded-full bg-[#eaeef2] px-1.5 py-0.25 text-[11px] tabular-nums text-[#1f2328]">
                {starsCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setForksCount((c) => c + 1);
                setRepoName((n) => (n.endsWith('-fork') ? n : `${n}-fork`));
                addToast('Dépôt forké dans votre espace.');
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#d0d7de] bg-white px-3 py-1.5 text-xs font-medium text-[#1f2328] hover:bg-[#f3f4f6] cursor-pointer transition-colors"
            >
              <GitFork className="h-3.5 w-3.5 text-slate-500" />
              Fork
              <span className="ml-0.5 rounded-full bg-[#eaeef2] px-1.5 py-0.25 text-[11px] tabular-nums text-[#1f2328]">
                {forksCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => runPreview(true)}
              title="Exécuter le dépôt Web et afficher l’aperçu (Ctrl+Entrée)"
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                hasUnrunChanges
                  ? 'glow-rainbow-blue-sm bg-emerald-600 ring-2 ring-sky-300/70 hover:bg-emerald-500'
                  : 'bg-[#1f883d] hover:bg-[#1a7f37]'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Play
            </button>
          </div>
        </div>

        {/* Authentic GitHub Repo Tabs */}
        <nav
          aria-label="Navigation du dépôt"
          className="mt-4 flex items-center gap-2 overflow-x-auto"
        >
          {[
            { id: 'code' as const, label: 'Code', icon: Code2, count: files.length },
            { id: 'preview' as const, label: 'Aperçu', icon: Play, badge: hasUnrunChanges ? '!' : undefined },
            { id: 'commits' as const, label: 'Commits', icon: History, count: commits.length },
            { id: 'settings' as const, label: 'Paramètres', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = repoTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'preview') {
                    runPreview(true);
                  } else {
                    setRepoTab(tab.id);
                  }
                }}
                className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs sm:text-sm cursor-pointer transition-colors ${
                  active
                    ? 'font-semibold text-[#1f2328]'
                    : 'font-normal text-slate-600 hover:bg-[#eaeef2]/70 hover:text-[#1f2328] rounded-t-md'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#1f2328]' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="rounded-full bg-[#eaeef2] px-1.5 py-0.25 text-[11px] font-medium tabular-nums text-[#1f2328]">
                    {tab.count}
                  </span>
                )}
                {tab.badge && (
                  <span className="h-2 w-2 rounded-full bg-amber-500" title="Modifications non exécutées" />
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="rainbow-hairline absolute inset-x-0 bottom-0 h-[2px] rounded-t"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#d0d7de] p-4 sm:p-6">
        {/* TAB 1: CODE */}
        {repoTab === 'code' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_272px]">
            {/* Left Main Repo Column */}
            <div className="min-w-0 space-y-4">
              {/* Branch + Add File + <> Code toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Branch selector dropdown */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setShowBranchMenu((v) => !v);
                        setShowCodeMenu(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-xs font-semibold text-[#1f2328] hover:bg-[#f3f4f6] cursor-pointer"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-slate-600" />
                      <span>{branch}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    </button>

                    {showBranchMenu && (
                      <div className="glass-surface-strong absolute left-0 top-full z-20 mt-1.5 w-60 rounded-2xl p-2">
                        <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-600">
                          Changer ou créer une branche
                        </p>
                        <div className="max-h-36 overflow-y-auto divide-y divide-[#f1f5f9]">
                          {branches.map((b) => (
                            <button
                              key={b}
                              type="button"
                              onClick={() => {
                                setBranch(b);
                                setShowBranchMenu(false);
                              }}
                              className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-xs text-[#1f2328] hover:bg-[#f6f8fa] cursor-pointer"
                            >
                              <Check
                                className={`h-3.5 w-3.5 ${
                                  b === branch ? 'text-blue-600 opacity-100' : 'opacity-0'
                                }`}
                              />
                              <span className="truncate font-mono">{b}</span>
                            </button>
                          ))}
                        </div>
                        <form
                          onSubmit={handleCreateBranch}
                          className="mt-2 flex gap-1.5 border-t border-[#eaeef2] pt-2"
                        >
                          <input
                            type="text"
                            value={newBranchName}
                            onChange={(e) => setNewBranchName(e.target.value)}
                            placeholder="Nouvelle branche..."
                            className="min-w-0 flex-1 rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-2 py-1 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-md bg-[#1f883d] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1a7f37] cursor-pointer"
                          >
                            +
                          </button>
                        </form>
                      </div>
                    )}
                  </div>

                  <span className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-600">
                    <GitBranch className="h-3.5 w-3.5 text-slate-400" />
                    <strong className="text-[#1f2328]">{branches.length}</strong> branche
                    {branches.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingFile((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-xs font-semibold text-[#1f2328] hover:bg-[#f3f4f6] cursor-pointer"
                  >
                    <FilePlus2 className="h-3.5 w-3.5 text-slate-600" />
                    Ajouter un fichier
                  </button>

                  {/* <> Code dropdown */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCodeMenu((v) => !v);
                        setShowBranchMenu(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#1f883d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a7f37] cursor-pointer"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      Code
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>

                    {showCodeMenu && (
                      <div className="glass-surface-strong absolute right-0 top-full z-20 mt-1.5 w-64 rounded-2xl p-2 space-y-1">
                        <button
                          type="button"
                          onClick={handleDownloadZip}
                          disabled={isZipping}
                          className="flex w-full items-center gap-2 rounded-md bg-blue-50/70 px-2.5 py-2 text-left text-xs font-semibold text-blue-700 hover:bg-blue-100/70 disabled:opacity-60 cursor-pointer"
                        >
                          <FileArchive className="h-3.5 w-3.5 text-blue-600" />
                          {isZipping ? 'Création du ZIP...' : 'Télécharger en .ZIP (fichiers séparés)'}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadBundled}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#1f2328] hover:bg-[#f6f8fa] cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5 text-slate-600" />
                          Télécharger le site (.html compilé)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleCopy(
                              bundleRepo(effectiveFiles),
                              'bundle',
                              'Code compilé copié dans le presse-papiers.'
                            );
                            setShowCodeMenu(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-[#1f2328] hover:bg-[#f6f8fa] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5 text-slate-500" />
                          Copier le bundle HTML/CSS/JS
                        </button>
                        <div className="border-t border-[#eaeef2] pt-1.5 mt-1">
                          <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            Charger un dépôt modèle
                          </p>
                          {REPO_TEMPLATES.map((tpl) => (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => handleLoadTemplate(tpl.id)}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-[#f6f8fa] cursor-pointer"
                            >
                              <span>{tpl.label}</span>
                              <span className="font-mono text-[10px] text-slate-400">
                                {tpl.name}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Inline Create New File bar */}
              {isAddingFile && (
                <form
                  onSubmit={handleCreateFile}
                  className="glow-rainbow-blue-sm flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-[#f6f8fa] p-3"
                >
                  <span className="font-mono text-xs text-slate-500">{repoName} /</span>
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="Nom du fichier (ex. app.js, theme.css)..."
                    autoFocus
                    className="min-w-[180px] flex-1 rounded-md border border-[#d0d7de] bg-white px-2.5 py-1.5 text-xs text-[#1f2328] focus:border-blue-500 focus:outline-none"
                  />
                  <select
                    aria-label="Extension"
                    value={newFileLang}
                    onChange={(e) => setNewFileLang(e.target.value as RepoFileLang)}
                    className="rounded-md border border-[#d0d7de] bg-white px-2 py-1.5 text-xs text-[#1f2328]"
                  >
                    <option value="html">.html</option>
                    <option value="css">.css</option>
                    <option value="js">.js</option>
                    <option value="md">.md</option>
                    <option value="json">.json</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-md bg-[#1f883d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a7f37] cursor-pointer"
                  >
                    Créer &amp; ouvrir
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingFile(false)}
                    className="rounded-md border border-[#d0d7de] bg-white p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                    aria-label="Annuler"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}

              {/* ROOT REPO FILE TABLE OR OPEN FILE VIEW */}
              {!selectedFile ? (
                <>
                  {/* GitHub File Explorer Table */}
                  <div className="overflow-hidden rounded-lg border border-[#d0d7de] bg-white">
                    {/* Top commit strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d0d7de] bg-[#f6f8fa] px-4 py-2.5 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-[10px] font-bold text-white shrink-0">
                          B
                        </span>
                        <span className="font-semibold text-[#1f2328]">blokstudio</span>
                        <span className="truncate text-slate-600">
                          {latestCommit?.message || 'Initial commit'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRepoTab('commits')}
                        className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 cursor-pointer shrink-0"
                      >
                        <span className="font-mono">{latestCommit?.sha}</span>
                        <span>· {latestCommit ? formatRelative(latestCommit.createdAt) : ''}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1f2328]">
                          <History className="h-3.5 w-3.5" />
                          {commits.length}
                        </span>
                      </button>
                    </div>

                    {/* File rows */}
                    <ul className="divide-y divide-[#eaeef2]">
                      {files.map((file) => (
                        <li
                          key={file.id}
                          className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[200px_minmax(0,1fr)_120px] items-center gap-3 px-4 py-2.5 text-xs hover:bg-[#f6f8fa] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => openFile(file, false)}
                            className="flex min-w-0 items-center gap-2.5 text-left text-[#1f2328] hover:text-blue-600 hover:underline cursor-pointer"
                          >
                            <FileIcon lang={file.language} />
                            <span className="truncate font-medium">{file.name}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openFile(file, false)}
                            className="hidden sm:block truncate text-left text-slate-500 hover:text-blue-600 cursor-pointer"
                          >
                            {file.lastMessage}
                          </button>

                          <div className="flex items-center justify-end gap-2 text-slate-500 tabular-nums">
                            <span className="hidden sm:inline">{formatRelative(file.updatedAt)}</span>
                            <button
                              type="button"
                              onClick={() => openFile(file, true)}
                              title={`Modifier ${file.name}`}
                              className="rounded p-1 text-slate-400 hover:bg-white hover:text-blue-600 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* README Card */}
                  {readmeFile && (
                    <article className="overflow-hidden rounded-lg border border-[#d0d7de] bg-white">
                      <div className="flex items-center justify-between border-b border-[#d0d7de] bg-[#f6f8fa] px-4 py-2.5">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1f2328]">
                          <BookOpen className="h-4 w-4 text-slate-500" />
                          README.md
                        </div>
                        <button
                          type="button"
                          onClick={() => openFile(readmeFile, true)}
                          className="rounded p-1 text-slate-500 hover:bg-white hover:text-blue-600 cursor-pointer"
                          title="Modifier README.md"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="p-6">{renderMarkdownSimple(readmeFile.content)}</div>
                    </article>
                  )}
                </>
              ) : (
                /* Open File Blob / Edit View */
                <div className="space-y-4">
                  {/* Breadcrumb bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFileId(null);
                          setIsEditingFile(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-2.5 py-1 text-slate-700 hover:bg-white hover:text-blue-600 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Fichiers
                      </button>
                      <span className="text-blue-600 font-medium">{repoName}</span>
                      <span className="text-slate-400">/</span>
                      <span className="font-mono font-semibold text-[#1f2328] truncate">
                        {selectedFile.name}
                      </span>
                      {hasUncommittedEdit && (
                        <span className="text-[11px] font-medium text-amber-700">
                          · Modifié
                        </span>
                      )}
                    </div>

                    {/* Quick switch chips for sibling files */}
                    <div className="flex flex-wrap items-center gap-1">
                      {files.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => openFile(f, isEditingFile)}
                          className={`rounded-md border px-2 py-0.5 font-mono text-[11px] cursor-pointer transition-colors ${
                            f.id === selectedFile.id
                              ? 'border-blue-300 bg-blue-50 text-blue-700 font-semibold'
                              : 'border-[#d0d7de] bg-white text-slate-600 hover:text-[#1f2328]'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* File Viewer / Editor Container */}
                  <div className="overflow-hidden rounded-lg border border-[#d0d7de] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d0d7de] bg-[#f6f8fa] px-3 py-2">
                      <div className="inline-flex items-center rounded-md border border-[#d0d7de] bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => setIsEditingFile(false)}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            !isEditingFile
                              ? 'bg-[#eaeef2] text-[#1f2328] font-semibold'
                              : 'text-slate-600 hover:text-[#1f2328]'
                          }`}
                        >
                          <Eye className="h-3 w-3" />
                          Code
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftContent(selectedFile.content);
                            setCommitMessage(`Mise à jour de ${selectedFile.name}`);
                            setIsEditingFile(true);
                          }}
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            isEditingFile
                              ? 'bg-[#eaeef2] text-[#1f2328] font-semibold'
                              : 'text-slate-600 hover:text-[#1f2328]'
                          }`}
                        >
                          <Edit3 className="h-3 w-3" />
                          Modifier
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isEditingFile && (
                          <button
                            type="button"
                            onClick={() => setSplitWithPreview((s) => !s)}
                            title="Afficher l’aperçu côte à côte"
                            className={`hidden md:inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                              splitWithPreview
                                ? 'border-blue-300 bg-blue-50 text-blue-700'
                                : 'border-[#d0d7de] bg-white text-slate-600'
                            }`}
                          >
                            <Columns2 className="h-3 w-3" />
                            Split
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => runPreview(false)}
                          title="Exécuter pour voir l’aperçu (Ctrl+Entrée)"
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer ${
                            hasUnrunChanges
                              ? 'bg-emerald-600 ring-2 ring-sky-300/70 hover:bg-emerald-500'
                              : 'bg-[#1f883d] hover:bg-[#1a7f37]'
                          }`}
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Play
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              isEditingFile ? draftContent : selectedFile.content,
                              selectedFile.id,
                              `Contenu de « ${selectedFile.name} » copié.`
                            )
                          }
                          title="Copier le fichier"
                          className="rounded-md border border-[#d0d7de] bg-white p-1.5 text-slate-600 hover:text-[#1f2328] cursor-pointer"
                        >
                          {copiedKey === selectedFile.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteFile(selectedFile)}
                          title="Supprimer le fichier"
                          className="rounded-md border border-[#d0d7de] bg-white p-1.5 text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isEditingFile ? (
                      <div
                        className={`grid grid-cols-1 ${
                          splitWithPreview ? 'xl:grid-cols-2' : ''
                        }`}
                      >
                        <div
                          className={`relative flex min-h-[420px] max-h-[540px] overflow-hidden bg-white ${
                            splitWithPreview ? 'border-b border-[#d0d7de] xl:border-b-0 xl:border-r' : ''
                          }`}
                        >
                          <div
                            ref={gutterRef}
                            aria-hidden="true"
                            className="select-none overflow-hidden border-r border-[#eaeef2] bg-[#f6f8fa] px-3 py-3 text-right font-mono text-xs leading-6 text-slate-400 tabular-nums"
                          >
                            {codeLineNumbers.map((num) => (
                              <div key={num}>{num}</div>
                            ))}
                          </div>
                          <textarea
                            value={draftContent}
                            onChange={(e) => setDraftContent(e.target.value)}
                            onKeyDown={handleEditorKeyDown}
                            onScroll={(e) => {
                              if (gutterRef.current) {
                                gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                              }
                            }}
                            spellCheck={false}
                            aria-label={`Modifier ${selectedFile.name}`}
                            className="min-h-[420px] w-full flex-1 resize-none overflow-auto bg-white p-3 font-mono text-xs leading-6 text-[#1f2328] caret-blue-600 focus:outline-none"
                          />
                        </div>

                        {splitWithPreview && (
                          <div className="flex min-h-[420px] flex-col bg-white">
                            <div className="flex items-center justify-between border-b border-[#eaeef2] bg-[#f6f8fa] px-3 py-1.5 text-[11px] text-slate-600">
                              <span className="font-medium">Aperçu en direct</span>
                              <span className="font-mono text-[10px] text-slate-400">sandbox</span>
                            </div>
                            <iframe
                              key={iframeKey}
                              title="Aperçu en direct du dépôt"
                              srcDoc={previewCode}
                              sandbox="allow-scripts"
                              className="min-h-[390px] w-full flex-1 bg-white"
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Read-only GitHub blob view with line numbers */
                      <div className="flex max-h-[540px] overflow-auto bg-white">
                        <div
                          aria-hidden="true"
                          className="select-none border-r border-[#eaeef2] bg-[#f6f8fa] px-3 py-3 text-right font-mono text-xs leading-6 text-slate-400 tabular-nums"
                        >
                          {codeLineNumbers.map((num) => (
                            <div key={num}>{num}</div>
                          ))}
                        </div>
                        <pre className="flex-1 overflow-x-auto p-3 font-mono text-xs leading-6 text-[#1f2328]">
                          <code>{selectedFile.content}</code>
                        </pre>
                      </div>
                    )}
                  </div>

                  {/* GitHub Commit changes box */}
                  {isEditingFile && (
                    <form
                      onSubmit={handleCommitFile}
                      className="rounded-lg border border-[#d0d7de] bg-[#f6f8fa] p-4 space-y-3"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#1f2328]">
                        <GitCommitHorizontal className="h-4 w-4 text-emerald-600" />
                        Valider les modifications (Commit sur <span className="font-mono">{branch}</span>)
                      </div>
                      <input
                        type="text"
                        value={commitMessage}
                        onChange={(e) => setCommitMessage(e.target.value)}
                        placeholder={`Mise à jour de ${selectedFile.name}`}
                        className="w-full rounded-md border border-[#d0d7de] bg-white px-3 py-2 text-xs text-[#1f2328] focus:border-blue-500 focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={commitDetail}
                        onChange={(e) => setCommitDetail(e.target.value)}
                        placeholder="Description détaillée (optionnel)..."
                        className="w-full resize-none rounded-md border border-[#d0d7de] bg-white px-3 py-2 text-xs text-[#1f2328] focus:border-blue-500 focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDraftContent(selectedFile.content);
                            setIsEditingFile(false);
                          }}
                          className="rounded-md border border-[#d0d7de] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1f2328] hover:bg-[#f3f4f6] cursor-pointer"
                        >
                          Annuler
                        </button>
                        <button
                          type="submit"
                          className="rounded-md bg-[#1f883d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1a7f37] cursor-pointer"
                        >
                          Valider le commit
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Right GitHub Sidebar: À propos & Langages */}
            <aside className="space-y-5 lg:border-l lg:border-[#eaeef2] lg:pl-6">
              <div>
                <h3 className="text-sm font-semibold text-[#1f2328]">À propos</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {['html', 'css', 'javascript', 'blokstudio'].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#ddf4ff] px-2.5 py-0.5 text-[11px] font-medium text-[#0969da]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Star className="h-3.5 w-3.5 text-slate-400" />
                    <strong className="text-[#1f2328] tabular-nums">{starsCount}</strong> étoile
                    {starsCount > 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center gap-2">
                    <GitFork className="h-3.5 w-3.5 text-slate-400" />
                    <strong className="text-[#1f2328] tabular-nums">{forksCount}</strong> fork
                    {forksCount > 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center gap-2">
                    <History className="h-3.5 w-3.5 text-slate-400" />
                    <strong className="text-[#1f2328] tabular-nums">{commits.length}</strong> commit
                    {commits.length > 1 ? 's' : ''}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#eaeef2] pt-4">
                <h3 className="text-sm font-semibold text-[#1f2328]">Langages</h3>
                <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[#eaeef2]">
                  {languageStats.map((s) => (
                    <div
                      key={s.lang}
                      style={{
                        width: `${s.pct}%`,
                        backgroundColor: LANG_INFO[s.lang].barColor,
                      }}
                      title={`${LANG_INFO[s.lang].label} ${s.pct}%`}
                    />
                  ))}
                </div>
                <ul className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs">
                  {languageStats.map((s) => (
                    <li key={s.lang} className="flex items-center gap-1.5 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: LANG_INFO[s.lang].barColor }}
                      />
                      <span className="font-semibold text-[#1f2328]">
                        {LANG_INFO[s.lang].label}
                      </span>
                      <span className="tabular-nums">{s.pct}%</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#eaeef2] pt-4">
                <button
                  type="button"
                  onClick={() => runPreview(true)}
                  className="glow-rainbow-blue-sm flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50/60 cursor-pointer transition-colors"
                >
                  <Play className="h-3.5 w-3.5 fill-current text-emerald-600" />
                  Ouvrir l’aperçu en direct
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: LIVE PREVIEW */}
        {repoTab === 'preview' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2">
              <div className="flex items-center gap-2 min-w-0 text-xs">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate font-mono text-slate-600">
                  blokstudio.app / {branch} / {repoName} / index.html
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-md border border-[#d0d7de] bg-white p-0.5">
                  {[
                    { id: 'desktop' as const, label: 'Bureau', icon: Monitor },
                    { id: 'tablet' as const, label: 'Tablette', icon: Tablet },
                    { id: 'mobile' as const, label: 'Mobile', icon: Smartphone },
                  ].map((d) => {
                    const Icon = d.icon;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setPreviewWidth(d.id)}
                        title={d.label}
                        className={`rounded px-2 py-1 text-xs cursor-pointer ${
                          previewWidth === d.id
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-slate-500 hover:text-[#1f2328]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => runPreview(true)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#1f883d] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1a7f37] cursor-pointer"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Recharger
                </button>
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={isZipping}
                  title="Télécharger tous les fichiers séparés en archive ZIP"
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50/70 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100/70 disabled:opacity-60 cursor-pointer"
                >
                  <FileArchive className="h-3 w-3" />
                  {isZipping ? '...' : 'ZIP'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBundled}
                  title="Télécharger un fichier HTML unique compilé"
                  className="inline-flex items-center gap-1 rounded-md border border-[#d0d7de] bg-white px-3 py-1 text-xs font-medium text-[#1f2328] hover:bg-[#f3f4f6] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  .html
                </button>
              </div>
            </div>

            <div className="flex justify-center rounded-xl border border-[#d0d7de] bg-[#eef2f6] p-3 sm:p-5">
              <div
                className={`glow-rainbow-blue overflow-hidden rounded-lg border border-[#cbd5e1] bg-white transition-all duration-200 ${
                  previewWidth === 'mobile'
                    ? 'w-[375px] max-w-full'
                    : previewWidth === 'tablet'
                    ? 'w-[768px] max-w-full'
                    : 'w-full'
                }`}
              >
                <iframe
                  key={iframeKey}
                  title="Aperçu complet du dépôt Web"
                  srcDoc={previewCode}
                  sandbox="allow-scripts"
                  className="h-[520px] w-full bg-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COMMITS HISTORY */}
        {repoTab === 'commits' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#1f2328]">
                <GitCommitHorizontal className="h-4 w-4 text-slate-500" />
                Historique des commits ({commits.length})
              </h3>
              <span className="rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-2.5 py-1 font-mono text-xs text-slate-700">
                {branch}
              </span>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#d0d7de] bg-white divide-y divide-[#eaeef2]">
              {commits.map((commit, idx) => (
                <div
                  key={commit.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#f6f8fa]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1f2328]">{commit.message}</p>
                    {commit.detail && (
                      <p className="mt-0.5 text-xs text-slate-600">{commit.detail}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{commit.author}</span> ·{' '}
                      {formatRelative(commit.createdAt)} · branche{' '}
                      <span className="font-mono">{commit.branch}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-2.5 py-1 font-mono text-xs text-slate-700">
                      {commit.sha}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleRestoreCommit(commit)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#d0d7de] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restaurer
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {repoTab === 'settings' && (
          <div className="max-w-2xl space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned =
                  settingsName
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9_-]+/g, '-') || 'projet-web';
                setRepoName(cleaned);
                setDescription(settingsDesc.trim() || 'Dépôt Web StudioCrea.');
                addToast('Paramètres du dépôt mis à jour.');
              }}
              className="space-y-4 rounded-lg border border-[#d0d7de] bg-white p-5"
            >
              <h3 className="text-sm font-semibold text-[#1f2328]">Général</h3>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Nom du dépôt
                </label>
                <input
                  type="text"
                  value={settingsName}
                  onChange={(e) => setSettingsName(e.target.value)}
                  className="w-full rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 font-mono text-xs text-[#1f2328] focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={settingsDesc}
                  onChange={(e) => setSettingsDesc(e.target.value)}
                  className="w-full rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-xs text-[#1f2328] focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-md bg-[#1f883d] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1a7f37] cursor-pointer"
              >
                Enregistrer
              </button>
            </form>

            <div className="space-y-3 rounded-lg border border-[#d0d7de] bg-white p-5">
              <h3 className="text-sm font-semibold text-[#1f2328]">Modèles de dépôt</h3>
              <p className="text-xs text-slate-600">
                Remplacez le dépôt actuel par un modèle HTML / CSS / JS prêt à l’emploi.
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {REPO_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplate(tpl.id)}
                    className="rounded-lg border border-[#d0d7de] bg-[#f6f8fa] p-3 text-left hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#1f2328]">{tpl.label}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-slate-500">{tpl.name}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});

GitHubRepoEditor.displayName = 'GitHubRepoEditor';
