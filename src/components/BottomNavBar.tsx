import React from 'react';
import { Box, Home, Palette, Puzzle, Sparkles } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { PageId } from '../types/studio';

interface NavTab {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const LEFT_TABS: NavTab[] = [
  { id: 'home', label: 'Accueil', icon: Home },
  { id: 'scratch', label: 'Scratch', icon: Puzzle },
];

const RIGHT_TABS: NavTab[] = [
  { id: 'block', label: 'Block', icon: Box },
  { id: 'canvas', label: 'Canvas', icon: Palette },
];

export const BottomNavBar: React.FC = () => {
  const { activePage, navigate, openMcpModal } = useStudio();

  const renderTab = (tab: NavTab) => {
    const Icon = tab.icon;
    const isActive = activePage === tab.id;
    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => navigate(tab.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative z-10 flex h-12 flex-col items-center justify-center gap-0.5 rounded-full px-1 transition-all duration-200 cursor-pointer ${
          isActive
            ? 'liquid-glass-pill text-indigo-700'
            : 'text-slate-600/90 hover:bg-white/45 hover:text-[#0f172a]'
        }`}
      >
        <Icon
          className={`h-[19px] w-[19px] transition-transform duration-200 ${
            isActive ? 'scale-105 text-indigo-600' : ''
          }`}
          strokeWidth={isActive ? 2.35 : 1.85}
        />
        <span
          className={`text-[10.5px] leading-tight whitespace-nowrap ${
            isActive ? 'font-semibold text-[#0f172a]' : 'font-medium'
          }`}
        >
          {tab.label}
        </span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Navigation rapide en bas"
        className="liquid-glass-dock pointer-events-auto grid h-[64px] w-full max-w-[460px] grid-cols-5 items-center gap-1 rounded-full px-2"
      >
        {LEFT_TABS.map(renderTab)}

        {/* Center Liquid Glass "AI" MCP button */}
        <div className="relative z-10 flex items-center justify-center">
          <button
            type="button"
            onClick={openMcpModal}
            aria-label="AI — Connecteur MCP personnalisé"
            title="AI — Connecter une IA (MCP personnalisé)"
            className="liquid-glass-fab flex h-12 w-12 flex-col items-center justify-center gap-0 rounded-full text-indigo-700 transition-all duration-200 hover:scale-105 hover:bg-indigo-600 hover:text-white active:scale-95 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span className="text-[11px] font-extrabold leading-none tracking-tight">
              AI
            </span>
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </nav>
    </div>
  );
};
