import React from 'react';
import { X } from 'lucide-react';

export interface EditorRailItem<T extends string = string> {
  id: T;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface StudioEditorShellProps<T extends string> {
  railItems: EditorRailItem<T>[];
  activeRail: T | null;
  onSelectRail: (id: T | null) => void;
  drawerTitle?: string;
  drawerContent?: React.ReactNode;
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  stageClassName?: string;
  children: React.ReactNode;
}

export function StudioEditorShell<T extends string>({
  railItems,
  activeRail,
  onSelectRail,
  drawerTitle,
  drawerContent,
  toolbarLeft,
  toolbarRight,
  stageClassName = 'flex flex-1 flex-col items-center justify-center p-4 sm:p-8 lg:p-10',
  children,
}: StudioEditorShellProps<T>) {
  const activeItem = railItems.find((item) => item.id === activeRail);

  const handleToggleRail = (id: T) => {
    onSelectRail(activeRail === id ? null : id);
  };

  return (
    <main className="flex min-h-[calc(100vh-4rem)] flex-col bg-transparent lg:flex-row">
      {/* Barre verticale cristalline d'icônes (style Canva) */}
      <aside className="glass-surface flex flex-row overflow-x-auto border-y-0 border-l-0 lg:w-[80px] lg:shrink-0 lg:flex-col lg:border-b-0 lg:py-3">
        {railItems.map((item) => {
          const Icon = item.icon;
          const active = activeRail === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleToggleRail(item.id)}
              className={`flex min-w-[74px] flex-col items-center justify-center gap-1 px-2 py-3 text-[11px] font-medium transition-all cursor-pointer shrink-0 lg:min-w-0 lg:py-3.5 ${
                active
                  ? 'liquid-glass-pill mx-1 my-0.5 rounded-2xl text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:bg-white/45 hover:text-[#162033]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Tiroir repliable des éléments */}
      {activeRail && (
        <section className="glass-surface flex w-full flex-col border-y-0 border-l-0 lg:w-[278px] lg:shrink-0">
          <div className="glass-header flex items-center justify-between border-b px-4 py-3">
            <h2 className="text-sm font-semibold text-[#0f172a] truncate">
              {drawerTitle ?? activeItem?.label}
            </h2>
            <button
              type="button"
              onClick={() => onSelectRail(null)}
              aria-label="Fermer le panneau"
              className="rounded-lg p-1 text-slate-500 hover:bg-white/60 hover:text-slate-800 cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[290px] overflow-y-auto p-4 lg:max-h-[calc(100vh-8rem)]">
            {drawerContent}
          </div>
        </section>
      )}

      {/* Scène principale : barre contextuelle + zone de travail */}
      <div className="flex min-w-0 flex-1 flex-col">
        {(toolbarLeft || toolbarRight) && (
          <div className="glass-header flex min-h-[56px] flex-wrap items-center justify-between gap-3 border-b px-4 py-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {toolbarLeft}
            </div>
            {toolbarRight && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {toolbarRight}
              </div>
            )}
          </div>
        )}

        <section className={stageClassName}>{children}</section>
      </div>
    </main>
  );
}
