import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CASE_NAME, NAWASIKH, SENTENCES, SIGNS, casesFor, type Case, type Kind, type Nasikh, type Num } from '../data';
import { CaseChip, Feedback, Word, choiceBtn } from './ui';

const NUMS: { id: Num; label: string }[] = [
  { id: 'mufrad', label: 'المفرد' },
  { id: 'muthanna', label: 'المثنى' },
  { id: 'jam', label: 'جمع المذكر السالم' },
];

const PREDICT: { id: 'a' | 'b' | 'both'; text: string }[] = [
  { id: 'a', text: 'الأولى (المبتدأ)' },
  { id: 'b', text: 'الثانية (الخبر)' },
  { id: 'both', text: 'الكلمتان معًا' },
];

/** The main experiment: drop a ناسخ into a nominal sentence and watch which ending changes. */
export function Lab() {
  const [sid, setSid] = useState(0);
  const [nid, setNid] = useState<string | null>(null);
  const [pending, setPending] = useState<Nasikh | null>(null);
  const [predicted, setPredicted] = useState<Record<Kind, boolean>>({ verb: false, particle: false });
  const [verdict, setVerdict] = useState<{ ok: boolean; text: string } | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());

  const sentence = SENTENCES[sid];
  const nasikh = NAWASIKH.find((n) => n.id === nid) ?? null;
  const cases = casesFor(nasikh?.kind ?? null);
  const signs = SIGNS[sentence.id];

  useEffect(() => {
    setSeen((prev) => {
      const next = new Set(prev);
      next.add(`${sentence.id}-${cases.a}`);
      next.add(`${sentence.id}-${cases.b}`);
      return next;
    });
  }, [sentence.id, cases.a, cases.b]);

  function choose(n: Nasikh | null) {
    setVerdict(null);
    if (n && !predicted[n.kind]) {
      setPending(n);
      return;
    }
    setPending(null);
    setNid(n?.id ?? null);
  }

  function answer(guess: 'a' | 'b' | 'both') {
    if (!pending) return;
    const right = pending.kind === 'verb' ? 'b' : 'a';
    const rule =
      pending.kind === 'verb'
        ? 'الفعل الناسخ يُبقي اسمه مرفوعًا وينصب خبره، فالتغيير في الكلمة الثانية.'
        : 'الحرف الناسخ ينصب اسمه ويُبقي خبره مرفوعًا، فالتغيير في الكلمة الأولى.';
    setVerdict({ ok: guess === right, text: rule });
    setPredicted((p) => ({ ...p, [pending.kind]: true }));
    setNid(pending.id);
    setPending(null);
  }

  const roleA = nasikh ? `اسم ${nasikh.name}` : 'مبتدأ';
  const roleB = nasikh ? `خبر ${nasikh.name}` : 'خبر';

  let story = 'جملة اسمية بلا ناسخ: المبتدأ مرفوع والخبر مرفوع.';
  if (nasikh?.kind === 'verb')
    story = `«${nasikh.name}» فعل ناسخ. بقي اسمه مرفوعًا (${signs.raf})، ونُصب خبره فصارت علامته ${signs.nasb} بدل ${signs.raf}.`;
  if (nasikh?.kind === 'particle')
    story = `«${nasikh.name}» حرف ناسخ. نُصب اسمه فصارت علامته ${signs.nasb} بدل ${signs.raf}، وبقي خبره مرفوعًا (${signs.raf}).`;

  const parts: { key: 'a' | 'b'; role: string; kase: Case }[] = [
    { key: 'a', role: roleA, kase: cases.a },
    { key: 'b', role: roleB, kase: cases.b },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-muted">1. اختر جملة</p>
        <div className="flex flex-wrap gap-2">
          {SENTENCES.map((s, i) => (
            <button
              key={s.id}
              aria-pressed={i === sid}
              onClick={() => {
                setSid(i);
                setVerdict(null);
              }}
              className={`rounded-lg border px-3 py-1.5 ${
                i === sid ? 'border-ink bg-ink text-bg' : 'border-line bg-surface hover:border-ink'
              }`}
            >
              <span className="naskh text-xl">
                <Word form={s.a.raf} kase="raf" /> <Word form={s.b.raf} kase="raf" />
              </span>
              <span className="ms-2 text-xs opacity-75">{s.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-muted">2. أدخِل عليها ناسخًا</p>
        <Group title="كان وأخواتها (أفعال ناسخة)" kind="verb" active={nid} onPick={choose} />
        <Group title="إنّ وأخواتها (حروف ناسخة)" kind="particle" active={nid} onPick={choose} />
        <p className="text-sm text-muted">
          ومن الحروف الناسخة أيضًا «لا النافية للجنس». تعمل عمل إنّ بشروط خاصة، لذلك لا نجرّبها على هذه الجمل.
        </p>
      </div>

      {/* Stage */}
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-6">
        <AnimatePresence mode="wait">
          {pending ? (
            <motion.div
              key="predict"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-3"
            >
              <p className="font-semibold">
                قبل أن تدخل «{pending.name}» على الجملة، توقّع: أيّ الكلمتين ستتغيّر علامة آخرها؟
              </p>
              <div className="flex flex-wrap gap-2">
                {PREDICT.map((p) => (
                  <button key={p.id} className={choiceBtn} onClick={() => answer(p.id)}>
                    {p.text}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key="stage" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
              <div className="flex flex-wrap items-stretch justify-center gap-2 sm:gap-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {nasikh && (
                    <motion.div
                      key={nasikh.id}
                      layout
                      initial={{ opacity: 0, y: -28, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                      className="flex flex-col items-center gap-1 rounded-xl bg-nasikh-soft px-3 py-2 text-nasikh"
                    >
                      <span className="naskh text-[clamp(1.7rem,7.5vw,3rem)] font-bold">
                        {nasikh.mid && <span className="opacity-50">… </span>}
                        {nasikh.word}
                      </span>
                      <span className="text-sm font-semibold">{nasikh.kind === 'verb' ? 'فعل ناسخ' : 'حرف ناسخ'}</span>
                    </motion.div>
                  )}
                  {parts.map((p) => (
                    <motion.div
                      key={p.key}
                      layout
                      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                      className={`flex flex-col items-center gap-1 rounded-xl border-b-4 px-3 py-2 ${
                        p.kase === 'raf' ? 'border-raf' : 'border-nasb'
                      }`}
                    >
                      <motion.span
                        key={`${sentence.id}-${p.kase}`}
                        initial={{ scale: 1.12 }}
                        animate={{ scale: 1 }}
                        transition={{ duration: 0.45 }}
                        className="naskh inline-block text-[clamp(1.7rem,7.5vw,3rem)] font-bold"
                      >
                        <Word form={sentence[p.key][p.kase]} kase={p.kase} />
                      </motion.span>
                      <span className="text-sm font-semibold">{p.role}</span>
                      <CaseChip kase={p.kase}>
                        {CASE_NAME[p.kase]} · {signs[p.kase]}
                      </CaseChip>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {verdict && <Feedback ok={verdict.ok}>{verdict.text}</Feedback>}
              <p aria-live="polite" className="text-center">
                {story}
              </p>
              {nasikh && (
                <p className="text-center text-sm text-muted">
                  «{nasikh.name}» {nasikh.meaning}
                  {nasikh.mid ? '، وتأتي بعد كلام يسبقها.' : '.'}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Discovery table */}
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-muted">
          جدول العلامات: اكتشفت {seen.size} من 6. جرّب كل نوع مع ناسخ وبدونه لتكمله.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[18rem] border-collapse text-center">
            <thead>
              <tr className="text-sm text-muted">
                <th className="p-2 text-start font-semibold">النوع</th>
                <th className="p-2 font-semibold text-raf">علامة الرفع</th>
                <th className="p-2 font-semibold text-nasb">علامة النصب</th>
              </tr>
            </thead>
            <tbody>
              {NUMS.map((n) => (
                <tr key={n.id} className="border-t border-line">
                  <th className="p-2 text-start font-semibold">{n.label}</th>
                  {(['raf', 'nasb'] as Case[]).map((k) => (
                    <td key={k} className="p-2">
                      {seen.has(`${n.id}-${k}`) ? (
                        <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="inline-block">
                          <CaseChip kase={k}>{SIGNS[n.id][k]}</CaseChip>
                        </motion.span>
                      ) : (
                        <span className="text-muted">؟</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Group({
  title,
  kind,
  active,
  onPick,
}: {
  title: string;
  kind: Kind;
  active: string | null;
  onPick: (n: Nasikh | null) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-semibold text-nasikh">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {NAWASIKH.filter((n) => n.kind === kind).map((n) => {
          const on = active === n.id;
          return (
            <button
              key={n.id}
              aria-pressed={on}
              onClick={() => onPick(on ? null : n)}
              className={`naskh rounded-full border px-3 text-lg leading-[2.1] ${
                on ? 'border-nasikh bg-nasikh text-bg' : 'border-line bg-surface text-nasikh hover:border-nasikh'
              }`}
            >
              {n.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
