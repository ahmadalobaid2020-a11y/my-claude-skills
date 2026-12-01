// Lesson content: الجملة الاسمية (الكفاية النحوية). Sentences and word lists come from the textbook chart.

export type Case = 'raf' | 'nasb';
export type Num = 'mufrad' | 'muthanna' | 'jam';
export type Kind = 'verb' | 'particle';

/** A word split at its inflected ending so the ending can be coloured by case. */
export interface Form {
  stem: string;
  ending: string;
  /** true when the ending's first letter connects to the stem's last letter */
  join: boolean;
}

export interface Sentence {
  id: Num;
  label: string;
  a: Record<Case, Form>; // المبتدأ
  b: Record<Case, Form>; // الخبر
}

export const CASE_NAME: Record<Case, string> = { raf: 'مرفوع', nasb: 'منصوب' };

export const SIGNS: Record<Num, Record<Case, string>> = {
  mufrad: { raf: 'الضمة', nasb: 'الفتحة' },
  muthanna: { raf: 'الألف', nasb: 'الياء' },
  jam: { raf: 'الواو', nasb: 'الياء' },
};

export const SENTENCES: Sentence[] = [
  {
    id: 'mufrad',
    label: 'مفرد',
    a: {
      raf: { stem: 'المستشا', ending: 'رُ', join: false },
      nasb: { stem: 'المستشا', ending: 'رَ', join: false },
    },
    b: {
      raf: { stem: 'مؤتم', ending: 'نٌ', join: true },
      nasb: { stem: 'مؤتم', ending: 'نًا', join: true },
    },
  },
  {
    id: 'muthanna',
    label: 'مثنى',
    a: {
      raf: { stem: 'الصديق', ending: 'انِ', join: true },
      nasb: { stem: 'الصديقَ', ending: 'يْنِ', join: true },
    },
    b: {
      raf: { stem: 'وفيّ', ending: 'انِ', join: true },
      nasb: { stem: 'وفيَّ', ending: 'يْنِ', join: true },
    },
  },
  {
    id: 'jam',
    label: 'جمع مذكر سالم',
    a: {
      raf: { stem: 'المؤمن', ending: 'ونَ', join: true },
      nasb: { stem: 'المؤمنِ', ending: 'ينَ', join: true },
    },
    b: {
      raf: { stem: 'متحابّ', ending: 'ونَ', join: true },
      nasb: { stem: 'متحابِّ', ending: 'ينَ', join: true },
    },
  },
];

export interface Nasikh {
  id: string;
  kind: Kind;
  /** as written inside a sentence */
  word: string;
  /** bare name used in labels: اسم كان، خبر إنّ */
  name: string;
  meaning: string;
  /** needs earlier speech before it to make a complete utterance */
  mid?: boolean;
}

export const NAWASIKH: Nasikh[] = [
  { id: 'kana', kind: 'verb', word: 'كانَ', name: 'كان', meaning: 'تفيد أن الخبر حصل في الماضي' },
  { id: 'asbaha', kind: 'verb', word: 'أصبحَ', name: 'أصبح', meaning: 'تفيد حصول الخبر في الصباح' },
  { id: 'adha', kind: 'verb', word: 'أضحى', name: 'أضحى', meaning: 'تفيد حصول الخبر في الضحى' },
  { id: 'zalla', kind: 'verb', word: 'ظلَّ', name: 'ظلّ', meaning: 'تفيد حصول الخبر في النهار' },
  { id: 'amsa', kind: 'verb', word: 'أمسى', name: 'أمسى', meaning: 'تفيد حصول الخبر في المساء' },
  { id: 'bata', kind: 'verb', word: 'باتَ', name: 'بات', meaning: 'تفيد حصول الخبر في الليل' },
  { id: 'mazala', kind: 'verb', word: 'ما زالَ', name: 'ما زال', meaning: 'تفيد الاستمرار' },
  { id: 'madama', kind: 'verb', word: 'ما دامَ', name: 'ما دام', meaning: 'تفيد بيان المدة', mid: true },
  { id: 'sara', kind: 'verb', word: 'صارَ', name: 'صار', meaning: 'تفيد التحوّل' },
  { id: 'laysa', kind: 'verb', word: 'ليسَ', name: 'ليس', meaning: 'تفيد النفي' },
  { id: 'inna', kind: 'particle', word: 'إنَّ', name: 'إنّ', meaning: 'تفيد التوكيد' },
  { id: 'anna', kind: 'particle', word: 'أنَّ', name: 'أنّ', meaning: 'تفيد التوكيد', mid: true },
  { id: 'lakinna', kind: 'particle', word: 'لكنَّ', name: 'لكنّ', meaning: 'تفيد الاستدراك', mid: true },
  { id: 'kaanna', kind: 'particle', word: 'كأنَّ', name: 'كأنّ', meaning: 'تفيد التشبيه' },
  { id: 'layta', kind: 'particle', word: 'ليتَ', name: 'ليت', meaning: 'تفيد التمني' },
  { id: 'laalla', kind: 'particle', word: 'لعلَّ', name: 'لعلّ', meaning: 'تفيد الترجي' },
];

