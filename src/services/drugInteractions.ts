import type { DrugInteraction, Medication, OverdoseWarning, WarningSeverity } from '../types/medication';

interface DrugAlias {
  standardKey: string;
  names: string[];
  maxDailyMg?: number;
}

export const KNOWN_DRUGS: Record<string, DrugAlias> = {
  paracetamol: {
    standardKey: 'paracetamol',
    names: ['paracetamol', 'acetaminophen', 'panadol', 'tylenol', 'باراسيتامول', 'بنادول', 'فيفادول', 'ادول', 'سيتامول'],
    maxDailyMg: 4000,
  },
  ibuprofen: {
    standardKey: 'ibuprofen',
    names: ['ibuprofen', 'brufen', 'advil', 'motrin', 'إيبوبروفين', 'ايبوبروفين', 'بروفين', 'أدفيل'],
    maxDailyMg: 2400,
  },
  aspirin: {
    standardKey: 'aspirin',
    names: ['aspirin', 'acetylsalicylic acid', 'اسبرين', 'أسبرين', 'جوسبرين', 'اسبوسيد'],
    maxDailyMg: 4000,
  },
  warfarin: {
    standardKey: 'warfarin',
    names: ['warfarin', 'coumadin', 'وارفارين', 'كومادين'],
    maxDailyMg: 10,
  },
  metformin: {
    standardKey: 'metformin',
    names: ['metformin', 'glucophage', 'ميتفورمين', 'جلوكوفاج'],
    maxDailyMg: 2550,
  },
  lisinopril: {
    standardKey: 'lisinopril',
    names: ['lisinopril', 'zestril', 'prinivil', 'ليسينوبريل', 'زستريل'],
    maxDailyMg: 80,
  },
  potassium: {
    standardKey: 'potassium',
    names: ['potassium', 'k-dur', 'potassium chloride', 'بوتاسيوم', 'كلوريد البوتاسيوم'],
    maxDailyMg: 4000,
  },
  ciprofloxacin: {
    standardKey: 'ciprofloxacin',
    names: ['ciprofloxacin', 'cipro', 'سيبروفلوكساسين', 'سيبرو', 'سيبروباي'],
    maxDailyMg: 1500,
  },
  antacid_calcium: {
    standardKey: 'antacid_calcium',
    names: ['antacid', 'calcium carbonate', 'rennie', 'gaviscon', 'مضاد حموضة', 'كالسيوم', 'ريني', 'جافيسكون', 'حليب المغنيسيا'],
  },
  omeprazole: {
    standardKey: 'omeprazole',
    names: ['omeprazole', 'losec', 'prilosec', 'أوميبرازول', 'اوميبرازول', 'لوزيك'],
    maxDailyMg: 40,
  },
  clopidogrel: {
    standardKey: 'clopidogrel',
    names: ['clopidogrel', 'plavix', 'كلوبيدوجريل', 'بلافيكس'],
    maxDailyMg: 75,
  },
  sildenafil: {
    standardKey: 'sildenafil',
    names: ['sildenafil', 'viagra', 'revatio', 'سيلدينافيل', 'فياجرا', 'فياغرا'],
    maxDailyMg: 100,
  },
  nitrates: {
    standardKey: 'nitrates',
    names: ['nitroglycerin', 'isosorbide', 'nitrate', 'نيتروجليسرين', 'نترات'],
  },
  tramadol: {
    standardKey: 'tramadol',
    names: ['tramadol', 'tramal', 'ترامادول', 'ترامال'],
    maxDailyMg: 400,
  },
  ssri: {
    standardKey: 'ssri',
    names: ['escitalopram', 'cipralex', 'sertraline', 'zoloft', 'fluoxetine', 'prozac', 'سبرالكس', 'سيرترالين', 'زولفت', 'بروزاك'],
  },
  atorvastatin: {
    standardKey: 'atorvastatin',
    names: ['atorvastatin', 'lipitor', 'أتورفاستاتين', 'ليبيتور'],
    maxDailyMg: 80,
  },
  clarithromycin: {
    standardKey: 'clarithromycin',
    names: ['clarithromycin', 'klacid', 'كلاريثروميسين', 'كلاسيد'],
    maxDailyMg: 1000,
  },
  amoxicillin: {
    standardKey: 'amoxicillin',
    names: ['amoxicillin', 'augmentin', 'أموكسيسيلين', 'اوجمنتين', 'أوجمنتين'],
    maxDailyMg: 3000,
  },
  cetirizine: {
    standardKey: 'cetirizine',
    names: ['cetirizine', 'zyrtec', 'سيتريزين', 'زيرتك'],
    maxDailyMg: 10,
  },
  // Added: common, well-documented interactions (incl. pulmonology)
  theophylline: {
    standardKey: 'theophylline',
    names: ['theophylline', 'euphylline', 'aminophylline', 'ثيوفيلين', 'أمينوفيلين', 'امينوفيلين'],
  },
  amiodarone: {
    standardKey: 'amiodarone',
    names: ['amiodarone', 'cordarone', 'أميودارون', 'اميودارون', 'كوردارون'],
  },
  digoxin: {
    standardKey: 'digoxin',
    names: ['digoxin', 'lanoxin', 'ديجوكسين', 'لانوكسين'],
  },
  simvastatin: {
    standardKey: 'simvastatin',
    names: ['simvastatin', 'zocor', 'سيمفاستاتين', 'زوكور'],
  },
  spironolactone: {
    standardKey: 'spironolactone',
    names: ['spironolactone', 'aldactone', 'سبيرونولاكتون', 'ألداكتون', 'الداكتون'],
  },
  methotrexate: {
    standardKey: 'methotrexate',
    names: ['methotrexate', 'ميثوتريكسات', 'ميتوتريكسات'],
  },
  trimethoprim: {
    standardKey: 'trimethoprim',
    names: ['trimethoprim', 'cotrimoxazole', 'co-trimoxazole', 'sulfamethoxazole', 'bactrim', 'تريميثوبريم', 'كوتريموكسازول', 'باكتريم'],
  },
  fluconazole: {
    standardKey: 'fluconazole',
    names: ['fluconazole', 'diflucan', 'فلوكونازول', 'ديفلوكان'],
  },
  lithium: {
    standardKey: 'lithium',
    names: ['lithium', 'ليثيوم'],
  },
  allopurinol: {
    standardKey: 'allopurinol',
    names: ['allopurinol', 'zyloric', 'ألوبيورينول', 'الوبيورينول', 'زيلوريك'],
  },
  azathioprine: {
    standardKey: 'azathioprine',
    names: ['azathioprine', 'imuran', 'أزاثيوبرين', 'ازاثيوبرين', 'إيموران'],
  },
  corticosteroid: {
    standardKey: 'corticosteroid',
    names: ['prednisolone', 'prednisone', 'methylprednisolone', 'dexamethasone', 'بريدنيزولون', 'بريدنيزون', 'ديكساميثازون'],
  },
  rifampicin: {
    standardKey: 'rifampicin',
    names: ['rifampicin', 'rifampin', 'rifadin', 'ريفامبيسين', 'ريفادين'],
  },
};

