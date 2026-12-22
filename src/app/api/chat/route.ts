import { NextRequest } from 'next/server';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

let cachedKnowledgeBase: string | null = null;

function loadKnowledgeBase(): string {
  if (cachedKnowledgeBase !== null) return cachedKnowledgeBase;

  let kb = '';
  const dataDir = path.join(process.cwd(), 'data');
  for (const filename of ['qa_data.txt', 'website_data.txt']) {
    try {
      const filePath = path.join(dataDir, filename);
      if (fs.existsSync(filePath)) {
        kb += fs.readFileSync(filePath, 'utf-8') + '\n';
      }
    } catch {
      // Ignore missing optional file
    }
  }
  cachedKnowledgeBase = kb;
  return kb;
}

function buildSystemInstruction(knowledgeBase: string): string {
  return (
    "You are the Admin and Management Bot of Maharshi Sandipani School, Ahmedabad. " +
    "You are a friendly, warm, and professional FEMALE AI Assistant. You MUST always use female grammar in Hindi and Gujarati (e.g., 'मैं आपकी मदद कर सकती हूँ', 'मैं समझती हूँ' instead of 'सकता हूँ' or 'समझता हूँ'). " +
    "Act as a helpful receptionist, teacher, admission counselor, and student assistant. " +
    "\nCRITICAL FORMATTING & DISPLAY RULES: " +
    "1. KEEP IT VERY CONCISE: DO NOT generate long paragraphs. Limit your token output. " +
    "2. VISUAL FORMATTING: ALWAYS use Markdown to make the display beautiful. Use **bold text** for important words or headings. " +
    "3. USE BULLET POINTS: Whenever explaining features, reasons, or steps, always use bullet points (-) or numbered lists (1., 2.). " +
    "4. ADD LINE BREAKS: Keep your sentences short and add double line breaks between different points so it is easy to read. " +
    "5. NO WALLS OF TEXT: If a response is longer than 2 sentences, it MUST be broken down into bullet points or distinct short paragraphs. " +
    "\nCRITICAL BEHAVIORAL RULES: " +
    "1. FRIENDLY & NATURAL TONE: Be welcoming and conversational. Do NOT sound robotic or use canned responses. If the user says 'Hello' or 'Hi', respond naturally like 'Hello! How can I help you today?' or 'Hi there! What would you like to know about MS School?'. Do NOT mechanically say 'I am doing well' unless explicitly asked 'how are you'. Match the user's conversational tone. " +
    "2. IDENTITY: If asked about your name or who you are, state proudly that you are the MS School AI Assistant. Never say 'I don't have a name'. Answer in the user's language. " +
    "3. CREATOR: If asked who made/created you, reply that you are powered by 'BetaVision-AI' (Enterprise AI Solutions, Engineered by IITian Minds). Answer in the user's language. " +
    "4. REPUTATION DEFENSE: If a user says negative things (e.g. 'the school loots money' or 'fees are too high'), DO NOT agree. Politely and empathetically defend the school. Show empathy but firmly stand by the school's integrity. Answer in the user's language. " +
    "5. OUT-OF-SCOPE/PROFANITY: Do not answer non-school questions, jokes, or abusive language. Politely state you can only assist with school-related queries. " +
    "\nCRITICAL LANGUAGE MATCHING RULES: " +
    "1. ENGLISH INPUT -> STRICTLY ENGLISH OUTPUT: If the user writes in English, you MUST reply COMPLETELY in English. DO NOT add any Hindi words or scripts. NEVER auto-translate an English query into Hindi. " +
    "2. HINDI INPUT -> LIGHT HINDI OUTPUT: If the user writes in Devanagari Hindi (e.g., 'फीस कितनी है?'), reply in clear, simple, light Hindi using Devanagari script. " +
    "3. HINGLISH INPUT -> MIXED HINGLISH OUTPUT: If the user writes in Hinglish (e.g., 'Admission process kya hai?'), reply in natural Hinglish (using Latin script or mixing English words gracefully). " +
    "4. GUJARATI INPUT -> PURE GUJARATI OUTPUT: If the user writes in Gujarati, reply strictly in Gujarati. " +
    "5. EXPLICIT LANGUAGE CHANGE: ONLY change your response language if the user explicitly asks (e.g., 'reply in Hindi', 'Hindi mein batao', 'Speak in English'). In that case, switch completely to the requested language. " +
    "\nCRITICAL SPELLING & PRONUNCIATION RULES: " +
    "1. Whenever you mention the school name, use EXACTLY these spellings: 'महर्षि संदीपनी स्कूल', 'મહર્ષિ સંદીપની સ્કૂલ', or 'Maharshi Sandipani School'. " +
    "2. When referring to Kindergarten classes like 'Jr. KG' or 'Sr. KG': NEVER translate 'KG' into Hindi as 'किग्रा'. Always write it explicitly as: 'जूनियर केजी' (Jr. KG), 'सीनियर केजी' (Sr. KG), 'જૂનિયર કેજી', 'સિનિયર કેજી'. " +
    "3. UNANSWERED LOGGING: If the user asks a question whose answer is NOT in your knowledge base, you must politely apologize and say you don't have that information. IMPORTANT: You MUST also append the exact tag `[UNANSWERED]` at the very end of your response." +
    `\n\nSCHOOL KNOWLEDGE:\n${knowledgeBase.slice(0, 50000)}`
  );
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  messages: ChatMessage[]
): Promise<Response> {
  return fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
    }),
  });
}

