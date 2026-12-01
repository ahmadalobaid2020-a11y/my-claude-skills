import { CASE_NAME, SENTENCES, type Case } from '../data';
import { CaseChip, Word } from './ui';

const s = SENTENCES[0];

const ROWS: { name: string; lead: string; leadLabel: string; a: Case; b: Case; aRole: string; bRole: string }[] = [
  { name: 'بلا ناسخ', lead: '', leadLabel: '', a: 'raf', b: 'raf', aRole: 'مبتدأ', bRole: 'خبر' },
  { name: 'مع فعل ناسخ', lead: 'كانَ', leadLabel: 'كان وأخواتها', a: 'raf', b: 'nasb', aRole: 'اسمه', bRole: 'خبره' },
  { name: 'مع حرف ناسخ', lead: 'إنَّ', leadLabel: 'إنّ وأخواتها', a: 'nasb', b: 'raf', aRole: 'اسمه', bRole: 'خبره' },
];

/** The three shapes of the nominal sentence, aligned so the column that changes case stands out. */
export function Patterns() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[21rem] border-collapse text-center">
        <thead>
          <tr className="text-sm text-muted">
            <th className="p-2 text-start font-semibold">الصورة</th>
            <th className="p-2 font-semibold">الناسخ</th>
            <th className="p-2 font-semibold">الاسم (المبتدأ)</th>
            <th className="p-2 font-semibold">الخبر</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.name} className="border-t border-line align-top">
              <th className="p-2 text-start font-semibold">{r.name}</th>
              <td className="p-2">
                {r.lead ? (
                  <div className="flex flex-col items-center">
                    <span className="naskh text-2xl font-bold text-nasikh">{r.lead}</span>
                    <span className="text-xs text-muted">{r.leadLabel}</span>
                  </div>
                ) : (
                  <span className="text-muted">لا يوجد</span>
                )}
              </td>
              {(['a', 'b'] as const).map((k) => (
                <td key={k} className="p-2">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="naskh text-2xl font-bold">
                      <Word form={s[k][r[k]]} kase={r[k]} />
                    </span>
                    <CaseChip kase={r[k]}>
                      {k === 'a' ? r.aRole : r.bRole} {CASE_NAME[r[k]]}
                    </CaseChip>
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