// Known critical drug-drug interactions
const INTERACTION_RULES: Array<{
  keyA: string;
  keyB: string;
  severity: WarningSeverity;
  title: string;
  description: string;
  mechanism: string;
  recommendation: string;
}> = [
  {
    keyA: 'ibuprofen',
    keyB: 'aspirin',
    severity: 'high',
    title: 'تداخل بين الإيبوبروفين والأسبرين',
    description: 'تناول الإيبوبروفين مع الأسبرين يزيد بشكل كبير من خطر الإصابة بقرحة المعدة والنزيف المعوي، كما يُضعف الأثر الوقائي للأسبرين على القلب.',
    mechanism: 'كلاهما من مضادات الالتهاب غير الستيرويدية (NSAIDs) التي تثبط إنزيمات حماية بطانة المعدة وتؤثر على الصفائح الدموية.',
    recommendation: 'يجب استشارة الطبيب لتعديل الدواء أو الفصل بينهما (تناول الأسبرين قبل الإيبوبروفين بـ 30 دقيقة على الأقل أو استبدال أحدهما بالباراسيتامول).',
  },
  {
    keyA: 'ibuprofen',
    keyB: 'warfarin',
    severity: 'high',
    title: 'خطر نزيف حاد: مسيلات الدم ومضادات الالتهاب',
    description: 'تناول الإيبوبروفين أو مضادات الالتهاب مع الوارفارين يضاعف احتمالية حدوث نزيف دموي داخلي حاد أو نزيف في الجهاز الهضمي.',
    mechanism: 'تثبيط وظيفة الصفائح الدموية بالتزامن مع تثبيط عوامل التخثر الكبدية.',
    recommendation: 'يمنع الجمع بينهما إلا بإشراف طبي صارم. يُفضل استخدام الباراسيتامول كمسكن آمن بعد مراجعة الطبيب.',
  },
  {
    keyA: 'aspirin',
    keyB: 'warfarin',
    severity: 'high',
    title: 'تداخل عالي الخطورة: الأسبرين والوارفارين',
    description: 'الجمع بين الأسبرين والوارفارين يرفع مؤشر خطر النزيف بصورة حرجة.',
    mechanism: 'تثبيط مزدوج لآلية تجلط الدم (الصفائح + شلال التخثر).',
    recommendation: 'يتطلب مراقبة دقيقة لمستوى السيولة (INR) ووصفة طبية محددة بدقة.',
  },
  {
    keyA: 'nitrates',
    keyB: 'sildenafil',
    severity: 'high',
    title: 'تحذير حرج: هبوط حاد وشديد في ضغط الدم',
    description: 'يُحظر تماماً الجمع بين مركبات النترات (حبوب الذبحة تحت اللسان) ومثبطات PDE5 (مثل الفياجرا)، حيث قد يؤدي إلى هبوط قاتل في ضغط الدم.',
    mechanism: 'توسع وعائي مضاعف عبر أكسيد النيتريك وcGMP يؤدي إلى انهيار الدورة الدموية.',
    recommendation: 'تجنب الجمع قطعياً واستشر طبيب القلب فوراً في حال وصف أي منهما.',
  },
  {
    keyA: 'lisinopril',
    keyB: 'potassium',
    severity: 'high',
    title: 'خطر ارتفاع البوتاسيوم في الدم (Hyperkalemia)',
    description: 'أدوية الضغط من فئة مثبطات ACE (مثل ليسينوبريل) تقلل من إفراز البوتاسيوم في البول. تناوله مع مكملات البوتاسيوم قد يسبب اضطراباً خطيراً في نبضات القلب.',
    mechanism: 'انخفاض إنتاج الألدوستيرون يؤدي لاحتباس البوتاسيوم في الجسم.',
    recommendation: 'يجب عدم تناول مكملات البوتاسيوم إلا بفحص دوري لمستوى البوتاسيوم في الدم وبأمر الطبيب.',
  },
  {
    keyA: 'omeprazole',
    keyB: 'clopidogrel',
    severity: 'moderate',
    title: 'انخفاض فاعلية مسيل الدم (بلافيكس)',
    description: 'قد يقلل دواء المعدة أوميبرازول من تحول كلوبيدوجريل إلى شكله الفعال في الكبد، مما يقلل حماية المريض من الجلطات.',
    mechanism: 'تنافس وتثبيط إنزيم الكبد CYP2C19 المسئول عن تنشيط كلوبيدوجريل.',
    recommendation: 'استشر الطبيب لاختيار بديل لحماية المعدة مثل البانتوبرازول (Pantoprazole) الأقل تداخلاً.',
  },
  {
    keyA: 'ciprofloxacin',
    keyB: 'antacid_calcium',
    severity: 'moderate',
    title: 'فشل امتصاص المضاد الحيوي مع مضادات الحموضة/الكالسيوم',
    description: 'ترتبط المعادن (الكالسيوم والمغنيسيوم والألمنيوم) في مضادات الحموضة بالمضاد الحيوي سيبروفلوكساسين وتمنع امتصاصه في الأمعاء تماماً.',
    mechanism: 'تشكيل معقدات غير قابلة للامتصاص (Chelation).',
    recommendation: 'افصل بين تناول المضاد ومضاد الحموضة أو منتجات الحليب بساعتين قبل أو 4 ساعات بعد الجرعة.',
  },
  {
    keyA: 'ssri',
    keyB: 'tramadol',
    severity: 'high',
    title: 'خطر متلازمة السيروتونين (Serotonin Syndrome)',
    description: 'الجمع بين مسكن الترامادول ومضادات الاكتئاب (SSRIs) يرفع تركيز السيروتونين لمستويات سامة قد تسبب رجفان، ارتفاع حرارة، وهذيان.',
    mechanism: 'تثبيط مزدوج لاسترداد السيروتونين في الجهاز العصبي المركزي.',
    recommendation: 'يجب تجنب هذا المزيج وإبلاغ الطبيب عن كافة الأدوية المهدئة والمسكنة المستخدمة.',
  },
  {
    keyA: 'atorvastatin',
    keyB: 'clarithromycin',
    severity: 'high',
    title: 'خطر تسمم دواء الكولسترول واعتلال العضلات',
    description: 'المضاد الحيوي كلاريثروميسين يرفع مستوى عقار أتورفاستاتين في الدم بشكل حاد، مما قد يسبب ألماً شديداً في العضلات وفشلاً كلوياً (انحلال الربيدات).',
    mechanism: 'تثبيط إنزيم الكبد CYP3A4 المسئول عن تكسير دواء الكولسترول.',
    recommendation: 'غالباً ما يوصي الطبيب بإيقاف دواء الكولسترول مؤقتاً طوال فترة كورس المضاد الحيوي.',
  },
  {
    keyA: 'paracetamol',
    keyB: 'warfarin',
    severity: 'low',
    title: 'مراقبة الجرعات العالية المستمرة من الباراسيتامول مع مسيل الدم',
    description: 'الجرعات اليومية المرتفعة من الباراسيتامول (أكثر من 2000 ملغ يومياً لعدة أيام متتالية) قد تزيد قليلاً من سيولة الدم لدى مرضى الوارفارين.',
    mechanism: 'تأثير استقلابي خفيف على إنتاج عوامل التخثر المعتمدة على فيتامين K.',
    recommendation: 'الباراسيتامول هو المسكن المفضل، ولكن يرجى عدم تجاوز الجرعات الموصى بها وإعلام الطبيب عند الاستخدام المطول.',
  },  {
    keyA: 'ciprofloxacin',
    keyB: 'theophylline',
    severity: 'high',
    title: "خطر تسمم الثيوفيلين مع سيبروفلوكساسين",
    description: "سيبروفلوكساسين يرفع مستوى الثيوفيلين في الدم بشكل ملحوظ، مما قد يسبب غثياناً وخفقاناً واضطراب نظم القلب ونوبات اختلاج.",
    mechanism: "تثبيط إنزيم الكبد CYP1A2 المسؤول عن استقلاب الثيوفيلين.",
    recommendation: "يُفضّل اختيار مضاد حيوي آخر، أو خفض جرعة الثيوفيلين ومراقبة مستواه في الدم بإشراف الطبيب.",
  },
  {
    keyA: 'clarithromycin',
    keyB: 'theophylline',
    severity: 'moderate',
    title: "ارتفاع مستوى الثيوفيلين مع كلاريثروميسين",
    description: "كلاريثروميسين قد يرفع مستوى الثيوفيلين ويزيد أعراضه الجانبية.",
    mechanism: "تثبيط إنزيمات الكبد المسؤولة عن تكسير الثيوفيلين.",
    recommendation: "راقب أعراض التسمم (غثيان، خفقان، رجفان) واطلب قياس مستوى الثيوفيلين عند الحاجة.",
  },
  {
    keyA: 'amiodarone',
    keyB: 'warfarin',
    severity: 'high',
    title: "ارتفاع شديد في سيولة الدم: أميودارون والوارفارين",
    description: "الأميودارون يزيد تأثير الوارفارين ويرفع قيمة INR وخطر النزيف، وقد يستمر التأثير أسابيع.",
    mechanism: "تثبيط إنزيم CYP2C9 المسؤول عن تكسير الوارفارين.",
    recommendation: "عادةً يلزم خفض جرعة الوارفارين ومراقبة INR بشكل متقارب بإشراف الطبيب.",
  },
  {
    keyA: 'amiodarone',
    keyB: 'digoxin',
    severity: 'high',
    title: "تسمم الديجوكسين مع الأميودارون",
    description: "الأميودارون قد يضاعف تقريباً مستوى الديجوكسين في الدم، مع خطر بطء القلب واضطراب النظم.",
    mechanism: "تثبيط ناقل P-glycoprotein وانخفاض إطراح الديجوكسين.",
    recommendation: "غالباً تُخفَّض جرعة الديجوكسين مع مراقبة مستواه ونبض القلب.",
  },
  {
    keyA: 'clarithromycin',
    keyB: 'simvastatin',
    severity: 'high',
    title: "ممنوع الجمع: كلاريثروميسين وسيمفاستاتين",
    description: "يرتفع مستوى السيمفاستاتين بشدة مع خطر انحلال العضلات (الربيدات) والفشل الكلوي.",
    mechanism: "تثبيط قوي لإنزيم CYP3A4.",
    recommendation: "يُوقَف السيمفاستاتين مؤقتاً طوال فترة المضاد الحيوي أو يُختار مضاد حيوي آخر.",
  },
  {
    keyA: 'lisinopril',
    keyB: 'spironolactone',
    severity: 'high',
    title: "خطر ارتفاع البوتاسيوم: مثبطات ACE والسبيرونولاكتون",
    description: "الجمع بينهما قد يرفع البوتاسيوم لمستويات خطيرة، خاصة مع ضعف الكلى أو التقدم في العمر.",
    mechanism: "كلاهما يقلل إطراح البوتاسيوم عبر الكلى.",
    recommendation: "يلزم فحص البوتاسيوم ووظائف الكلى بانتظام.",
  },
  {
    keyA: 'methotrexate',
    keyB: 'trimethoprim',
    severity: 'high',
    title: "خطر تثبيط نقي العظم: ميثوتريكسات وتريميثوبريم",
    description: "الجمع قد يسبب نقصاً خطيراً في كريات الدم (قلة الكريات الشاملة).",
    mechanism: "تأثير مضاد للفولات مضاعف مع انخفاض إطراح الميثوتريكسات.",
    recommendation: "يُتجنّب الجمع عادةً؛ استشر الطبيب لاختيار مضاد حيوي آخر.",
  },
  {
    keyA: 'fluconazole',
    keyB: 'warfarin',
    severity: 'high',
    title: "ارتفاع سيولة الدم: فلوكونازول والوارفارين",
    description: "الفلوكونازول يرفع قيمة INR وخطر النزيف بشكل ملحوظ.",
    mechanism: "تثبيط إنزيم CYP2C9.",
    recommendation: "راقب INR عن قرب، وقد يلزم خفض جرعة الوارفارين.",
  },
  {
    keyA: 'lithium',
    keyB: 'ibuprofen',
    severity: 'high',
    title: "تسمم الليثيوم مع مضادات الالتهاب",
    description: "الإيبوبروفين ومضادات الالتهاب ترفع مستوى الليثيوم في الدم وقد تسبب تسمماً (رجفان، تشوش، إسهال).",
    mechanism: "انخفاض إطراح الليثيوم عبر الكلى.",
    recommendation: "يُفضّل الباراسيتامول كمسكن؛ وإن لزم الجمع يُراقب مستوى الليثيوم.",
  },
  {
    keyA: 'lithium',
    keyB: 'lisinopril',
    severity: 'high',
    title: "تسمم الليثيوم مع مثبطات ACE",
    description: "مثبطات ACE قد ترفع مستوى الليثيوم تدريجياً حتى حدود سامة.",
    mechanism: "انخفاض إطراح الليثيوم عبر الكلى.",
    recommendation: "يلزم قياس مستوى الليثيوم بعد البدء أو تغيير الجرعة.",
  },
  {
    keyA: 'allopurinol',
    keyB: 'azathioprine',
    severity: 'high',
    title: "تسمم الأزاثيوبرين مع الألوبيورينول",
    description: "الألوبيورينول يرفع مستوى الأزاثيوبرين بشدة مع خطر تثبيط نقي العظم.",
    mechanism: "تثبيط إنزيم xanthine oxidase المسؤول عن تكسير الأزاثيوبرين.",
    recommendation: "إن لزم الجمع تُخفَّض جرعة الأزاثيوبرين كثيراً (عادة إلى الربع) مع مراقبة تعداد الدم.",
  },
  {
    keyA: 'ssri',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: "زيادة خطر نزيف المعدة: مضادات الاكتئاب SSRI ومضادات الالتهاب",
    description: "الجمع يزيد خطر نزيف الجهاز الهضمي.",
    mechanism: "نقص السيروتونين في الصفائح مع تأثير مضادات الالتهاب على بطانة المعدة.",
    recommendation: "استخدم أقل جرعة ولأقصر مدة، وقد يُنصح بواقٍ للمعدة.",
  },
  {
    keyA: 'ssri',
    keyB: 'aspirin',
    severity: 'moderate',
    title: "زيادة خطر النزيف: مضادات الاكتئاب SSRI والأسبرين",
    description: "الجمع يزيد خطر النزيف، خاصة في الجهاز الهضمي.",
    mechanism: "تأثير مضاف على وظيفة الصفائح الدموية.",
    recommendation: "انتبه لعلامات النزيف وناقش الحاجة لواقٍ للمعدة مع الطبيب.",
  },
  {
    keyA: 'ssri',
    keyB: 'warfarin',
    severity: 'moderate',
    title: "زيادة خطر النزيف: مضادات الاكتئاب SSRI والوارفارين",
    description: "بعض مضادات الاكتئاب تزيد خطر النزيف مع الوارفارين.",
    mechanism: "تأثير على الصفائح وأحياناً على استقلاب الوارفارين.",
    recommendation: "راقب INR عند البدء أو تغيير الجرعة.",
  },
  {
    keyA: 'corticosteroid',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: "زيادة خطر قرحة المعدة: الكورتيزون ومضادات الالتهاب",
    description: "الجمع يرفع خطر القرحة والنزيف الهضمي.",
    mechanism: "تأثير مضاف على حماية بطانة المعدة.",
    recommendation: "تجنّب الجمع إن أمكن، أو استخدم واقياً للمعدة بإشراف الطبيب.",
  },
  {
    keyA: 'rifampicin',
    keyB: 'warfarin',
    severity: 'high',
    title: "ضعف تأثير الوارفارين مع ريفامبيسين",
    description: "الريفامبيسين يخفض تأثير الوارفارين بشدة فينخفض INR ويزيد خطر الجلطات.",
    mechanism: "تحفيز إنزيمات الكبد (CYP2C9 وCYP3A4) المسؤولة عن تكسير الوارفارين.",
    recommendation: "يلزم مراقبة INR عن قرب وتعديل الجرعة عند البدء وبعد الإيقاف.",
  },
];

