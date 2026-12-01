import { useState } from 'react';
import { QUIZ } from '../data';
import { Feedback, choiceBtn } from './ui';

/** Knowledge check. Every question can be retried; the score counts first-attempt answers. */
export function Quiz() {
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [first, setFirst] = useState<Record<number, boolean>>({});

  const solved = QUIZ.filter((q, i) => picked[i] !== undefined && q.options[picked[i]].ok).length;
  const firstTry = Object.values(first).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-8">
      {QUIZ.map((q, i) => {
        const choice = picked[i];
        const answered = choice !== undefined;
        const ok = answered && !!q.options[choice].ok;
        return (
          <div key={i} className="flex flex-col gap-3">
            <p className="font-semibold">
              <span className="text-muted">{i + 1}. </span>
              {q.q}
            </p>
            <div className="flex flex-col gap-2">
              {q.options.map((o, j) => (
                <button
                  key={j}
                  disabled={ok}
                  aria-pressed={choice === j}
                  onClick={() => {
                    setPicked((p) => ({ ...p, [i]: j }));
                    setFirst((f) => (i in f ? f : { ...f, [i]: !!o.ok }));
                  }}
                  className={`${choiceBtn} naskh text-xl ${
                    choice === j ? (o.ok ? 'border-ok bg-ok-soft' : 'border-bad bg-bad-soft') : ''
                  }`}
                >
                  {o.text}
                </button>
              ))}
            </div>
            {answered && (
              <Feedback ok={ok}>
                {q.options[choice].why}
                {!ok && ' جرّب إجابة أخرى.'}
              </Feedback>
            )}
          </div>
        );
      })}
      {solved === QUIZ.length && (
        <p role="status" className="rounded-xl bg-sunken p-4 text-center font-semibold">
          أجبت عن {firstTry} من {QUIZ.length} من المحاولة الأولى.
          {firstTry < QUIZ.length && ' ارجع إلى المختبر وجرّب الصور التي أخطأت فيها.'}
        </p>
      )}
    </div>
  );
}
