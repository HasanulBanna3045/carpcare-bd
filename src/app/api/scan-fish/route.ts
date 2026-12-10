import { NextResponse } from "next/server";
import { localFallbackAnalysis } from "@/lib/fish-analysis-fallback";
import { getVisionKey } from "@/lib/server/vision-key";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const GEMINI_PROMPT = `তুমি বাংলাদেশের একজন অভিজ্ঞ মৎস্য রোগ বিশেষজ্ঞ (Fish Health & Disease Expert)। এই মাছের ছবি বিশ্লেষণ করে রোগ ও স্বাস্থ্যগত সমস্যা শনাক্ত করো।

নিয়ম:
- ছবিতে দৃশ্যমান শারীরিক অস্বাভাবিকতা, ঘা/আলসার, পাখনা ক্ষয়, ফুলকা সমস্যা, পরজীবী, অতিরিক্ত মিউকাস, সাদা দাগ বা ছত্রাকের মতো লক্ষণ বিশ্লেষণ করো।
- মাছ সুস্থ মনে হলে disease_name হবে "কোনো রোগ দেখা যাচ্ছে না"।
- ছবিতে মাছ না থাকলে বা খুব অস্পষ্ট হলে disease_name হবে "ছবিতে মাছ স্পষ্ট নয়"।
- মাছের প্রজাতি অনুমান করার প্রয়োজন নেই। শুধুমাত্র রোগ, স্বাস্থ্যগত সমস্যা, লক্ষণ ও প্রতিকার সম্পর্কিত তথ্য প্রদান করো।

উত্তর বাংলায়, শুধুমাত্র নিচের JSON ফরম্যাটে (অন্য কোনো লেখা ছাড়া):
{
  "disease_name": "রোগের বাংলা নাম (যেমন: ফিন রট / এপিজুটিক আলসারেটিভ সিন্ড্রোম (EUS) / ফুলকা পচা / কোনো রোগ দেখা যাচ্ছে না)",
  "confidence": "রোগ শনাক্তের নিশ্চয়তা (যেমন: ৮৫%)",
  "cause": "রোগের সম্ভাব্য কারণ",
  "symptoms": ["লক্ষণ ১", "লক্ষণ ২"],
  "treatment": ["চিকিৎসা ও পদক্ষেপ ১", "চিকিৎসা ও পদক্ষেপ ২"],
  "medicine": "ওষুধের নাম ও সঠিক প্রয়োগমাত্রা, না জানলে লেখো: বিশেষজ্ঞের পরামর্শ নিন",
  "urgency": "জরুরি অবস্থা: কম বা মাঝারি বা জরুরি বা অতি জরুরি",
  "immediate_action": "চাষীকে এখনই কী করতে হবে"
}`;

/* Vision models tried in order. The "lite" tiers are listed first because the
 * larger flash tiers frequently return 503 "high demand", which would make the
 * scanner feel broken to the farmer. Retired model ids are deliberately absent. */
const MODELS = [
  process.env.VISION_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
].filter(Boolean) as string[];

function buildUrl(model: string) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callVisionModel(apiKey: string, mime: string, base64: string) {
  /* Both the legacy "AIza..." keys and the newer "AQ.Ab..." auth keys are sent
   * with the x-goog-api-key header on this endpoint. Using
   * "Authorization: Bearer" here makes the API reject the key with 401
   * (it expects a real OAuth2 access token), which previously disabled the
   * scanner entirely. */
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-goog-api-key": apiKey,
  };

  const payload = {
    contents: [
      {
        parts: [
          { text: GEMINI_PROMPT },
          { inline_data: { mime_type: mime, data: base64 } },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      maxOutputTokens: 2048,
    },
  };

  let lastError = "";
  for (const model of MODELS) {
    try {
      const resp = await fetch(buildUrl(model), {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000),
      });

      // Transient capacity errors: brief pause, then try the next model.
      if (resp.status === 503 || resp.status === 429) {
        lastError = `${resp.status}: busy`;
        await sleep(400);
        continue;
      }
      if (resp.ok) {
        const data = await resp.json();
        const text: string =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: any) => p?.text || "")
            .join("") || "";
        if (text.trim()) return { text, model, error: "" };
        lastError = "empty response";
        continue;
      }
      lastError = `${resp.status}: ${(await resp.text()).slice(0, 200)}`;
    } catch (e: any) {
      lastError = e?.message || "network error";
    }
  }
  return { text: "", model: "", error: lastError };
}

