import React, { useEffect, useRef } from 'react';
import { useStudio } from '../../context/StudioContext';

interface Block2DEditorProps {
  grid: (string | null)[];
  onChangeGrid: React.Dispatch<React.SetStateAction<(string | null)[]>>;
  tool: 'paint' | 'erase';
  color: string;
  showGrid: boolean;
  captureRef?: React.MutableRefObject<(() => void) | null>;
}

export const Block2DEditor: React.FC<Block2DEditorProps> = ({
  grid,
  onChangeGrid,
  tool,
  color,
  showGrid,
  captureRef,
}) => {
  const { sendImageToCanvas } = useStudio();
  const paintingRef = useRef(false);

  const applyCell = (index: number) => {
    onChangeGrid((prev) => {
      const next = [...prev];
      next[index] = tool === 'paint' ? color : null;
      return next;
    });
  };

  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = () => {
      const out = document.createElement('canvas');
      const scale = 24;
      out.width = 16 * scale;
      out.height = 16 * scale;
      const ctx = out.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, out.width, out.height);

      grid.forEach((cell, idx) => {
        if (!cell) return;
        const x = idx % 16;
        const y = Math.floor(idx / 16);
        ctx.fillStyle = cell;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      });
      sendImageToCanvas(out.toDataURL('image/png'), 'Pixel Art Block 2D', 'Block 2D');
    };
    return () => {
      captureRef.current = null;
    };
  }, [captureRef, grid, sendImageToCanvas]);

  return (
    <div
      className="flex flex-1 flex-col items-center justify-center"
      onPointerUp={() => {
        paintingRef.current = false;
      }}
      onPointerLeave={() => {
        paintingRef.current = false;
      }}
    >
      <div
        className="bg-checkerboard glow-rainbow-blue-lg grid aspect-square w-full max-w-[500px] select-none overflow-hidden rounded-2xl ring-1 ring-white/80 touch-none"
        style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
      >
        {grid.map((cell, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Pixel ${(idx % 16) + 1},${Math.floor(idx / 16) + 1}`}
            onPointerDown={() => {
              paintingRef.current = true;
              applyCell(idx);
            }}
            onPointerEnter={() => {
              if (paintingRef.current) applyCell(idx);
            }}
            className={`h-full w-full cursor-crosshair ${
              showGrid ? 'border-[0.5px] border-slate-300/75' : ''
            }`}
            style={{ backgroundColor: cell || 'transparent' }}
          />
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-600 tabular-nums">
        Grille 16 × 16 · Cliquez et glissez pour dessiner ou effacer
      </p>
    </div>
  );
};
