/**
 * العربية: modules — وحدات التوفر والمتاجر والمخزون (src/components/{restocks,stores,stock}).
 * `label` عبارة مكان تحمل حرف الجر («في دبي»، «في Apple دبي مول»، «هنا»). الأرقام تصل خامًا فتُنسَّق هنا؛ المدد والأوقات
 * والتواريخ تصل منسّقة. فترات الفحص 15 ثانية (كل متجر) و5 ثوانٍ (المتاجر التي عليها تنبيهات) فقط.
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import { CONFIGS, DAYS, HOURS, SELLOUTS, STORES_G, TIMES, N, count, theStoresG } from "./util";

const CHECK = "كل 15 ثانية، و5 ثوانٍ مع تنبيه";

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => `لم يُسجَّل أي توفر أو نفاد ${label} خلال آخر ${count(days, DAYS)}؛ يمتلئ المخطط من أول حالة.`,
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      `${label} خلال آخر ${count(days, DAYS)}: ${restocks === 0 ? "لا توفر" : `توفر ${count(restocks, TIMES)}`} و${soldouts === 0 ? "لا نفاد" : `نفد ${count(soldouts, TIMES)}`}، على مدى ${count(activeDays, DAYS)}.`,
    busiest: (day: string, restocks: number) => <> وكان أكثر الأيام توفرًا <b className="text-ink">{day}</b> ({count(restocks, TIMES)}).</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}: توفر ${count(restocks, TIMES)}، ونفاد ${count(soldouts, TIMES)}`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}: توفر ${N(restocks)} · نفاد ${N(soldouts)}`,
    legendRestocks: "توفر",
    legendSoldouts: "نفاد",
  },

  last24: {
    title: (label: string) => `توفر iPhone Duo ${label} خلال آخر 24 ساعة`,
    asOf: (when: string) => `حتى ${when}`,
    localTime: (when: string) => `${when} بالتوقيت المحلي`,
    anAppleStore: "متجر Apple",
    unknown: "تعذّرت قراءة عدد آخر 24 ساعة الآن؛ المخزون المباشر وسجل التوفر في هذه الصفحة لم يتأثرا.",
    none: (label: string, asOf: string) => <><b className="text-ink">لم يتوفر iPhone Duo {label} خلال آخر 24 ساعة</b> (حتى {asOf}).</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>خلال آخر 24 ساعة توفر iPhone Duo <b className="text-ink">{count(o.restocks, TIMES)} {o.one ? o.label : `في ${N(o.withStores)} من ${theStoresG(o.allStores)} ${o.label}`}</b>؛ آخرها: <b className="text-ink">{o.config}</b>{o.store != null && <> في {o.store}</>}، {o.when} بالتوقيت المحلي.</>
    ),
    tileRestocks: "توفر مؤكد · 24 ساعة",
    tileConfigsBack: "خيارات عادت للتوفر",
    tileStores: (configs: number, allConfigs: number) => `متاجر شهدت توفرًا${configs ? ` · ${N(configs)} من ${count(allConfigs, CONFIGS)}` : ""}`,
    tileLatest: (config: string, store: string | null) => <>الأحدث · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>آخر توفر قبلها · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "لا توفر أقدم في السجل",
    caption: (label: string, asOf: string) => `التوفر المؤكد لكل خيار من iPhone Duo ${label}، آخر 24 ساعة، حتى ${asOf}`,
    thConfig: "الخيار",
    thRestocks: "التوفر",
    thStores: "المتاجر",
    thLast: "آخر توفر (بالتوقيت المحلي)",
    thNow: "متوفر الآن",
    ofStores: (n: number, total: number) => `${N(n)} من ${N(total)}`,
    noneIn24: "لا شيء خلال 24 ساعة",
    yes: "نعم",
    no: "لا",
    countedTitle: "كيف نحتسب التوفر",
    counted: "فحوص PickupChecker الخاصة لاستلام apple.com من المتاجر: كل متجر كل 15 ثانية، والمتاجر التي عليها تنبيهات كل 5 ثوانٍ. لا يُسجَّل التوفر إلا حين يتفق فحصان، ولا تُحتسب أول مرة نرى فيها متجرًا، ولا نخلط أبدًا تقارير المتتبعات الأخرى بأرقامنا.",
    alert: (label: string | null) => `نبّهني${label != null ? ` ${label}` : ""}: التوفر التالي يصلك خلال ثوانٍ`,
  },

  clock: {
    none: (label: string, days: number) => `لم يُسجَّل أي توفر ${label} خلال آخر ${count(days, DAYS)} بعد.`,
    thin: (total: number, label: string, days: number, dates: number | null) =>
      `توفر ${count(total, TIMES)} ${label} خلال آخر ${count(days, DAYS)}${dates != null ? ` (في ${count(dates, DAYS)})` : ""}، وهذا أقل من أن يكشف نمطًا بعد.`,
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>توفر {count(total, TIMES)} {label} خلال آخر {count(days, DAYS)}، وأغلبها نحو الساعة <b className="text-ink">{hour}</b> بالتوقيت المحلي{day ? <>، و<b className="text-ink">{day}</b> أكثر الأيام توفرًا</> : null}.</>
    ),
    byHour: (zone: string) => `حسب الساعة · ${zone}`,
    byWeekday: "حسب يوم الأسبوع",
    barReported: (n: number) => ` (+${N(n)} أبلغت عنها متتبعات أخرى)`,
    barReportedTitle: (bar: string, n: number) => `${bar}: ${N(n)} أبلغت عنها متتبعات أخرى`,
    legendOurs: "مؤكد من PickupChecker",
  },

  feed: {
    empty: "لم يُسجَّل أي توفر بعد.",
    available: "متوفر",
    soldOut: "نفد",
    soldOutAt: (time: ReactNode) => <>نفد {time}</>,
    since: (time: ReactNode) => <>منذ {time}</>,
    restockedAt: (time: ReactNode) => <>توفر {time}</>,
    mapAria: (store: string) => `اعرض ${store} على الخريطة`,
    map: "الخريطة",
    buyAria: (model: string, config: string) => `اشترِ ${model} ${config} من apple.com`,
    buy: "اشترِ من apple.com",
  },

  byConfig: {
    empty: (label: string, days: number) => `لم يعد أي خيار للتوفر ${label} خلال آخر ${count(days, DAYS)}، لذا لا ترتيب بعد.`,
    intro: (label: string, days: number) => `الخيارات التي عادت للتوفر ${label} خلال آخر ${count(days, DAYS)}، الأكثر تكرارًا أولًا.`,
    times: (n: number) => `${N(n)}×`,
    alert: "نبّهني",
  },

  sellout: {
    typical: (label: string, band: string) => `عادةً ينفد iPhone Duo بعد توفره ${label} خلال نحو ${band}.`,
    half: (label: string, duration: string) => `نصف حالات التوفر ${label} نفدت خلال ${duration}.`,
    none: (label: string, days: number) => `لم ينفد أي توفر ${label} خلال آخر ${count(days, DAYS)} بعد.`,
    whatDuo: "iPhone Duo",
    whatAll: "كل أجهزة iPhone",
    definition: "مدة العرض هي المدة التي أظهرت فيها صفحة الاستلام لدى Apple الخيار متاحًا، محصورة بين فحصين من فحوصنا؛ وهي لا تعني عدد الهواتف المبيعة ولا مدى السرعة المطلوبة منك.",
    tileHalf: (what: string) => <>نصفها نفد خلال · {what}</>,
    tileWithin30: "نفد خلال 30 ثانية",
    tileWithin60: "نفد خلال دقيقة",
    tileFastest: (n: number, days: number) => <>الأسرع · من {count(n, SELLOUTS)} خلال {count(days, DAYS)}</>,
    caption: (days: number) => `حسب الطراز، آخر ${count(days, DAYS)}`,
    thIphone: "iPhone",
    thSoldOut: "نفد",
    thHalf: "نصفها نفد خلال",
    thWithin30: "≤ 30 ث",
    thWithin60: "≤ دقيقة",
    thFastest: "الأسرع",
    each: "كل توفر على حدة",
    barNote: (full: string) => `الشريط = ثوانٍ معروضة · يمتلئ عند ${full}`,
    stillListed: (duration: string) => `ما زال معروضًا · ${duration}`,
    approx: (range: string) => `≈ ${range}`,
    measuredTitle: "طريقة القياس",
    measured: (estimated: boolean) =>
      `«نفد خلال 45–60 ث» يعني أن الخيار كان لا يزال معروضًا في فحصنا بعد 45 ثانية من أول رؤية له، واختفى في الفحص بعد 60 ثانية. نفحص المتاجر التي عليها تنبيهات كل 5 ثوانٍ، وكل متجر آخر كل 15 ثانية، وهذا هو عرض كل نطاق${estimated ? "؛ وتشير ≈ إلى حالات توفر سبقت تسجيلنا للفحص الأخير، فحدُّها دورة الـ15 ثانية" : ""}. وقد يظهر عرضٌ أقصر من فحص واحد ويختفي بين فحصين، لذا فالنسبة الحقيقية لما ينفد خلال 30 ثانية أعلى مما يظهر.`,
  },

  configTable: {
    title: "كل الخيارات في هذا المتجر",
    titleAt: (store: string) => `كل الخيارات في ${store}`,
    lookupOff: (hasRows: boolean) => `لا تتيح Apple حاليًا الاستعلام عن الاستلام من هذا المتجر${hasRows ? " (آخر إجاباتها أدناه)" : ""}`,
    tracked: (n: number) => `نتابع ${count(n, CONFIGS)}`,
    firstSweep: "أول فحص جارٍ — تظهر الحالات خلال دقيقة",
    inStock: (n: number, total: number) => `${N(n)} من ${N(total)} متوفرة`,
    available: "متوفر",
    unavailable: "غير متوفر",
    noLookup: "لا استعلام عن الاستلام",
    notChecked: "لم يُفحص بعد",
    since: (ago: ReactNode) => <>{ago}</>,
    lastAvailable: (ago: ReactNode) => <>آخر توفر {ago}</>,
    neverHere: "لم يُشاهَد متوفرًا هنا",
    buy: "اشترِ",
    alertAria: (model: string, config: string, store: string) => `نبّهني حين يتوفر ${model} ${config} في ${store}`,
    alert: "نبّهني ←",
  },

  matrix: {
    store: "المتجر",
    checked: "آخر فحص",
    cellTitle: (model: string, n: number, total: number) => `${model}: ${N(n)} من ${count(total, CONFIGS)} متوفرة`,
  },

  nearby: {
    duo: (short: string, n: number) => `${short} · ${N(n)}`,
    noDuo: (short: string) => `لا ${short}`,
  },

  stockByModel: {
    availableNow: (n: number, total: number) => `${N(n)} من ${count(total, CONFIGS)} متوفرة الآن`,
    noneNow: (total: number) => `لا شيء من ${count(total, CONFIGS)} الآن`,
    lookupOff: "لا تتيح Apple الاستعلام عن الاستلام هنا حاليًا",
    notChecked: "لم يُفحص بعد",
    more: (n: number) => `+${N(n)}`,
    checked: (ago: ReactNode) => <>آخر فحص {ago}</>,
    alert: "نبّهني ←",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>آخر فحص {ago} · {CHECK}</>,
    map: "اعرض على الخريطة",
    alert: "نبّهني هنا",
    alsoIn: (region: string) => `أيضًا في ${region}`,
    acrossLine: "أقرب المتاجر عبر الحدود",
    elsewhere: "أقرب المتاجر في أماكن أخرى",
  },

  hours: {
    title: "ساعات العمل",
    local: (zone: string) => `التوقيت المحلي · ${zone}`,
    today: (hours: string, week: string) => ` · اليوم ${hours} · ${week}`,
    directions: "الاتجاهات",
    applePage: "صفحة المتجر على apple.com",
    liveMap: "الخريطة المباشرة",
    storePage: "صفحة المتجر",
    closed: "مغلق",
    everyDay: (hours: string) => `يوميًا ${hours}`,
    openNow: (closes: string) => `مفتوح الآن · يغلق الساعة ${closes}`,
    opensAt: (opens: string) => `يفتح الساعة ${opens}`,
    closedToday: (next: string | null) => (next ? `مغلق اليوم · يفتح ${next}` : "مغلق اليوم"),
    closedNow: (next: string | null) => (next ? `مغلق الآن · يفتح ${next}` : "مغلق الآن"),
    nextOpen: (day: string | null, time: string) => `${day ?? "غدًا"} الساعة ${time}`,
  },

  liveStats: {
    inStock: "متوفر الآن",
    storesWith: "متاجر فيها مخزون",
    lastCheck: "آخر فحص",
    none: "—",
  },

  board: {
    summary: (n: number, stores: number, short: string) => `${N(n)} من ${count(stores, STORES_G)} فيها ${short}`,
    lastCheck: (ago: ReactNode) => <>آخر فحص {ago}</>,
    firstSweep: "أول فحص جارٍ.",
    noneListed: (model: string, storage: string | null, color: string | null) => `لا يعرض أي متجر ${model}${storage ? ` ${storage}` : ""}${color ? ` بلون ${color}` : ""} الآن.`,
    more: (n: number) => `+${N(n)}`,
    seen: (ago: ReactNode) => <>شوهد {ago}</>,
    loading: "جارٍ تحميل المخزون",
  },

  duoNow: {
    eyebrow: (label: string) => `iPhone Duo ${label} الآن`,
    /** جمل الحكم. `stamp` الوقت المحلي منسّقًا؛ `list` المتاجر المتوفرة (storeItem). */
    notNow: (o: { stamp: string; n: number; label: string }) => <><b className="text-ink">غير متوفر حتى {o.stamp}</b>: {o.n === 1 ? `لا يعرض متجر Apple ${o.label} أي iPhone Duo للاستلام.` : `لا يعرض أيٌّ من ${theStoresG(o.n)} ${o.label} أي iPhone Duo للاستلام.`}</>,
    notNowOne: (o: { stamp: string; name: string }) => <><b className="text-ink">غير متوفر حتى {o.stamp}</b>: لا يعرض {o.name} أي خيار من iPhone Duo للاستلام.</>,
    inStock: (o: { stamp: string; k: number; n: number; label: string; list: ReactNode }) => <><b className="text-ink">متوفر حتى {o.stamp}</b>: يعرض {N(o.k)} من {theStoresG(o.n)} {o.label} iPhone Duo للاستلام: {o.list}.</>,
    inStockOne: (o: { stamp: string; k: number; total: number; name: string; list: ReactNode }) => <><b className="text-ink">متوفر حتى {o.stamp}</b>: يعرض {o.name} {N(o.k)} من {count(o.total, CONFIGS)} من iPhone Duo للاستلام: {o.list}.</>,
    /** متجر متوفر في القائمة: رابطه وعدد الخيارات ومنذ متى. */
    storeItem: (store: ReactNode, configs: number, ago: string | null) => <>{store} ({count(configs, CONFIGS)}{ago ? `، معروض ${ago}` : ""})</>,
    configItem: (config: string, ago: string | null) => <>{config}{ago ? ` (معروض ${ago})` : ""}</>,
    lastIn: (o: { config: string; store: ReactNode | null; when: string; lasted: string | null }) => <>آخر توفر: <b className="text-ink">{o.config}</b>{o.store != null && <> في {o.store}</>}، {o.when}{o.lasted ? <> ({o.lasted})</> : null}.</>,
    neverYet: (label: string, since: string) => `لا توفر مؤكدًا لـ iPhone Duo ${label} منذ بدء المتابعة في ${since}.`,
    others: (o: { pro: number; max: number; one: boolean; configs: number }) => (o.one ? `يتوفر iPhone 18 Pro هنا في ${N(o.pro)} من ${count(o.configs, CONFIGS)}، و18 Pro Max في ${N(o.max)}.` : `يتوفر iPhone 18 Pro في ${N(o.pro)} منها، و18 Pro Max في ${N(o.max)}.`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>حتى {o.stamp}: ردّ {o.name} على فحصنا خلال الدقيقة الأخيرة.</>
        : <>حتى {o.stamp}: لا رد من {o.name} خلال الدقيقة الأخيرة — الحالة غير معروفة ولا تُحتسب نفادًا.</>)
      : <>حتى {o.stamp}: ردّ {N(o.fresh)} من أصل {count(o.total, STORES_G)} خلال الدقيقة الأخيرة{o.stale > 0 ? `؛ و${N(o.stale)} بلا رد حديث — حالتها غير معروفة ولا تُحتسب نفادًا` : ""}.</>),
    evidenceNone: (o) => (o.one
      ? `لم يردّ ${o.name} على أي فحص بعد — الحالة غير معروفة ولا تُحتسب نفادًا.`
      : `لم يردّ أيٌّ من ${theStoresG(o.total)} على فحص بعد — الحالة غير معروفة ولا يُحتسب أي منها نفادًا.`),
    howCounted: (o) => {
      const base = "لا يُحتسب التوفر إلا بعد إجابتين متطابقتين (ولا تُحتسب أول مرة نرى فيها المتجر)؛ وتنحصر مدة العرض بين آخر فحص كان لا يزال يرى الخيار وأول فحص لم يعد يراه. الفحص مخطط كل 5 ثوانٍ في المتاجر التي عليها تنبيهات وكل 15 ثانية في كل متجر";
      const lanes = [
        o.fast && `الوسيط ${o.fast.p50} في المتاجر ذات التنبيهات، و95% من الفواصل لا تتجاوز ${o.fast.p95} (عدد الفواصل: ${N(o.fast.n)}${o.fast.slow ? "؛ أبطأ من المخطط" : ""})`,
        o.round && `${o.round.p50} لكل جولة كاملة، و95% منها لا تتجاوز ${o.round.p95} (عدد الجولات: ${N(o.round.n)}${o.round.slow ? "؛ أبطأ من المخطط" : ""})`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return `${base}.`;
      const win = o.win.days ? `آخر ${count(o.win.days, DAYS)}` : `آخر ${count(o.win.hours ?? 1, HOURS)}`;
      return `${base}؛ وبالقياس خلال ${win}: ${lanes.join("؛ و")}.`;
    },
    howLink: "كيف نقيس ←",
    sec: (v) => `${v} ث`,
    technique: "يستعلم PickupChecker عن توفر الاستلام من المتجر لدى Apple في كل متجر Apple: كل 5 ثوانٍ في المتاجر التي عليها تنبيهات أعضاء، وكل 15 ثانية في كل متجر. لا يُحتسب التوفر إلا بعد إجابتين متطابقتين (ولا تُحتسب أول مرة نرى فيها المتجر)، وتنحصر مدة العرض بين آخر فحص كان لا يزال يرى الخيار وأول فحص لم يعد يراه.",
    /* Tiles */
    tShare: (range: string) => `من حالات التوفر في الفترة ${range}`,
    tBusiest: (n: number) => `أكثر ساعة توفرًا · ${count(n, TIMES)}`,
    tHalf: "وسيط مدة العرض",
    tSince: (date: string) => `توفر مؤكد منذ ${date}`,
    tToday: "اليوم حتى الآن",
    mostOften: (config: string, k: number, total: number) => `الأكثر: ${config} (${N(k)} من ${N(total)})`,
    /** الصفحات العربية تقول دائمًا «بالتوقيت المحلي»؛ أسماء المناطق الزمنية الأمريكية للإنجليزية فقط. */
    zone: (tz: string | null): string => { void tz; return "بالتوقيت المحلي"; },
    factsTitle: (label) => `أهم الأرقام: iPhone Duo ${label}`,
    fN: (o) => <>أكّد PickupChecker توفر iPhone Duo <b className="text-ink">{count(o.n, TIMES)}</b> {o.one ? o.label : `في ${theStoresG(o.stores)} ${o.label}`} منذ {o.since}، موزعة على {count(o.days, DAYS)}.</>,
    fShare: (o) => <><b className="text-ink">{o.pct}</b> من حالات توفر iPhone Duo {o.label} منذ {o.since}، وعددها {N(o.n)}، وقعت في الفترة {o.range} {o.zone}؛ وكانت أكثر ساعة توفرًا {o.busiest} ({count(o.busiestN, TIMES)}).</>,
    fTooFew: (o) => `توفر iPhone Duo ${o.label} ${count(o.n, TIMES)} بشكل مؤكد خلال ${count(o.days, DAYS)}، وهذا أقل من أن نحدد ساعة معتادة بعد؛ إذ ينتظر PickupChecker ${N(o.min)} حالات توفر في ${count(o.minDays, DAYS)} مختلفة.`,
    fMedian: (o) => <>بلغ الوسيط لمدة عرض iPhone Duo {o.label} على صفحة الاستلام لدى Apple <b className="text-ink">نحو {o.median}</b> (عدد القياسات منذ {o.since}: {N(o.n)}).</>,
    fTop: (o) => <>الخيار الأكثر عودة للتوفر من iPhone Duo {o.label} هو <b className="text-ink">{o.config}</b>: {N(o.k)} من أصل {N(o.n)} ({o.pct}) منذ {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>اليوم ({o.date}، بالتوقيت المحلي) أكّد PickupChecker حتى الآن توفر iPhone Duo <b className="text-ink">{count(o.n, TIMES)}</b> {o.label}.</>
      : <>اليوم ({o.date}، بالتوقيت المحلي) لم يؤكد PickupChecker أي توفر لـ iPhone Duo {o.label} حتى الآن.</>),
    hourByHour: "ساعة بساعة، كل متجر ←",
    lastThree: (k: number, label: string) => (k === 1 ? `آخر توفر لـ iPhone Duo ${label}` : `آخر ${N(k)} حالات توفر لـ iPhone Duo ${label}`),
    secs: (x: number) => `${N(x)} ث`,
    mins: (x: number) => `${N(x)} د`,
    listedRange: (low: string, high: string) => `عُرض ${low}–${high}`,
    listedAbout: (x: string) => `عُرض نحو ${x}`,
    stillListed: (x: string) => `ما زال معروضًا (${x})`,
    ago: (x: string) => `منذ ${x}`,
    alerts: (o: { sent: number; stores: number; total: number; days: number; label: string; one: boolean }) => (o.one
      ? `خلال آخر ${count(o.days, DAYS)} أرسل PickupChecker إلى الأعضاء ${N(o.sent)} تنبيه توفر لـ iPhone Duo ${o.label}.`
      : `خلال آخر ${count(o.days, DAYS)} أرسل PickupChecker إلى الأعضاء ${N(o.sent)} تنبيه توفر لـ iPhone Duo في ${N(o.stores)} من ${theStoresG(o.total)} ${o.label}.`),
    alertMe: (label: string) => `نبّهني ${label}`,
    unknown: "تعذّرت قراءة نمط التوفر الآن؛ المخزون المباشر في هذه الصفحة لم يتأثر.",
    allModels: (o: { n: number; days: number; peak: string | null }) => `أجهزة iPhone الثلاثة: توفرت ${count(o.n, TIMES)} خلال ${count(o.days, DAYS)}${o.peak ? `، وأغلبها نحو ${o.peak}` : ""}.`,
  },
  /**
   * GearNow: the conclusion block of the other products' pages (Apple HomeView, Apple TV 4K, Mac Studio): duoNow with the
   * product as a parameter. `name` is the product as the page names it, in Latin script; it begins with "Apple" or "Mac"
   * and is written without gender agreement (what does agree is masculine singular: «متوفر», «غير متوفر»). `store` is
   * a store's bare name. `total` is how many versions the page covers; a version («نسخة») is a style and a finish, or a
   * Mac Studio's chip ("M5 Max"), so the word names neither colour nor chip. With `total` 1 the sentence names the
   * product itself and never says «1 من 1».
   */
  gearNow: {
    eyebrow: (name, label) => `${name} ${label} الآن`,
    notNow: (o) => <><b className="text-ink">غير متوفر حتى {o.stamp}</b>: {o.n === 1 ? `لا يعرض متجر Apple ${o.label} ${o.name} للاستلام.` : `لا يعرض أيٌّ من ${theStoresG(o.n)} ${o.label} ${o.name} للاستلام.`}</>,
    notNowOne: (o) => <><b className="text-ink">غير متوفر حتى {o.stamp}</b>: لا يعرض {o.store} {o.total > 1 ? `أي نسخة من ${o.name}` : o.name} للاستلام.</>,
    inStock: (o) => <><b className="text-ink">متوفر حتى {o.stamp}</b>: يعرض {N(o.k)} من {theStoresG(o.n)} {o.label} {o.name} للاستلام: {o.list}.</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">متوفر حتى {o.stamp}</b>: يعرض {o.store} {N(o.k)} من {count(o.total, { one: "نسخة واحدة", two: "نسختين", few: "# نسخ", many: "# نسخة", other: "# نسخة" })} من {o.name} للاستلام: {o.list}.</>
      : <><b className="text-ink">متوفر حتى {o.stamp}</b>: يعرض {o.store} {o.name} للاستلام.</>),
    /** متجر متوفر في القائمة، مع عدد النسخ التي يعرضها حين تغطي الصفحة أكثر من نسخة. */
    storeItem: (store, configs, total) => (total > 1 ? <>{store} ({N(configs)} من {count(total, { one: "نسخة واحدة", two: "نسختين", few: "# نسخ", many: "# نسخة", other: "# نسخة" })})</> : <>{store}</>),
    neverYet: (o) => `لا توفر مؤكدًا لـ ${o.name} ${o.label} منذ بدء المتابعة في ${o.since}.`,
    factsTitle: (name, label) => `أهم الأرقام: ${name} ${label}`,
    fN: (o) => <>أكّد PickupChecker توفر {o.name} <b className="text-ink">{count(o.n, TIMES)}</b> {o.one ? o.label : `في ${theStoresG(o.stores)} ${o.label}`} منذ {o.since}، موزعة على {count(o.days, DAYS)}.</>,
    fShare: (o) => <><b className="text-ink">{o.pct}</b> من حالات توفر {o.name} {o.label} منذ {o.since}، وعددها {N(o.n)}، وقعت في الفترة {o.range} {o.zone}؛ وكانت أكثر ساعة توفرًا {o.busiest} ({count(o.busiestN, TIMES)}).</>,
    /** «تأكّد توفر …» بالمصدر لا بالفعل «توفر …»: فلا شيء يطابق اسم المنتج. */
    fTooFew: (o) => `تأكّد توفر ${o.name} ${o.label} ${count(o.n, TIMES)} خلال ${count(o.days, DAYS)}، وهذا أقل من أن نحدد ساعة معتادة بعد؛ إذ ينتظر PickupChecker ${N(o.min)} حالات توفر في ${count(o.minDays, DAYS)} مختلفة.`,
    fMedian: (o) => <>بلغ الوسيط لمدة عرض {o.name} {o.label} على صفحة الاستلام لدى Apple <b className="text-ink">نحو {o.median}</b> (عدد القياسات منذ {o.since}: {N(o.n)}).</>,
    fTop: (o) => <>النسخة الأكثر عودة للتوفر من {o.name} {o.label} هي <b className="text-ink">{o.config}</b>: {N(o.k)} من أصل {N(o.n)} ({o.pct}) منذ {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>اليوم ({o.date}، بالتوقيت المحلي) أكّد PickupChecker حتى الآن توفر {o.name} <b className="text-ink">{count(o.n, TIMES)}</b> {o.label}.</>
      : <>اليوم ({o.date}، بالتوقيت المحلي) لم يؤكد PickupChecker أي توفر لـ {o.name} {o.label} حتى الآن.</>),
    /** `price` السعر منسّقًا، و`note` ملاحظة الضريبة في الدولة. */
    fPrice: (o) => <>سعر {o.name} لدى Apple هو <b className="text-ink">{o.price}</b> ({o.note})، وهو نفسه في كل متجر Apple وعلى apple.com.</>,
    lastThree: (k, name, label) => (k === 1 ? `آخر توفر لـ ${name} ${label}` : `آخر ${N(k)} حالات توفر لـ ${name} ${label}`),
    /** صفحات المتاجر: عنوان قسم عنوان المتجر وساعاته والاتجاهات إليه. */
    storeTitle: (store) => `الاستلام من ${store}: العنوان وساعات العمل`,
  },
  /**
   * GearTimes: the restock-times page of the other products (Apple HomeView, Apple TV 4K, Mac Studio) in one place (country, region,
   * city): its title, question headings, table words, questions and link labels; the numbers arrive as gearNow's Key
   * facts. `name` and `label` as in gearNow: `name` stays bare and nothing agrees with its gender, so a restock is the
   * noun «توفر» («يعود توفر …», «تأكّد توفر …») and never a verb on the product; a version is a «نسخة». No check
   * interval, price or refund is stated here.
   */
  gearTimes: {
    title: (name, label) => `متى يعود توفر ${name} ${label}؟ ساعة بساعة`,
    titleShort: (name, label) => `متى يعود توفر ${name} ${label}؟`,
    h1: (name, label) => `متى يعود توفر ${name} ${label}؟`,
    crumb: "أوقات التوفر",
    /** الوصف التعريفي: `n` صفر قبل أول توفر مؤكد؛ `pct` و`range` فقط حين تُعرف ساعة معتادة. */
    description: (o) => (o.n === 0
      ? `لا توفر مؤكدًا لـ ${o.name} ${o.label} منذ ${o.since} حتى الآن. تظهر هنا كل حالة توفر حسب الساعة واليوم ومتجر Apple فور أن يؤكدها PickupChecker.`
      : o.pct && o.range
        ? `${o.pct} من حالات التوفر المؤكدة لـ ${o.name} ${o.label} منذ ${o.since}، وعددها ${N(o.n)}، وقعت في الفترة ${o.range} بالتوقيت المحلي للمتجر. ساعة بساعة، ويومًا بيوم، ومتجرًا بمتجر.`
        : `تأكّد توفر ${o.name} ${o.label} ${count(o.n, TIMES)} منذ ${o.since}، موزعة على ${count(o.days, DAYS)}: حسب الساعة واليوم ومتجر Apple، من فحوص PickupChecker الخاصة لصفحة الاستلام لدى Apple.`),
    updated: (stamp, since) => <>آخر تحديث: {stamp} · المتابعة منذ {since}</>,
    /** عناوين الأقسام: كل عنوان هو السؤال الذي يجيب عنه القسم. */
    h2: {
      now: (name, label) => `هل يوجد مخزون من ${name} ${label} الآن؟`,
      hours: (name, label) => `في أي وقت من اليوم يعود توفر ${name} ${label}؟`,
      days: (name, label) => `في أي أيام عاد توفر ${name} ${label}؟`,
      stores: (name, label) => `أي متاجر Apple ${label} يتكرر فيها توفر ${name} أكثر؟`,
      places: (name, label) => `أين يتكرر توفر ${name} أكثر ${label}؟`,
      versions: (name, label) => `أي نسخة من ${name} تعود للتوفر أكثر ${label}؟`,
      lasts: (name, label) => `كم يصمد توفر ${name} ${label}؟`,
      elsewhere: (name) => `متى يعود توفر ${name} في أماكن أخرى؟`,
      otherVersions: (name) => `متى تعود كل نسخة من ${name} للتوفر؟`,
      more: (name) => `ماذا أيضًا عن ${name}؟`,
    },
    nav: { now: "الآن", hours: "وقت اليوم", days: "يومًا بيوم", stores: "حسب المتجر", places: "حسب المكان", versions: "حسب النسخة", lasts: "كم يصمد", faq: "أسئلة" },
    /** «تأكّد توفر …» بالمصدر: لا شيء يطابق اسم المنتج، والعدد بعد «من أصل» لا يحتاج فعلًا يطابقه. */
    daysLead: (o) => <>تأكّد توفر {o.name} {o.label} مرة واحدة على الأقل في <b className="text-ink">{N(o.days)} من أصل {count(o.tracked, DAYS)}</b> منذ {o.since}.</>,
    /** `who` متجر أو مكان (رابط): «كانت في …» تصلح للاثنين بلا مطابقة. */
    most: (o) => <>أكثر حالات التوفر المؤكدة لـ {o.name} {o.label} كانت في <b className="text-ink">{o.who}</b>: {N(o.k)} من أصل {N(o.n)}.</>,
    lastsTooFew: (o) => (o.n === 0
      ? `لم تُقَس بعد أي مدة عرض لـ ${o.name} ${o.label} من التوفر حتى النفاد؛ ولا يذكر PickupChecker الوسيط قبل أن يبلغ عدد القياسات ${N(o.min)}.`
      : `قيست مدة عرض ${o.name} ${o.label} من التوفر حتى النفاد ${count(o.n, TIMES)} حتى الآن؛ ولا يذكر PickupChecker الوسيط قبل أن يبلغ عدد القياسات ${N(o.min)}.`),
    head: {
      hour: "الساعة المحلية", restocks: "التوفر", share: "النسبة", date: "التاريخ", stores: "المتاجر", busiest: "أكثر ساعة توفرًا",
      store: "متجر Apple", city: "المدينة", place: "المكان", version: "النسخة", last: "آخر توفر", now: "متاجر فيها مخزون الآن",
    },
    soFar: "حتى الآن",
    localNote: "الساعات والتواريخ بالتوقيت المحلي لكل متجر.",
    faq: {
      scheduleQ: (name, label) => `هل هناك جدول ثابت لتوفر ${name} ${label}؟`,
      /** `fact` أول «أهم الأرقام» في الصفحة، جملة كاملة. */
      scheduleA: (fact) => `لا؛ فلا تنشر Apple أي جدول للتوفر في متاجرها. ${fact} وهذه ملاحظات PickupChecker المؤكدة من صفحة الاستلام لدى Apple، وليست أبدًا وعدًا بالتوفر التالي.`,
      whenQ: (name, label) => `في أي ساعة أتحقق من توفر ${name} ${label}؟`,
      whenA: (o) => `إن كنت تفحص يدويًا، فكن على apple.com مع اختيار الاستلام في الفترة ${o.range} ${o.zone}؛ ففيها وقع ${o.pct} من حالات التوفر حتى الآن. أما بقية الساعات فيراقبها التنبيه.`,
      whenNone: (o) => `لا ساعة معتادة ${o.label} بعد؛ إذ لا يحددها PickupChecker إلا بعد ${N(o.min)} حالات توفر في ${count(o.minDays, DAYS)} مختلفة. وإلى ذلك الحين يراقب عنك على مدار الساعة تنبيه على المتاجر التي تستطيع الوصول إليها.`,
      sinceQ: (name, label) => `منذ متى يتابع PickupChecker توفر ${name} ${label}؟`,
      sinceA: (o) => `منذ ${o.since}. وكل رقم في هذه الصفحة يذكر عدد حالات التوفر التي يستند إليها: فلا تُحدَّد ساعة معتادة إلا بعد ${N(o.min)} حالات توفر في ${count(o.minDays, DAYS)} مختلفة، ولا يُذكر وسيط مدة العرض قبل أن يبلغ عدد القياسات ${N(o.medianMin)}.`,
      alertQ: (name, label) => `هل يمكن أن يصلني تنبيه عند توفر ${name} ${label}؟`,
      alertA: (name) => `نعم. اختر ${name} ومتاجر Apple التي تستطيع الوصول إليها، فيرسل PickupChecker إشعارًا لحظة ظهور التوفر للاستلام في أحدها. ثم تُتمّ الحجز بنفسك على apple.com؛ وPickupChecker مستقل ولا يتبع Apple.`,
      countQ: (name) => `كيف يُحتسب توفر ${name}؟`,
    },
    links: {
      live: (name, label) => `المخزون المباشر لـ ${name} ${label}`,
      times: (name, label) => `أوقات توفر ${name} ${label}`,
    },
    ld: {
      name: (name, label) => `أوقات توفر ${name} في متاجر Apple ${label}`,
      variables: ["الساعة بالتوقيت المحلي للمتجر", "التاريخ المحلي", "متجر Apple", "النسخة", "حالات التوفر المؤكدة", "ثواني العرض حتى النفاد"],
    },
  },
};
