/**
 * العربية: gear — صفحة المخزون الوطنية لمنتج جديد (أين يتوفر الآن حسب المنطقة، وكم سعره، وثلاثة أسئلة) والأقسام الإضافية
 * في صفحات أوقات توفره (أيام الأسبوع، و«غير متوفر حاليًا»، وطريقة احتساب التوفر، وما تفعله لحظة يعرضه متجر).
 * الوسائط والبنية نفسها في dict/en/gear.tsx.
 *
 * كما في modules.tsx (gearNow / gearTimes): `name` يبقى بالحروف اللاتينية بلا مطابقة في الجنس، فالتوفر اسم («توفر …»)
 * لا فعل على المنتج، وما يطابق يكون مذكرًا مفردًا. `label` عبارة مكان تحمل حرف الجر («في دبي»). النسخة «نسخة».
 * اسم الدولة من util.inCountry، وكلمة المنطقة من util.regionNoun، والأرقام غربية. فترات الفحص 15 ثانية و5 ثوانٍ فقط.
 */
import type { Country } from "@/lib/apple/countries";
import { includedRate } from "@/content/country-tax";
import { list } from "@/lib/i18n/format";
import type { Dict } from "../en";
import { DAYS, L, N, count, forms, inCountry, regionNoun, theStoresG } from "./util";

const inC = (c: Pick<Country, "cc">) => inCountry(c.cc);
/** «نسخة»: a version (a style and a finish, or a Mac Studio's chip), as gearNow counts it. */
const VERSIONS = forms({ one: "نسخة واحدة", two: "نسختين", few: "# نسخ", many: "# نسخة", other: "# نسخة" });
/** The stores past the first five in a list: «ومتجر آخر» / «و3 متاجر أخرى» / «و12 متجرًا آخر». */
const OTHER_STORES = forms({ one: "متجر آخر", two: "متجران آخران", few: "# متاجر أخرى", many: "# متجرًا آخر", other: "# متجر آخر" });
const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
/** A weekday that may arrive in English ("Tuesday") → «الثلاثاء». */
const dayAr = (d: string) => (EN_DAYS.includes(d) ? AR_DAYS[EN_DAYS.indexOf(d)] : d);
/**
 * `days` arrives as "4 of 6" (English doc): the two figures, the smaller being the days with a restock. Read them
 * whatever the wording around them, so the sentence can say it in Arabic («4 من أصل 6 أيام»).
 */
