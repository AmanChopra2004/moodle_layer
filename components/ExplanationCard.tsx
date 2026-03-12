"use client";

import { useEffect, useRef, useState } from "react";
import TranslateButton from "@/components/TranslateButton";
import { createClient } from "@/lib/supabase-client";
import { withAlpha } from "@/lib/annotations";

export interface Explanation {
  id: string;
  document_id: string;
  page_number: number;
  author_id: string;
  content: string;
  audio_url: string | null;
  annotation_x: number | null;
  annotation_y: number | null;
  annotation_width: number | null;
  annotation_height: number | null;
  annotation_color: string | null;
  language: string;
  type: "text" | "audio";
  created_at: string;
  profiles?: {
    display_name: string;
  };
}

interface ExplanationCardProps {
  explanation: Explanation;
  preferredLanguage: string;
  currentUserId?: string | null;
  onDeleted?: () => void;
  isHighlighted?: boolean;
}

export default function ExplanationCard({
  explanation,
  preferredLanguage,
  currentUserId,
  onDeleted,
  isHighlighted = false,
}: ExplanationCardProps) {
  const [deleting, setDeleting] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const supabaseCard = createClient();
  const authorName = explanation.profiles?.display_name ?? "Unknown";
  const langLabel = explanation.language.toUpperCase();
  const isOtherLanguage = explanation.language !== preferredLanguage;
  const isAuthor = currentUserId != null && explanation.author_id === currentUserId;
  const hasAnnotation =
    explanation.annotation_x != null &&
    explanation.annotation_y != null &&
    explanation.annotation_width != null &&
    explanation.annotation_height != null;
  const highlightColor = explanation.annotation_color ?? "#3b82f6";

  useEffect(() => {
    if (!isHighlighted || !cardRef.current) {
      return;
    }

    cardRef.current.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [isHighlighted]);

  async function handleDelete() {
    if (!confirm("Delete this explanation?")) return;
    setDeleting(true);
    try {
      // Delete storage file if audio
      if (explanation.audio_url) {
        const marker = "/object/public/audio/";
        const idx = explanation.audio_url.indexOf(marker);
        if (idx !== -1) {
          const storagePath = explanation.audio_url.slice(idx + marker.length);
          await supabaseCard.storage.from("audio").remove([storagePath]);
        }
      }
      await supabaseCard.from("explanations").delete().eq("id", explanation.id);
      onDeleted?.();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      ref={cardRef}
      className={`rounded-lg border bg-white dark:bg-gray-800 p-4 transition-all ${
        isHighlighted
          ? "shadow-sm"
          : "border-gray-200 dark:border-gray-700"
      }`}
      style={
        isHighlighted
          ? {
              borderColor: highlightColor,
              backgroundColor: withAlpha(highlightColor, "16"),
              boxShadow: `0 0 0 2px ${withAlpha(highlightColor, "40")}`,
            }
          : undefined
      }
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{authorName}</span>
          <span className="rounded bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 text-xs font-medium text-gray-600 dark:text-gray-300">
            {langLabel}
          </span>
          {hasAnnotation && explanation.annotation_color && (
            <span
              className="rounded px-1.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: withAlpha(explanation.annotation_color, "22"),
                color: explanation.annotation_color,
              }}
            >
              Annotated
            </span>
          )}
          {explanation.type === "audio" && (
            <span className="rounded bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 text-xs font-medium text-blue-600 dark:text-blue-400">
              🎤 Audio
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {new Date(explanation.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {isAuthor && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="text-xs text-red-400 hover:text-red-600 disabled:opacity-50"
              title="Delete"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <p className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
        {explanation.content}
      </p>

      {hasAnnotation && explanation.annotation_color && (
        <div className="mt-3 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span
            className="h-3 w-3 rounded-sm border border-black/10 dark:border-white/10"
            style={{ backgroundColor: explanation.annotation_color }}
          />
          Linked to an annotation on this PDF page
        </div>
      )}

      {/* Audio playback for audio explanations */}
      {explanation.audio_url && (
        <div className="mt-2">
          <audio controls className="h-8 w-full" src={explanation.audio_url}>
            Your browser does not support audio playback.
          </audio>
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-3 flex flex-col gap-2">
        {isOtherLanguage && (
          <TranslateButton
            explanationId={explanation.id}
            text={explanation.content}
            sourceLang={explanation.language}
            targetLang={preferredLanguage}
          />
        )}
        {explanation.type === "text" && (
          <TextTTSButton
            explanationId={explanation.id}
            text={explanation.content}
            sourceLang={explanation.language}
            defaultTargetLang={preferredLanguage}
          />
        )}
        {explanation.type === "audio" && isOtherLanguage && (
          <VoicePlayButton
            explanationId={explanation.id}
            text={explanation.content}
            sourceLang={explanation.language}
            targetLang={preferredLanguage}
          />
        )}
      </div>
    </div>
  );
}

/* ─── Voice-to-Voice Play Button ─── */

function VoicePlayButton({
  explanationId,
  text,
  sourceLang,
  targetLang,
}: {
  explanationId: string;
  text: string;
  sourceLang: string;
  targetLang: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  async function handlePlay() {
    setError(null);
    setLoading(true);

    try {
      // 1. Check cache for translated text + TTS audio
      const { data: cached } = await supabase
        .from("translations")
        .select("translated_text, tts_audio_url")
        .eq("explanation_id", explanationId)
        .eq("target_language", targetLang)
        .single();

      let translatedText = cached?.translated_text;
      let ttsAudioBase64: string | null = null;

      // 2. If we have cached TTS audio URL, fetch and play it directly
      if (cached?.tts_audio_url) {
        playAudioFromUrl(cached.tts_audio_url);
        setLoading(false);
        return;
      }

      // 3. Translate if not cached
      if (!translatedText) {
        const translateRes = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, sourceLang, targetLang }),
        });

        if (!translateRes.ok) throw new Error("Translation failed");
        const translateData = await translateRes.json();
        translatedText = translateData.translatedText;
        if (!translatedText) throw new Error("No translation returned");
      }

      // 4. Call TTS
      const ttsRes = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: translatedText, language: targetLang }),
      });

      if (!ttsRes.ok) throw new Error("Text-to-speech failed");
      const ttsData = await ttsRes.json();
      ttsAudioBase64 = ttsData.audioContent;
      if (!ttsAudioBase64) throw new Error("No audio returned");

      // 5. Play the audio
      const audioUrl = `data:audio/mp3;base64,${ttsAudioBase64}`;
      playAudioFromUrl(audioUrl);

      // 6. Cache the translation + TTS result
      await supabase.from("translations").upsert(
        {
          explanation_id: explanationId,
          target_language: targetLang,
          translated_text: translatedText,
          tts_audio_url: audioUrl,
        },
        { onConflict: "explanation_id,target_language" }
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Voice playback failed");
    } finally {
      setLoading(false);
    }
  }

  function playAudioFromUrl(url: string) {
    const audio = new Audio(url);
    audio.play();
  }

  return (
    <div>
      <button
        onClick={handlePlay}
        disabled={loading}
        className="rounded border border-gray-200 dark:border-gray-600 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
      >
        {loading
          ? "Loading audio..."
          : `🔊 Play in ${targetLang.toUpperCase()}`}
      </button>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

/* ─── Text TTS Button ─── */

const TTS_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "hi", label: "हिन्दी" },
  { code: "zh", label: "中文" },
  { code: "ar", label: "العربية" },
  { code: "pt", label: "Português" },
  { code: "ja", label: "日本語" },
  { code: "ko", label: "한국어" },
];

function TextTTSButton({
  explanationId,
  text,
  sourceLang,
  defaultTargetLang,
}: {
  explanationId: string;
  text: string;
  sourceLang: string;
  defaultTargetLang: string;
}) {
  const [targetLang, setTargetLang] = useState(defaultTargetLang);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const supabase = createClient();

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlaying(false);
  }

  async function handlePlay() {
    if (playing) {
      stopAudio();
      return;
    }

    setError(null);
    setLoading(true);

    try {
      let textToSpeak = text;

      if (sourceLang !== targetLang) {
        // Check translation cache
        const { data: cached } = await supabase
          .from("translations")
          .select("translated_text")
          .eq("explanation_id", explanationId)
          .eq("target_language", targetLang)
          .single();

        if (cached?.translated_text) {
          textToSpeak = cached.translated_text;
        } else {
          const translateRes = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, sourceLang, targetLang }),
          });
          if (!translateRes.ok) throw new Error("Translation failed");
          const td = await translateRes.json();
          textToSpeak = td.translatedText;
          if (!textToSpeak) throw new Error("No translation returned");

          // Cache translation
          await supabase.from("translations").upsert(
            {
              explanation_id: explanationId,
              target_language: targetLang,
              translated_text: textToSpeak,
            },
            { onConflict: "explanation_id,target_language" }
          );
        }
      }

      const ttsRes = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak, language: targetLang }),
      });
      if (!ttsRes.ok) throw new Error("Text-to-speech failed");
      const ttsData = await ttsRes.json();
      if (!ttsData.audioContent) throw new Error("No audio returned");

      const audio = new Audio(`data:audio/mp3;base64,${ttsData.audioContent}`);
      audioRef.current = audio;
      audio.onended = () => setPlaying(false);
      audio.onerror = () => {
        setPlaying(false);
        setError("Playback failed");
      };
      await audio.play();
      setPlaying(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to play audio");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <button
          onClick={handlePlay}
          disabled={loading}
          className="rounded border border-gray-200 dark:border-gray-600 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
        >
          {loading ? "Loading..." : playing ? "⏹ Stop" : "🔊 Listen"}
        </button>
        <select
          value={targetLang}
          onChange={(e) => {
            stopAudio();
            setTargetLang(e.target.value);
          }}
          className="rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-1.5 py-1 text-xs text-gray-600 dark:text-gray-300 focus:outline-none cursor-pointer"
        >
          {TTS_LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
