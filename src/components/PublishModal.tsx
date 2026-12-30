import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { DesignCategory } from '../types/studio';
import {
  CANVAS_TEMPLATES,
  HTML_SNIPPETS,
  PIXEL_PRESETS,
  SCRATCH_PRESETS,
  STARTER_PRO_OBJECTS,
  buildHouseVoxels,
} from '../data/presets';
import { createCategoryFallbackPreview } from '../utils/previewGenerator';

export const PublishModal: React.FC = () => {
  const { isPublishModalOpen, closePublishModal, addDesign, addToast } = useStudio();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('Créateur StudioCrea');
  const [category, setCategory] = useState<DesignCategory>('canvas');
  const [description, setDescription] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState(5);

  if (!isPublishModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      addToast('Veuillez saisir un titre pour votre création.', 'warning');
      return;
    }

    const numericPrice = isPaid ? Math.max(1, Number(price) || 1) : 0;
    const preview = createCategoryFallbackPreview(cleanTitle, category);

    let payload = {};
    if (category === 'canvas') {
      payload = {
        canvas: {
          background: CANVAS_TEMPLATES[0].background,
          elements: CANVAS_TEMPLATES[0].elements.map((el) =>
            el.type === 'title' ? { ...el, text: cleanTitle } : el
          ),
        },
      };
    } else if (category === 'scratch') {
      payload = {
        scratchPreset: 'rosace',
        scratchBlocks: SCRATCH_PRESETS[0].blocks,
      };
    } else if (category === 'html') {
      payload = {
        htmlCode: HTML_SNIPPETS[0].code,
      };
    } else if (category === 'block2d') {
      payload = {
        pixelGrid: PIXEL_PRESETS.heart,
      };
    } else {
      payload = {
        block3d: {
          mode: 'split',
          voxels: buildHouseVoxels(),
          proObjects: STARTER_PRO_OBJECTS,
        },
      };
    }

    addDesign({
      title: cleanTitle,
      author: author.trim() || 'Anonyme',
      category,
      description:
        description.trim() ||
        'Création originale publiée depuis StudioCrea et prête à être explorée.',
      isPaid,
      price: numericPrice,
      preview,
      payload,
    });

    setTitle('');
    setDescription('');
    setIsPaid(false);
    setPrice(5);
    closePublishModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-sky-950/20 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
    >
      <div className="glass-surface-strong w-full max-w-lg overflow-hidden rounded-3xl">
        <div className="glass-header flex items-center justify-between border-b px-6 py-4">
          <h2 id="publish-modal-title" className="text-base font-semibold text-[#0f172a]">
            Publier dans la galerie
          </h2>
          <button
            type="button"
            onClick={closePublishModal}
            aria-label="Fermer"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Titre de la création
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex. Affiche Festival Électro"
              className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3.5 py-2 text-sm text-[#0f172a] placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Auteur
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3.5 py-2 text-sm text-[#0f172a] focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Atelier source
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DesignCategory)}
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-sm text-[#0f172a] focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                <option value="canvas">Canvas 2D</option>
                <option value="scratch">Scratch (Blocs)</option>
                <option value="html">Web (HTML / CSS / JS)</option>
                <option value="block2d">Block 2D (Pixels)</option>
                <option value="block3d">Block 3D (Voxel / PBR)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Décrivez brièvement votre projet..."
              className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3.5 py-2 text-sm text-[#0f172a] placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="glass-subtle space-y-3 rounded-2xl p-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPaid(false)}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  !isPaid
                    ? 'bg-white text-cyan-700 border border-cyan-500/50 shadow-xs'
                    : 'text-slate-500 border border-transparent hover:bg-white/60'
                }`}
              >
                Gratuit / Remixable
              </button>
              <button
                type="button"
                onClick={() => setIsPaid(true)}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isPaid
                    ? 'bg-white text-indigo-700 border border-indigo-500/50 shadow-xs'
                    : 'text-slate-500 border border-transparent hover:bg-white/60'
                }`}
              >
                Payant (€)
              </button>
            </div>

            {isPaid && (
              <div className="flex items-center gap-3 pt-1">
                <label className="text-xs font-medium text-slate-700">Prix (€)</label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  step={1}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-28 rounded-lg border border-[#d0d7de] bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-[#0f172a] focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closePublishModal}
              className="rounded-lg border border-[#d0d7de] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer shadow-xs"
            >
              Publier maintenant
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
