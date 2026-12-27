/**
 * LearningDiagram — small original inline-SVG diagrams that help a
 * reader picture one chapter's idea. No external images (free,
 * offline-safe), labels in EN/BN, theme colours via currentColor and
 * Tailwind text classes, no animation (reduced-motion safe by
 * construction). Educational only — never diagnostic.
 */
import type { ReaderLang, ReaderSection } from '../data/learning';

export type DiagramKind =
  | 'panic-cycle'
  | 'body-alarm'
  | 'grounding'
  | 'cbt-triangle'
  | 'breathing';

const KEYWORDS: [DiagramKind, string[]][] = [
  ['grounding', ['grounding', '5-4-3-2-1', 'senses', 'present moment', 'গ্রাউন্ডিং', 'ইন্দ্রিয়']],
  ['cbt-triangle', ['cbt', 'thought', 'thinking', 'cognitive', 'চিন্তা']],
  ['breathing', ['breathing', 'breath', 'শ্বাস']],
  ['body-alarm', ['body', 'alarm', 'adrenaline', 'heart', 'শরীর', 'হৃদ']],
  ['panic-cycle', ['panic', 'cycle', 'attack', 'প্যানিক', 'আতঙ্ক']],
];

function diagramKindFor(
  docTitle: string,
  section: ReaderSection,
): DiagramKind | null {
  void docTitle;
  const title = `${section.titleEn} ${section.titleBn}`.toLowerCase();
  const body = (section.paragraphsEn[0] ?? '').toLowerCase();
  for (const haystack of [title, body]) {
    for (const [kind, words] of KEYWORDS) {
      if (words.some((w) => haystack.includes(w))) return kind;
    }
  }
  return null;
}

interface Node {
  en: string;
  bn: string;
}

const DIAGRAMS: Record<
  DiagramKind,
  { titleEn: string; titleBn: string; captionEn: string; captionBn: string; nodes: Node[] }
> = {
  'panic-cycle': {
    titleEn: 'The panic cycle',
    titleBn: 'প্যানিকের চক্র',
    captionEn:
      'A body sensation can feel alarming, worry grows, and the body reacts more. The wave still peaks and settles — slowing down at any step can help.',
    captionBn:
      'শরীরের অনুভূতি ভয়ংকর মনে হতে পারে, দুশ্চিন্তা বাড়ে, শরীর আরও প্রতিক্রিয়া দেয়। তবু ঢেউটি চূড়ায় উঠে শান্ত হয় — যেকোনো ধাপে ধীর হলে সাহায্য হতে পারে।',
    nodes: [
      { en: 'Body sensation', bn: 'শরীরের অনুভূতি' },
      { en: 'Worried thought', bn: 'দুশ্চিন্তার চিন্তা' },
      { en: 'Body reacts more', bn: 'শরীরের প্রতিক্রিয়া বাড়ে' },
      { en: 'Wave settles', bn: 'ঢেউ শান্ত হয়' },
    ],
  },
  'body-alarm': {
    titleEn: 'The body alarm',
    titleBn: 'শরীরের অ্যালার্ম',
    captionEn:
      'Panic is like a fire alarm ringing when there is no fire: loud and frightening, but the alarm itself is the body trying to protect you.',
    captionBn:
      'প্যানিক অনেকটা আগুন না থাকলেও ফায়ার অ্যালার্ম বাজার মতো: জোরে ও ভয়ংকর, কিন্তু অ্যালার্মটাই শরীরের আপনাকে রক্ষা করার চেষ্টা।',
    nodes: [
      { en: 'Alarm rings', bn: 'অ্যালার্ম বাজে' },
      { en: 'Heart beats fast', bn: 'হৃদস্পন্দন দ্রুত' },
      { en: 'Alarm fades', bn: 'অ্যালার্ম থামে' },
    ],
  },
  grounding: {
    titleEn: 'Grounding 5-4-3-2-1',
    titleBn: 'গ্রাউন্ডিং ৫-৪-৩-২-১',
    captionEn:
      'Name things you can see, touch, hear, smell and taste. Your senses anchor you in the present moment.',
    captionBn:
      'যা দেখতে, ছুঁতে, শুনতে, গন্ধ নিতে ও স্বাদ নিতে পারেন তা বলুন। ইন্দ্রিয়গুলো আপনাকে বর্তমান মুহূর্তে ধরে রাখে।',
    nodes: [
      { en: '5 see', bn: '৫ দেখুন' },
      { en: '4 touch', bn: '৪ ছুঁন' },
      { en: '3 hear', bn: '৩ শুনুন' },
      { en: '2 smell', bn: '২ গন্ধ' },
      { en: '1 taste', bn: '১ স্বাদ' },
    ],
  },
  'cbt-triangle': {
    titleEn: 'Thoughts, feelings, actions',
    titleBn: 'চিন্তা, অনুভূতি, কাজ',
    captionEn:
      'Thoughts, feelings and actions influence each other. A small change in one corner can soften the others.',
    captionBn:
      'চিন্তা, অনুভূতি ও কাজ একে অপরকে প্রভাবিত করে। এক কোণে ছোট পরিবর্তন অন্যগুলোকে নরম করতে পারে।',
    nodes: [
      { en: 'Thoughts', bn: 'চিন্তা' },
      { en: 'Feelings', bn: 'অনুভূতি' },
      { en: 'Actions', bn: 'কাজ' },
    ],
  },
  breathing: {
    titleEn: 'Slow breathing',
    titleBn: 'ধীর শ্বাস',
    captionEn:
      'Breathe in gently, let the breath out slowly, then rest. A longer out-breath can help the body settle. Stop if it feels uncomfortable.',
    captionBn:
      'আস্তে শ্বাস নিন, ধীরে ছাড়ুন, তারপর বিশ্রাম নিন। লম্বা শ্বাস-ছাড়া শরীর শান্ত করতে সাহায্য করতে পারে। অস্বস্তি লাগলে থামুন।',
    nodes: [
      { en: 'Breathe in', bn: 'শ্বাস নিন' },
      { en: 'Breathe out slowly', bn: 'ধীরে ছাড়ুন' },
      { en: 'Rest', bn: 'বিশ্রাম' },
    ],
  },
};

