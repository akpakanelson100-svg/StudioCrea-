export type PageId = 'home' | 'canvas' | 'scratch' | 'block';

export type DesignCategory = 'canvas' | 'scratch' | 'html' | 'block2d' | 'block3d';

export type FilterOption =
  | 'all'
  | 'canvas'
  | 'scratch'
  | 'html'
  | 'block2d'
  | 'block3d'
  | 'free'
  | 'paid';

export type CanvasElementType = 'title' | 'text' | 'rect' | 'circle' | 'star' | 'badge' | 'emoji' | 'image';

export interface CanvasElement {
  id: string;
  type: CanvasElementType;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  textColor?: string;
  text?: string;
  fontSize?: number;
  rotation: number;
  opacity: number;
  imageSrc?: string;
  borderRadius?: number;
}

export interface CanvasPayload {
  background: string;
  elements: CanvasElement[];
}

export type ScratchBlockType =
  | 'repeat'
  | 'end_repeat'
  | 'move'
  | 'turn'
  | 'color'
  | 'circle'
  | 'rect'
  | 'star'
  | 'text'
  | 'clear';

export interface ScratchBlock {
  id: string;
  type: ScratchBlockType;
  numValue?: number;
  numValue2?: number;
  textValue?: string;
  colorValue?: string;
}

export type VoxelMaterialKey =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'wood'
  | 'brick'
  | 'leaves'
  | 'glass'
  | 'gold'
  | 'diamond';

export interface VoxelData {
  x: number;
  y: number;
  z: number;
  material: VoxelMaterialKey;
}

export type ProPrimitiveType = 'box' | 'sphere' | 'cylinder' | 'torus';

export interface ProObjectData {
  id: string;
  name: string;
  type: ProPrimitiveType;
  position: [number, number, number];
  scale: [number, number, number];
  rotationY: number;
  color: string;
  metalness: number;
  roughness: number;
}

export interface Block3DPayload {
  mode?: 'split' | 'minecraft' | 'pro';
  voxels?: VoxelData[];
  proObjects?: ProObjectData[];
}

export interface DesignPayload {
  canvas?: CanvasPayload;
  scratchPreset?: string;
  scratchBlocks?: ScratchBlock[];
  htmlCode?: string;
  pixelGrid?: (string | null)[];
  block3d?: Block3DPayload;
}

export interface GalleryDesign {
  id: string;
  title: string;
  author: string;
  category: DesignCategory;
  description: string;
  isPaid: boolean;
  price: number;
  remixCount: number;
  preview: string;
  createdAt: string;
  payload: DesignPayload;
}

export interface PendingCanvasImport {
  dataUrl: string;
  label: string;
  source: string;
  timestamp: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
