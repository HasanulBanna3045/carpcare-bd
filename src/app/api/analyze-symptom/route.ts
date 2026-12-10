import { NextResponse } from "next/server";
import { getCurrentUser, assertSameOrigin } from "@/lib/auth";
import { getVisionKey } from "@/lib/server/vision-key";
import { matchTextToSymptoms } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Bengali-JSON vision/LLM ladder (same as the fish scanner, text-only). */
const MODELS = [
  process.env.VISION_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
].filter(Boolean) as string[];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROMPT_HEAD = `তুমি বাংলাদেশের একজন অভিজ্ঞ মৎস্য রোগ বিশেষজ্ঞ (aquatic animal health expert)।
নিচে একজন কৃষক তার পুকুরের মাছ/চিংড়ির লক্ষণ নিজের ভাষায় বলেছে। তার বর্ণনাভিনর প্রকোপ করা রেকর্ডশোন সেরা সম্ভাব্য রোগ শনাক্ত করো এবং কার্যক্রম ব্যবস্থপত্র দাও।

নিয়ম:
- সবসময় নিরাপদ দিকে ভাবো: এটি নিশ্চিত চিকিৎসা নয়, সম্ভাব্য সমস্যা।
- পানির গুণমান, আঘাত, খাবার, প্রজাতি (কার্প/তেলাপিয়া/চিংড়ি/পাবদা/টেংরা/পাঙ্গাশ) ও মৌসুম মাথায় রেখে বিবেচনা করো।
- লক্ষণ ব্যাকটেরিয়া/ভাইরাস/পরজীবী/ছত্রাক/পানির সমস্যার কোনটির মতো মিলছে तা বলো।
- অপ্রয়োজনে অ্যান্টিবায়োটিক বা রাসায়নিক দেবার পরামর্শ দিবে না। আগে জৈবনিরাপত্তা ও জল ব্যবস্থাপনা।
- সব পদক্ষেপ বাংলায়, লোকজনের সহজ ভাষায়।
- ২ টির বেশি রোগ নয়। যে রোগটি সবচেয়ে মিলছে তাকে আগে রাখো।
- শুধুমাত্র এই JSON ফরম্যাটে উত্তর দাও (অন্য কোনো লেখা ছাড়া):
{
  "diagnoses": [
    {
      "name": "রোগের বাংলা নাম",
      "english_name": "ঐচ্ছিক English নাম",
      "confidence": "যেমন: ৬৫% বা 'নির্ধারণ করা কঠিন'",
      "matched": "কৃষকের লক্ষণের সাথে কী মিলছে, এক লাইনে",
      "cause": "সম্ভাব্য কারণ",
      "immediate": "এখনই কী করতে হবে (২-৩টি ছোট বাক্য)",
      "treatment": "পুকুর/পানি/চিকিৎসা ব্যবস্থা (২-৩টি ছোট বাক্য)",
      "urgency": "কম বা মাঝারি বা জরুরি বা অতি জরুরি",
      "warning": "কখন অবশ্যই মৎস্য কর্মকর্তাকে ডাকতে হবে"
    }
  ],
  "note": "এটি নিশ্চিত নির্ণয় নয় — পরীক্ষা ছাড়া নিশ্চিত বলা যায় না।"
}`;

type Diagnosis = {
  name: string;
  english_name?: string;
  confidence?: string;
  matched?: string;
  cause?: string;
  immediate?: string;
  treatment?: string;
  urgency?: string;
  warning?: string;
};