/**
 * Identify a recognized drug key from user input string (name, active ingredient, notes)
 */
export function identifyDrugKey(text: string): string | null {
  if (!text) return null;
  const normalized = text.trim().toLowerCase();
  
  for (const [key, alias] of Object.entries(KNOWN_DRUGS)) {
    for (const name of alias.names) {
      if (normalized.includes(name.toLowerCase())) {
        return key;
      }
    }
  }
  return null;
}

/**
 * Checks for known drug-drug interactions among user's active medications.
 */
export function checkInteractions(medications: Medication[]): DrugInteraction[] {
  const foundInteractions: DrugInteraction[] = [];
  const identifiedList = medications.map(med => ({
    med,
    key: identifyDrugKey(`${med.name} ${med.genericName || ''}`),
  }));

  for (let i = 0; i < identifiedList.length; i++) {
    for (let j = i + 1; j < identifiedList.length; j++) {
      const itemA = identifiedList[i];
      const itemB = identifiedList[j];

      if (!itemA.key || !itemB.key) continue;

      const rule = INTERACTION_RULES.find(
        r =>
          (r.keyA === itemA.key && r.keyB === itemB.key) ||
          (r.keyA === itemB.key && r.keyB === itemA.key)
      );

      if (rule) {
        foundInteractions.push({
          id: `${itemA.med.id}-${itemB.med.id}-${rule.keyA}-${rule.keyB}`,
          drugA: itemA.med.name,
          drugB: itemB.med.name,
          severity: rule.severity,
          title: rule.title,
          description: rule.description,
          mechanism: rule.mechanism,
          recommendation: rule.recommendation,
        });
      }
    }
  }

  return foundInteractions;
}