export default function LearningDiagram({
  docTitle,
  section,
  lang,
}: {
  docTitle: string;
  section: ReaderSection;
  lang: ReaderLang;
}) {
  const kind = diagramKindFor(docTitle, section);
  // No keyword match -> no diagram. A generic "read a little" fallback
  // added a huge empty graphic to chapters it did not explain.
  if (!kind) return null;
  const diagram = DIAGRAMS[kind];
  const title = lang === 'bn' ? diagram.titleBn : diagram.titleEn;
  const caption = lang === 'bn' ? diagram.captionBn : diagram.captionEn;
  const label = (node: Node) => (lang === 'bn' ? node.bn : node.en);
  const ariaLabel = `${title}. ${diagram.nodes.map(label).join(' → ')}. ${caption}`;

  return (
    <figure
      className="mx-auto mb-5 rounded-3xl border border-night-600/50 bg-night-900/40 px-4 py-4 text-mist-100"
      style={{ maxWidth: 560 }}
      role="img"
      aria-label={ariaLabel}
    >
      <figcaption className="mb-3 text-center text-sm font-semibold text-glow-300">
        <span className={lang === 'bn' ? 'font-bengali' : ''}>{title}</span>
      </figcaption>
      {/* HTML chips, not SVG text: labels wrap inside their box and can
          never be cut off, at any width or text size. */}
      <ol className="flex flex-wrap items-stretch justify-center gap-2">
        {diagram.nodes.map((node, i) => (
          <li key={node.en} className="flex items-center gap-2">
            <span className="flex min-h-14 w-28 flex-col items-center justify-center rounded-2xl border border-night-600/60 bg-night-850/70 px-2 py-2 text-center sm:w-32">
              <span className="text-base font-bold leading-tight text-glow-300">
                {i + 1}
              </span>
              <span
                className={`text-[13px] font-medium leading-snug ${
                  lang === 'bn' ? 'font-bengali' : ''
                }`}
              >
                {label(node)}
              </span>
            </span>
            {i < diagram.nodes.length - 1 && (
              <span aria-hidden="true" className="text-mist-500">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
      <p
        className={`mx-auto mt-3 max-w-[62ch] text-center text-sm leading-relaxed text-mist-300 ${
          lang === 'bn' ? 'font-bengali' : ''
        }`}
      >
        {caption}
      </p>
    </figure>
  );
}