function extractJson(text: string): { diagnoses?: Diagnosis[]; note?: string } | null {
  for (const candidate of [text, text.replace(/```(?:json)?/g, "")]) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && Array.isArray(parsed.diagnoses) && parsed.diagnoses.length) return parsed;
    } catch { /* continue */ }
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(candidate.slice(start, end + 1));
        if (parsed && Array.isArray(parsed.diagnoses) && parsed.diagnoses.length) return parsed;
      } catch { /* continue */ }
    }
  }
  return null;
}

async function callModel(apiKey: string, body: {
  speciesGroup: string; speciesName: string; symptoms: string;
  selected: string[]; matchedLocal: string[];
}): Promise<{ data: any | null; model: string; error: string }> {
  const prompt =
    PROMPT_HEAD +
    `\n\nপ্রাসঙ্গিক তথ্য (যদি থাকে):
- প্রজাতির দল: ${body.speciesGroup}
- প্রজাতির নাম: ${body.speciesName}
- কৃষকের নথিভুক্ত লক্ষণ (চেকবক্স): ${body.selected.join(", ") || "—"}
- লিখিত/মুখোবদ্ধ লক্ষণ: "${body.symptoms}"
${body.matchedLocal.length ? `- লক্ষণের সাথে স্থানীয় লাইব্রেরির লক্ষণ-মিল: ${body.matchedLocal.join(", ")}` : ""}

এই বর্ণনার জন্য সবচেয়ে মিলে যাওয়া রোগ বলো।`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.25,
      responseMimeType: "application/json",
      maxOutputTokens: 2600,
    },
  };

  let lastError = "";
  for (const model of MODELS) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(45000),
        }
      );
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
        const parsed = extractJson(text);
        if (parsed) return { data: parsed, model, error: "" };
        lastError = `unreadable (${model})`;
        continue;
      }
      lastError = `${resp.status}: ${(await resp.text()).slice(0, 180)}`;
    } catch (e: any) {
      lastError = e?.message || "network error";
    }
  }
  return { data: null, model: "", error: lastError };
}

export async function POST(req: Request) {
  try {
    if (!(await assertSameOrigin())) {
      return NextResponse.json({ error: "অনুরোধটি গ্রহণ করা যায়নি" }, { status: 403 });
    }
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const symptoms = String(body?.symptoms ?? "").trim();
    const speciesGroup = String(body?.speciesGroup ?? "other").slice(0, 20);
    const speciesName = String(body?.speciesName ?? "").trim().slice(0, 60);
    const selected: string[] = Array.isArray(body?.selected)
      ? body.selected.map((x: any) => String(x)).slice(0, 30)
      : [];

    if (!symptoms || symptoms.length < 3) {
      return NextResponse.json({ error: "লক্ষণ একটু বিস্তারিত লিখুন" }, { status: 400 });
    }
    if (symptoms.length > 600) {
      return NextResponse.json({ error: "লক্ষণ খুব বড় হয়ে গেছে" }, { status: 400 });
    }

    const matchedLocal = matchTextToSymptoms(symptoms);
    const apiKey = getVisionKey();
    if (!apiKey) {
      return NextResponse.json({
        reason: "not_configured",
        matchedLocal,
        diagnoses: [],
        note: "AI বিশ্লেষণ সেবা এখনো সেট করা হয়নি।",
      });
    }

    const { data, model, error } = await callModel(apiKey, {
      speciesGroup,
      speciesName,
      symptoms,
      selected,
      matchedLocal,
    });

    if (!data) {
      console.error("analyze-symptom failed:", error);
      return NextResponse.json({
        reason: "unavailable",
        matchedLocal,
        diagnoses: [],
        note: "এই মুহূর্তে AI বিশ্লেষণ করা যায়নি। একটু পরে আবার চেষ্টা করুন।",
      });
    }

    const diagnoses = (data.diagnoses || []).slice(0, 2).map((d: Diagnosis) => ({
      name: String(d.name || "").slice(0, 160),
      english_name: d.english_name ? String(d.english_name).slice(0, 100) : "",
      confidence: d.confidence ? String(d.confidence) : "",
      matched: String(d.matched || "").slice(0, 400),
      cause: String(d.cause || "").slice(0, 600),
      immediate: String(d.immediate || "").slice(0, 600),
      treatment: String(d.treatment || "").slice(0, 600),
      urgency: String(d.urgency || "মাঝারি"),
      warning: String(d.warning || "").slice(0, 400),
    }));

    return NextResponse.json({
      reason: "ok",
      model,
      matchedLocal,
      diagnoses,
      note: String(data.note || "এটি নিশ্চিত নির্ণয় নয়।"),
    });
  } catch (err: any) {
    console.error(" analyze-symptom error", { message: err?.message });
    return NextResponse.json(
      { error: "বিশ্লেষণ করা যায়নি। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
