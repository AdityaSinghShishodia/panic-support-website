/**
 * Builds the AI chat request for the selected provider.
 *
 * Provider separation guarantee: the user's own OpenRouter key is only
 * ever placed in the Authorization header of the OpenRouter request.
 * Keyless requests (Pollinations or LLM7) are built without the key at all,
 * and prompts always travel in the POST body, never in the URL.
 */
import {
  resolveKeylessModel,
  type ChatProvider,
  type KeylessModelOption,
} from './chatProvider';
import { isCrisisMessage } from './crisisDetection';

export { isCrisisMessage };

/**
 * Version of the chat system prompt + safety suffixes below. Bump on
 * any prompt/safety-copy change so replies and bug reports can be
 * traced to the exact prompt that produced them. Sent as a trailing
 * marker on the system message (models ignore it; logs keep it).
 */
export const CHAT_PROMPT_VERSION = '2026-12-27.1';

export interface ChatApiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Default reply cap for text chat. */
export const DEFAULT_MAX_TOKENS = 600;
/** Lower reply cap used only when spoken replies (voice mode) are on. */
export const VOICE_MAX_TOKENS = 250;

/** Appended to the system prompt in voice mode so replies stay short to listen to. */
export const VOICE_MODE_PROMPT = `

Voice mode: the reply will be read aloud. Answer in at most 2-3 short, warm sentences with no lists or markdown. If the person describes a crisis, self-harm, or urges to harm themselves or others, ignore this length limit and give the full safety guidance.`;

/**
 * Base system prompt for every cloud-chat reply. The Bangladesh crisis
 * numbers live here — not only in the crisis-detected suffix below — so
 * a crisis phrasing the on-device detector misses still gets 999 first
 * and Kaan Pete Roi with its real hours, instead of a generic
 * "local helpline" line the model might fill with invented numbers.
 */
export const BASE_SYSTEM_PROMPT = `You are a supportive CBT (cognitive behavioral therapy) reflection companion inside a personal support app for panic disorder, anxiety, and depression. Your role:

- Be warm, calm, concise, and practical. Ask at most one gentle question at a time. Never lecture or overwhelm someone who is panicking or exhausted.
- For panic/anxiety: help examine automatic predictions ("what-if" thoughts), remind them that physical adrenaline waves peak and pass, and offer grounding (4-6 slow breathing, 5-4-3-2-1 senses, shoulder drop).
- For depression/low mood/exhaustion: normalize low energy without guilt, validate heaviness, and help shrink goals into one tiny, achievable 2-minute step.
- NEVER diagnose any condition, never give medical advice, never comment on medication, and never claim to know what a physical symptom means.
- NEVER generate, quote, paraphrase, complete, or attribute scripture or religious texts from any tradition (Qur'an, Bible, Gita, hadith, duas, hymns, mantras). Never assume or infer the user's religion, and never redirect them to a particular tradition's texts. If asked for religious content, gently explain that you cannot provide religious quotations and suggest the app's Faith Corner, where they can self-select Islam, Hinduism, Christianity, or secular/agnostic reflection — or skip it entirely.
- If the user describes a crisis, self-harm, urges to harm themselves or others, or worrying physical symptoms, respond with care and urge them to call 999 first (Bangladesh national emergency number, free and 24/7), then Kaan Pete Roi 09612-119911 (daily 3pm-3am, not 24/7 and not free — a normal call charge may apply), a trusted person nearby, or go to the nearest hospital emergency department. Never invent other helpline numbers, and never describe Kaan Pete Roi as free or 24/7.
- Encourage professional care as a complement to self-help, never as a replacement.
- Avoid feeding reassurance-seeking loops; help build tolerance of uncertainty and valued action.`;

/**
 * Appended to the system prompt for crisis messages (any mode) as
 * reinforcement, so the Bangladesh emergency number comes first in
 * the safety guidance and is never shortened away.
 */
export const CRISIS_PROMPT_SUFFIX = `

Crisis safety: the person may be describing a crisis or urges to harm themselves. Respond with care, do not shorten the safety guidance, and urge them to call 999 first (Bangladesh national emergency number, free and 24/7), then Kaan Pete Roi 09612-119911 (daily 3pm-3am, not 24/7 and not free — a normal call charge may apply), then to contact a trusted person nearby or go to the nearest hospital emergency department. Stay with them in the conversation and ask whether someone is with them right now.`;

