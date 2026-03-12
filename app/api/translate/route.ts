import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { text, sourceLang, targetLang } = await request.json();

    if (!text || typeof text !== "string") {
      return NextResponse.json(
        { error: "text is required" },
        { status: 400 }
      );
    }
    if (!targetLang || typeof targetLang !== "string") {
      return NextResponse.json(
        { error: "targetLang is required" },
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

    // Call Google Cloud Translate API v2
    const translateResponse = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: text,
          source: sourceLang || undefined,
          target: targetLang,
          format: "text",
        }),
      }
    );

    if (!translateResponse.ok) {
      const errorData = await translateResponse.json();
      return NextResponse.json(
        { error: "Translate API error", details: errorData },
        { status: 502 }
      );
    }

    const translateData = await translateResponse.json();
    const translatedText =
      translateData.data?.translations?.[0]?.translatedText ?? "";

    return NextResponse.json({ translatedText });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