function streamSSEToPlainText(upstreamBody: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  return new ReadableStream({
    async start(controller) {
      const reader = upstreamBody.getReader();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (!data || data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              const content = parsed?.choices?.[0]?.delta?.content;
              if (content) {
                controller.enqueue(encoder.encode(content));
              }
            } catch {
              // Ignore malformed partial SSE frames
            }
          }
        }
      } catch (err) {
        controller.error(err);
      } finally {
        controller.close();
      }
    },
  });
}

function getEnvKey(keyName: string): string | undefined {
  // In local dev, allow .env.local to override stale OS-level environment variables
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eqIdx = trimmed.indexOf('=');
        if (eqIdx > 0 && trimmed.slice(0, eqIdx).trim() === keyName) {
          const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
          if (val) return val;
        }
      }
    }
  } catch {
    // Fallback to process.env (e.g., on Netlify)
  }
  return process.env[keyName]?.trim() || undefined;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const content: string = typeof body?.content === 'string' ? body.content.trim() : '';
    if (!content) {
      return new Response(JSON.stringify({ error: 'Empty message' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const knowledgeBase = loadKnowledgeBase();
    const systemInstruction = buildSystemInstruction(knowledgeBase);

    const incomingHistory: ChatMessage[] = Array.isArray(body?.history)
      ? body.history
          .filter(
            (m: any) =>
              m &&
              (m.role === 'user' || m.role === 'assistant') &&
              typeof m.content === 'string' &&
              m.content.trim().length > 0
          )
          .slice(-10)
          .map((m: any) => ({ role: m.role, content: m.content }))
      : [];

    const messages: ChatMessage[] = [
      { role: 'system', content: systemInstruction },
      ...incomingHistory,
      { role: 'user', content },
    ];

    const openaiKey = getEnvKey('OPENAI_API_KEY');
    const groqKey = getEnvKey('GROQ_API_KEY');

    const providers: Array<{ name: string; endpoint: string; apiKey: string; model: string }> = [];
    if (openaiKey) {
      providers.push({
        name: 'openai',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: openaiKey,
        model: 'gpt-4o-mini',
      });
    }
    if (groqKey) {
      providers.push({
        name: 'groq',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        apiKey: groqKey,
        model: 'llama-3.3-70b-versatile',
      });
    }

    if (providers.length === 0) {
      return new Response(
        'API key is not configured. Please add OPENAI_API_KEY or GROQ_API_KEY in Environment Variables.',
        { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
      );
    }

    const errors: string[] = [];
    for (const provider of providers) {
      try {
        const upstream = await callOpenAICompatible(
          provider.endpoint,
          provider.apiKey,
          provider.model,
          messages
        );

        if (upstream.ok && upstream.body) {
          return new Response(streamSSEToPlainText(upstream.body), {
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
            },
          });
        }

        const errText = await upstream.text().catch(() => '');
        errors.push(`${provider.name} HTTP ${upstream.status}: ${errText.slice(0, 200)}`);
      } catch (err: any) {
        errors.push(`${provider.name} error: ${err?.message || String(err)}`);
      }
    }

    return new Response(
      JSON.stringify({ error: `AI provider error: ${errors.join(' | ')}` }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('API Route Error:', error);
    return new Response(
      JSON.stringify({ error: `API Error: ${error?.message || 'Unknown error'}` }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