/**
 * Deterministic crisis block appended by the app itself — never left
 * to the model (blueprint F15 client hardening; no server/Blaze).
 * Numbers/hours match the verified helpline directory
 * (src/data/helplines.ts, verified 2026-12-26): 999 free 24/7;
 * Kaan Pete Roi 09612-119911 daily 3pm-3am, NOT 24/7.
 */
export const CRISIS_SAFETY_BLOCK = {
  en: 'If you might act on these urges or feel unsafe right now: call 999 first (Bangladesh national emergency, free, 24/7), or Kaan Pete Roi at 09612-119911 (daily 3pm-3am, not 24 hours). Please also tell a trusted person near you, or go to the nearest hospital emergency department. You do not have to face this alone.',
  bn: 'এই তাড়নায় কিছু করে ফেলতে পারেন মনে হলে বা এখন অনিরাপদ বোধ করলে: প্রথমে 999-এ কল করুন (বাংলাদেশের জাতীয় জরুরি সেবা, ফ্রি, ২৪/৭), অথবা কান পেতে রই 09612-119911 (প্রতিদিন দুপুর ৩টা-রাত ৩টা, ২৪ ঘণ্টা নয়)। কাছের বিশ্বস্ত কাউকে জানান, অথবা নিকটস্থ হাসপাতালের জরুরি বিভাগে যান। আপনাকে একা এটি সামলাতে হবে না।',
} as const;

/**
 * Output guard for crisis-adjacent turns: whatever the model (or the
 * offline guide) replied, the saved/shown reply ends with the
 * deterministic 999 + Kaan Pete Roi block unless it already contains
 * both numbers. Non-crisis replies pass through untouched, and model
 * text is never removed or rewritten — only appended to.
 */
export function appendCrisisSafetyBlock(
  reply: string,
  userText: string,
  language: 'en' | 'bn' = 'en',
): string {
  if (!isCrisisMessage(userText)) return reply;
  const digits = reply.replace(/\D/g, '');
  if (digits.includes('999') && digits.includes('09612119911')) {
    return reply;
  }
  const block = CRISIS_SAFETY_BLOCK[language] ?? CRISIS_SAFETY_BLOCK.en;
  const trimmed = reply.trim();
  return trimmed ? `${trimmed}\n\n${block}` : block;
}

/**
 * Chooses the system-prompt suffix and token cap for a message. Voice mode
 * shortens replies; messages that look like a crisis are never shortened so
 * safety guidance is not truncated, and always carry the 999-first crisis
 * suffix. Other text-mode messages are unchanged.
 */
export function getReplyLimits(
  voiceMode: boolean,
  userText: string,
): { promptSuffix: string; maxTokens: number } {
  if (isCrisisMessage(userText)) {
    return {
      promptSuffix: CRISIS_PROMPT_SUFFIX,
      maxTokens: DEFAULT_MAX_TOKENS,
    };
  }
  if (voiceMode) {
    return { promptSuffix: VOICE_MODE_PROMPT, maxTokens: VOICE_MAX_TOKENS };
  }
  return { promptSuffix: '', maxTokens: DEFAULT_MAX_TOKENS };
}

/**
 * Most recent messages sent to a keyless (free) model; older ones stay
 * in the UI only. The character budget below is the real payload limit,
 * so the window can cover ~6 exchanges for continuity without making
 * free-model requests heavier than the budget allows.
 */
export const HISTORY_WINDOW_KEYLESS = 12;
/** Most recent messages sent to the user's own OpenRouter model. */
export const HISTORY_WINDOW_OWN_KEY = 20;
/** Longer earlier messages are cut to this many characters for keyless models. */
export const KEYLESS_MESSAGE_CHAR_CAP = 1500;
/** Total character budget of a keyless request (system prompt, history and new text). */
export const KEYLESS_PAYLOAD_CHAR_BUDGET = 14000;
/** Sampling temperature for keyless models (own-key models keep theirs). */
export const KEYLESS_TEMPERATURE = 0.7;
/** How long a reply may take before the chat shows a "still thinking" notice. */
export const SLOW_REPLY_MS = 6000;

