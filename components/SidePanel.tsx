"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase-client";
import ExplanationCard, { type Explanation } from "@/components/ExplanationCard";
import AudioRecorder from "@/components/AudioRecorder";
import {
  ANNOTATION_COLORS,
  DEFAULT_ANNOTATION_COLOR,
  type AnnotationDraft,
  withAlpha,
} from "@/lib/annotations";

interface SidePanelProps {
  documentId: string;
  pageNumber: number;
  preferredLanguage: string;
  annotationMode: boolean;
  annotationDraft: AnnotationDraft | null;
  annotationColor: string;
  highlightedExplanationId?: string | null;
  onAnnotationColorChange: (color: string) => void;
  onClearAnnotation: () => void;
  onExplanationsChanged?: () => void;
}

export default function SidePanel({
  documentId,
  pageNumber,
  preferredLanguage,
  annotationMode,
  annotationDraft,
  annotationColor,
  highlightedExplanationId,
  onAnnotationColorChange,
  onClearAnnotation,
  onExplanationsChanged,
}: SidePanelProps) {
  const [explanations, setExplanations] = useState<Explanation[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id);
    });
  }, [supabase]);

  const loadExplanations = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("explanations")
      .select("*, profiles(display_name)")
      .eq("document_id", documentId)
      .eq("page_number", pageNumber)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setExplanations(data as Explanation[]);
    }
    setLoading(false);
  }, [supabase, documentId, pageNumber]);

  useEffect(() => {
    loadExplanations();
  }, [loadExplanations]);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          Explanations — Page {pageNumber}
        </h2>
      </div>

      {/* Explanation list */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-4 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                  <div className="h-4 w-8 rounded bg-gray-100 dark:bg-gray-600" />
                </div>
                <div className="h-3 w-full rounded bg-gray-100 dark:bg-gray-600 mt-2" />
                <div className="h-3 w-2/3 rounded bg-gray-100 dark:bg-gray-600 mt-1" />
              </div>
            ))}
          </div>
        ) : explanations.length === 0 ? (
          <p className="text-sm text-gray-400 dark:text-gray-500">
            No explanations for this page yet. Be the first!
          </p>
        ) : (
          explanations.map((exp) => (
            <ExplanationCard
              key={exp.id}
              explanation={exp}
              preferredLanguage={preferredLanguage}
              currentUserId={currentUserId}
              onDeleted={loadExplanations}
              isHighlighted={highlightedExplanationId === exp.id}
            />
          ))
        )}
      </div>

      {/* Add explanation form */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4">
        <AddExplanationForm
          documentId={documentId}
          pageNumber={pageNumber}
          annotationMode={annotationMode}
          annotationDraft={annotationDraft}
          annotationColor={annotationColor}
          onAnnotationColorChange={onAnnotationColorChange}
          onClearAnnotation={onClearAnnotation}
          onAdded={loadExplanations}
          onExplanationsChanged={onExplanationsChanged}
        />
      </div>
    </div>
  );
}

/* ─── Text + Audio Explanation Form ─── */

