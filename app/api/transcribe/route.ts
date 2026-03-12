import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { audioUrl } = await request.json();

    if (!audioUrl || typeof audioUrl !== "string") {
      return NextResponse.json(
        { error: "audioUrl is required" },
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

    // Download audio from the provided URL
    const audioResponse = await fetch(audioUrl);
    if (!audioResponse.ok) {
      return NextResponse.json(
        { error: "Failed to download audio file" },
        { status: 400 }
      );
    }

    const audioBuffer = await audioResponse.arrayBuffer();
    const audioContent = Buffer.from(audioBuffer).toString("base64");

    // Call Google Cloud Speech-to-Text API
    const sttResponse = await fetch(
      `https://speech.googleapis.com/v1/speech:recognize?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config: {
            encoding: "WEBM_OPUS",
            sampleRateHertz: 48000,
            languageCode: "en-US",
            enableAutomaticPunctuation: true,
          },
          audio: {
            content: audioContent,
          },
        }),
      }
    );

    if (!sttResponse.ok) {
      const errorData = await sttResponse.json();
      return NextResponse.json(
        { error: "Speech-to-Text API error", details: errorData },
        { status: 502 }
      );
    }

    const sttData = await sttResponse.json();
    const transcription =
      sttData.results
        ?.map(
          (result: { alternatives?: { transcript?: string }[] }) =>
            result.alternatives?.[0]?.transcript ?? ""
        )
        .join(" ") ?? "";

    return NextResponse.json({ transcription });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
