"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase-client";

interface TranslateButtonProps {
  explanationId: string;
  text: string;
  sourceLang: string;
  targetLang: string;
}

export default function TranslateButton({
  explanationId,
  text,
  sourceLang,
  targetLang,
}: TranslateButtonProps) {
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  async function handleTranslate() {
    if (translatedText) {
      // Toggle off
      setTranslatedText(null);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      // Check cache first
      const { data: cached } = await supabase
        .from("translations")
        .select("translated_text")
        .eq("explanation_id", explanationId)
        .eq("target_language", targetLang)
        .single();

      if (cached?.translated_text) {
        setTranslatedText(cached.translated_text);
        setLoading(false);
        return;
      }

      // Call translate API
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          sourceLang,
          targetLang,
        }),
      });

      if (!res.ok) throw new Error("Translation failed");

      const data = await res.json();
      const translated = data.translatedText;

      if (!translated) throw new Error("No translation returned");

      setTranslatedText(translated);

      // Cache the result
      await supabase.from("translations").upsert(
        {
          explanation_id: explanationId,
          target_language: targetLang,
          translated_text: translated,
        },
        { onConflict: "explanation_id,target_language" }
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Translation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={handleTranslate}
        disabled={loading}
        className="rounded border border-gray-200 dark:border-gray-600 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
      >
        {loading
          ? "Translating..."
          : translatedText
            ? "Hide Translation"
            : `🌐 Translate`}
      </button>
      {translatedText && (
        <p className="mt-2 rounded bg-blue-50 dark:bg-blue-900/30 px-3 py-2 text-sm text-blue-900 dark:text-blue-200">
          {translatedText}
        </p>
      )}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
