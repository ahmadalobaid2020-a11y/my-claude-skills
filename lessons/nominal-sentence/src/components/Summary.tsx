import { useState } from 'react';
import { motion } from 'motion/react';
import { Feedback, choiceBtn } from './ui';

interface Blank {
  id: string;
  options: string[];
  /** accepted answers; blanks in one group must hold different answers */
  accept: string[];
  group?: string;
}

const RAF_SIGNS = ['الضمة', 'الألف', 'الواو'];
const SIGN_BANK = ['الضمة', 'الفتحة', 'الألف', 'الياء', 'الواو'];

const BLANKS: Record<string, Blank> = {
  starts: { id: 'starts', options: ['فعل', 'اسم', 'حرف'], accept: ['اسم'] },
  first: { id: 'first', options: ['فاعل', 'مبتدأ', 'ناسخ'], accept: ['مبتدأ'] },
  second: { id: 'second', options: ['منصوب', 'مجرور', 'مرفوع'], accept: ['مرفوع'] },
  s1: { id: 's1', options: SIGN_BANK, accept: RAF_SIGNS, group: 'signs' },
  s2: { id: 's2', options: SIGN_BANK, accept: RAF_SIGNS, group: 'signs' },
  s3: { id: 's3', options: SIGN_BANK, accept: RAF_SIGNS, group: 'signs' },
};

const LINES: (string | Blank)[][] = [
  ['الجملة الاسمية تبدأ بـ', BLANKS.starts, '، وتتكون من ', BLANKS.first, ' مرفوع + خبر ', BLANKS.second, '.'],
  ['علامات الرفع هي: ', BLANKS.s1, '، ', BLANKS.s2, '، ', BLANKS.s3, '.'],
];

/** The textbook's «الاستنتاج», completed by the student. */
export function Summary() {
  const [filled, setFilled] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>('starts');
  const [miss, setMiss] = useState<string | null>(null);
  const all = Object.keys(BLANKS).every((k) => filled[k]);
  const blank = active ? BLANKS[active] : null;

  function pick(word: string) {
    if (!blank) return;
    const usedInGroup = blank.group
      ? Object.values(BLANKS).some((b) => b.group === blank.group && b.id !== blank.id && filled[b.id] === word)
      : false;
    if (!blank.accept.includes(word)) {
      setMiss(blank.group ? `«${word}» علامة نصب لا علامة رفع.` : `«${word}» لا تناسب هذا الفراغ. راجع المختبر.`);
      return;
    }
    if (usedInGroup) {
      setMiss(`كتبت «${word}» من قبل. اختر علامة رفع أخرى.`);
      return;
    }
    setMiss(null);
    const next = { ...filled, [blank.id]: word };
    setFilled(next);
    setActive(Object.keys(BLANKS).find((k) => !next[k]) ?? null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 text-lg leading-[2.4]">
        {LINES.map((line, i) => (
          <p key={i}>
            {line.map((part, j) =>
              typeof part === 'string' ? (
                <span key={j}>{part}</span>
              ) : filled[part.id] ? (
                <motion.strong
                  key={j}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-md bg-ok-soft px-2 py-0.5 text-ok"
                >
                  {filled[part.id]}
                </motion.strong>
              ) : (
                <button
                  key={j}
                  aria-label="فراغ"
                  aria-pressed={active === part.id}
                  onClick={() => {
                    setActive(part.id);
                    setMiss(null);
                  }}
                  className={`mx-0.5 inline-block min-w-16 rounded-md border-2 border-dashed px-2 align-baseline leading-[1.6] ${
                    active === part.id ? 'border-nasikh bg-nasikh-soft' : 'border-line'
                  }`}
                >
                  &nbsp;
                </button>
              ),
            )}
          </p>
        ))}
      </div>

      {blank && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted">اختر الكلمة المناسبة للفراغ المحدد:</p>
          <div className="flex flex-wrap gap-2">
            {blank.options.map((o) => (
              <button key={o} className={choiceBtn} onClick={() => pick(o)}>
                {o}
              </button>
            ))}
          </div>
        </div>
      )}
      {miss && <Feedback ok={false}>{miss}</Feedback>}

      {all && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5"
        >
          <h3 className="text-lg font-bold">خلاصة الدرس</h3>
          <ul className="flex list-disc flex-col gap-1 ps-5">
            <li>
              الجملة الاسمية: مبتدأ <span className="font-semibold text-raf">مرفوع</span> وخبر{' '}
              <span className="font-semibold text-raf">مرفوع</span>.
            </li>
            <li>
              كان وأخواتها أفعال ناسخة: اسمها <span className="font-semibold text-raf">مرفوع</span> وخبرها{' '}
              <span className="font-semibold text-nasb">منصوب</span>.
            </li>
            <li>
              إنّ وأخواتها حروف ناسخة: اسمها <span className="font-semibold text-nasb">منصوب</span> وخبرها{' '}
              <span className="font-semibold text-raf">مرفوع</span>.
            </li>
            <li>علامة الإعراب تتبع نوع الكلمة: مفرد أو مثنى أو جمع مذكر سالم.</li>
          </ul>
        </motion.div>
      )}
    </div>
  );
}
