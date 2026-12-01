import type { ReactNode } from 'react';
import type { Case, Form } from '../data';

const ZWJ = '‍';

/** Renders a word with its inflected ending coloured by case, keeping the Arabic letters joined. */
export function Word({ form, kase }: { form: Form; kase: Case }) {
  const j = form.join ? ZWJ : '';
  return (
    <span>
      {form.stem}
      {j}
      <span className={kase === 'raf' ? 'text-raf' : 'text-nasb'}>
        {j}
        {form.ending}
      </span>
    </span>
  );
}

export function Section({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="mt-16 flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-muted">{eyebrow}</p>
        <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
        {intro && <p className="max-w-[60ch] text-muted">{intro}</p>}
      </header>
      {children}
    </section>
  );
}

export function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-5">
      <div>
        <h3 className="text-lg font-bold">{title}</h3>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function Feedback({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p
      role="status"
      className={`rounded-lg px-3 py-2 text-[0.95rem] ${ok ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}
    >
      <strong>{ok ? 'صحيح. ' : 'ليس بعد. '}</strong>
      {children}
    </p>
  );
}

export function CaseChip({ kase, children }: { kase: Case; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold ${
        kase === 'raf' ? 'bg-raf-soft text-raf' : 'bg-nasb-soft text-nasb'
      }`}
    >
      {children}
    </span>
  );
}

export const choiceBtn =
  'rounded-lg border border-line bg-surface px-3.5 py-2 text-start transition-colors hover:border-nasikh disabled:opacity-60';