function ofDays(s: string): [number, number] | null {
  const xs = (s.match(/\d[\d.,  ]*/g) ?? []).map((x) => Number(x.replace(/\D/g, "")));
  return xs.length >= 2 ? [Math.min(xs[0], xs[1]), Math.max(xs[0], xs[1])] : null;
}

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `أي متاجر Apple ${inC(c)} تعرض ${name} للاستلام الآن؟`,
    nearLead: (o) => {
      if (o.k === 0) {
        return o.n === 1
          ? `لا يعرض متجر Apple ${inC(o.c)} ${o.name} للاستلام الآن، فالمسألة هي متى يعود إليه التوفر: فعّل تنبيهًا على هذا المتجر، ويصلك الإشعار بعد ثوانٍ من أول عرض.`
          : `لا يعرض أيٌّ من ${theStoresG(o.n)} ${inC(o.c)} ${o.name} للاستلام الآن، لذا فسؤال «الأقرب مني» صار: أي متجر يعود إليه التوفر أولًا؟ فعّل تنبيهًا على المتاجر التي يمكنك الوصول إليها، ويصلك الإشعار بعد ثوانٍ من أول عرض في أحدها.`;
      }
      const items = o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store} في ${h.city} (${N(h.configs)} من ${count(o.versions, VERSIONS)})` : `${h.store} في ${h.city}`));
      if (o.k > 5) items.push(count(o.k - 5, OTHER_STORES));
      const who = o.n === 1 ? `متجر Apple ${inC(o.c)}` : `${N(o.k)} من ${theStoresG(o.n)} ${inC(o.c)}`;
      return `يعرض ${who} ${o.name} للاستلام الآن: ${list(L, items, 6)}.`;
    },
    nearHead: (c) => [`ال${regionNoun(c)}`, "متاجر فيها مخزون الآن"],
    nearCaption: (name, c) => `مخزون ${name} للاستلام حسب ال${regionNoun(c)} ${inC(c)}، عند آخر فحص`,
    nearMe: (name, _c, alert) => `لترتيب كل المتاجر حسب قربها منك، افتح إعداد التنبيه في هذه الصفحة واضغط «بالقرب مني»: المسافات تقديرية على الطريق بالكيلومتر، ولكل متجر رابط للاتجاهات. [فعّل تنبيه ${name}](${alert}).`,
    priceH2: (name, c) => `كم سعر ${name} ${inC(c)}؟`,
    priceLead: (o) => (o.tiers.length > 1
      ? `أسعار Apple ${inC(o.c)} (${o.note}): ${list(L, o.tiers.map((t) => `${t.label} بسعر ${t.price}`), o.tiers.length)}. ويبيع كل متجر Apple بسعر apple.com نفسه.`
      : `سعر ${o.name} لدى Apple ${inC(o.c)} هو ${o.tiers[0]?.price ?? ""} (${o.note})، وهو نفسه في كل متجر Apple وعلى apple.com.`),
    priceHead: ["النسخة", "سعر Apple"],
    priceCaption: (name, c) => `${name}: أسعار Apple ${inC(c)}`,
    pickup: (name) => `لا يكلّف الاستلام شيئًا إضافيًا: تدفع على apple.com حين تحجز ${name} مع اختيار الاستلام من المتجر، ويُحجز لك في المتجر حتى موعد الاستلام الذي اخترته. أحضر تأكيد الطلب وإثبات الهوية.`,
    faq: {
      priceQ: (name, c) => `كم سعر ${name} ${inC(c)}؟`,
      taxQ: (name, c) => `هل سعر ${name} ${inC(c)} شامل الضريبة؟`,
      /** Hong Kong's prices "include" a tax that does not exist: the answer says so instead of «نعم». */
      taxA: (o) => (o.included
        ? includedRate(o.c) == null
          ? `لا تُضاف أي ضريبة: سعر ${o.name} لدى Apple ${inC(o.c)} هو ${o.price} (${o.note})، وهذا ما تدفعه عند الاستلام.`
          : `نعم: سعر ${o.name} لدى Apple ${inC(o.c)} هو ${o.price}، ${o.note}، وهذا ما تدفعه عند الاستلام.`
        : `لا: سعر ${o.name} لدى Apple ${inC(o.c)} هو ${o.price}، ${o.note}، وتُضاف الضريبة عند الدفع.`),
      reserveQ: (name, c) => `هل يمكنني حجز ${name} للاستلام ${inC(c)}؟`,
      reserveA: (o) => `نعم، حين يعرضه متجر: تشتري ${o.name} من apple.com مع اختيار الاستلام من المتجر، فيُحجز لك حتى موعد الاستلام.${o.k === 0 ? " ولا يعرضه أي متجر الآن، لذا فالتنبيه هو طريقك لتكون الأول." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "حسب يوم الأسبوع", unavailable: "«غير متوفر»", method: "طريقة الاحتساب", buying: "لحظة العرض" },
    weekdaysH2: (name, label) => `في أي يوم من الأسبوع يتكرر توفر ${name} أكثر ${label}؟`,
    weekdaysLead: (o) => <>كان <b className="text-ink">{dayAr(o.day)}</b> أكثر الأيام توفرًا لـ {o.name} {o.label}: {N(o.k)} من أصل {N(o.n)}، على مدى {count(o.span, DAYS)} من المتابعة.</>,
    weekdayHead: "يوم الأسبوع",
    weekdaysNote: "الأيام بالتوقيت المحلي لكل متجر. واليوم الذي شهد توفرًا أكثر حتى الآن نمطٌ، لا وعد.",
    unavailableH2: (name) => `لماذا يقول apple.com إن ${name} «غير متوفر حاليًا» في كل متجر؟`,
    unavailableLead: (name) => `لأن Apple لا تعرض الاستلام إلا ما دام لدى المتجر وحدة من ${name} مخصصة للبيع، وفي معظم الأوقات لا يملك أي متجر قريب منك واحدة.`,
    /** `median` يصل «95 ث» بلا «نحو»، فتسبقه «نحو» كما في gearNow.fMedian. */
    unavailableBody: (o) => {
      const d = o.days ? ofDays(o.days) : null;
      return [
        `عبارة «غير متوفر حاليًا» على صفحة الاستلام لدى Apple تعني أن ذلك المتجر لا يملك ما يسلّمه في الموعد الذي اخترته. والجواب متجرًا بمتجر: الشحنة لا تظهر إلا في المتجر الذي استلمها.`,
        o.median
          ? `نادرًا ما ينتظر التوفر فحصك اليدوي التالي: فقد بلغ الوسيط لمدة عرض ${o.name} ${o.label} نحو ${o.median} قبل أن تعود الحالة إلى «غير متوفر».`
          : `قد ينتهي التوفر قبل فحصك اليدوي التالي: فالعرض يبقى ما دام أحد لم يشترِ الوحدات، ومدد العرض المقيسة في هذه الصفحة تُظهر كم دام ذلك.`,
        o.days
          ? `وعبارة «غير متوفر» لا تقول شيئًا عن الغد: فقد تأكّد توفر ${o.name} ${o.label} مرة واحدة على الأقل في ${d ? `${N(d[0])} من أصل ${count(d[1], DAYS)}` : o.days} من المتابعة.`
          : `وعبارة «غير متوفر» لا تقول شيئًا عن الغد: فهي تصف المتجر في اللحظة التي سألت فيها فقط.`,
      ];
    },
    methodH2: (name) => `كيف يحتسب PickupChecker توفر ${name}؟`,
    method: (o) => [
      `يُفحص كل متجر Apple ${o.label} على صفحة الاستلام لدى Apple نفسها: كل متجر كل 15 ثانية، والمتاجر التي عليها تنبيهات كل 5 ثوانٍ.`,
      `التوفر هو انتقال نسخة من ${o.name} في متجر واحد من «غير متوفر» إلى «متوفر للاستلام»، ويؤكده فحصان متطابقان.`,
      `أول رؤية لمتجر يعرض المنتج لا تُحتسب: فلم يتغير شيء حينها.`,
      `النسخة التي تنفد ثم تعود خلال دقيقتين تُعدّ التوفر نفسه، لا توفرًا جديدًا.`,
      `الساعات والتواريخ بالتوقيت المحلي لكل متجر؛ ومدة العرض تُحسب من الفحص الذي رآه أول مرة إلى أول فحص لم يعد يراه.`,
    ],
    buyingH2: (name) => `ماذا أفعل لحظة يعرض متجرٌ ${name}؟`,
    buyingLead: (name) => `احجز على apple.com فورًا: لا يُحجز ${name} لك إلا حين يكتمل الطلب، وحتى ذلك الحين قد يسبقك إليه المشتري التالي.`,
    buying: (o) => [
      `افتح رابط المتجر في التنبيه، أو صفحة ${o.name} على apple.com${o.many ? "، واختر النسخة التي يعرضها ذلك المتجر" : ""}.`,
      `اختر الاستلام من ذلك المتجر وأقرب موعد متاح.`,
      `ادفع فورًا: تسجيل الدخول إلى حساب Apple مسبقًا مع وسيلة دفع محفوظة يختصر الخطوات التي قد تُضيّع عليك العرض.`,
      `استلمه في موعدك ومعك تأكيد الطلب وإثبات الهوية.`,
    ],
  },
};