/**
 * Checks for potential overdose or unusually high scheduled daily dosage.
 */
const SOLID_FORMS: Medication['form'][] = ['tablet', 'capsule'];

/** How many mg one unit is. */
const MG_FACTOR: Record<string, number> = { mg: 1, g: 1000, mcg: 0.001 };

function normalizeUnit(unit: string | undefined): string {
  const u = (unit || '').trim().toLowerCase();
  if (['ملغ', 'mg', 'ملغم', 'مغ'].includes(u)) return 'mg';
  if (['غرام', 'g', 'غ', 'gram'].includes(u)) return 'g';
  if (['ميكروغرام', 'mcg', 'µg', 'ug'].includes(u)) return 'mcg';
  return u;
}

export function checkOverdose(medications: Medication[]): OverdoseWarning[] {
  const warnings: OverdoseWarning[] = [];

  for (const med of medications) {
    const identifiedKey = identifyDrugKey(`${med.name} ${med.genericName || ''}`);
    const knownDrug = identifiedKey ? KNOWN_DRUGS[identifiedKey] : null;

    // Calculate total scheduled daily amount
    const timesPerDay = med.times?.length || 1;
    const doseAmount = med.strengthAmount || 0;
    const countPerDose = med.doseCount || 1;
    const totalDailyScheduled = timesPerDay * doseAmount * countPerDose;

    // The user's own limit is in the medication's own unit.
    // The built-in limits are in mg and only apply to solid forms given in mg / g / mcg
    // (no conversion is possible for ml, IU, puffs or drops without the concentration).
    let maxLimit = med.maxDailyDose;
    if (!maxLimit && knownDrug?.maxDailyMg && SOLID_FORMS.includes(med.form)) {
      const toUnit = MG_FACTOR[normalizeUnit(med.strengthUnit)];
      if (toUnit) maxLimit = knownDrug.maxDailyMg / toUnit;
    }

    if (maxLimit && totalDailyScheduled > maxLimit) {
      const excess = totalDailyScheduled - maxLimit;
      warnings.push({
        id: `overdose-${med.id}`,
        medicationId: med.id,
        medicationName: med.name,
        totalScheduledDose: totalDailyScheduled,
        maxRecommendedDose: maxLimit,
        unit: med.strengthUnit || 'ملغ',
        severity: totalDailyScheduled > maxLimit * 1.5 ? 'high' : 'moderate',
        message: `الجرعة اليومية المجدولة (${totalDailyScheduled} ${med.strengthUnit}) تتجاوز الحد القياسي الآمن الموصى به (${maxLimit} ${med.strengthUnit}) بمقدار ${excess} ${med.strengthUnit}. قد يعرضك ذلك لخطر التسمم الدوائي أو إجهاد الكبد والكلى.`,
      });
    } else if (med.doseCount > 4) {
      // General safety heuristic: more than 4 units per single dose is unusually high
      warnings.push({
        id: `high-units-${med.id}`,
        medicationId: med.id,
        medicationName: med.name,
        totalScheduledDose: med.doseCount,
        maxRecommendedDose: 4,
        unit: 'جرعة/قرص في المرة الواحدة',
        severity: 'moderate',
        message: `عدد الأقراص المحددة في كل مرة (${med.doseCount}) مرتفع بشكل غير معتاد. يرجى التأكد من تعليمات الوصفة الطبية.`,
      });
    }
  }

  return warnings;
}

/**
 * Hypothetical Drug Pair Interaction Sandbox for testing arbitrary drugs
 */
export function testPairInteraction(drugNameA: string, drugNameB: string): DrugInteraction | null {
  const keyA = identifyDrugKey(drugNameA);
  const keyB = identifyDrugKey(drugNameB);

  if (!keyA || !keyB) return null;

  const rule = INTERACTION_RULES.find(
    r =>
      (r.keyA === keyA && r.keyB === keyB) ||
      (r.keyA === keyB && r.keyB === keyA)
  );

  if (!rule) return null;

  return {
    id: `sandbox-${keyA}-${keyB}`,
    drugA: drugNameA,
    drugB: drugNameB,
    severity: rule.severity,
    title: rule.title,
    description: rule.description,
    mechanism: rule.mechanism,
    recommendation: rule.recommendation,
  };
}
