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
  | 'breathing'
  | 'chapter-map';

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
): DiagramKind {
  void docTitle;
  const title = `${section.titleEn} ${section.titleBn}`.toLowerCase();
  const body = (section.paragraphsEn[0] ?? '').toLowerCase();
  for (const haystack of [title, body]) {
    for (const [kind, words] of KEYWORDS) {
      if (words.some((w) => haystack.includes(w))) return kind;
    }
  }
  return 'chapter-map';
}

interface Node {
  en: string;
  bn: string;
  x: number;
  y: number;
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
      { en: 'Body sensation', bn: 'শরীরের অনুভূতি', x: 160, y: 34 },
      { en: 'Worried thought', bn: 'দুশ্চিন্তার চিন্তা', x: 268, y: 104 },
      { en: 'Body reacts more', bn: 'শরীরের প্রতিক্রিয়া বাড়ে', x: 160, y: 174 },
      { en: 'Wave settles', bn: 'ঢেউ শান্ত হয়', x: 52, y: 104 },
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
      { en: 'Alarm rings', bn: 'অ্যালার্ম বাজে', x: 70, y: 60 },
      { en: 'Heart beats fast', bn: 'হৃদস্পন্দন দ্রুত', x: 160, y: 140 },
      { en: 'Alarm fades', bn: 'অ্যালার্ম থামে', x: 255, y: 60 },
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
      { en: '5 see', bn: '৫ দেখুন', x: 52, y: 104 },
      { en: '4 touch', bn: '৪ ছুঁন', x: 104, y: 60 },
      { en: '3 hear', bn: '৩ শুনুন', x: 160, y: 104 },
      { en: '2 smell', bn: '২ গন্ধ', x: 216, y: 60 },
      { en: '1 taste', bn: '১ স্বাদ', x: 268, y: 104 },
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
      { en: 'Thoughts', bn: 'চিন্তা', x: 160, y: 40 },
      { en: 'Feelings', bn: 'অনুভূতি', x: 70, y: 160 },
      { en: 'Actions', bn: 'কাজ', x: 250, y: 160 },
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
      { en: 'Breathe in', bn: 'শ্বাস নিন', x: 70, y: 104 },
      { en: 'Breathe out slowly', bn: 'ধীরে ছাড়ুন', x: 160, y: 52 },
      { en: 'Rest', bn: 'বিশ্রাম', x: 255, y: 104 },
    ],
  },
  'chapter-map': {
    titleEn: 'Reading this chapter',
    titleBn: 'এই অধ্যায় পড়া',
    captionEn:
      'Read a little, pause, and notice one idea you want to remember. You can re-read or ask for the AI summary anytime.',
    captionBn:
      'অল্প পড়ুন, থামুন, মনে রাখতে চান এমন একটি ধারণা খেয়াল করুন। যেকোনো সময় আবার পড়তে বা AI সংক্ষেপ চাইতে পারেন।',
    nodes: [
      { en: 'Read a little', bn: 'অল্প পড়ুন', x: 70, y: 104 },
      { en: 'Pause', bn: 'থামুন', x: 160, y: 52 },
      { en: 'Remember one idea', bn: 'একটি ধারণা মনে রাখুন', x: 255, y: 104 },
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
  const diagram = DIAGRAMS[kind];
  const title = lang === 'bn' ? diagram.titleBn : diagram.titleEn;
  const caption = lang === 'bn' ? diagram.captionBn : diagram.captionEn;
  const label = (node: Node) => (lang === 'bn' ? node.bn : node.en);
  const ariaLabel = `${title}. ${diagram.nodes.map(label).join(' → ')}. ${caption}`;

  return (
    <figure className="mb-5 rounded-3xl border border-night-600/50 bg-night-900/40 px-4 py-4 text-mist-100">
      <figcaption className="mb-2 text-sm font-semibold text-glow-300">
        <span className={lang === 'bn' ? 'font-bengali' : ''}>{title}</span>
      </figcaption>
      <svg
        viewBox="0 0 320 208"
        role="img"
        aria-label={ariaLabel}
        className="mx-auto w-full max-w-[440px]"
      >
        <title>{title}</title>
        <desc>{ariaLabel}</desc>
        {diagram.nodes.map((node, i) => {
          const next = diagram.nodes[(i + 1) % diagram.nodes.length];
          return (
            <line
              key={`line-${i}`}
              x1={node.x}
              y1={node.y}
              x2={next.x}
              y2={next.y}
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
          );
        })}
        {diagram.nodes.map((node, i) => (
          <g key={node.en}>
            <ellipse
              cx={node.x}
              cy={node.y}
              rx="47"
              ry="30"
              fill="currentColor"
              fillOpacity="0.12"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
            <text
              x={node.x}
              y={node.y - 4}
              textAnchor="middle"
              fontSize="15"
              fontWeight="700"
              fill="currentColor"
            >
              {i + 1}
            </text>
            <text
              x={node.x}
              y={node.y + 13}
              textAnchor="middle"
              fontSize={lang === 'bn' ? 10.5 : 10}
              fill="currentColor"
              className={lang === 'bn' ? 'font-bengali' : undefined}
            >
              {label(node).length > 22 ? `${label(node).slice(0, 21)}…` : label(node)}
            </text>
          </g>
        ))}
      </svg>
      <p
        className={`mx-auto mt-2 max-w-[62ch] text-center text-sm leading-relaxed text-mist-300 ${
          lang === 'bn' ? 'font-bengali' : ''
        }`}
      >
        {caption}
      </p>
    </figure>
  );
}