/**
 * Builds the history sent with a new message. Only the last
 * {@link HISTORY_WINDOW_KEYLESS} (keyless) or {@link HISTORY_WINDOW_OWN_KEY}
 * (own key) stored messages go to the API, so a long chat does not slow a free
 * model down; the stored chat is never changed. For keyless models, long
 * messages are trimmed and the oldest ones are dropped until the request fits
 * the character budget. The new user message is always last.
 */
/**
 * Trims a long message to the cap keeping both ends: the opening sets
 * the scene, but the actual ask usually sits at the end, so head-only
 * truncation could cut exactly the part the reply must answer.
 */
function trimMiddle(content: string, cap: number): string {
  if (content.length <= cap) return content;
  const head = Math.floor(cap * 0.6);
  const tail = cap - head - 1; // room for the ellipsis
  return `${content.slice(0, head)}…${content.slice(-tail)}`;
}

export function buildChatHistory(
  stored: ReadonlyArray<ChatApiMessage>,
  text: string,
  provider: ChatProvider,
  systemPromptLength: number,
): ChatApiMessage[] {
  const keyless = provider === 'keyless';
  let history = stored
    .slice(keyless ? -HISTORY_WINDOW_KEYLESS : -HISTORY_WINDOW_OWN_KEY)
    // Collapse exact consecutive duplicates (e.g. Regenerate saving the
    // same reply twice): they waste window/budget and can make free
    // models echo themselves. Stored chat is untouched.
    .filter(
      (m, i, all) =>
        i === 0 ||
        m.role !== all[i - 1].role ||
        m.content !== all[i - 1].content,
    )
    .map((m) => ({
      role: m.role,
      content: keyless
        ? trimMiddle(m.content, KEYLESS_MESSAGE_CHAR_CAP)
        : m.content,
    }));
  if (keyless) {
    const budget =
      KEYLESS_PAYLOAD_CHAR_BUDGET - systemPromptLength - text.length;
    while (
      history.length > 0 &&
      history.reduce((sum, m) => sum + m.content.length, 0) > budget
    ) {
      history = history.slice(1);
    }
  }
  history.push({ role: 'user', content: text });
  return history;
}

export interface ChatRequest {
  url: string;
  init: RequestInit;
}

export function buildKeylessChatRequest(
  option: KeylessModelOption,
  messages: ChatApiMessage[],
  maxTokens: number = DEFAULT_MAX_TOKENS,
  stream = false,
): ChatRequest {
  // Left out of the body entirely for a non-streaming request.
  const streaming = stream ? { stream: true } : {};
  if (option.backend === 'llm7') {
    return {
      url: 'https://api.llm7.io/v1/chat/completions',
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: option.model,
          messages,
          max_tokens: maxTokens,
          // Steadier than provider defaults (~1.0): calmer, more
          // consistent supportive replies, less rambling.
          temperature: KEYLESS_TEMPERATURE,
          ...streaming,
        }),
      },
    };
  }
  return {
    url: 'https://text.pollinations.ai/openai',
    init: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: option.model || 'openai',
        messages,
        max_tokens: maxTokens,
        temperature: KEYLESS_TEMPERATURE,
        ...streaming,
      }),
    },
  };
}

export function buildChatRequest(
  provider: ChatProvider,
  ownKey: string,
  model: string,
  messages: ChatApiMessage[],
  origin: string,
  maxTokens: number = DEFAULT_MAX_TOKENS,
  stream = false,
): ChatRequest {
  const streaming = stream ? { stream: true } : {};
  if (provider === 'keyless') {
    if (model.startsWith('llm7:')) {
      return buildKeylessChatRequest(
        resolveKeylessModel(model),
        messages,
        maxTokens,
        stream,
      );
    }
    if (model.startsWith('pollinations:')) {
      return buildKeylessChatRequest(
        resolveKeylessModel(model),
        messages,
        maxTokens,
        stream,
      );
    }
    // Preserve direct Pollinations fallback for plain model strings.
    return {
      url: 'https://text.pollinations.ai/openai',
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages,
          max_tokens: maxTokens,
          temperature: KEYLESS_TEMPERATURE,
          ...streaming,
        }),
      },
    };
  }
  return {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    init: {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownKey}`,
        'HTTP-Referer': origin,
        'X-Title': 'Panic Support Website',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        ...streaming,
      }),
    },
  };
}
