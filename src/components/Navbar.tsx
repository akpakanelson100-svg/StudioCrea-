import React, { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { PageId } from '../types/studio';

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Accueil' },
  { id: 'canvas', label: 'Canvas' },
  { id: 'scratch', label: 'Scratch & Web' },
  { id: 'block', label: 'Block 2D/3D' },
];

export const Navbar: React.FC = () => {
  const { activePage, navigate, openPublishModal } = useStudio();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: PageId) => {
    navigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="navbar-rainbow-edge sticky top-0 z-40 h-16">
      <div aria-hidden="true" className="rainbow-hairline h-[2px] w-full opacity-70" />
      <div className="mx-auto flex h-[calc(100%-2px)] max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-lg font-bold tracking-tight text-[#0f172a] whitespace-nowrap shrink-0 cursor-pointer hover:text-indigo-600 transition-colors"
        >
          StudioCrea
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0f172a] font-semibold'
                    : 'text-slate-600 hover:text-[#0f172a]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="rainbow-hairline absolute inset-x-0 -bottom-[19px] h-[2px] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openPublishModal}
            className="glow-rainbow-blue-sm hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-indigo-500 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Publier
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="glass-subtle inline-flex md:hidden items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-white/60 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {mobileOpen && (
        <div className="glass-surface-strong md:hidden px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openPublishModal();
            }}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Publier une création
          </button>
        </div>
      )}
    </header>
  );
};
