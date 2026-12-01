import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ALL_SIGNS, CASE_NAME, DRILL, HARAKAT, SORT_ITEMS, TASHKEEL_ROWS, type Case, type Haraka, type Kind } from '../data';
import { Feedback, choiceBtn } from './ui';

const KIND_LABEL: Record<Kind, string> = { verb: 'فعل ناسخ', particle: 'حرف ناسخ' };

/** Sort each ناسخ into its family, one word at a time. */
export function Sorter() {
  const [i, setI] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [misses, setMisses] = useState(0);
  const item = SORT_ITEMS[i];
  const done = i >= SORT_ITEMS.length;

  function pick(kind: Kind) {
    if (kind === item.kind) {
      setWrong(false);
      setI(i + 1);
    } else {
      setWrong(true);
      setMisses(misses + 1);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-h-[5.5rem] items-center justify-center">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.p key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
              صنّفت النواسخ الثمانية{misses === 0 ? ' بلا أي خطأ.' : `، وأخطأت ${misses} مرة.`}{' '}
              <button
                className="font-semibold text-nasikh underline"
                onClick={() => {
                  setI(0);
                  setMisses(0);
                }}
              >
                أعد المحاولة
              </button>
            </motion.p>
          ) : (
            <motion.span
              key={item.word}
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              className={`naskh rounded-xl bg-nasikh-soft px-6 text-4xl font-bold text-nasikh ${wrong ? 'nudge' : ''}`}
            >
              {item.word}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(['verb', 'particle'] as Kind[]).map((k) => (
          <div key={k} className="flex min-w-0 flex-col gap-2">
            <button disabled={done} onClick={() => pick(k)} className={`${choiceBtn} text-center font-semibold`}>
              {KIND_LABEL[k]}
            </button>
            <div className="flex min-h-[2.5rem] flex-wrap gap-1.5">
              {SORT_ITEMS.slice(0, i)
                .filter((s) => s.kind === k)
                .map((s) => (
                  <motion.span
                    key={s.word}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="naskh rounded-full bg-sunken px-3 text-lg"
                  >
                    {s.word}
                  </motion.span>
                ))}
            </div>
          </div>
        ))}
      </div>
      {wrong && !done && <Feedback ok={false}>{item.why}</Feedback>}
      {!done && (
        <p className="text-sm text-muted">
          الكلمة {i + 1} من {SORT_ITEMS.length}
        </p>
      )}
    </div>
  );
}

/** The blanks of the textbook chart: decide the case, then the sign. */
export function SignDrill() {
  const [i, setI] = useState(0);
  const [kase, setKase] = useState<Case | null>(null);
  const [sign, setSign] = useState<string | null>(null);
  const item = DRILL[i];
  const done = i >= DRILL.length;
  const caseOk = kase === item?.kase;
  const signOk = sign === item?.sign;

  function next() {
    setKase(null);
    setSign(null);
    setI(i + 1);
  }

  if (done)
    return (
      <p>
        أكملت فراغات المخطط الستة.{' '}
        <button className="font-semibold text-nasikh underline" onClick={() => setI(0)}>
          أعدها
        </button>
      </p>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="naskh text-center text-3xl font-bold">
        {item.before} <span className="rounded-lg bg-sunken px-2">{item.target}</span> {item.after}
      </p>

      <div className="flex flex-col gap-2">
        <p className="font-semibold">الكلمة المظللة:</p>
        <div className="flex flex-wrap gap-2">
          {(['raf', 'nasb'] as Case[]).map((k) => (
            <button
              key={k}
              aria-pressed={kase === k}
              disabled={caseOk}
              onClick={() => setKase(k)}
              className={`${choiceBtn} ${kase === k ? (caseOk ? 'border-ok bg-ok-soft' : 'border-bad bg-bad-soft') : ''}`}
            >
              {CASE_NAME[k]}
            </button>
          ))}
        </div>
        {kase && !caseOk && <Feedback ok={false}>تذكّر أيّ الركنين يغيّره الناسخ الذي في أول الجملة.</Feedback>}
      </div>

      {caseOk && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2">
          <p className="font-semibold">وعلامة إعرابها:</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SIGNS.map((sg) => (
              <button
                key={sg}
                aria-pressed={sign === sg}
                disabled={signOk}
                onClick={() => setSign(sg)}
                className={`${choiceBtn} ${sign === sg ? (signOk ? 'border-ok bg-ok-soft' : 'border-bad bg-bad-soft') : ''}`}
              >
                {sg}
              </button>
            ))}
          </div>
          {sign && !signOk && <Feedback ok={false}>انظر إلى آخر الكلمة: هل هي مفرد أم مثنى أم جمع مذكر سالم؟</Feedback>}
          {signOk && <Feedback ok>{item.why}</Feedback>}
        </motion.div>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          الجملة {i + 1} من {DRILL.length}
        </p>
        {signOk && (
          <button onClick={next} className="rounded-lg bg-ink px-4 py-2 font-semibold text-bg">
            {i + 1 < DRILL.length ? 'الجملة التالية' : 'إنهاء'}
          </button>
        )}
      </div>
    </div>
  );
}

