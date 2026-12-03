import type { DrugInteraction, Medication, OverdoseWarning, WarningSeverity } from '../types/medication';

interface DrugAlias {
  standardKey: string;
  names: string[];
  /**
   * General adult maximum per day in mg from product labelling (SmPC / BNF),
   * oral solid forms only. Educational, not patient-specific: renal / hepatic
   * function, age, weight and indication can lower it. Every value and its
   * source are listed in docs/CLINICAL_RULES.md. Drugs whose maximum depends on
   * indication or monitoring (e.g. warfarin – INR) deliberately have none.
   */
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
  },
  metformin: {
    standardKey: 'metformin',
    names: ['metformin', 'glucophage', 'ميتفورمين', 'جلوكوفاج'],
    maxDailyMg: 3000,
  },
  lisinopril: {
    standardKey: 'lisinopril',
    names: ['lisinopril', 'zestril', 'prinivil', 'ليسينوبريل', 'زستريل'],
    maxDailyMg: 80,
  },
  potassium: {
    standardKey: 'potassium',
    names: ['potassium', 'k-dur', 'potassium chloride', 'بوتاسيوم', 'كلوريد البوتاسيوم'],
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
  // Expanded clinical database: common everyday & chronic medications
  nsaid_other: {
    standardKey: 'nsaid_other',
    names: [
      'diclofenac', 'voltaren', 'cataflam', 'olven', 'ديكلوفيناك', 'فولتارين', 'كاتافلام',
      'naproxen', 'نابروكسين', 'meloxicam', 'mobic', 'ميلوكسيكام', 'موبيك',
      'celecoxib', 'celebrex', 'سيليكوكسيب', 'سيليبريكس',
      'ketoprofen', 'كيتوبروفين', 'piroxicam', 'feldene', 'بيروكسيكام', 'فيلدين',
      'indomethacin', 'إندوميثاسين', 'اندوميثاسين', 'mefenamic', 'ponstan', 'بونستان',
    ],
  },
  ace_arb: {
    standardKey: 'ace_arb',
    names: [
      'enalapril', 'renitec', 'إنالابريل', 'انالابريل',
      'ramipril', 'tritace', 'راميبريل', 'تريتاس',
      'captopril', 'capoten', 'كابتوبريل', 'كابوتين',
      'perindopril', 'coversyl', 'بيريندوبريل', 'كوفرسيل',
      'valsartan', 'diovan', 'فالسارتان', 'ديوفان',
      'losartan', 'cozaar', 'لوسارتان', 'كوزار',
      'candesartan', 'atacand', 'كانديسارتان', 'أتاكاند', 'اتاكاند',
      'telmisartan', 'micardis', 'تيلميسارتان', 'ميكارديس',
      'irbesartan', 'aprovel', 'إربيسارتان', 'اربيسارتان', 'أبروفيل',
      'olmesartan', 'أولميسارتان',
    ],
  },
  doac: {
    standardKey: 'doac',
    names: [
      'apixaban', 'eliquis', 'أبيكسابان', 'ابيكسابان', 'إليكويس', 'اليكويس',
      'rivaroxaban', 'xarelto', 'ريفاروكسابان', 'زاريلتو',
      'dabigatran', 'pradaxa', 'دابيغاتران', 'دابيجاتران', 'براداكسا',
      'edoxaban', 'إيدوكسابان',
    ],
  },
  beta_blocker: {
    standardKey: 'beta_blocker',
    names: [
      'bisoprolol', 'concor', 'بيسوبرولول', 'كونكور',
      'metoprolol', 'betaloc', 'lopresor', 'ميتوبرولول', 'بيتالوك',
      'atenolol', 'tenormin', 'أتينولول', 'اتينولول', 'تينورمين',
      'propranolol', 'inderal', 'بروبرانولول', 'إنديرال', 'انديرال',
      'carvedilol', 'dilatrend', 'كارفيديلول', 'ديلاتيرند',
      'nebivolol', 'nebilet', 'نيبيفولول', 'نيبيليت',
    ],
  },
  verapamil_diltiazem: {
    standardKey: 'verapamil_diltiazem',
    names: ['verapamil', 'isoptin', 'فيراباميل', 'أيزوبتين', 'ايزوبتين', 'diltiazem', 'tildiem', 'ديلتيازيم'],
  },
  amlodipine: {
    standardKey: 'amlodipine',
    names: ['amlodipine', 'norvasc', 'أملوديبين', 'املوديبين', 'نورفاسك'],
    maxDailyMg: 10,
  },
  diuretic_loop_thiazide: {
    standardKey: 'diuretic_loop_thiazide',
    names: [
      'furosemide', 'lasix', 'فوروسيميد', 'لازيكس',
      'torsemide', 'تورسيميد',
      'hydrochlorothiazide', 'hctz', 'هيدروكلوروثيازيد',
      'indapamide', 'natrilix', 'إنداباميد', 'انداباميد', 'ناتريليكس',
      'chlorthalidone', 'كلورثاليدون',
    ],
  },
  levothyroxine: {
    standardKey: 'levothyroxine',
    names: ['levothyroxine', 'eltroxin', 'euthyrox', 'synthroid', 'ليفوثيروكسين', 'إلتروكسين', 'التروكسين', 'يوثايروكس'],
  },
  iron: {
    standardKey: 'iron',
    names: ['ferrous', 'ferroglobin', 'ferrograd', 'iron supplement', 'حديد', 'فيروجلوبين', 'كبريتات الحديد', 'فيروسول', 'فوليكرون'],
  },
  sulfonylurea: {
    standardKey: 'sulfonylurea',
    names: [
      'glimepiride', 'amaryl', 'غليميبيريد', 'جليميبيريد', 'أماريل', 'اماريل',
      'gliclazide', 'diamicron', 'غليكلازيد', 'جليكلازيد', 'دياميكرون',
      'glibenclamide', 'glyburide', 'daonil', 'غليبنكلاميد', 'دوانيل',
    ],
  },
  insulin: {
    standardKey: 'insulin',
    names: ['insulin', 'lantus', 'novorapid', 'humalog', 'tresiba', 'mixtard', 'أنسولين', 'انسولين', 'لانتوس', 'نوفورابيد', 'هيومالوج'],
  },
  levofloxacin: {
    standardKey: 'levofloxacin',
    names: ['levofloxacin', 'tavanic', 'ليفوفلوكساسين', 'تافانيك', 'moxifloxacin', 'avelox', 'موكسيفلوكساسين', 'أفيلوكس'],
    maxDailyMg: 750,
  },
  azithromycin: {
    standardKey: 'azithromycin',
    names: ['azithromycin', 'zithromax', 'أزيثرومايسين', 'ازيثرومايسين', 'زيثروماكس'],
    maxDailyMg: 500,
  },
  metronidazole: {
    standardKey: 'metronidazole',
    names: ['metronidazole', 'flagyl', 'ميترونيدازول', 'فلاجيل'],
    maxDailyMg: 2000,
  },
  doxycycline: {
    standardKey: 'doxycycline',
    names: ['doxycycline', 'vibramycin', 'دوكسيسيكلين', 'فيبراميسين', 'tetracycline', 'تتراسيكلين'],
    maxDailyMg: 200,
  },
  esomeprazole: {
    standardKey: 'esomeprazole',
    names: ['esomeprazole', 'nexium', 'إيزوميبرازول', 'ايزوميبرازول', 'نيكسيوم'],
    maxDailyMg: 80,
  },
  benzodiazepine: {
    standardKey: 'benzodiazepine',
    names: [
      'diazepam', 'valium', 'ديازيبام', 'فاليوم',
      'alprazolam', 'xanax', 'ألبرازولام', 'البرازولام', 'زاناكس',
      'lorazepam', 'ativan', 'لورازيبام', 'أتيفان',
      'clonazepam', 'rivotril', 'كلونازيبام', 'ريفوتريل',
      'bromazepam', 'lexotanil', 'برومازيبام', 'ليكسوتانيل',
    ],
  },
  gabapentinoid: {
    standardKey: 'gabapentinoid',
    names: ['pregabalin', 'lyrica', 'بريجابالين', 'ليريكا', 'gabapentin', 'neurontin', 'جابابنتين', 'غابابنتين', 'نيورونتين'],
  },
  opioid: {
    standardKey: 'opioid',
    names: ['codeine', 'كودايين', 'morphine', 'مورفين', 'oxycodone', 'أوكسيكودون', 'fentanyl', 'فنتانيل'],
  },
  carbamazepine: {
    standardKey: 'carbamazepine',
    names: ['carbamazepine', 'tegretol', 'كاربامازيبين', 'تجريتول', 'تيجريتول'],
    maxDailyMg: 1600,
  },
  phenytoin: {
    standardKey: 'phenytoin',
    names: ['phenytoin', 'epanutin', 'dilantin', 'فينيتوين', 'إيبانوتين', 'ايبانوتين'],
  },
  colchicine: {
    standardKey: 'colchicine',
    names: ['colchicine', 'كولشيسين'],
  },
  tadalafil: {
    standardKey: 'tadalafil',
    names: ['tadalafil', 'cialis', 'تادالافيل', 'سياليس', 'vardenafil', 'levitra', 'فاردينافيل'],
    maxDailyMg: 20,
  },
  snri: {
    standardKey: 'snri',
    names: ['venlafaxine', 'efexor', 'effexor', 'فينلافاكسين', 'إيفيكسور', 'ايفيكسور', 'duloxetine', 'cymbalta', 'دولوكسيتين', 'سيمبالتا'],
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
  // --- Expanded clinical interaction rules (60+ additional documented interactions) ---
  {
    keyA: 'nsaid_other',
    keyB: 'aspirin',
    severity: 'high',
    title: 'خطر قرحة ونزيف المعدة: مضادات الالتهاب والأسبرين',
    description: 'الجمع بين ديكلوفيناك/نابروكسين/ميلوكسيكام مع الأسبرين يضاعف خطر قرحة ونزيف الجهاز الهضمي.',
    mechanism: 'تثبيط مزدوج لحماية بطانة المعدة ووظيفة الصفائح الدموية.',
    recommendation: 'تجنب الجمع إلا بإشراف الطبيب مع استخدام واقٍ للمعدة عند الضرورة.',
  },
  {
    keyA: 'nsaid_other',
    keyB: 'ibuprofen',
    severity: 'high',
    title: 'ازدواجية خطيرة: مضادان للالتهاب (NSAIDs) معاً',
    description: 'تناول أكثر من مضاد التهاب غير ستيرويدي معاً (مثل فولتارين مع بروفين) يرفع خطر النزيف الهضمي والفشل الكلوي دون فائدة إضافية.',
    mechanism: 'تثبيط مضاعف لإنزيمات COX في المعدة والكلى.',
    recommendation: 'لا تجمع بين مسكنين من نفس العائلة؛ استخدم أحدهما فقط أو استشر الطبيب.',
  },
  {
    keyA: 'nsaid_other',
    keyB: 'warfarin',
    severity: 'high',
    title: 'خطر نزيف حاد: مضادات الالتهاب والوارفارين',
    description: 'ديكلوفيناك ونابروكسين ومضادات الالتهاب ترفع خطر النزيف الداخلي والهضمي بشدة مع الوارفارين.',
    mechanism: 'تأثير مضاف على سيولة الدم وتهيج بطانة المعدة.',
    recommendation: 'تجنب الجمع؛ يُفضل الباراسيتامول كمسكن بديل بعد مراجعة الطبيب.',
  },
  {
    keyA: 'nsaid_other',
    keyB: 'doac',
    severity: 'high',
    title: 'خطر نزيف حاد: مضادات الالتهاب ومميعات الدم الحديثة',
    description: 'الجمع بين مضادات الالتهاب (مثل فولتارين/كاتافلام) ومميعات الدم (إليكويس/زاريلتو/براداكسا) يزيد خطر النزيف الخطير.',
    mechanism: 'تثبيط الصفائح وتهيج المعدة بالتزامن مع منع التخثر.',
    recommendation: 'تجنب الجمع واستخدم الباراسيتامول كبديل آمن بعد استشارة الطبيب.',
  },
  {
    keyA: 'ibuprofen',
    keyB: 'doac',
    severity: 'high',
    title: 'خطر نزيف حاد: الإيبوبروفين ومميعات الدم الحديثة',
    description: 'تناول الإيبوبروفين مع أبيكسابان أو ريفاروكسابان أو دابيغاتران يرفع خطر النزيف الهضمي والداخلي.',
    mechanism: 'تثبيط وظيفة الصفائح بالتزامن مع تثبيط عوامل التخثر.',
    recommendation: 'تجنب الجمع؛ راجع الطبيب لاختيار مسكن بديل آمن.',
  },
  {
    keyA: 'aspirin',
    keyB: 'doac',
    severity: 'high',
    title: 'خطر نزيف مرتفع: الأسبرين ومميعات الدم الحديثة',
    description: 'الجمع بين الأسبرين ومميعات الدم (إليكويس/زاريلتو/براداكسا) يزيد خطر النزيف بشكل كبير.',
    mechanism: 'تثبيط مزدوج للصفائح الدموية وعوامل التخثر.',
    recommendation: 'لا يُستخدم هذا الجمع إلا بقرار صريح من طبيب القلب ولمدة محددة.',
  },
  {
    keyA: 'clopidogrel',
    keyB: 'warfarin',
    severity: 'high',
    title: 'خطر نزيف حاد: كلوبيدوجريل (بلافيكس) والوارفارين',
    description: 'الجمع بين مضاد الصفائح بلافيكس والوارفارين يضاعف خطر النزيف الخطير.',
    mechanism: 'تثبيط مزدوج لآليات تجلط الدم.',
    recommendation: 'يُستخدم فقط بإشراف طبيب القلب مع مراقبة دقيقة لـ INR وعلامات النزيف.',
  },
  {
    keyA: 'clopidogrel',
    keyB: 'doac',
    severity: 'high',
    title: 'خطر نزيف حاد: كلوبيدوجريل ومميعات الدم الحديثة',
    description: 'الجمع بين بلافيكس وأبيكسابان/ريفاروكسابان/دابيغاتران يرفع خطر النزيف بشدة.',
    mechanism: 'تثبيط مزدوج للصفائح وعوامل التخثر.',
    recommendation: 'يتطلب متابعة دقيقة من طبيب القلب وغالباً واقياً للمعدة.',
  },
  {
    keyA: 'clopidogrel',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: 'زيادة خطر النزيف الهضمي: كلوبيدوجريل والإيبوبروفين',
    description: 'الجمع يزيد احتمال حدوث نزيف وقرحة في المعدة والأمعاء.',
    mechanism: 'تثبيط الصفائح مع إضعاف حماية بطانة المعدة.',
    recommendation: 'يُفضل الباراسيتامول كمسكن بديل أو استشارة الطبيب لواقٍ للمعدة.',
  },
  {
    keyA: 'clopidogrel',
    keyB: 'nsaid_other',
    severity: 'moderate',
    title: 'زيادة خطر النزيف الهضمي: كلوبيدوجريل ومضادات الالتهاب',
    description: 'تناول فولتارين أو نابروكسين مع بلافيكس يرفع خطر نزيف الجهاز الهضمي.',
    mechanism: 'تأثير مضاف على الصفائح وبطانة المعدة.',
    recommendation: 'تجنب الاستخدام المطول واستشر الطبيب بشأن البدائل أو حماية المعدة.',
  },
  {
    keyA: 'esomeprazole',
    keyB: 'clopidogrel',
    severity: 'moderate',
    title: 'انخفاض فاعلية كلوبيدوجريل (بلافيكس) مع إيزوميبرازول (نيكسيوم)',
    description: 'إيزوميبرازول يقلل تنشيط كلوبيدوجريل في الكبد مما قد يضعف الحماية من الجلطات.',
    mechanism: 'تثبيط إنزيم CYP2C19 المسؤول عن تحويل كلوبيدوجريل لشكله الفعال.',
    recommendation: 'استشر الطبيب لاستبداله بـ بانتوبرازول (Pantoprazole) الأقل تداخلاً.',
  },
  {
    keyA: 'doac',
    keyB: 'clarithromycin',
    severity: 'high',
    title: 'خطر نزيف: كلاريثروميسين ومميعات الدم الحديثة',
    description: 'كلاريثروميسين يرفع تركيز أبيكسابان وريفاروكسابان ودابيغاتران في الدم مما يزيد خطر النزيف.',
    mechanism: 'تثبيط قوي لإنزيم CYP3A4 وناقل P-glycoprotein.',
    recommendation: 'استشر الطبيب لاختيار مضاد حيوي بديل أو مراقبة علامات النزيف بدقة.',
  },
  {
    keyA: 'doac',
    keyB: 'amiodarone',
    severity: 'moderate',
    title: 'ارتفاع تركيز مميع الدم الحديث مع الأميودارون',
    description: 'الأميودارون يرفع مستوى دابيغاتران وريفاروكسابان وأبيكسابان في الدم ويزيد خطر النزيف.',
    mechanism: 'تثبيط ناقل P-glycoprotein واستقلاب الكبد.',
    recommendation: 'انتبه لأي كدمات أو نزيف وراجع الطبيب لتقييم الجرعة ووظائف الكلى.',
  },
  {
    keyA: 'doac',
    keyB: 'rifampicin',
    severity: 'high',
    title: 'فقدان فعالية مميع الدم الحديث مع ريفامبيسين',
    description: 'ريفامبيسين يخفض تركيز مميعات الدم الحديثة بشدة مما يعرض المريض لخطر الجلطات.',
    mechanism: 'تحفيز قوي لإنزيمات CYP3A4 وناقل P-glycoprotein.',
    recommendation: 'يُتجنب الجمع عادةً؛ استشر الطبيب فوراً لخطة بديلة.',
  },
  {
    keyA: 'doac',
    keyB: 'carbamazepine',
    severity: 'high',
    title: 'ضعف فعالية مميع الدم الحديث مع كاربامازيبين (تجريتول)',
    description: 'كاربامازيبين يسرّع تكسير أبيكسابان وريفاروكسابان ودابيغاتران مما يرفع خطر الجلطات.',
    mechanism: 'تحفيز قوي لإنزيمات الكبد CYP3A4 وP-gp.',
    recommendation: 'تجنب الجمع أو راجع طبيب الأعصاب والقلب لتعديل العلاج.',
  },
  {
    keyA: 'doac',
    keyB: 'phenytoin',
    severity: 'high',
    title: 'ضعف فعالية مميع الدم الحديث مع فينيتوين',
    description: 'الفينيتوين يخفض مستوى مميعات الدم الحديثة بشكل ملحوظ ويقلل الحماية من الجلطات.',
    mechanism: 'تحفيز قوي لإنزيمات الكبد CYP3A4 وP-gp.',
    recommendation: 'استشر الطبيب لاختيار مميع دم أو مضاد صرع بديل.',
  },
  {
    keyA: 'ace_arb',
    keyB: 'potassium',
    severity: 'high',
    title: 'خطر ارتفاع البوتاسيوم: أدوية الضغط (ACE/ARB) والبوتاسيوم',
    description: 'مثبطات ACE وحاصرات ARB (مثل تريتاس/ديوفان/كوزار) تحبس البوتاسيوم؛ تناولها مع مكملات البوتاسيوم قد يسبب اضطراباً خطيراً في نبض القلب.',
    mechanism: 'انخفاض إفراز البوتاسيوم عبر الكلى.',
    recommendation: 'تجنب مكملات البوتاسيوم إلا بتحليل مخبري وبإشراف الطبيب.',
  },
  {
    keyA: 'ace_arb',
    keyB: 'spironolactone',
    severity: 'high',
    title: 'خطر ارتفاع البوتاسيوم: أدوية الضغط (ACE/ARB) والسبيرونولاكتون',
    description: 'الجمع بين أدوية الضغط (مثل فالسارتان/راميبريل/لوسارتان) وسبيرونولاكتون يرفع خطر فرط بوتاسيوم الدم.',
    mechanism: 'تأثير مضاف يقلل طرح البوتاسيوم من الكلى.',
    recommendation: 'يلزم فحص البوتاسيوم ووظائف الكلى دورياً بإشراف الطبيب.',
  },
  {
    keyA: 'ace_arb',
    keyB: 'trimethoprim',
    severity: 'high',
    title: 'خطر ارتفاع البوتاسيوم: أدوية الضغط (ACE/ARB) وباكتريم',
    description: 'تريميثوبريم (باكتريم) يعمل كمدرّ حافظ للبوتاسيوم؛ جمعه مع أدوية الضغط ACE/ARB قد يسبب ارتفاعاً خطيراً في البوتاسيوم.',
    mechanism: 'تثبيط طرح البوتاسيوم الكلوي بشكل مزدوج.',
    recommendation: 'استشر الطبيب لاختيار مضاد حيوي آخر أو متابعة مستوى البوتاسيوم.',
  },
  {
    keyA: 'lisinopril',
    keyB: 'trimethoprim',
    severity: 'high',
    title: 'خطر ارتفاع البوتاسيوم: ليسينوبريل وتريميثوبريم (باكتريم)',
    description: 'الجمع بين ليسينوبريل وباكتريم قد يرفع البوتاسيوم لمستويات خطيرة خاصة لدى كبار السن.',
    mechanism: 'تثبيط مزدوج لإطراح البوتاسيوم الكلوي.',
    recommendation: 'يُفضل مضاد حيوي بديل أو مراقبة البوتاسيوم ووظائف الكلى.',
  },
  {
    keyA: 'ace_arb',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: 'ضعف السيطرة على الضغط وإجهاد الكلى: أدوية الضغط والإيبوبروفين',
    description: 'الإيبوبروفين يقلل فعالية أدوية الضغط ACE/ARB وقد يسبب تدهوراً في وظائف الكلى خاصة مع الجفاف أو مدرات البول.',
    mechanism: 'تثبيط البروستاغلاندينات الموسعة للشرايين الكلوية.',
    recommendation: 'تجنب الاستخدام المتكرر لمضادات الالتهاب؛ يُفضل الباراسيتامول عند الحاجة.',
  },
  {
    keyA: 'ace_arb',
    keyB: 'nsaid_other',
    severity: 'moderate',
    title: 'إجهاد الكلى وارتفاع الضغط: أدوية الضغط (ACE/ARB) ومضادات الالتهاب',
    description: 'ديكلوفيناك ونابروكسين ومضادات الالتهاب تضعف مفعول أدوية الضغط وقد تؤذي الكلى.',
    mechanism: 'تضيق الشرايين الكلوية واحتباس الصوديوم والماء.',
    recommendation: 'استخدم أقل جرعة ولأقصر مدة أو استبدل المسكن بالباراسيتامول بعد استشارة الطبيب.',
  },
  {
    keyA: 'lisinopril',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: 'ضعف مفعول ليسينوبريل وإجهاد الكلى مع الإيبوبروفين',
    description: 'الإيبوبروفين يقلل من خفض الضغط بواسطة ليسينوبريل ويزيد العبء على الكلى.',
    mechanism: 'تثبيط البروستاغلاندينات الكلوية.',
    recommendation: 'يُفضل الباراسيتامول كمسكن بديل، وراقب ضغط الدم عند الحاجة لمضاد التهاب.',
  },
  {
    keyA: 'lisinopril',
    keyB: 'nsaid_other',
    severity: 'moderate',
    title: 'ضعف مفعول ليسينوبريل وإجهاد الكلى مع مضادات الالتهاب',
    description: 'فولتارين وكاتافلام ومضادات الالتهاب ترفع الضغط وتزيد خطر قصور الكلى مع ليسينوبريل.',
    mechanism: 'انخفاض التروية الكلوية واحتباس السوائل.',
    recommendation: 'تجنب الجمع المطول واستشر الطبيب لبديل آمن.',
  },
  {
    keyA: 'ace_arb',
    keyB: 'lithium',
    severity: 'high',
    title: 'تسمم الليثيوم مع أدوية الضغط (ACE/ARB)',
    description: 'أدوية الضغط من فئة ACE/ARB ترفع مستوى الليثيوم في الدم تدريجياً حتى حدود سامة.',
    mechanism: 'تقليل إطراح الليثيوم عبر الكلى.',
    recommendation: 'يلزم قياس مستوى الليثيوم بانتظام وتعديل الجرعة بإشراف الطبيب.',
  },
  {
    keyA: 'nsaid_other',
    keyB: 'lithium',
    severity: 'high',
    title: 'تسمم الليثيوم مع مضادات الالتهاب (فولتارين/نابروكسين)',
    description: 'مضادات الالتهاب ترفع تركيز الليثيوم في الدم وقد تسبب رجفاناً وتشوشاً وتسمماً.',
    mechanism: 'تثبيط طرح الليثيوم عبر الكلى.',
    recommendation: 'استخدم الباراسيتامول كمسكن بديل أو راقب مستوى الليثيوم عن قرب.',
  },
  {
    keyA: 'diuretic_loop_thiazide',
    keyB: 'lithium',
    severity: 'high',
    title: 'تسمم الليثيوم مع مدرات البول (لازيكس/ثيازيد)',
    description: 'مدرات البول تزيد إعادة امتصاص الليثيوم في الكلى مما قد يرفع مستواه لمستويات سامة.',
    mechanism: 'نقص الصوديوم يزيد امتصاص الليثيوم الكلوي.',
    recommendation: 'يلزم مراقبة مستوى الليثيوم وتعديل الجرعة عند بدء أو تغيير مدر البول.',
  },
  {
    keyA: 'diuretic_loop_thiazide',
    keyB: 'digoxin',
    severity: 'high',
    title: 'خطر تسمم الديجوكسين مع مدرات البول (لازيكس/ثيازيد)',
    description: 'مدرات البول قد تخفض البوتاسيوم والمغنيسيوم في الدم، مما يضاعف سمية الديجوكسين ويسبب اضطراباً خطيراً في نبضات القلب.',
    mechanism: 'نقص البوتاسيوم يزيد ارتباط الديجوكسين بعضلة القلب.',
    recommendation: 'راقب مستوى البوتاسيوم والديجوكسين بانتظام وأبلغ الطبيب عند حدوث غثيان أو بطء نبض.',
  },
  {
    keyA: 'diuretic_loop_thiazide',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: 'ضعف مفعول مدرّ البول وإجهاد الكلى مع الإيبوبروفين',
    description: 'الإيبوبروفين يقلل من فعالية لازيكس ومدرات البول وقد يسبب احتباس سوائل أو إجهاد الكلى.',
    mechanism: 'تثبيط البروستاغلاندينات الكلوية.',
    recommendation: 'تجنب الجمع المتكرر وراقب الوزن وتورم القدمين.',
  },
  {
    keyA: 'diuretic_loop_thiazide',
    keyB: 'nsaid_other',
    severity: 'moderate',
    title: 'ضعف مفعول مدرّ البول وإجهاد الكلى مع مضادات الالتهاب',
    description: 'فولتارين ومضادات الالتهاب تقلل مفعول مدرات البول وتزيد خطر أذية الكلى.',
    mechanism: 'تقليل التروية الكلوية واحتباس الصوديوم.',
    recommendation: 'استخدم الباراسيتامول بدلاً منها عند الحاجة لمسكن.',
  },
  {
    keyA: 'beta_blocker',
    keyB: 'verapamil_diltiazem',
    severity: 'high',
    title: 'خطر بطء القلب الشديد وإحصار القلب: حاصرات بيتا مع فيراباميل/ديلتيازيم',
    description: 'الجمع بين كونكور/ميتوبرولول مع فيراباميل (أيزوبتين) أو ديلتيازيم قد يسبب بطء نبض شديداً وهبوط ضغط أو إحصاراً قلبياً.',
    mechanism: 'تثبيط مزدوج للعقدة الجيبية والأذينية البطينية وضعف انقباض القلب.',
    recommendation: 'يُتجنب هذا الجمع عادةً إلا تحت إشراف مباشر لطبيب القلب مع مراقبة النبض وتخطيط القلب.',
  },
  {
    keyA: 'beta_blocker',
    keyB: 'amiodarone',
    severity: 'high',
    title: 'خطر بطء القلب الشديد: حاصرات بيتا والأميودارون',
    description: 'الجمع بين حاصرات بيتا (مثل كونكور/بروبرانولول) والأميودارون يزيد خطر بطء القلب واضطراب التوصيل الكهربائي.',
    mechanism: 'تأثير مضاف يبطئ العقدة الجيبية والنبض القلبي.',
    recommendation: 'راقب معدل النبض بانتظام وأبلغ الطبيب فور حدوث دوخة أو إغماء.',
  },
  {
    keyA: 'beta_blocker',
    keyB: 'digoxin',
    severity: 'moderate',
    title: 'خطر بطء النبض: حاصرات بيتا والديجوكسين',
    description: 'كلا الدواءين يبطئان ضربات القلب، مما قد يسبب بطء نبض مفرطاً أو دوخة.',
    mechanism: 'تثبيط مضاف للتوصيل الكهربائي في العقدة الأذينية البطينية.',
    recommendation: 'راقب معدل النبض بانتظام واستشر الطبيب إذا انخفض النبض عن 55 ضربة/دقيقة.',
  },
  {
    keyA: 'verapamil_diltiazem',
    keyB: 'digoxin',
    severity: 'high',
    title: 'تسمم الديجوكسين مع فيراباميل/ديلتيازيم',
    description: 'فيراباميل وديلتيازيم يرفعان مستوى الديجوكسين في الدم ويزيدان خطر بطء القلب الشديد.',
    mechanism: 'تثبيط إطراح الديجوكسين عبر P-gp وتثبيط مضاف للتوصيل القلبي.',
    recommendation: 'يلزم خفض جرعة الديجوكسين ومراقبة مستواه ونبض القلب.',
  },
  {
    keyA: 'verapamil_diltiazem',
    keyB: 'simvastatin',
    severity: 'high',
    title: 'خطر اعتلال العضلات: فيراباميل/ديلتيازيم وسيمفاستاتين',
    description: 'فيراباميل وديلتيازيم يرفعان تركيز سيمفاستاتين في الدم مما يزيد خطر آلام العضلات الشديدة وانحلال الربيدات.',
    mechanism: 'تثبيط إنزيم CYP3A4 المسؤول عن استقلاب سيمفاستاتين.',
    recommendation: 'لا تتجاوز جرعة سيمفاستاتين 10 ملغ يومياً أو استشر الطبيب لاختيار ستاتين بديل.',
  },
  {
    keyA: 'amlodipine',
    keyB: 'simvastatin',
    severity: 'moderate',
    title: 'ارتفاع مستوى سيمفاستاتين مع أملوديبين (نورفاسك)',
    description: 'أملوديبين يرفع تركيز سيمفاستاتين في الدم مما يزيد خطر آلام وضعف العضلات عند الجرعات العالية.',
    mechanism: 'تثبيط جزئي لإنزيم CYP3A4.',
    recommendation: 'يوصى بألا تتجاوز جرعة سيمفاستاتين 20 ملغ يومياً مع أملوديبين، أو التحويل إلى أتورفاستاتين/روسوفاستاتين.',
  },
  {
    keyA: 'beta_blocker',
    keyB: 'insulin',
    severity: 'moderate',
    title: 'إخفاء أعراض هبوط السكر: حاصرات بيتا والأنسولين',
    description: 'حاصرات بيتا (مثل كونكور/إنديرال) قد تخفي أعراض هبوط السكر التحذيرية كالخفقان والرجفان (بينما يبقى التعرق ظاهراً).',
    mechanism: 'حجب مستقبلات بيتا الأدرينالية يمنع الاستجابة التنبيهية لهبوط السكر.',
    recommendation: 'راقب سكر الدم بشكل أكثر انتظاماً وانتبه للتعرق المفاجئ أو الدوخة.',
  },
  {
    keyA: 'beta_blocker',
    keyB: 'sulfonylurea',
    severity: 'moderate',
    title: 'إخفاء أعراض هبوط السكر: حاصرات بيتا وأدوية السكر (أماريل/دياميكرون)',
    description: 'حاصرات بيتا قد تخفي خفقان القلب والرجفان المصاحبين لهبوط السكر الناتج عن السلفونيل يوريا.',
    mechanism: 'حجب الاستجابة الأدرينالية لهبوط السكر.',
    recommendation: 'قِس سكر الدم بانتظام ولا تهمل الوجبات.',
  },
  {
    keyA: 'sulfonylurea',
    keyB: 'fluconazole',
    severity: 'high',
    title: 'خطر هبوط سكر حاد: فلوكونازول وأدوية السكر (أماريل/دياميكرون)',
    description: 'الفلوكونازول يرفع مستوى السلفونيل يوريا في الدم بشدة مما قد يسبب هبوطاً خطيراً ومطولاً في سكر الدم.',
    mechanism: 'تثبيط إنزيم CYP2C9 المسؤول عن تكسير أدوية السلفونيل يوريا.',
    recommendation: 'راقب سكر الدم عن قرب واستشر الطبيب لتعديل الجرعة مؤقتاً.',
  },
  {
    keyA: 'sulfonylurea',
    keyB: 'ciprofloxacin',
    severity: 'moderate',
    title: 'اضطراب وهبوط سكر الدم: سيبروفلوكساسين وأدوية السكر',
    description: 'المضادات الحيوية من عائلة الفلوروكينولون قد تسبب هبوطاً أو ارتفاعاً مفاجئاً في سكر الدم لدى مرضى السكري.',
    mechanism: 'تأثير مباشر على إفراز الأنسولين من خلايا البنكرياس.',
    recommendation: 'راقب سكر الدم يومياً طوال فترة المضاد الحيوي وأبلغ الطبيب عند حدوث هبوط متكرر.',
  },
  {
    keyA: 'sulfonylurea',
    keyB: 'levofloxacin',
    severity: 'moderate',
    title: 'اضطراب وهبوط سكر الدم: ليفوفلوكساسين وأدوية السكر',
    description: 'ليفوفلوكساسين وموكسيفلوكساسين قد يسببان هبوطاً شديداً في سكر الدم مع أدوية السكري.',
    mechanism: 'تحفيز غير منتظم لإفراز الأنسولين.',
    recommendation: 'راقب سكر الدم بدقة طوال فترة استخدام المضاد الحيوي.',
  },
  {
    keyA: 'insulin',
    keyB: 'ciprofloxacin',
    severity: 'moderate',
    title: 'تذبذب سكر الدم: سيبروفلوكساسين والأنسولين',
    description: 'سيبروفلوكساسين قد يسبب هبوطاً أو ارتفاعاً غير متوقع في سكر الدم مع الأنسولين.',
    mechanism: 'اضطراب استقلاب الغلوكوز وإفراز الأنسولين.',
    recommendation: 'اكثر من قياس سكر الدم خلال فترة المضاد الحيوي.',
  },
  {
    keyA: 'insulin',
    keyB: 'levofloxacin',
    severity: 'moderate',
    title: 'تذبذب سكر الدم: ليفوفلوكساسين والأنسولين',
    description: 'الفلوروكينولونات قد تسبب تقلبات حادة في سكر الدم لدى مستخدمي الأنسولين.',
    mechanism: 'تأثير على استقلاب الغلوكوز.',
    recommendation: 'راقب سكر الدم عن قرب وعدّل الجرعة بإشراف الطبيب عند اللزوم.',
  },
  {
    keyA: 'corticosteroid',
    keyB: 'insulin',
    severity: 'moderate',
    title: 'ارتفاع سكر الدم: الكورتيزون والأنسولين',
    description: 'الكورتيزون يرفع سكر الدم بوضوح مما قد يتطلب زيادة مؤقتة في جرعة الأنسولين.',
    mechanism: 'زيادة مقاومة الأنسولين وإنتاج الغلوكوز في الكبد.',
    recommendation: 'راقب سكر الدم بانتظام وراجع الطبيب لتعديل جرعة الأنسولين خلال فترة الكورتيزون.',
  },
  {
    keyA: 'corticosteroid',
    keyB: 'sulfonylurea',
    severity: 'moderate',
    title: 'ارتفاع سكر الدم: الكورتيزون وأدوية السكر الفموية',
    description: 'الكورتيزون يعاكس تأثير أدوية السكري ويرفع مستوى السكر في الدم.',
    mechanism: 'زيادة مقاومة الأنسولين وإنتاج السكر الكبدي.',
    recommendation: 'راقب قياسات السكر وراجع الطبيب إذا استمر الارتفاع.',
  },
  {
    keyA: 'corticosteroid',
    keyB: 'metformin',
    severity: 'low',
    title: 'ارتفاع محتمل في سكر الدم: الكورتيزون والميتفورمين',
    description: 'الكورتيزون قد يرفع سكر الدم ويقلل كفاءة ضبط السكر بالميتفورمين وحده.',
    mechanism: 'تحفيز إنتاج الغلوكوز ومقاومة الأنسولين.',
    recommendation: 'راقب قراءات السكر خلال فترة استخدام الكورتيزون.',
  },
  {
    keyA: 'corticosteroid',
    keyB: 'nsaid_other',
    severity: 'moderate',
    title: 'زيادة خطر قرحة المعدة: الكورتيزون ومضادات الالتهاب',
    description: 'الجمع بين الكورتيزون ومضادات الالتهاب (فولتارين/نابروكسين) يرفع خطر قرحة ونزيف المعدة.',
    mechanism: 'إضعاف مزدوج لحماية بطانة المعدة.',
    recommendation: 'تجنب الجمع إن أمكن، أو استخدم واقياً للمعدة بإشراف الطبيب.',
  },
  {
    keyA: 'corticosteroid',
    keyB: 'aspirin',
    severity: 'moderate',
    title: 'زيادة خطر قرحة ونزيف المعدة: الكورتيزون والأسبرين',
    description: 'الجمع يزيد احتمال تهيج ونزيف الجهاز الهضمي.',
    mechanism: 'تأثير مضاف على الغشاء المخاطي للمعدة.',
    recommendation: 'استشر الطبيب حول الحاجة لواقٍ للمعدة أثناء الجمع.',
  },
  {
    keyA: 'levothyroxine',
    keyB: 'antacid_calcium',
    severity: 'moderate',
    title: 'ضعف امتصاص دواء الغدة (ليفوثيروكسين) مع الكالسيوم ومضادات الحموضة',
    description: 'الكالسيوم ومضادات الحموضة يرتبطان بليفوثيروكسين في الأمعاء ويمنعان امتصاصه بشكل صحيح.',
    mechanism: 'تكوين معقدات غير قابلة للامتصاص في الجهاز الهضمي.',
    recommendation: 'افصل بين ليفوثيروكسين والكالسيوم/مضادات الحموضة بـ 4 ساعات على الأقل.',
  },
  {
    keyA: 'levothyroxine',
    keyB: 'iron',
    severity: 'moderate',
    title: 'ضعف امتصاص دواء الغدة (ليفوثيروكسين) مع مكملات الحديد',
    description: 'الحديد يقلل امتصاص دواء الغدة الدرقية بشكل واضح مما يؤدي لعودة أعراض قصور الغدة.',
    mechanism: 'ارتباط الحديد بليفوثيروكسين داخل الأمعاء.',
    recommendation: 'افصل بينهما بـ 4 ساعات على الأقل (مثلاً الغدة صباحاً على الريق والحديد بعد الغداء).',
  },
  {
    keyA: 'levothyroxine',
    keyB: 'omeprazole',
    severity: 'low',
    title: 'انخفاض طفيف في امتصاص ليفوثيروكسين مع أوميبرازول',
    description: 'مثبطات الحموضة قد تقلل حموضة المعدة اللازمة لامتصاص ليفوثيروكسين بأفضل شكل.',
    mechanism: 'ارتفاع درجة حموضة المعدة يؤثر على ذوبان القرص.',
    recommendation: 'افصل بينهما بساعة إلى 4 ساعات وتابع تحليل TSH دورياً.',
  },
  {
    keyA: 'iron',
    keyB: 'ciprofloxacin',
    severity: 'moderate',
    title: 'فشل امتصاص المضاد الحيوي (سيبروفلوكساسين) مع الحديد',
    description: 'الحديد يرتبط بالمضاد الحيوي في المعدة ويمنع امتصاصه مما قد يؤدي لفشل علاج العدوى.',
    mechanism: 'تشكيل معقدات غير ممتصة (Chelation).',
    recommendation: 'افصل بين المضاد والحديد بساعتين قبل أو 4 ساعات بعد الجرعة.',
  },
  {
    keyA: 'iron',
    keyB: 'levofloxacin',
    severity: 'moderate',
    title: 'فشل امتصاص ليفوفلوكساسين مع مكملات الحديد',
    description: 'الحديد يقلل امتصاص ليفوفلوكساسين وموكسيفلوكساسين بدرجة كبيرة.',
    mechanism: 'تكوين معقدات غير قابلة للامتصاص في الأمعاء.',
    recommendation: 'افصل بينهما بساعتين على الأقل قبل أو بعد الجرعة.',
  },
  {
    keyA: 'iron',
    keyB: 'doxycycline',
    severity: 'moderate',
    title: 'ضعف امتصاص دوكسيسيكلين مع مكملات الحديد',
    description: 'الحديد يقلل امتصاص دوكسيسيكلين وتتراسيكلين ويضعف مفعول المضاد الحيوي.',
    mechanism: 'ارتباط مباشر بين الحديد والمضاد الحيوي في المعدة.',
    recommendation: 'افصل بينهما بـ 2 إلى 3 ساعات على الأقل.',
  },
  {
    keyA: 'iron',
    keyB: 'antacid_calcium',
    severity: 'low',
    title: 'انخفاض امتصاص الحديد مع الكالسيوم ومضادات الحموضة',
    description: 'الكالسيوم ومضادات الحموضة تقلل امتصاص الحديد من الأمعاء.',
    mechanism: 'تنافس على الامتصاص وتقليل حموضة المعدة.',
    recommendation: 'افصل بين الحديد والكالسيوم/مضادات الحموضة بساعتين على الأقل.',
  },
  {
    keyA: 'doxycycline',
    keyB: 'antacid_calcium',
    severity: 'moderate',
    title: 'فشل امتصاص دوكسيسيكلين مع الكالسيوم ومضادات الحموضة',
    description: 'الكالسيوم والمغنيسيوم والألمنيوم تمنع امتصاص دوكسيسيكلين وتتراسيكلين.',
    mechanism: 'تشكيل معقدات غير ممتصة (Chelation).',
    recommendation: 'افصل بينهما بـ 2 إلى 3 ساعات على الأقل.',
  },
  {
    keyA: 'levofloxacin',
    keyB: 'antacid_calcium',
    severity: 'moderate',
    title: 'فشل امتصاص ليفوفلوكساسين مع مضادات الحموضة/الكالسيوم',
    description: 'مضادات الحموضة والكالسيوم تقلل امتصاص ليفوفلوكساسين وتضعف مفعوله.',
    mechanism: 'تشكيل معقدات غير ممتصة في الأمعاء.',
    recommendation: 'افصل بينهما بساعتين على الأقل قبل أو بعد الجرعة.',
  },
  {
    keyA: 'metronidazole',
    keyB: 'warfarin',
    severity: 'high',
    title: 'ارتفاع خطير في سيولة الدم: ميترونيدازول (فلاجيل) والوارفارين',
    description: 'الميترونيدازول يرفع قيمة INR بشدة ويزيد خطر النزيف لدى مرضى الوارفارين.',
    mechanism: 'تثبيط إنزيم CYP2C9 المسؤول عن تكسير الوارفارين.',
    recommendation: 'راقب INR عن قرب وقد يلزم خفض جرعة الوارفارين طوال فترة فلاجيل.',
  },
  {
    keyA: 'metronidazole',
    keyB: 'lithium',
    severity: 'high',
    title: 'خطر تسمم الليثيوم مع ميترونيدازول (فلاجيل)',
    description: 'الميترونيدازول قد يقلل طرح الليثيوم عبر الكلى ويرفع مستواه لحدود سامة.',
    mechanism: 'احتباس الليثيوم وتقليل إطراحه الكلوي.',
    recommendation: 'راقب مستوى الليثيوم ووظائف الكلى عند استخدام فلاجيل.',
  },
  {
    keyA: 'amiodarone',
    keyB: 'ciprofloxacin',
    severity: 'high',
    title: 'خطر اضطراب نظم القلب (إطالة QT): أميودارون وسيبروفلوكساسين',
    description: 'الجمع بين الأميودارون وسيبروفلوكساسين يزيد خطر إطالة فترة QT واضطرابات نظم القلب الخطيرة.',
    mechanism: 'تأثير مضاف على قنوات البوتاسيوم الكهربائية في القلب.',
    recommendation: 'استشر الطبيب لاختيار مضاد حيوي بديل أكثر أماناً.',
  },
  {
    keyA: 'amiodarone',
    keyB: 'levofloxacin',
    severity: 'high',
    title: 'خطر اضطراب نظم القلب (إطالة QT): أميودارون وليفوفلوكساسين',
    description: 'الجمع يرفع خطر إطالة فترة QT واضطراب نظم القلب الخطير (Torsades de Pointes).',
    mechanism: 'إطالة مضافة لفترة إعادة الاستقطاب القلبي.',
    recommendation: 'يُفضل تجنب الجمع واختيار مضاد حيوي بديل بإشراف الطبيب.',
  },
  {
    keyA: 'amiodarone',
    keyB: 'clarithromycin',
    severity: 'high',
    title: 'خطر اضطراب نظم القلب: أميودارون وكلاريثروميسين',
    description: 'الجمع يزيد خطر إطالة QT ويرفع مستوى الأميودارون في الدم.',
    mechanism: 'تثبيط CYP3A4 وتأثير مضاف على كهرباء القلب.',
    recommendation: 'تجنب الجمع واستشر الطبيب لاختيار مضاد حيوي آخر.',
  },
  {
    keyA: 'amiodarone',
    keyB: 'azithromycin',
    severity: 'high',
    title: 'خطر إطالة فترة QT: أميودارون وأزيثرومايسين (زيثروماكس)',
    description: 'الجمع بين الأميودارون وأزيثرومايسين يزيد خطر اضطرابات نظم القلب.',
    mechanism: 'تأثير مضاف يطيل فترة QT.',
    recommendation: 'استشر الطبيب قبل الجمع لمراقبة تخطيط القلب أو اختيار بديل.',
  },
  {
    keyA: 'amiodarone',
    keyB: 'simvastatin',
    severity: 'high',
    title: 'خطر اعتلال العضلات: أميودارون وسيمفاستاتين',
    description: 'الأميودارون يرفع مستوى سيمفاستاتين بشدة ويزيد خطر ألم العضلات وانحلال الربيدات.',
    mechanism: 'تثبيط إنزيم CYP3A4.',
    recommendation: 'لا تتجاوز جرعة سيمفاستاتين 20 ملغ يومياً أو استشر الطبيب لاستبداله.',
  },
  {
    keyA: 'colchicine',
    keyB: 'clarithromycin',
    severity: 'high',
    title: 'ممنوع الجمع: تسمم كولشيسين قاتل مع كلاريثروميسين',
    description: 'كلاريثروميسين يضاعف مستوى الكولشيسين في الدم وقد يسبب تسمماً خطيراً في الدم والأمعاء والعضلات.',
    mechanism: 'تثبيط قوي لإنزيم CYP3A4 وناقل P-glycoprotein.',
    recommendation: 'يُمنع الجمع خاصة لدى مرضى الكلى أو الكبد؛ استشر الطبيب فوراً لبديل.',
  },
  {
    keyA: 'colchicine',
    keyB: 'amiodarone',
    severity: 'high',
    title: 'خطر تسمم الكولشيسين مع الأميودارون',
    description: 'الأميودارون يرفع تركيز الكولشيسين في الدم ويزيد خطر التسمم واعتلال العضلات.',
    mechanism: 'تثبيط ناقل P-glycoprotein.',
    recommendation: 'يلزم خفض جرعة الكولشيسين ومراقبة الأعراض الهضمية والعضلية بإشراف الطبيب.',
  },
  {
    keyA: 'colchicine',
    keyB: 'verapamil_diltiazem',
    severity: 'high',
    title: 'خطر تسمم الكولشيسين مع فيراباميل/ديلتيازيم',
    description: 'فيراباميل وديلتيازيم يرفعان مستوى الكولشيسين بدرجة قد تسبب تسمماً.',
    mechanism: 'تثبيط CYP3A4 وP-glycoprotein.',
    recommendation: 'يلزم خفض جرعة الكولشيسين أو اختيار بديل بإشراف الطبيب.',
  },
  {
    keyA: 'benzodiazepine',
    keyB: 'tramadol',
    severity: 'high',
    title: 'تحذير خطير: تثبيط التنفس والنعاس الشديد (مهدئات + ترامادول)',
    description: 'الجمع بين المهدئات (فاليوم/زاناكس/كلونازيبام) والترامادول يرفع خطر النعاس الشديد وتثبيط التنفس وفقدان الوعي.',
    mechanism: 'تثبيط مزدوج للجهاز العصبي المركزي ومركز التنفس.',
    recommendation: 'تجنب الجمع إلا بإشراف طبي صارم وبأقل جرعة ممكنة.',
  },
  {
    keyA: 'benzodiazepine',
    keyB: 'opioid',
    severity: 'high',
    title: 'تحذير خطير: تثبيط التنفس (مهدئات + مسكنات أفيونية)',
    description: 'الجمع بين البنزوديازيبينات والمسكنات الأفيونية (كودايين/مورفين/أوكسيكودون) قد يسبب توقفاً خطيراً في التنفس.',
    mechanism: 'تآزر مثبط للجهاز العصبي المركزي.',
    recommendation: 'يُتجنب الجمع قطعياً إلا تحت مراقبة طبية لصيقة.',
  },
  {
    keyA: 'gabapentinoid',
    keyB: 'opioid',
    severity: 'high',
    title: 'خطر تثبيط التنفس والنعاس المفرط: بريجابالين/جابابنتين والأفيونيات',
    description: 'الجمع بين ليريكا/نيورونتين والمسكنات الأفيونية يزيد خطر الدوار الشديد وتثبيط التنفس.',
    mechanism: 'تثبيط مضاف للجهاز العصبي المركزي.',
    recommendation: 'استشر الطبيب لضبط الجرعات وتجنب القيادة حتى معرفة التأثير.',
  },
  {
    keyA: 'gabapentinoid',
    keyB: 'tramadol',
    severity: 'moderate',
    title: 'زيادة الدوار وتثبيط التنفس: بريجابالين/جابابنتين والترامادول',
    description: 'الجمع يضاعف الدوخة والنعاس وقد يبطئ التنفس خاصة لدى كبار السن.',
    mechanism: 'تأثير مثبط مضاف على الجهاز العصبي المركزي.',
    recommendation: 'ابدأ بأقل جرعة وراقب علامات النعاس المفرط بإشراف الطبيب.',
  },
  {
    keyA: 'gabapentinoid',
    keyB: 'benzodiazepine',
    severity: 'moderate',
    title: 'نعاس ودوخة شديدة: بريجابالين/جابابنتين والمهدئات',
    description: 'الجمع بين ليريكا/جابابنتين والمهدئات يزيد خطر السقوط والنعاس الشديد وتباطؤ التنفس.',
    mechanism: 'تثبيط مزدوج للجهاز العصبي المركزي.',
    recommendation: 'استخدم بحذر وتجنب القيادة أو تشغيل الآلات واستشر الطبيب.',
  },
  {
    keyA: 'tadalafil',
    keyB: 'nitrates',
    severity: 'high',
    title: 'تحذير حرج: هبوط ضغط قاتل (تادالافيل/سياليس + النترات)',
    description: 'يُمنع تماماً الجمع بين تادالافيل (سياليس) ومركبات النترات؛ قد يسبب هبوطاً خطيراً وقاتلاً في ضغط الدم.',
    mechanism: 'توسع وعائي حاد عبر مسار cGMP وNitric Oxide.',
    recommendation: 'ممنوع الجمع قطعياً (ويجب ترك فاصل 48 ساعة على الأقل بعد تادالافيل قبل أي نترات).',
  },
  {
    keyA: 'snri',
    keyB: 'tramadol',
    severity: 'high',
    title: 'خطر متلازمة السيروتونين والتشنجات: SNRI والترامادول',
    description: 'الجمع بين فينلافاكسين/دولوكسيتين والترامادول يرفع خطر متلازمة السيروتونين والنوبات الاختلاجية.',
    mechanism: 'زيادة مفرطة في السيروتونين والنورأدرينالين وخفض عتبة التشنج.',
    recommendation: 'تجنب الجمع واستشر الطبيب لاختيار مسكن بديل.',
  },
  {
    keyA: 'snri',
    keyB: 'ibuprofen',
    severity: 'moderate',
    title: 'زيادة خطر نزيف المعدة: مضادات الاكتئاب SNRI والإيبوبروفين',
    description: 'الجمع بين فينلافاكسين/دولوكسيتين ومضادات الالتهاب يرفع خطر النزيف الهضمي.',
    mechanism: 'تأثير مضاف على الصفائح وبطانة المعدة.',
    recommendation: 'استخدم الباراسيتامول عند الحاجة أو ناقش واقياً للمعدة مع الطبيب.',
  },
  {
    keyA: 'snri',
    keyB: 'nsaid_other',
    severity: 'moderate',
    title: 'زيادة خطر نزيف المعدة: مضادات الاكتئاب SNRI ومضادات الالتهاب',
    description: 'الجمع بين دولوكسيتين/فينلافاكسين مع فولتارين أو نابروكسين يزيد خطر النزيف.',
    mechanism: 'إضعاف وظيفة الصفائح وحماية بطانة المعدة.',
    recommendation: 'تجنب الاستخدام المطول أو استشر الطبيب لواقٍ للمعدة.',
  },
  {
    keyA: 'snri',
    keyB: 'warfarin',
    severity: 'moderate',
    title: 'زيادة خطر النزيف: مضادات الاكتئاب SNRI والوارفارين',
    description: 'فينلافاكسين ودولوكسيتين قد يزيدان خطر النزيف أو يرفعان INR مع الوارفارين.',
    mechanism: 'تأثير على الصفائح واستقلاب الكبد.',
    recommendation: 'راقب INR وعلامات النزيف عند بدء أو تعديل الجرعة.',
  },
  {
    keyA: 'carbamazepine',
    keyB: 'warfarin',
    severity: 'high',
    title: 'انخفاض فعالية الوارفارين مع كاربامازيبين (تجريتول)',
    description: 'كاربامازيبين يسرّع تكسير الوارفارين في الكبد فينخفض INR ويزداد خطر الجلطات.',
    mechanism: 'تحفيز قوي لإنزيمات الكبد CYP2C9 وCYP3A4.',
    recommendation: 'يلزم مراقبة INR عن قرب وتعديل جرعة الوارفارين عند البدء أو الإيقاف.',
  },
  {
    keyA: 'carbamazepine',
    keyB: 'clarithromycin',
    severity: 'high',
    title: 'تسمم كاربامازيبين (تجريتول) مع كلاريثروميسين',
    description: 'كلاريثروميسين يرفع مستوى كاربامازيبين بشدة مما يسبب دوخة شديدة، ازدواج رؤية، وتسمماً عصبياً.',
    mechanism: 'تثبيط قوي لإنزيم CYP3A4 المسؤول عن تكسير كاربامازيبين.',
    recommendation: 'اختر مضاداً حيوياً بديلاً (مثل أزيثرومايسين) بإشراف الطبيب.',
  },
  {
    keyA: 'phenytoin',
    keyB: 'warfarin',
    severity: 'high',
    title: 'تذبذب خطير في سيولة الدم: فينيتوين والوارفارين',
    description: 'الجمع يسبب تغيرات غير متوقعة في INR وقد يرفع خطر النزيف أو التجلط وتسمم الفينيتوين.',
    mechanism: 'تداخل معقد على إنزيم CYP2C9 وارتباط البروتينات.',
    recommendation: 'يلزم مراقبة دقيقة لـ INR ومستوى الفينيتوين في الدم.',
  },
  {
    keyA: 'phenytoin',
    keyB: 'fluconazole',
    severity: 'high',
    title: 'تسمم الفينيتوين مع فلوكونازول',
    description: 'فلوكونازول يرفع تركيز الفينيتوين في الدم بدرجة قد تسبب ترنحاً ودوخة وتسمماً عصبياً.',
    mechanism: 'تثبيط إنزيم CYP2C9.',
    recommendation: 'راقب مستوى الفينيتوين وأعراض التسمم واستشر الطبيب.',
  },
  {
    keyA: 'spironolactone',
    keyB: 'potassium',
    severity: 'high',
    title: 'خطر ارتفاع البوتاسيوم الشديد: سبيرونولاكتون ومكملات البوتاسيوم',
    description: 'سبيرونولاكتون يحبس البوتاسيوم؛ تناوله مع مكملات البوتاسيوم قد يؤدي لاضطراب خطير في نبضات القلب.',
    mechanism: 'احتباس مزدوج للبوتاسيوم في الجسم.',
    recommendation: 'تجنب مكملات البوتاسيوم وبدائل الملح الغنية بالبوتاسيوم إلا بأمر الطبيب.',
  },
  {
    keyA: 'methotrexate',
    keyB: 'ibuprofen',
    severity: 'high',
    title: 'خطر تسمم الميثوتريكسات مع الإيبوبروفين',
    description: 'مضادات الالتهاب قد تقلل طرح الميثوتريكسات من الكلى فترتفع سميته على الدم والكبد.',
    mechanism: 'انخفاض الإطراح الكلوي للميثوتريكسات.',
    recommendation: 'استشر طبيب الروماتيزم قبل تناول أي مضاد التهاب مع الميثوتريكسات.',
  },
  {
    keyA: 'methotrexate',
    keyB: 'nsaid_other',
    severity: 'high',
    title: 'خطر تسمم الميثوتريكسات مع مضادات الالتهاب (فولتارين/نابروكسين)',
    description: 'مضادات الالتهاب قد ترفع مستوى الميثوتريكسات في الدم وتزيد خطر تسمم نقي العظم والكلى.',
    mechanism: 'تقليل الإطراح الكلوي للميثوتريكسات.',
    recommendation: 'لا تستخدم مضادات الالتهاب مع الميثوتريكسات إلا بموافقة الطبيب ومتابعة التحاليل.',
  },
];

export const KNOWN_DRUGS_COUNT = Object.keys(KNOWN_DRUGS).length;
export const INTERACTION_RULES_COUNT = INTERACTION_RULES.length;

/**
 * Identify all recognized drug keys from user input string (supports combination products).
 */
export function identifyDrugKeys(text: string): string[] {
  if (!text) return [];
  const normalized = text.trim().toLowerCase();
  const keys: string[] = [];

  for (const [key, alias] of Object.entries(KNOWN_DRUGS)) {
    for (const name of alias.names) {
      if (normalized.includes(name.toLowerCase())) {
        keys.push(key);
        break;
      }
    }
  }
  return keys;
}

/**
 * Identify a recognized drug key from user input string (name, active ingredient, notes)
 */
export function identifyDrugKey(text: string): string | null {
  return identifyDrugKeys(text)[0] ?? null;
}

/**
 * Checks for known drug-drug interactions among user's active medications.
 */
export function checkInteractions(medications: Medication[]): DrugInteraction[] {
  const foundInteractions: DrugInteraction[] = [];
  const seenIds = new Set<string>();
  const identifiedList = medications.map(med => ({
    med,
    keys: identifyDrugKeys(`${med.name} ${med.genericName || ''}`),
  }));

  for (let i = 0; i < identifiedList.length; i++) {
    for (let j = i + 1; j < identifiedList.length; j++) {
      const itemA = identifiedList[i];
      const itemB = identifiedList[j];

      if (itemA.keys.length === 0 || itemB.keys.length === 0) continue;

      for (const keyA of itemA.keys) {
        for (const keyB of itemB.keys) {
          if (keyA === keyB) continue;
          const rule = INTERACTION_RULES.find(
            r =>
              (r.keyA === keyA && r.keyB === keyB) ||
              (r.keyA === keyB && r.keyB === keyA)
          );

          if (rule) {
            const id = `${itemA.med.id}-${itemB.med.id}-${rule.keyA}-${rule.keyB}`;
            if (seenIds.has(id)) continue;
            seenIds.add(id);
            foundInteractions.push({
              id,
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
    }
  }

  const severityRank: Record<WarningSeverity, number> = { high: 3, moderate: 2, low: 1 };
  foundInteractions.sort((a, b) => severityRank[b.severity] - severityRank[a.severity]);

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

/**
 * Returns the daily safe limit in the medication's own unit when known
 * (user-defined maxDailyDose or built-in mg limit for solid forms in mg/g/mcg),
 * or null if no standard limit applies (e.g. IU, ml, drops, as_needed).
 */
export function getMedicationDailyDoseLimit(med: Medication): number | null {
  if (med.frequency === 'as_needed') return null;
  if (med.maxDailyDose && med.maxDailyDose > 0) return med.maxDailyDose;
  const identifiedKey = identifyDrugKey(`${med.name} ${med.genericName || ''}`);
  const knownDrug = identifiedKey ? KNOWN_DRUGS[identifiedKey] : null;
  const mgFactor = MG_FACTOR[normalizeUnit(med.strengthUnit)];
  const solidInMg = SOLID_FORMS.includes(med.form) && mgFactor !== undefined;
  if (knownDrug?.maxDailyMg && solidInMg) {
    return knownDrug.maxDailyMg / mgFactor;
  }
  return null;
}

export function checkOverdose(medications: Medication[]): OverdoseWarning[] {
  const warnings: OverdoseWarning[] = [];
  // mg per day of each known active ingredient, summed over all products
  const perIngredient = new Map<string, { mg: number; meds: Medication[]; flagged: boolean }>();

  for (const med of medications) {
    // "As needed": no fixed schedule, so no scheduled daily total to check
    if (med.frequency === 'as_needed') continue;
    // Incomplete data: never calculate with a missing strength or schedule
    const strength = Number(med.strengthAmount);
    const times = med.times?.length || 0;
    if (!(strength > 0) || times === 0) continue;

    const countPerDose = med.doseCount > 0 ? med.doseCount : 1;
    const totalDailyScheduled = times * strength * countPerDose;
    const identifiedKey = identifyDrugKey(`${med.name} ${med.genericName || ''}`);
    const knownDrug = identifiedKey ? KNOWN_DRUGS[identifiedKey] : null;

    // The user's own limit is in the medication's own unit.
    // The built-in limits are in mg and only apply to tablets / capsules given in
    // mg / g / mcg; no conversion is attempted for ml, IU, puffs or drops
    // (the concentration is unknown).
    const mgFactor = MG_FACTOR[normalizeUnit(med.strengthUnit)];
    const solidInMg = SOLID_FORMS.includes(med.form) && mgFactor !== undefined;
    let maxLimit = med.maxDailyDose && med.maxDailyDose > 0 ? med.maxDailyDose : undefined;
    if (!maxLimit && knownDrug?.maxDailyMg && solidInMg) {
      maxLimit = knownDrug.maxDailyMg / mgFactor;
    }

    let flagged = false;
    if (maxLimit && totalDailyScheduled > maxLimit) {
      flagged = true;
      const excess = totalDailyScheduled - maxLimit;
      warnings.push({
        id: `overdose-${med.id}`,
        medicationId: med.id,
        medicationName: med.name,
        totalScheduledDose: totalDailyScheduled,
        maxRecommendedDose: maxLimit,
        unit: med.strengthUnit || 'ملغ',
        severity: totalDailyScheduled > maxLimit * 1.5 ? 'high' : 'moderate',
        kind: 'overdose',
        message: `الجرعة اليومية المجدولة (${totalDailyScheduled} ${med.strengthUnit}) تتجاوز الحد القياسي الآمن الموصى به (${maxLimit} ${med.strengthUnit}) بمقدار ${excess} ${med.strengthUnit}. قد يعرضك ذلك لخطر التسمم الدوائي أو إجهاد الكبد والكلى.`,
      });
    } else if (countPerDose > 4) {
      // General plausibility check: more than 4 units per intake is unusual
      warnings.push({
        id: `high-units-${med.id}`,
        medicationId: med.id,
        medicationName: med.name,
        totalScheduledDose: countPerDose,
        maxRecommendedDose: 4,
        unit: 'جرعة/قرص في المرة الواحدة',
        severity: 'moderate',
        kind: 'units',
        message: `عدد الأقراص المحددة في كل مرة (${countPerDose}) مرتفع بشكل غير معتاد. يرجى التأكد من تعليمات الوصفة الطبية.`,
      });
    }

    if (identifiedKey && knownDrug?.maxDailyMg && solidInMg) {
      const entry = perIngredient.get(identifiedKey) || { mg: 0, meds: [], flagged: false };
      entry.mg += totalDailyScheduled * mgFactor;
      entry.meds.push(med);
      entry.flagged = entry.flagged || flagged;
      perIngredient.set(identifiedKey, entry);
    }
  }

  // Same active ingredient in several products (e.g. Panadol + another paracetamol):
  // the combined daily amount counts, even if each product alone is within the limit.
  for (const [key, entry] of perIngredient) {
    const max = KNOWN_DRUGS[key].maxDailyMg!;
    if (entry.meds.length < 2 || entry.flagged || entry.mg <= max) continue;
    const names = entry.meds.map(m => m.name).join('، ');
    warnings.push({
      id: `combined-${key}`,
      medicationId: entry.meds[0].id,
      medicationName: names,
      totalScheduledDose: entry.mg,
      maxRecommendedDose: max,
      unit: 'ملغ',
      severity: entry.mg > max * 1.5 ? 'high' : 'moderate',
      kind: 'combined',
      message: `هذه الأدوية تحتوي على نفس المادة الفعالة، ومجموعها اليومي (${entry.mg} ملغ) يتجاوز الحد القياسي (${max} ملغ): ${names}.`,
    });
  }

  return warnings;
}

/**
 * The same active ingredient listed in more than one medication (a frequent
 * cause of accidental double dosing). Informational: it may be intended.
 */
export function checkDuplicates(medications: Medication[]): OverdoseWarning[] {
  const groups = new Map<string, Medication[]>();
  for (const med of medications) {
    const key = identifyDrugKey(`${med.name} ${med.genericName || ''}`) || `name:${med.name.trim().toLowerCase()}`;
    groups.set(key, [...(groups.get(key) || []), med]);
  }
  const out: OverdoseWarning[] = [];
  for (const [key, meds] of groups) {
    if (meds.length < 2) continue;
    const names = meds.map(m => m.name).join('، ');
    out.push({
      id: `duplicate-${key}`,
      medicationId: meds[0].id,
      medicationName: names,
      totalScheduledDose: meds.length,
      maxRecommendedDose: 1,
      unit: '',
      severity: 'low',
      kind: 'duplicate',
      message: `نفس المادة الفعالة مسجّلة في أكثر من دواء: ${names}. تأكد أن هذا مقصود وليس تكراراً.`,
    });
  }
  return out;
}

/**
 * Hypothetical Drug Pair Interaction Sandbox for testing arbitrary drugs
 */
export function testPairInteraction(drugNameA: string, drugNameB: string): DrugInteraction | null {
  const keysA = identifyDrugKeys(drugNameA);
  const keysB = identifyDrugKeys(drugNameB);

  if (keysA.length === 0 || keysB.length === 0) return null;

  const severityRank: Record<WarningSeverity, number> = { high: 3, moderate: 2, low: 1 };
  let best: DrugInteraction | null = null;

  for (const keyA of keysA) {
    for (const keyB of keysB) {
      if (keyA === keyB) continue;
      const rule = INTERACTION_RULES.find(
        r =>
          (r.keyA === keyA && r.keyB === keyB) ||
          (r.keyA === keyB && r.keyB === keyA)
      );
      if (rule && (!best || severityRank[rule.severity] > severityRank[best.severity])) {
        best = {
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
    }
  }

  return best;
}