/** Case of each part once a ناسخ enters. */
export function casesFor(kind: Kind | null): { a: Case; b: Case } {
  if (kind === 'verb') return { a: 'raf', b: 'nasb' };
  if (kind === 'particle') return { a: 'nasb', b: 'raf' };
  return { a: 'raf', b: 'raf' };
}

export const SORT_ITEMS: { word: string; kind: Kind; why: string }[] = [
  { word: 'أصبح', kind: 'verb', why: '«أصبح» من أخوات كان، فهي فعل ناسخ.' },
  { word: 'ليت', kind: 'particle', why: '«ليت» من أخوات إنّ، فهي حرف ناسخ.' },
  { word: 'ليس', kind: 'verb', why: '«ليس» من أخوات كان، فهي فعل ناسخ وإن كانت تفيد النفي.' },
  { word: 'لعلّ', kind: 'particle', why: '«لعلّ» من أخوات إنّ، فهي حرف ناسخ.' },
  { word: 'ما زال', kind: 'verb', why: '«ما زال» من أخوات كان، فهي فعل ناسخ.' },
  { word: 'كأنّ', kind: 'particle', why: '«كأنّ» من أخوات إنّ، فهي حرف ناسخ.' },
  { word: 'صار', kind: 'verb', why: '«صار» من أخوات كان، فهي فعل ناسخ.' },
  { word: 'لكنّ', kind: 'particle', why: '«لكنّ» من أخوات إنّ، فهي حرف ناسخ.' },
];

export const ALL_SIGNS = ['الضمة', 'الفتحة', 'الألف', 'الياء', 'الواو'];

export interface DrillItem {
  before: string;
  target: string;
  after: string;
  kase: Case;
  sign: string;
  why: string;
}

/** The blanks left open in the textbook chart. */
export const DRILL: DrillItem[] = [
  { before: '', target: 'الصديقان', after: 'وفيان', kase: 'raf', sign: 'الألف', why: 'مبتدأ مرفوع، وهو مثنى فعلامة رفعه الألف.' },
  { before: '', target: 'المؤمنون', after: 'متحابون', kase: 'raf', sign: 'الواو', why: 'مبتدأ مرفوع، وهو جمع مذكر سالم فعلامة رفعه الواو.' },
  { before: 'ما زال الصديقان', target: 'وفيين', after: '', kase: 'nasb', sign: 'الياء', why: 'خبر ما زال منصوب، وهو مثنى فعلامة نصبه الياء.' },
  { before: 'أصبح', target: 'المؤمنون', after: 'متحابين', kase: 'raf', sign: 'الواو', why: 'اسم أصبح يبقى مرفوعًا، وهو جمع مذكر سالم فعلامة رفعه الواو. الذي نُصب هو الخبر «متحابين».' },
  { before: 'ليت', target: 'الصديقين', after: 'وفيان', kase: 'nasb', sign: 'الياء', why: 'اسم ليت منصوب، وهو مثنى فعلامة نصبه الياء.' },
  { before: 'لعل المؤمنين', target: 'متحابون', after: '', kase: 'raf', sign: 'الواو', why: 'خبر لعلّ يبقى مرفوعًا، وهو جمع مذكر سالم فعلامة رفعه الواو.' },
];

export type Haraka = 'ُ' | 'َ' | 'ِ';
export const HARAKAT: { mark: Haraka; name: string }[] = [
  { mark: 'ُ', name: 'ضمة' },
  { mark: 'َ', name: 'فتحة' },
  { mark: 'ِ', name: 'كسرة' },
];

