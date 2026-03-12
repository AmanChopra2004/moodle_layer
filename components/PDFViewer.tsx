"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { createClient } from "@/lib/supabase-client";
import type { AnnotationDraft } from "@/lib/annotations";
import { withAlpha } from "@/lib/annotations";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface StoredAnnotation {
  id: string;
  content: string;
  annotation_x: number;
  annotation_y: number;
  annotation_width: number;
  annotation_height: number;
  annotation_color: string | null;
}

interface PDFViewerProps {
  url: string;
  documentId: string;
  annotationMode?: boolean;
  annotationColor?: string;
  annotationDraft?: AnnotationDraft | null;
  refreshKey?: number;
  onPageChange?: (page: number) => void;
  onAnnotationDraftChange?: (draft: AnnotationDraft | null) => void;
  onAnnotationHoverChange?: (annotationId: string | null) => void;
}

export default function PDFViewer({
  url,
  documentId,
  annotationMode = false,
  annotationColor = "#ef4444",
  annotationDraft = null,
  refreshKey = 0,
  onPageChange,
  onAnnotationDraftChange,
  onAnnotationHoverChange,
}: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<StoredAnnotation[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [hoveredAnnotationId, setHoveredAnnotationId] = useState<string | null>(null);
  const supabase = createClient();

  const loadAnnotations = useCallback(async () => {
    const { data, error } = await supabase
      .from("explanations")
      .select(
        "id, content, annotation_x, annotation_y, annotation_width, annotation_height, annotation_color"
      )
      .eq("document_id", documentId)
      .eq("page_number", pageNumber)
      .not("annotation_x", "is", null)
      .not("annotation_y", "is", null)
      .not("annotation_width", "is", null)
      .not("annotation_height", "is", null)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setAnnotations(data as StoredAnnotation[]);
    }
  }, [documentId, pageNumber, supabase]);

  useEffect(() => {
    loadAnnotations();
  }, [loadAnnotations, refreshKey]);

  useEffect(() => {
    setHoveredAnnotationId(null);
    onAnnotationHoverChange?.(null);

    return () => {
      onAnnotationHoverChange?.(null);
    };
  }, [onAnnotationHoverChange, pageNumber]);

  function handleAnnotationHover(annotationId: string | null) {
    setHoveredAnnotationId(annotationId);
    onAnnotationHoverChange?.(annotationId);
  }

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    setPageNumber(1);
    setPdfLoading(false);
    setPdfError(null);
    onPageChange?.(1);
  }

  function onDocumentLoadError() {
    setPdfLoading(false);
    setPdfError("Failed to load PDF. The URL may be invalid or require authentication.");
  }

  const draftBounds = useMemo(() => {
    if (!dragStart || !dragCurrent) {
      return null;
    }

    return {
      x: Math.min(dragStart.x, dragCurrent.x),
      y: Math.min(dragStart.y, dragCurrent.y),
      width: Math.abs(dragCurrent.x - dragStart.x),
      height: Math.abs(dragCurrent.y - dragStart.y),
    };
  }, [dragCurrent, dragStart]);

  function getRelativePoint(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
    };
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!annotationMode) {
      return;
    }

    event.preventDefault();
    const point = getRelativePoint(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragStart(point);
    setDragCurrent(point);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!annotationMode || !dragStart) {
      return;
    }

    setDragCurrent(getRelativePoint(event));
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!annotationMode || !dragStart || !dragCurrent) {
      return;
    }

    event.currentTarget.releasePointerCapture(event.pointerId);

    if (!draftBounds || draftBounds.width < 0.02 || draftBounds.height < 0.02) {
      setDragStart(null);
      setDragCurrent(null);
      return;
    }

    onAnnotationDraftChange?.({
      pageNumber,
      color: annotationColor,
      ...draftBounds,
    });

    setDragStart(null);
    setDragCurrent(null);
  }

  function changePage(offset: number) {
    const newPage = pageNumber + offset;
    if (newPage >= 1 && newPage <= numPages) {
      setPageNumber(newPage);
      onPageChange?.(newPage);
    }
  }

  if (pdfError) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-red-600 text-sm text-center max-w-md">{pdfError}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      {pdfLoading && (
        <div className="flex flex-col items-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 dark:border-gray-700 border-t-black dark:border-t-white" />
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading PDF...</p>
        </div>
      )}
      <div className="flex flex-col items-center">
        {annotationMode && !pdfLoading && (
          <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
            Drag across the page to create a colored annotation.
          </p>
        )}
        <div className="relative inline-block">
          <Document file={url} onLoadSuccess={onDocumentLoadSuccess} onLoadError={onDocumentLoadError}>
            <Page pageNumber={pageNumber} />
          </Document>

          <div className="pointer-events-none absolute inset-0 z-20">
            {annotations.map((annotation) => {
              const color = annotation.annotation_color ?? annotationColor;
              const isHovered = hoveredAnnotationId === annotation.id;

              return (
                <div
                  key={annotation.id}
                  className="pointer-events-auto absolute cursor-pointer rounded border-2 transition-all"
                  style={{
                    left: `${annotation.annotation_x * 100}%`,
                    top: `${annotation.annotation_y * 100}%`,
                    width: `${annotation.annotation_width * 100}%`,
                    height: `${annotation.annotation_height * 100}%`,
                    borderColor: color,
                    backgroundColor: withAlpha(color, isHovered ? "38" : "22"),
                    boxShadow: isHovered ? `0 0 0 2px ${withAlpha(color, "66")}` : "none",
                    transform: isHovered ? "scale(1.01)" : "scale(1)",
                  }}
                  title={annotation.content}
                  onMouseEnter={() => handleAnnotationHover(annotation.id)}
                  onMouseLeave={() => handleAnnotationHover(null)}
                  onPointerEnter={() => handleAnnotationHover(annotation.id)}
                  onPointerLeave={() => handleAnnotationHover(null)}
                />
              );
            })}
            {annotationDraft?.pageNumber === pageNumber && (
              <div
                className="pointer-events-none absolute rounded border-2 border-dashed"
                style={{
                  left: `${annotationDraft.x * 100}%`,
                  top: `${annotationDraft.y * 100}%`,
                  width: `${annotationDraft.width * 100}%`,
                  height: `${annotationDraft.height * 100}%`,
                  borderColor: annotationDraft.color,
                  backgroundColor: withAlpha(annotationDraft.color, "1A"),
                }}
              />
            )}
            {draftBounds && (
              <div
                className="pointer-events-none absolute rounded border-2 border-dashed"
                style={{
                  left: `${draftBounds.x * 100}%`,
                  top: `${draftBounds.y * 100}%`,
                  width: `${draftBounds.width * 100}%`,
                  height: `${draftBounds.height * 100}%`,
                  borderColor: annotationColor,
                  backgroundColor: withAlpha(annotationColor, "1A"),
                }}
              />
            )}
          </div>

          {annotationMode && (
            <div
              className="absolute inset-0 z-30 cursor-crosshair"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            />
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <button
          onClick={() => changePage(-1)}
          disabled={pageNumber <= 1}
          className="rounded bg-gray-200 dark:bg-gray-700 dark:text-gray-200 px-3 py-1 text-sm disabled:opacity-50"
        >
          ◀ Prev
        </button>
        <span className="text-sm">
          Page {pageNumber} / {numPages}
        </span>
        <button
          onClick={() => changePage(1)}
          disabled={pageNumber >= numPages}
          className="rounded bg-gray-200 dark:bg-gray-700 dark:text-gray-200 px-3 py-1 text-sm disabled:opacity-50"
        >
          Next ▶
        </button>
      </div>
    </div>
  );
}