function parseJson(text: string): Record<string, any> | null {
  try {
    return JSON.parse(text);
  } catch {
    /* try extracting */
  }
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {
      /* continue */
    }
  }
  const braced = text.match(/\{[\s\S]*\}/);
  if (braced) {
    try {
      return JSON.parse(braced[0]);
    } catch {
      /* continue */
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const apiKey = getVisionKey();
    const form = await req.formData();
    const image = form.get("image") as File | null;
    if (!image) {
      return NextResponse.json({ error: "ছবি পাওয়া যায়নি" }, { status: 400 });
    }

    const mime = image.type || "image/jpeg";
    if (!/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(mime)) {
      return NextResponse.json(
        { error: "ছবির ফরম্যাট সমর্থিত নয়। JPG বা PNG ছবি দিন।" },
        { status: 415 }
      );
    }

    const bytes = Buffer.from(await image.arrayBuffer());
    if (bytes.length < 1024) {
      return NextResponse.json({ error: "unclear_image" }, { status: 422 });
    }
    if (bytes.length > 8 * 1024 * 1024) {
      return NextResponse.json(
        { error: "ছবিটি অনেক বড়। ছোট ছবি তুলে আবার চেষ্টা করুন।" },
        { status: 413 }
      );
    }
    const base64 = bytes.toString("base64");

    if (!apiKey) {
      console.error("scan-fish: no vision API key configured");
      return NextResponse.json({
        result: localFallbackAnalysis(),
        source: "offline",
        reason: "not_configured",
        note: "ছবি বিশ্লেষণ সেবা এখনো সেট করা হয়নি, তাই সাধারণ পরামর্শ দেখানো হচ্ছে।",
      });
    }

    const { text, error } = await callVisionModel(apiKey, mime, base64);

    if (!text) {
      console.error("scan-fish: vision call failed —", error);
      // Graceful degradation — never break the farmer's flow
      return NextResponse.json({
        result: localFallbackAnalysis(),
        source: "offline",
        reason: "unavailable",
        note: "এই মুহূর্তে ছবি বিশ্লেষণ করা যায়নি, তাই সাধারণ পরামর্শ দেখানো হচ্ছে। একটু পরে আবার চেষ্টা করুন।",
      });
    }

    const parsed = parseJson(text);
    if (!parsed || !parsed.disease_name) {
      console.error(
        "scan-fish: could not parse model output —",
        JSON.stringify({ len: text.length, head: text.slice(0, 300) })
      );
      return NextResponse.json({
        result: localFallbackAnalysis(),
        source: "offline",
        reason: "unreadable",
        note: "বিশ্লেষণের উত্তর পড়া যায়নি, তাই সাধারণ পরামর্শ দেখানো হচ্ছে।",
      });
    }

    const name = String(parsed.disease_name);
    if (
      name.includes("স্পষ্ট নয়") ||
      name.includes("অস্পষ্ট") ||
      name.includes("মাছ নেই") ||
      name.includes("ছবিতে মাছ") ||
      /unclear|not a fish|no fish/i.test(name)
    ) {
      return NextResponse.json({ error: "unclear_image" }, { status: 422 });
    }

    return NextResponse.json({
      result: {
        disease_name: name,
        confidence: String(parsed.confidence || "—"),
        cause: String(parsed.cause || "—"),
        symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms.map(String) : [],
        treatment: Array.isArray(parsed.treatment) ? parsed.treatment.map(String) : [],
        medicine: String(parsed.medicine || "বিশেষজ্ঞের পরামর্শ নিন"),
        urgency: String(parsed.urgency || "মাঝারি"),
        immediate_action: String(parsed.immediate_action || "বিশেষজ্ঞের পরামর্শ নিন"),
      },
      source: "ai",
    });
  } catch (err: any) {
    console.error("scan error", err);
    return NextResponse.json({
      result: localFallbackAnalysis(),
      source: "offline",
      note: "AI প্রসেসিং করা যায়নি, তাই সাধারণ পরামর্শ দেখানো হচ্ছে।",
    });
  }
}
