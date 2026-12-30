import React, { useMemo, useState } from 'react';
import {
  Box,
  Check,
  Code2,
  Grid2X2,
  Lock,
  Palette,
  Puzzle,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { FilterOption, GalleryDesign } from '../types/studio';
import { CATEGORY_LABELS } from '../data/presets';

const FILTER_OPTIONS: { id: FilterOption; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'canvas', label: 'Canvas' },
  { id: 'scratch', label: 'Scratch' },
  { id: 'html', label: 'HTML' },
  { id: 'block2d', label: 'Block 2D' },
  { id: 'block3d', label: 'Block 3D' },
  { id: 'free', label: 'Gratuits' },
  { id: 'paid', label: 'Payants' },
];

export const HomePage: React.FC = () => {
  const { designs, purchasedIds, purchaseDesign, remixDesign, navigate } = useStudio();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterOption>('all');
  const [buyTarget, setBuyTarget] = useState<GalleryDesign | null>(null);

  const filteredDesigns = useMemo(() => {
    const query = search.trim().toLowerCase();
    return designs.filter((item) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'free'
          ? !item.isPaid
          : filter === 'paid'
          ? item.isPaid
          : item.category === filter;

      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.author.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [designs, filter, search]);

  const confirmPurchase = () => {
    if (!buyTarget) return;
    purchaseDesign(buyTarget.id);
    setBuyTarget(null);
  };

  const quickActions = [
    {
      label: 'Canvas 2D',
      sub: 'Affiche & visuel',
      icon: Palette,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200',
      onClick: () => navigate('canvas'),
    },
    {
      label: 'Scratch',
      sub: 'Blocs visuels',
      icon: Puzzle,
      color: 'bg-amber-50 text-amber-600 border-amber-200',
      onClick: () => navigate('scratch'),
    },
    {
      label: 'HTML / CSS / JS',
      sub: 'Dépôt façon GitHub',
      icon: Code2,
      color: 'bg-sky-50 text-sky-600 border-sky-200',
      onClick: () => navigate('scratch'),
    },
    {
      label: 'Pixel 2D',
      sub: 'Grille 16×16',
      icon: Grid2X2,
      color: 'bg-purple-50 text-purple-600 border-purple-200',
      onClick: () => navigate('block'),
    },
    {
      label: 'Atelier 3D',
      sub: 'Voxels & PBR',
      icon: Box,
      color: 'bg-cyan-50 text-cyan-600 border-cyan-200',
      onClick: () => navigate('block'),
    },
  ];

  return (
    <main className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:py-12">
      {/* Canva-style centered hero + search */}
      <section className="mx-auto mb-12 max-w-3xl text-center">
        <h1
          className="text-3xl font-bold tracking-tight text-[#0f172a] sm:text-4xl lg:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          Que voulez-vous créer aujourd’hui ?
        </h1>

        <div className="glass-surface glow-rainbow-blue-focus relative mx-auto mt-6 max-w-xl rounded-2xl transition-shadow">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un modèle, une affiche, un dépôt web, une scène 3D..."
            className="w-full rounded-2xl bg-transparent py-3.5 pl-12 pr-4 text-sm text-[#162033] placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        {/* Quick-create tiles */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                onClick={act.onClick}
                className="glass-surface glow-rainbow-blue-hover group flex flex-col items-center gap-2 rounded-2xl px-3 py-4 hover:-translate-y-0.5 cursor-pointer"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${act.color}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xs font-semibold text-[#0f172a] whitespace-nowrap">
                    {act.label}
                  </div>
                  <div className="text-[11px] text-slate-500 whitespace-nowrap">
                    {act.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Gallery Header + Filters */}
      <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-[#0f172a]">Modèles &amp; créations</h2>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filtrer la galerie"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600/95 text-white shadow-[0_6px_16px_-6px_rgba(79,70,229,0.5)]'
                    : 'glass-subtle text-slate-700 hover:bg-white/80 hover:text-[#162033]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Clean Visual Card Grid */}
      {filteredDesigns.length === 0 ? (
        <div className="glass-surface flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
          <p className="text-base font-medium text-slate-800">
            Aucun modèle trouvé.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearch('');
            }}
            className="glass-subtle mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white/85 cursor-pointer"
          >
            Tout afficher
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredDesigns.map((design) => {
            const isUnlocked = !design.isPaid || purchasedIds.includes(design.id);
            return (
              <article
                key={design.id}
                className="glass-surface glow-rainbow-blue-hover group flex flex-col overflow-hidden rounded-2xl"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <img
                    src={design.preview}
                    alt={design.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  {design.isPaid && !isUnlocked && (
                    <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-300 shadow-xs tabular-nums">
                      <Lock className="h-3 w-3" />
                      {design.price} €
                    </div>
                  )}
                  {design.isPaid && isUnlocked && (
                    <div className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-emerald-50/95 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-300 shadow-xs">
                      <Check className="h-3 w-3" />
                      Acquis
                    </div>
                  )}
                </div>

                <div className="flex flex-1 items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#0f172a]">
                      {design.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {CATEGORY_LABELS[design.category] || design.category} · {design.author}
                    </p>
                  </div>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => remixDesign(design)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Remixer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBuyTarget(design)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Acheter
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Purchase Confirmation Modal */}
      {buyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/20 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-modal-title"
        >
          <div className="glass-surface-strong w-full max-w-md overflow-hidden rounded-3xl">
            <div className="glass-header flex items-center justify-between border-b px-5 py-4">
              <h3 id="buy-modal-title" className="text-base font-semibold text-[#0f172a]">
                Débloquer ce modèle
              </h3>
              <button
                type="button"
                onClick={() => setBuyTarget(null)}
                aria-label="Fermer"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="overflow-hidden rounded-xl border border-[#d0d7de] bg-slate-100">
                <img
                  src={buyTarget.preview}
                  alt={buyTarget.title}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>

              <div>
                <h4 className="text-base font-semibold text-[#0f172a]">{buyTarget.title}</h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {buyTarget.author} · {CATEGORY_LABELS[buyTarget.category]}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#d0d7de] bg-[#f6f8fa] px-4 py-3">
                <span className="text-sm text-slate-700">Total</span>
                <span className="text-lg font-bold text-indigo-600 tabular-nums">
                  {buyTarget.price} €
                </span>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setBuyTarget(null)}
                  className="rounded-lg border border-[#d0d7de] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={confirmPurchase}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirmer l’achat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