function AddExplanationForm({
  documentId,
  pageNumber,
  annotationMode,
  annotationDraft,
  annotationColor,
  onAnnotationColorChange,
  onClearAnnotation,
  onAdded,
  onExplanationsChanged,
}: {
  documentId: string;
  pageNumber: number;
  annotationMode: boolean;
  annotationDraft: AnnotationDraft | null;
  annotationColor: string;
  onAnnotationColorChange: (color: string) => void;
  onClearAnnotation: () => void;
  onAdded: () => void;
  onExplanationsChanged?: () => void;
}) {
  const [mode, setMode] = useState<"text" | "audio">("text");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  function getInsertErrorMessage(err: unknown) {
    if (err && typeof err === "object") {
      const maybeMessage = "message" in err ? err.message : null;
      const maybeDetails = "details" in err ? err.details : null;
      const message = typeof maybeMessage === "string" ? maybeMessage : "";
      const details = typeof maybeDetails === "string" ? maybeDetails : "";
      const combined = [message, details].filter(Boolean).join(" ");

      if (
        combined.includes("annotation_") &&
        (combined.includes("column") || combined.includes("schema cache"))
      ) {
        return "Your Supabase database is missing the new annotation columns. Run the ALTER TABLE statements in docs/schema.sql, then try again.";
      }

      if (combined) {
        return combined;
      }
    }

    if (err instanceof Error) {
      return err.message;
    }

    return "Failed to add explanation";
  }

  function buildAnnotationFields() {
    if (!annotationDraft) {
      return {};
    }

    return {
      annotation_x: annotationDraft.x,
      annotation_y: annotationDraft.y,
      annotation_width: annotationDraft.width,
      annotation_height: annotationDraft.height,
      annotation_color: annotationDraft.color,
    };
  }

  async function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's language from profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("preferred_language")
        .eq("id", user.id)
        .single();

      const { error: insertError } = await supabase
        .from("explanations")
        .insert({
          document_id: documentId,
          page_number: pageNumber,
          author_id: user.id,
          content: content.trim(),
          ...buildAnnotationFields(),
          language: profile?.preferred_language ?? "en",
          type: "text",
        });

      if (insertError) throw insertError;

      setContent("");
      onAdded();
      onClearAnnotation();
      onExplanationsChanged?.();
    } catch (err: unknown) {
      setError(getInsertErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleAudioComplete(blob: Blob) {
    setError(null);
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload audio to Supabase Storage
      const fileName = `${user.id}/${documentId}_p${pageNumber}_${Date.now()}.webm`;
      const { error: uploadError } = await supabase.storage
        .from("audio")
        .upload(fileName, blob, { contentType: "audio/webm" });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("audio").getPublicUrl(fileName);

      // Call transcribe API
      let transcription = "(audio explanation)";
      try {
        const res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audioUrl: publicUrl }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.transcription) transcription = data.transcription;
        }
      } catch {
        // Transcription failed — still save the explanation with placeholder text
      }

      // Get user's language from profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("preferred_language")
        .eq("id", user.id)
        .single();

      // Save explanation
      const { error: insertError } = await supabase
        .from("explanations")
        .insert({
          document_id: documentId,
          page_number: pageNumber,
          author_id: user.id,
          content: transcription,
          audio_url: publicUrl,
          ...buildAnnotationFields(),
          language: profile?.preferred_language ?? "en",
          type: "audio",
        });

      if (insertError) throw insertError;
      onAdded();
      onClearAnnotation();
      onExplanationsChanged?.();
    } catch (err: unknown) {
      setError(getInsertErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {annotationMode && (
        <div className="mb-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Annotation color
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Pick the color for the next PDF highlight.
              </p>
            </div>
            <div
              className="h-5 w-5 rounded-full border border-black/10 dark:border-white/10"
              style={{ backgroundColor: annotationColor || DEFAULT_ANNOTATION_COLOR }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {ANNOTATION_COLORS.map((color) => {
              const selected = color === annotationColor;

              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => onAnnotationColorChange(color)}
                  className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-105"
                  style={{
                    backgroundColor: color,
                    borderColor: selected ? "#111827" : "transparent",
                    boxShadow: selected ? `0 0 0 2px ${withAlpha(color, "55")}` : "none",
                  }}
                  aria-label={`Use annotation color ${color}`}
                  title={color}
                />
              );
            })}
          </div>
          {annotationDraft ? (
            <div className="mt-3 flex items-start justify-between gap-3 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
              <div>
                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                  Annotation selected on page {annotationDraft.pageNumber}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Submit a text or audio explanation to link it to this region.
                </p>
              </div>
              <button
                type="button"
                onClick={onClearAnnotation}
                className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                Clear
              </button>
            </div>
          ) : (
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Drag on the PDF to link a region to your explanation.
            </p>
          )}
        </div>
      )}

      {/* Mode toggle */}
      <div className="flex gap-2 mb-3">
        <button
          type="button"
          onClick={() => setMode("text")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "text"
              ? "bg-black text-white"
              : "border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          📝 Type
        </button>
        <button
          type="button"
          onClick={() => setMode("audio")}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === "audio"
              ? "bg-black text-white"
              : "border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}
        >
          🎤 Record
        </button>
      </div>

      {mode === "text" ? (
        <form onSubmit={handleTextSubmit} className="space-y-2">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Type your explanation for this page..."
            rows={3}
            className="w-full rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
          />
          <button
            type="submit"
            disabled={loading || !content.trim()}
            className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Explanation"}
          </button>
        </form>
      ) : (
        <div>
          <AudioRecorder onRecordingComplete={handleAudioComplete} disabled={loading} />
          {loading && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Uploading and transcribing...
            </p>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
