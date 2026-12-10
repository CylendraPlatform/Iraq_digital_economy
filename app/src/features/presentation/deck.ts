import revealData from './slide-reveals.json';

/** The investment deck: 44 original slide images plus the full PDF, served from public/slides (protected alias). */
export const SLIDE_COUNT = 44;
export const PDF_SRC = '/slides/presentation.pdf';
export const PDF_DOWNLOAD_NAME = 'iraq-digital-economy-presentation.pdf';
export const PDF_SIZE_BYTES = 14_945_802;

/** One rectangle that hides part of a slide until its step is revealed. Values are percentages of the slide box. */
export interface RevealRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Colour sampled from the slide around the rectangle, so the covered area reads as empty slide. */
  readonly c: string;
}

export interface RevealStep {
  readonly label: string;
  readonly rects: readonly RevealRect[];
}

const STEPS: Readonly<Record<string, readonly RevealStep[]>> = (revealData as { slides: Record<string, RevealStep[]> }).slides;

/** Original full-resolution slide image (4000x2250 JPEG). File names on disk are "slide (n).jpg". */
export function slideSrc(slide: number): string {
  return `/slides/${encodeURIComponent(`slide (${slide}).jpg`)}`;
}

/** 640x360 WebP derived from the original, used only for thumbnails and previews. */
export function thumbSrc(slide: number): string {
  return `/slides/thumbs/slide-${String(slide).padStart(2, '0')}.webp`;
}

export function revealSteps(slide: number): readonly RevealStep[] {
  return STEPS[String(slide)] ?? [];
}

export function stepCount(slide: number): number {
  return revealSteps(slide).length;
}

/** Slides whose content can be revealed step by step (the cover slide stays whole). */
export function slidesWithReveal(): number[] {
  return Array.from({ length: SLIDE_COUNT }, (_, i) => i + 1).filter((n) => stepCount(n) > 0);
}
