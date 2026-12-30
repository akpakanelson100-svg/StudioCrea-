import React, { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  Play,
  PlugZap,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  McpClientPreset,
  STUDIO_MCP_TOOLS,
  buildClientConfigSnippet,
  buildDefaultMcpUrl,
  buildManualSystemPrompt,
  buildOpenApiUrl,
  extractMcpChannel,
  generateMcpToken,
  isSafeHttpUrl,
  parseManualMcpCommand,
} from '../utils/mcpTools';

type ModalTab = 'connect' | 'tools' | 'bridge';

const CLIENT_PRESETS: { id: McpClientPreset; label: string }[] = [
  { id: 'chatgpt', label: 'ChatGPT' },
  { id: 'claude', label: 'Claude' },
  { id: 'cursor', label: 'Cursor / VS Code' },
  { id: 'custom', label: 'cURL / Autre' },
];

export const McpModal: React.FC = () => {
  const {
    isMcpModalOpen,
    closeMcpModal,
    mcpConfig,
    updateMcpConfig,
    mcpToken,
    setMcpToken,
    regenerateMcpCredentials,
    executeMcpAction,
    addToast,
  } = useStudio();

  const [activeTab, setActiveTab] = useState<ModalTab>('connect');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showToken, setShowToken] = useState(false);
  const [testingPing, setTestingPing] = useState(false);
  const [manualInput, setManualInput] = useState(() =>
    JSON.stringify(
      {
        tool: 'open_canvas_design',
        arguments: STUDIO_MCP_TOOLS.find((t) => t.name === 'open_canvas_design')?.sampleArgs ?? {},
      },
      null,
      2
    )
  );
  const [manualError, setManualError] = useState<string | null>(null);

  if (!isMcpModalOpen) return null;

  const urlValid = isSafeHttpUrl(mcpConfig.customUrl);
  const activeChannel = extractMcpChannel(mcpConfig.customUrl);
  const activeApiPath = activeChannel ? `/api/mcp/${activeChannel}` : '/api/mcp';
  const configSnippet = buildClientConfigSnippet(
    mcpConfig.activeClientPreset,
    mcpConfig.serverName,
    mcpConfig.customUrl,
    mcpToken.trim().length > 0
  );
  const openApiUrl = buildOpenApiUrl(mcpConfig.customUrl);

  const handleCopy = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      addToast(message, 'success');
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      addToast('Impossible de copier automatiquement. Sélectionnez le texte manuellement.', 'warning');
    }
  };

  const handleGenerateLocalToken = () => {
    setMcpToken(generateMcpToken());
    setShowToken(true);
    addToast('Nouveau jeton généré en mémoire (non enregistré dans le navigateur).', 'info');
  };

  const handleRegenerateAll = () => {
    regenerateMcpCredentials();
    setShowToken(true);
    addToast('Nouvelle URL MCP et nouveau jeton générés.', 'success');
  };

  const handleTestLocalEndpoint = async () => {
    setTestingPing(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (mcpToken.trim()) {
        headers.Authorization = `Bearer ${mcpToken.trim()}`;
      }
      const res = await fetch(activeApiPath, {
        method: 'POST',
        headers,
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
      });
      if (res.status === 401) {
        addToast(`Jeton Bearer requis ou invalide pour ${activeApiPath}.`, 'error');
        return;
      }
      if (!res.ok) {
        addToast(`Le serveur MCP a répondu (${res.status}).`, 'error');
        return;
      }
      addToast(`Connexion vérifiée avec ${activeApiPath}.`, 'success');
    } catch {
      addToast('Serveur MCP injoignable pour le moment.', 'error');
    } finally {
      setTestingPing(false);
    }
  };

  const handleRunManualCommand = () => {
    setManualError(null);
    const parsed = parseManualMcpCommand(manualInput);
    if (!parsed.ok) {
      setManualError(parsed.error);
      return;
    }
    const result = executeMcpAction(parsed.tool, parsed.arguments);
    if (!result.ok) {
      setManualError(result.message);
      return;
    }
    addToast(result.message, 'success');
    if (parsed.tool !== 'list_designs') {
      closeMcpModal();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/22 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mcp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeMcpModal();
      }}
    >
      <div className="glass-surface-strong glow-rainbow-blue-lg flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="glass-header flex items-center justify-between border-b px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="liquid-glass-fab flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-indigo-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="mcp-modal-title"
                className="truncate text-base font-bold tracking-tight text-[#0f172a]"
              >
                AI · MCP Personnalisé
              </h2>
              <p className="truncate text-xs text-slate-600">
                Connectez manuellement ChatGPT, Claude ou votre IA à StudioCrea
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeMcpModal}
            aria-label="Fermer"
            className="glass-subtle rounded-xl p-2 text-slate-500 hover:text-[#0f172a] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1.5 border-b border-white/50 px-5 py-2.5 sm:px-6">
          {[
            { id: 'connect' as ModalTab, label: 'Connexion', icon: PlugZap },
            { id: 'tools' as ModalTab, label: 'Outils MCP', icon: Wrench },
            { id: 'bridge' as ModalTab, label: 'Pont manuel', icon: Terminal },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'liquid-glass-pill text-indigo-700'
                    : 'text-slate-600 hover:bg-white/40 hover:text-[#0f172a]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 sm:p-6">
          {activeTab === 'connect' && (
            <>
              {/* Client selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                {CLIENT_PRESETS.map((preset) => {
                  const selected = mcpConfig.activeClientPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateMcpConfig({ activeClientPreset: preset.id })}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'glass-subtle text-slate-700 hover:bg-white/55'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Endpoint settings */}
              <div className="glass-subtle rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-700">
                        URL du serveur MCP
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(mcpConfig.customUrl, 'url', 'URL MCP copiée.')
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        {copiedKey === 'url' ? (
                          <>
                            <Check className="h-3 w-3" /> Copiée
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copier l’URL
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="url"
                      value={mcpConfig.customUrl}
                      onChange={(e) => updateMcpConfig({ customUrl: e.target.value })}
                      placeholder={buildDefaultMcpUrl()}
                      className={`glass-input w-full rounded-xl px-3 py-2 text-xs font-mono text-[#0f172a] focus:outline-none ${
                        !urlValid ? 'border-rose-400' : ''
                      }`}
                    />
                    {!urlValid && (
                      <p className="mt-1 text-[11px] text-rose-600">
                        Utilisez une URL commençant par https:// ou http://.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nom du connecteur
                    </label>
                    <input
                      type="text"
                      value={mcpConfig.serverName}
                      onChange={(e) => updateMcpConfig({ serverName: e.target.value })}
                      placeholder="studiocrea-mcp"
                      className="glass-input w-full rounded-xl px-3 py-2 text-xs font-mono text-[#0f172a] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Jeton Bearer (gardé en mémoire uniquement)
                    </label>
                    <div className="flex items-center gap-3">
                      {mcpToken.trim() && (
                        <button
                          type="button"
                          onClick={() => handleCopy(mcpToken, 'token', 'Jeton MCP copié.')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-indigo-700 cursor-pointer"
                        >
                          {copiedKey === 'token' ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" /> Copié
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copier
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleGenerateLocalToken}
                        className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        Nouveau jeton
                      </button>
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type={showToken ? 'text' : 'password'}
                      value={mcpToken}
                      onChange={(e) => setMcpToken(e.target.value)}
                      placeholder="Correspond à MCP_AUTH_TOKEN côté serveur"
                      autoComplete="off"
                      className="glass-input w-full rounded-xl py-2 pl-3 pr-10 text-xs font-mono text-[#0f172a] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((prev) => !prev)}
                      aria-label={showToken ? 'Masquer le jeton' : 'Afficher le jeton'}
                      className="absolute right-2.5 text-slate-500 hover:text-[#0f172a] cursor-pointer"
                    >
                      {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRegenerateAll}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer shadow-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Régénérer URL &amp; jeton
                    </button>
                    <button
                      type="button"
                      onClick={() => updateMcpConfig({ customUrl: buildDefaultMcpUrl() })}
                      className="text-[11px] font-medium text-slate-600 hover:text-indigo-700 cursor-pointer"
                    >
                      URL par défaut
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestLocalEndpoint}
                    disabled={testingPing}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/75 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-white border border-white/80 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${testingPing ? 'animate-spin' : ''}`} />
                    Vérifier {activeApiPath}
                  </button>
                </div>
              </div>

              {/* Copyable config block */}
              <div className="glass-subtle overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between border-b border-white/55 px-4 py-2.5">
                  <span className="text-xs font-semibold text-[#0f172a]">
                    {mcpConfig.activeClientPreset === 'chatgpt'
                      ? 'Configuration Connecteur / Custom GPT (ChatGPT)'
                      : mcpConfig.activeClientPreset === 'claude'
                        ? 'claude_desktop_config.json'
                        : mcpConfig.activeClientPreset === 'cursor'
                          ? '.cursor/mcp.json'
                          : 'Commande de test JSON-RPC'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(configSnippet, 'config', 'Configuration MCP copiée.')
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                  >
                    {copiedKey === 'config' ? (
                      <>
                        <Check className="h-3 w-3" /> Copié
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copier
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-h-48 overflow-auto p-4 text-[11.5px] leading-relaxed font-mono text-slate-800">
                  {configSnippet}
                </pre>
              </div>

              {/* ChatGPT OpenAPI shortcut */}
              {mcpConfig.activeClientPreset === 'chatgpt' && (
                <div className="glass-subtle flex flex-col gap-2 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0f172a]">
                      Schéma OpenAPI pour ChatGPT Actions
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-600">{openApiUrl}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(openApiUrl, 'openapi', 'Lien OpenAPI copié.')
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white/80 border border-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-white cursor-pointer"
                    >
                      {copiedKey === 'openapi' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copier URL
                    </button>
                    <a
                      href={isSafeHttpUrl(openApiUrl) ? openApiUrl : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-white/80 border border-white px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-white"
                      aria-label="Ouvrir le schéma OpenAPI"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {/* Live sync toggle */}
              <div className="glass-subtle flex items-center justify-between gap-4 rounded-2xl p-4">
                <div>
                  <p className="text-xs font-semibold text-[#0f172a]">
                    Réception automatique des actions IA
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Exécute en direct dans StudioCrea les appels envoyés par ChatGPT ou Claude sur{' '}
                    <span className="font-mono">/api/mcp</span>.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mcpConfig.liveSyncEnabled}
                  onClick={() =>
                    updateMcpConfig({ liveSyncEnabled: !mcpConfig.liveSyncEnabled })
                  }
                  className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors cursor-pointer ${
                    mcpConfig.liveSyncEnabled
                      ? 'bg-indigo-600 border-indigo-500'
                      : 'bg-slate-300/70 border-white/80'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5.5 w-5.5 rounded-full bg-white shadow-xs transition-transform ${
                      mcpConfig.liveSyncEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-white/35 border border-white/65 px-3.5 py-2.5 text-[11px] text-slate-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>
                  Pour sécuriser l’endpoint public avant partage, définissez la variable serveur{' '}
                  <span className="font-mono font-semibold text-slate-800">MCP_AUTH_TOKEN</span>{' '}
                  dans les secrets du projet. Aucun jeton n’est enregistré dans le navigateur.
                </span>
              </div>
            </>
          )}

          {activeTab === 'tools' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {STUDIO_MCP_TOOLS.map((tool) => (
                <div
                  key={tool.name}
                  className="glass-subtle flex flex-col justify-between gap-3 rounded-2xl p-3.5"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#0f172a]">{tool.label}</p>
                    <p className="font-mono text-[11px] text-indigo-700">{tool.name}</p>
                    <p className="text-[11.5px] leading-snug text-slate-600">
                      {tool.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = executeMcpAction(tool.name, tool.sampleArgs);
                        addToast(res.message, res.ok ? 'success' : 'error');
                        if (res.ok && tool.name !== 'list_designs') closeMcpModal();
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                      Tester
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const snippet = JSON.stringify(
                          { tool: tool.name, arguments: tool.sampleArgs },
                          null,
                          2
                        );
                        setManualInput(snippet);
                        setActiveTab('bridge');
                      }}
                      className="rounded-xl bg-white/75 border border-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-white cursor-pointer"
                    >
                      JSON
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'bridge' && (
            <div className="space-y-3">
              <div className="glass-subtle flex flex-col gap-2.5 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#0f172a]">
                    1. Copiez le prompt système dans ChatGPT
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Fonctionne même sans connecteur payant : votre IA renvoie une commande JSON
                    prête à coller ici.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      buildManualSystemPrompt(),
                      'prompt',
                      'Prompt système MCP copié pour votre IA.'
                    )
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white/85 border border-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-white cursor-pointer"
                >
                  {copiedKey === 'prompt' ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Prompt copié
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copier le prompt
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  2. Collez la réponse JSON de votre IA
                </label>
                <textarea
                  value={manualInput}
                  onChange={(e) => {
                    setManualInput(e.target.value);
                    if (manualError) setManualError(null);
                  }}
                  rows={10}
                  spellCheck={false}
                  className="glass-input w-full rounded-2xl p-3.5 font-mono text-[11.5px] leading-relaxed text-[#0f172a] focus:outline-none"
                  placeholder='{ "tool": "open_html_project", "arguments": { ... } }'
                />
                {manualError && (
                  <p className="mt-1.5 text-xs font-medium text-rose-600">{manualError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManualInput('')}
                  className="rounded-xl bg-white/60 border border-white/80 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-white cursor-pointer"
                >
                  Effacer
                </button>
                <button
                  type="button"
                  onClick={handleRunManualCommand}
                  className="glow-rainbow-blue-sm inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  Exécuter dans StudioCrea
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