type Picks = Record<string, { a?: Haraka; b?: Haraka }>;

/** The textbook exercise: vowel «الإسلام دين القوة» alone, then after ما زال and إنّ. */
export function Tashkeel() {
  const [picks, setPicks] = useState<Picks>({});
  const [checked, setChecked] = useState(false);
  const complete = TASHKEEL_ROWS.every((r) => picks[r.id]?.a && picks[r.id]?.b);

  function set(row: string, part: 'a' | 'b', mark: Haraka) {
    setChecked(false);
    setPicks((p) => ({ ...p, [row]: { ...p[row], [part]: mark } }));
  }

  return (
    <div className="flex flex-col gap-5">
      {TASHKEEL_ROWS.map((r) => {
        const p = picks[r.id] ?? {};
        const ok = p.a === r.a && p.b === r.b;
        return (
          <div key={r.id} className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-muted">{r.label}</p>
            <p className="naskh text-3xl font-bold">
              {r.lead && <span className="text-nasikh">{r.lead} </span>}
              الإسلام{p.a ?? ''} دين{p.b ?? ''} القوةِ
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <Marks label="آخر «الإسلام»" value={p.a} onPick={(m) => set(r.id, 'a', m)} />
              <Marks label="آخر «دين»" value={p.b} onPick={(m) => set(r.id, 'b', m)} />
            </div>
            {checked && (
              <Feedback ok={ok}>{ok ? r.why : 'راجع أيّ الركنين مرفوع وأيّهما منصوب في هذه الصورة، ثم عدّل اختيارك.'}</Feedback>
            )}
          </div>
        );
      })}
      <p className="text-sm text-muted">«القوةِ» مضاف إليه مجرور بالكسرة في الجمل الثلاث، والناسخ لا يغيّره.</p>
      <div>
        <button
          disabled={!complete}
          onClick={() => setChecked(true)}
          className="rounded-lg bg-ink px-4 py-2 font-semibold text-bg disabled:opacity-40"
        >
          تحقّق من الضبط
        </button>
        {!complete && <span className="ms-3 text-sm text-muted">اختر حركة لكل كلمة أولًا.</span>}
      </div>
    </div>
  );
}

function Marks({ label, value, onPick }: { label: string; value?: Haraka; onPick: (m: Haraka) => void }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2">
      <span className="text-sm">{label}</span>
      {HARAKAT.map((h) => (
        <button
          key={h.mark}
          aria-pressed={value === h.mark}
          aria-label={h.name}
          title={h.name}
          onClick={() => onPick(h.mark)}
          className={`naskh h-11 w-11 rounded-lg border text-2xl ${
            value === h.mark ? 'border-ink bg-ink text-bg' : 'border-line bg-surface hover:border-ink'
          }`}
        >
          ـ{h.mark}
        </button>
      ))}
    </div>
  );
}
