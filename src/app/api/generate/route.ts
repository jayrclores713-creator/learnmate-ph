import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // Vercel limits request bodies to about 4.5 MB
const MAX_TEXT_CHARS = 60000;

const IMAGE_TYPES: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
};

const SYSTEM =
  'You are an experienced Philippine elementary school teacher who writes accurate, age-appropriate quiz questions. You respond with JSON only.';

type Material =
  | { kind: 'binary'; mime: string; data: string }
  | { kind: 'text'; text: string };

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Which AI service to use: Gemini (free tier) or Claude (paid credits)
function pickProvider(): 'gemini' | 'claude' | null {
  const hasGemini = !!process.env.GEMINI_API_KEY;
  const hasClaude = !!process.env.ANTHROPIC_API_KEY;
  const wanted = (process.env.AI_PROVIDER || '').toLowerCase();
  if (wanted === 'claude' && hasClaude) return 'claude';
  if (wanted === 'gemini' && hasGemini) return 'gemini';
  if (hasGemini) return 'gemini';
  if (hasClaude) return 'claude';
  return null;
}

async function callGemini(material: Material, prompt: string): Promise<{ text?: string; error?: Response }> {
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
  const parts: Record<string, unknown>[] =
    material.kind === 'binary'
      ? [{ inlineData: { mimeType: material.mime, data: material.data } }]
      : [{ text: `<material>\n${material.text}\n</material>` }];
  parts.push({ text: prompt });

  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY as string },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 16000, temperature: 0.7 },
      }),
    });
  } catch {
    return { error: fail('Could not reach the AI service. Check your internet connection.', 502) };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('Gemini API error', res.status, detail);
    if (res.status === 429) return { error: fail('The free daily or per-minute limit was reached. Please wait a few minutes (or until tomorrow) and try again.', 429) };
    if (res.status === 404) return { error: fail(`Model "${model}" was not found. Set GEMINI_MODEL to a valid model name.`, 500) };
    if (res.status === 400 && /api key/i.test(detail)) return { error: fail('The Gemini API key was rejected. Check GEMINI_API_KEY.', 500) };
    if (res.status === 401 || res.status === 403) return { error: fail('The Gemini API key was rejected or is not allowed. Check GEMINI_API_KEY.', 500) };
    return { error: fail('The AI service returned an error. Please try again.', 502) };
  }

  const data = await res.json();
  const text: string = (data.candidates?.[0]?.content?.parts || [])
    .map((p: { text?: string }) => p.text || '')
    .join('');
  return { text };
}

async function callClaude(material: Material, prompt: string): Promise<{ text?: string; error?: Response }> {
  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
  const content: Record<string, unknown>[] = [];
  if (material.kind === 'binary') {
    content.push(
      material.mime === 'application/pdf'
        ? { type: 'document', source: { type: 'base64', media_type: material.mime, data: material.data } }
        : { type: 'image', source: { type: 'base64', media_type: material.mime, data: material.data } },
    );
  } else {
    content.push({ type: 'text', text: `<material>\n${material.text}\n</material>` });
  }
  content.push({ type: 'text', text: prompt });

  let res: Response;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY as string, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 6000, system: SYSTEM, messages: [{ role: 'user', content }] }),
    });
  } catch {
    return { error: fail('Could not reach the AI service. Check your internet connection.', 502) };
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error('Anthropic API error', res.status, detail);
    if (res.status === 401) return { error: fail('The API key was rejected. Check ANTHROPIC_API_KEY.', 500) };
    if (res.status === 429) return { error: fail('Too many requests right now. Please wait a minute and try again.', 429) };
    if (res.status === 404) return { error: fail(`Model "${model}" was not found. Set ANTHROPIC_MODEL to a valid model name.`, 500) };
    if (res.status === 400 && /credit/i.test(detail)) return { error: fail('The Anthropic account has no credit. Add credit, or use the free GEMINI_API_KEY instead.', 402) };
    return { error: fail('The AI service returned an error. Please try again.', 502) };
  }

  const data = await res.json();
  const text: string = (data.content || [])
    .filter((b: { type: string }) => b.type === 'text')
    .map((b: { text: string }) => b.text)
    .join('');
  return { text };
}

