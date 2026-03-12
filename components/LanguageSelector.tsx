"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase-client";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "hi", label: "Hindi" },
  { code: "zh", label: "Chinese" },
  { code: "ar", label: "Arabic" },
  { code: "pt", label: "Portuguese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
];

interface LanguageSelectorProps {
  onChange?: (lang: string) => void;
}

export default function LanguageSelector({ onChange }: LanguageSelectorProps) {
  const [language, setLanguage] = useState("en");
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function loadPreference() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("preferred_language")
        .eq("id", user.id)
        .single();

      if (data?.preferred_language) {
        setLanguage(data.preferred_language);
      }
    }
    loadPreference();
  }, [supabase]);

  async function handleChange(newLang: string) {
    setLanguage(newLang);
    onChange?.(newLang);
    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ preferred_language: newLang })
        .eq("id", user.id);
    }
    setSaving(false);
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-sm">🌐</span>
      <select
        value={language}
        onChange={(e) => handleChange(e.target.value)}
        disabled={saving}
        className="rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 dark:text-gray-100 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white disabled:opacity-50"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
}