export const TASHKEEL_ROWS: { id: string; lead: string; label: string; a: Haraka; b: Haraka; why: string }[] = [
  { id: 'base', lead: '', label: 'الجملة الأصلية', a: 'ُ', b: 'ُ', why: 'المبتدأ «الإسلامُ» مرفوع، والخبر «دينُ» مرفوع.' },
  { id: 'mazala', lead: 'ما زالَ', label: 'بعد دخول «ما زال»', a: 'ُ', b: 'َ', why: 'اسم ما زال «الإسلامُ» مرفوع، وخبرها «دينَ» منصوب.' },
  { id: 'inna', lead: 'إنَّ', label: 'بعد دخول «إنّ»', a: 'َ', b: 'ُ', why: 'اسم إنّ «الإسلامَ» منصوب، وخبرها «دينُ» مرفوع.' },
];

export interface Question {
  q: string;
  options: { text: string; ok?: boolean; why: string }[];
}

export const QUIZ: Question[] = [
  {
    q: 'في جملة «كانَ الجوُّ صافيًا»، ما إعراب «صافيًا»؟',
    options: [
      { text: 'خبر مرفوع وعلامته الضمة', why: 'لو كانت مرفوعة لقلنا «صافٍ». التنوين بالفتح دليل النصب.' },
      { text: 'خبر كان منصوب وعلامته الفتحة', ok: true, why: 'كان فعل ناسخ: اسمه «الجوُّ» مرفوع، وخبره «صافيًا» منصوب.' },
      { text: 'اسم كان مرفوع', why: 'اسم كان هو الكلمة الأولى بعدها: «الجوُّ».' },
    ],
  },
  {
    q: 'جملة «إنَّ المعلمون مخلصون» فيها خطأ. ما الصواب؟',
    options: [
      { text: 'إنَّ المعلمِينَ مخلصونَ', ok: true, why: 'اسم إنّ منصوب بالياء لأنه جمع مذكر سالم، وخبرها مرفوع بالواو.' },
      { text: 'إنَّ المعلمونَ مخلصِينَ', why: 'هذا عمل «كان» لا عمل «إنّ». إنّ تنصب الاسم وتُبقي الخبر مرفوعًا.' },
      { text: 'إنَّ المعلمِينَ مخلصِينَ', why: 'إنّ تنصب اسمها فقط. خبرها يبقى مرفوعًا: «مخلصونَ».' },
    ],
  },
  {
    q: 'أيّ الكلمات الآتية فعل ناسخ؟',
    options: [
      { text: 'ليت', why: '«ليت» حرف ناسخ من أخوات إنّ.' },
      { text: 'لكنّ', why: '«لكنّ» حرف ناسخ من أخوات إنّ.' },
      { text: 'ليس', ok: true, why: '«ليس» من أخوات كان: ترفع الاسم وتنصب الخبر.' },
      { text: 'لعلّ', why: '«لعلّ» حرف ناسخ من أخوات إنّ.' },
    ],
  },
  {
    q: 'أدخلنا «أصبح» على «الطالبانِ مجتهدانِ». كيف تصير الجملة؟',
    options: [
      { text: 'أصبحَ الطالبَيْنِ مجتهدانِ', why: 'هذا عمل الحرف الناسخ. الفعل الناسخ يُبقي اسمه مرفوعًا.' },
      { text: 'أصبحَ الطالبانِ مجتهدَيْنِ', ok: true, why: 'اسم أصبح مرفوع بالألف، وخبرها منصوب بالياء لأنه مثنى.' },
      { text: 'أصبحَ الطالبَيْنِ مجتهدَيْنِ', why: 'الناسخ يغيّر ركنًا واحدًا فقط. اسم أصبح يبقى مرفوعًا.' },
    ],
  },
  {
    q: 'في «ليتَ الصديقَيْنِ وفيّانِ»، لماذا بقيت «وفيّانِ» بالألف؟',
    options: [
      { text: 'لأنها مبتدأ مرفوع', why: 'المبتدأ في الأصل هو «الصديقان»، وقد صار اسم ليت.' },
      { text: 'لأنها خبر ليت، وخبر الحرف الناسخ مرفوع', ok: true, why: 'ليت تنصب اسمها «الصديقَيْنِ» وتُبقي خبرها مرفوعًا، وعلامة رفع المثنى الألف.' },
      { text: 'لأن «ليت» لا تعمل في المثنى', why: 'ليت عملت في المثنى: نصبت «الصديقَيْنِ» بالياء.' },
    ],
  },
];