export async function POST(req: NextRequest) {
  // Only the logged-in teacher can use the AI generator
  const session = await getSession();
  if (!session || session.role !== 'teacher') return fail('Please log in as the teacher to use this feature.', 401);

  const provider = pickProvider();
  if (!provider) return fail('No AI key is set. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY. See the setup steps.', 500);

  let form: FormData;
  try { form = await req.formData(); } catch { return fail('Could not read the upload.'); }

  const file = form.get('file');
  if (!(file instanceof File)) return fail('Please attach a file.');
  if (file.size === 0) return fail('The file is empty.');
  if (file.size > MAX_BYTES) return fail('File is too large. Please use a file under 4 MB.');

  const grade = String(form.get('grade') || '2');
  const subject = String(form.get('subject') || 'English');
  const difficulty = String(form.get('difficulty') || 'Easy');
  const notes = String(form.get('notes') || '').slice(0, 500);
  const count = Math.min(15, Math.max(1, Number(form.get('count')) || 5));

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const buf = Buffer.from(await file.arrayBuffer());
  let material: Material;

  try {
    if (ext === 'pdf') {
      material = { kind: 'binary', mime: 'application/pdf', data: buf.toString('base64') };
    } else if (IMAGE_TYPES[ext]) {
      material = { kind: 'binary', mime: IMAGE_TYPES[ext], data: buf.toString('base64') };
    } else if (ext === 'docx') {
      const { value } = await mammoth.extractRawText({ buffer: buf });
      if (!value.trim()) return fail('No readable text found in that Word file.');
      material = { kind: 'text', text: value.slice(0, MAX_TEXT_CHARS) };
    } else if (ext === 'txt' || ext === 'md' || ext === 'csv') {
      const text = buf.toString('utf8');
      if (!text.trim()) return fail('The text file is empty.');
      material = { kind: 'text', text: text.slice(0, MAX_TEXT_CHARS) };
    } else {
      return fail('Unsupported file type. Use PDF, DOCX, TXT, MD, PNG, JPG or WEBP.');
    }
  } catch {
    return fail('Could not read that file. Try a different file or format.');
  }

  // Subjects normally taught in Filipino get Filipino questions; the teacher can override in the notes.
  const filipinoSubjects = ['Filipino', 'Araling Panlipunan', 'EPP', 'Makabansa', 'GMRC'];
  const language = filipinoSubjects.includes(subject) ? 'Filipino' : 'English';
  const subjectHint =
    subject === 'MAPEH'
      ? 'MAPEH covers Music, Arts, Physical Education and Health. Use one of those four words as each question\'s topic label.\n'
      : subject === 'Music and Arts'
        ? 'Use "Music" or "Arts" as each question\'s topic label.\n'
        : '';
  const prompt = `Create exactly ${count} multiple-choice practice questions for a Grade ${grade} Philippine elementary student, subject: ${subject}, difficulty: ${difficulty}.
Base every question ONLY on the attached lesson material. Do not invent facts that are not supported by it.
Write the questions, choices and explanations in ${language}, using simple vocabulary suited to Grade ${grade}.
${subjectHint}${notes ? `Teacher notes: ${notes}\n` : ''}Each question needs exactly 4 distinct choices, exactly one correct answer, a short topic label, and a one or two sentence explanation a child can understand.
Return ONLY valid JSON with no markdown and no extra text, in this exact shape:
{"questions":[{"topic":"...","question":"...","choices":["...","...","...","..."],"answer":"must be identical to one of the choices","explanation":"..."}]}`;

  const result = provider === 'gemini' ? await callGemini(material, prompt) : await callClaude(material, prompt);
  if (result.error) return result.error;

  const text = result.text || '';
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  let parsed: { questions?: unknown };
  try { parsed = JSON.parse(text.slice(start, end + 1)); } catch { return fail('The AI reply could not be read. Please try again.', 502); }

  const out = [];
  for (const q of Array.isArray(parsed.questions) ? parsed.questions : []) {
    if (!q || typeof q.question !== 'string' || !Array.isArray(q.choices)) continue;
    let choices: string[] = q.choices.map((c: unknown) => String(c).trim()).filter(Boolean);
    choices = [...new Set(choices)];
    if (choices.length !== 4) continue;
    let answer = String(q.answer ?? '').trim();
    if (/^[A-D]$/i.test(answer)) answer = choices[answer.toUpperCase().charCodeAt(0) - 65];
    if (!choices.includes(answer)) continue;
    // Shuffle so the right answer is not always in the same spot (skip "all of the above" style choices)
    if (!choices.some((c) => /above|none of|both|lahat ng|wala sa/i.test(c))) choices = shuffle(choices);
    out.push({
      topic: String(q.topic || 'From uploaded file').slice(0, 60),
      question: q.question.trim(),
      choices,
      answer,
      explanation: String(q.explanation || '').trim(),
    });
  }

  if (!out.length) return fail('No usable questions were generated. Try a clearer file or fewer questions.', 502);
  return NextResponse.json({ questions: out });
}
