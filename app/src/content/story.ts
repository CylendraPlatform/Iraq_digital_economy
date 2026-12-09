/**
 * Narrative content: navigation, hero, problem/opportunity, principles,
 * proposed ecosystem components and the conceptual operating model.
 *
 * Wording rules (keep when editing):
 *   - The project is a proposal under study. Never say licensed, approved or endorsed.
 *   - Controls are "proposed requirements" to be studied, never guarantees.
 *   - No market figures, returns or economic promises without a cited, approved source.
 */

export type IconName =
  | 'scale' | 'shield' | 'eye' | 'lock' | 'steps' | 'target'
  | 'landmark' | 'chart' | 'alert' | 'key' | 'report' | 'blocks'
  | 'user' | 'building' | 'handshake' | 'globe' | 'banknote' | 'users' | 'server' | 'file';

export interface NavLink {
  readonly id: string;
  readonly label: string;
}

export const PRIMARY_NAV: readonly NavLink[] = [
  { id: 'vision', label: 'الرؤية' },
  { id: 'why-now', label: 'لماذا الآن؟' },
  { id: 'ecosystem', label: 'المنظومة المقترحة' },
  { id: 'governance', label: 'الحوكمة والامتثال' },
  { id: 'roadmap', label: 'مراحل التنفيذ' },
  { id: 'partnership', label: 'نموذج الشراكة' },
  { id: 'contact', label: 'تواصل' },
];

export const SECONDARY_NAV: readonly NavLink[] = [
  { id: 'operating-model', label: 'النموذج التشغيلي' },
  { id: 'value', label: 'القيمة لأصحاب المصلحة' },
  { id: 'team', label: 'الفريق والقدرات' },
  { id: 'media-video', label: 'الفيديو التعريفي' },
  { id: 'media-podcast', label: 'البودكاست' },
  { id: 'media-presentation', label: 'العرض التقديمي' },
  { id: 'media-document', label: 'وثيقة المشروع' },
  { id: 'faq', label: 'الأسئلة الشائعة' },
];

export const HERO = {
  title: 'نحو منظومة عراقية منظمة للعملات المشفرة وتقنيات البلوك تشين',
  lead:
    'تصوّر متدرّج يجمع بين دراسة الإطار التنظيمي، وبناء منصة تداول مركزية خاضعة للموافقات اللازمة، ثم تطوير تطبيقات بلوك تشين تخدم أولويات العراق.',
  note: 'مشروع مقترح للنقاش والتطوير — يخضع للتقييم والموافقات التنظيمية قبل أي تشغيل.',
  primaryCta: 'تعرّف على مراحل المشروع',
  secondaryCta: 'ناقش فرصة الشراكة',
} as const;

export const PROBLEM = {
  overline: 'لماذا الآن؟',
  title: 'أسئلة يجب الإجابة عنها قبل أي خطوة تنفيذية',
  intro:
    'لا ينطلق المشروع من افتراضات عن حجم السوق أو أرقام غير موثقة، بل من أسئلة عملية تحتاج إلى دراسة مشتركة مع أصحاب الاختصاص.',
  questions: [
    { icon: 'eye', text: 'كيف يمكن دراسة النشاط المرتبط بالعملات المشفرة بطريقة أكثر شفافية؟' },
    { icon: 'scale', text: 'ما المتطلبات القانونية والتنظيمية التي ينبغي فهمها قبل بناء منصة محلية؟' },
    { icon: 'shield', text: 'كيف يمكن تصميم حماية المستخدمين والأموال والبيانات منذ البداية؟' },
    { icon: 'blocks', text: 'أين يمكن لتقنيات البلوك تشين أن تقدم قيمة عملية بعد دراسة الجدوى والحوكمة؟' },
  ] as readonly { readonly icon: IconName; readonly text: string }[],
  transition:
    'الفرصة ليست في إطلاق منتج سريع، بل في تصميم نموذج مسؤول يمكن للجهات المعنية تقييمه خطوةً خطوة.',
} as const;

export interface Principle {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
}

export const VISION = {
  overline: 'الرؤية والمبادئ',
  title: 'من فكرة واحدة إلى منظومة قابلة للدراسة والتنفيذ المرحلي',
  intro:
    'يقوم التصوّر على مبادئ واضحة تحكم كل مرحلة، بحيث لا تنتقل المنظومة إلى خطوة جديدة قبل استيفاء متطلبات الخطوة التي تسبقها.',
  principles: [
    { icon: 'scale', title: 'الامتثال أولاً', text: 'لا تشغيل قبل استكمال المتطلبات والموافقات اللازمة.' },
    { icon: 'shield', title: 'حماية المستخدم', text: 'تصميم ضوابط لحماية الأموال والبيانات ومعالجة الشكاوى.' },
    { icon: 'eye', title: 'الشفافية والرقابة', text: 'سجلات وتقارير ومراجعة وفق ما تقرره الجهات المختصة.' },
    { icon: 'lock', title: 'الأمن منذ التصميم', text: 'إدارة مخاطر تقنية وتشغيلية واختبارات مستقلة.' },
    { icon: 'steps', title: 'التنفيذ المرحلي', text: 'إثبات الجدوى والتعلم قبل أي توسع.' },
    { icon: 'target', title: 'قيمة وطنية قابلة للقياس', text: 'تقييم كل استخدام وفق أثره وتكلفته ومخاطره.' },
  ] as readonly Principle[],
} as const;

export interface EcosystemModule {
  readonly id: string;
  readonly icon: IconName;
  readonly title: string;
  readonly short: string;
  readonly points: readonly string[];
  readonly caveat: string;
}

