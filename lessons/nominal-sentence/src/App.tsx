import { MotionConfig } from 'motion/react';
import { Lab } from './components/Lab';
import { Patterns } from './components/Patterns';
import { SignDrill, Sorter, Tashkeel } from './components/Practice';
import { Quiz } from './components/Quiz';
import { Summary } from './components/Summary';
import { Panel, Section } from './components/ui';

const GOALS = [
  'تحدّد ركني الجملة الاسمية وعلامة رفع كل منهما.',
  'تميّز الأفعال الناسخة من الحروف الناسخة.',
  'تضبط الاسم والخبر بعد دخول الناسخ.',
];

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" lang="ar" className="gutter">
        <main className="mx-auto max-w-[46rem]">
          <header className="flex flex-col gap-3">
            <p className="text-sm font-semibold text-muted">الكفاية النحوية · الوحدة التدريبية الأولى</p>
            <h1 className="font-display text-4xl font-bold sm:text-5xl">الجملة الاسمية</h1>
            <p className="max-w-[58ch] text-lg">
              كلمة واحدة تدخل على الجملة فتغيّر علامة آخر إحدى كلمتيها. أدخِل النواسخ بنفسك وراقب أيّ الركنين يتأثر.
            </p>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
              <li className="text-raf">● مرفوع</li>
              <li className="text-nasb">● منصوب</li>
              <li className="text-nasikh">● ناسخ</li>
            </ul>
          </header>

          <div className="mt-8">
            <Lab />
          </div>

          <Section
            eyebrow="ماذا رأيت؟"
            title="ثلاث صور للجملة الاسمية"
            intro="الناسخ يغيّر ركنًا واحدًا فقط. تتبّع اللون في كل عمود لترى أين يقع التغيير."
          >
            <Patterns />
            <div>
              <p className="font-semibold">بعد هذا الدرس تستطيع أن:</p>
              <ul className="list-disc ps-5">
                {GOALS.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            </div>
          </Section>

          <Section eyebrow="تدرّب" title="طبّق ما اكتشفته">
            <Panel title="صنّف النواسخ" hint="هل الكلمة من أخوات كان أم من أخوات إنّ؟">
              <Sorter />
            </Panel>
            <Panel title="أكمل فراغات المخطط" hint="حدّد حالة الكلمة المظللة ثم علامة إعرابها.">
              <SignDrill />
            </Panel>
            <Panel
              title="اضبط الجملة بالشكل"
              hint="تمرين الكتاب: اضبط «الإسلام دين القوة»، ثم أدخل عليها «ما زال» مرة و«إنّ» مرة أخرى وأعد الضبط."
            >
              <Tashkeel />
            </Panel>
          </Section>

          <Section eyebrow="اختبر فهمك" title="خمسة أسئلة" intro="لكل إجابة تفسير، وتستطيع إعادة المحاولة.">
            <Quiz />
          </Section>

          <Section eyebrow="الاستنتاج" title="أكمل القاعدة بنفسك">
            <Summary />
          </Section>
        </main>
      </div>
    </MotionConfig>
  );
}
