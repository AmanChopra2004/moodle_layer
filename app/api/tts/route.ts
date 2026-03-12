import { NextRequest, NextResponse } from "next/server";

// Map language codes to Google Cloud TTS voice names
const VOICE_MAP: Record<string, { languageCode: string; name: string }> = {
  en: { languageCode: "en-US", name: "en-US-Standard-C" },
  es: { languageCode: "es-ES", name: "es-ES-Standard-A" },
  fr: { languageCode: "fr-FR", name: "fr-FR-Standard-A" },
  de: { languageCode: "de-DE", name: "de-DE-Standard-A" },
  hi: { languageCode: "hi-IN", name: "hi-IN-Standard-A" },
  zh: { languageCode: "cmn-CN", name: "cmn-CN-Standard-A" },
  ar: { languageCode: "ar-XA", name: "ar-XA-Standard-A" },
  pt: { languageCode: "pt-BR", name: "pt-BR-Standard-A" },
  ja: { languageCode: "ja-JP", name: "ja-JP-Standard-A" },
  ko: { languageCode: "ko-KR", name: "ko-KR-Standard-A" },
};

export async function POST(request: NextRequest) {
  try {
    const { text, language } = await request.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "text is required" },
        { status: 400 }
      );
    }
    if (!language || typeof language !== "string") {
      return NextResponse.json(
        { error: "language is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Google Cloud API key not configured" },
        { status: 500 }
      );
    }

    const voice = VOICE_MAP[language] || {
      languageCode: `${language}-${language.toUpperCase()}`,
      name: `${language}-${language.toUpperCase()}-Standard-A`,
    };

    // Call Google Cloud Text-to-Speech API
    const ttsResponse = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text },
          voice: {
            languageCode: voice.languageCode,
            name: voice.name,
          },
          audioConfig: {
            audioEncoding: "MP3",
          },
        }),
      }
    );

    if (!ttsResponse.ok) {
      const errorData = await ttsResponse.json();
      return NextResponse.json(
        { error: "TTS API error", details: errorData },
        { status: 502 }
      );
    }

    const ttsData = await ttsResponse.json();
    const audioContent = ttsData.audioContent ?? "";

    return NextResponse.json({ audioContent });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