export const ECOSYSTEM = {
  overline: 'المنظومة المقترحة',
  title: 'ست وحدات مترابطة في تصوّر واحد',
  intro:
    'تمثل الوحدات التالية تصوراً للدراسة والتصميم، وليست أنظمة قائمة أو مُشغّلة. يُحدَّد نطاق كل وحدة وتوقيتها وفق نتائج الدراسة والموافقات.',
  modules: [
    {
      id: 'regulatory',
      icon: 'landmark',
      title: 'الدراسة التنظيمية والترخيص',
      short: 'فهم الإطار قبل البناء',
      points: [
        'تحليل القوانين والتعليمات والجهات ذات العلاقة.',
        'إعداد تصور لمتطلبات الترخيص والحوكمة والتقارير.',
        'حصر المسائل التي تحتاج رأياً قانونياً أو قراراً رسمياً.',
      ],
      caveat: 'نقطة البدء لكل ما يليها؛ لا يُفترض مسبقاً أي نتيجة لهذه الدراسة.',
    },
    {
      id: 'cex',
      icon: 'chart',
      title: 'منصة تداول مركزية عراقية مقترحة (CEX)',
      short: 'سوق منظم رهناً بالموافقة',
      points: [
        'تصور لسوق منظم لتداول العملات المشفرة، رهناً بالموافقة والترخيص.',
        'دراسة أزواج التداول الممكنة وآليات الربط المالي.',
        'فصل واضح بين أنظمة التداول وأموال العملاء.',
      ],
      caveat: 'لا تُبنى ولا تُشغَّل إلا إذا سمحت الأطر النظامية وصدرت الموافقات اللازمة.',
    },
    {
      id: 'compliance',
      icon: 'alert',
      title: 'الامتثال وإدارة المخاطر',
      short: 'KYC/AML ومراقبة الأنشطة',
      points: [
        'إجراءات KYC/AML المقترحة وفق المتطلبات التي ستعتمدها الجهات المختصة.',
        'مراقبة الأنشطة والتنبيهات، مع مراجعة بشرية وتصعيد الحالات.',
        'حفظ السجلات ومكافحة الاحتيال وإدارة الشكاوى.',
      ],
      caveat: 'متطلبات تصميم مقترحة تخضع للدراسة والاعتماد، وليست ضمانات قائمة.',
    },
    {
      id: 'custody',
      icon: 'key',
      title: 'الحفظ والأمن',
      short: 'ضوابط المفاتيح والصلاحيات',
      points: [
        'دراسة خيارات حفظ الأصول الرقمية، وضوابط المفاتيح والصلاحيات.',
        'فصل المهام وإدارة الوصول والمراجعة المستقلة.',
        'عدم تقديم أي حل حفظ محدد على أنه معتمد قبل اختياره ومراجعته.',
      ],
      caveat: 'لم يُختر مزود حفظ أو حل تقني بعد.',
    },
    {
      id: 'oversight',
      icon: 'report',
      title: 'الرقابة والتقارير',
      short: 'تقارير وفق القانون',
      points: [
        'تصور للوحات وتقارير رقابية وصلاحيات وصول محددة.',
        'أي مشاركة بيانات تكون وفق القانون ومبدأ الحد الأدنى اللازم.',
        'لا توجد حالياً أي مشاركة بيانات أو وصول رقابي قائم؛ يُصمَّم ذلك وفق ما تطلبه الجهات المختصة.',
      ],
      caveat: 'نموذج التقارير يُبنى على متطلبات الجهة الرقابية، لا على افتراضات مسبقة.',
    },
    {
      id: 'blockchain',
      icon: 'blocks',
      title: 'تقنيات البلوك تشين',
      short: 'حالات استخدام بعد إثبات الجدوى',
      points: [
        'دراسة حالات استخدام مرخصة ومحددة، مثل التوثيق أو تتبع السجلات، إذا ثبتت جدواها.',
        'أي شبكة وطنية مرخصة/مصرح بها ستكون مرحلة لاحقة تحتاج قراراً مستقلاً.',
        'لا يتضمن التصور عملة وطنية رقمية أو توكناً استثمارياً كجزء معتمد من المشروع.',
      ],
      caveat: 'مسار لاحق محتمل، وليس جزءاً من المرحلة الأولى.',
    },
  ] as readonly EcosystemModule[],
} as const;

export interface FlowStep {
  readonly icon: IconName;
  readonly title: string;
  readonly text: string;
}

export const OPERATING_MODEL = {
  overline: 'النموذج التشغيلي والتقني',
  title: 'رسم مفاهيمي عالي المستوى لمسار العمل المقترح',
  intro:
    'يوضح المسار التالي العلاقة المنطقية بين المكونات كما يتصورها المشروع. هو رسم للنقاش، ولا يمثل أنظمة مبنية أو منشورة.',
  steps: [
    { icon: 'user', title: 'المستخدم', text: 'يتعرّف على المخاطر والشروط قبل أي تعامل.' },
    { icon: 'shield', title: 'التحقق والامتثال', text: 'إجراءات تحقق مقترحة وفق المتطلبات المعتمدة.' },
    { icon: 'chart', title: 'منصة التداول', text: 'تصور لسوق منظم رهناً بالترخيص.' },
    { icon: 'server', title: 'المخاطر والسجلات', text: 'مراقبة وتنبيهات وحفظ سجلات قابلة للتدقيق.' },
    { icon: 'banknote', title: 'الحفظ والشركاء الماليون', text: 'خيارات تُدرس ولم يُختر أي منها بعد.' },
    { icon: 'report', title: 'التقارير والرقابة', text: 'وفق ما يسمح به القانون وتطلبه الجهة المختصة.' },
  ] as readonly FlowStep[],
  note:
    'الشركاء والتكاملات والبنية التحتية النهائية لم تُحسم بعد، والنموذج بأكمله يخضع للدراسة التقنية والقانونية.',
} as const;
