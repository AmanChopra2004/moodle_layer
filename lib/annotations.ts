export const ANNOTATION_COLORS = [
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
] as const;

export const DEFAULT_ANNOTATION_COLOR = ANNOTATION_COLORS[0];

export interface AnnotationBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AnnotationDraft extends AnnotationBounds {
  pageNumber: number;
  color: string;
}

export function withAlpha(color: string, alpha: string) {
  if (/^#[0-9a-fA-F]{6}$/.test(color)) {
    return `${color}${alpha}`;
  }

  return color;
}