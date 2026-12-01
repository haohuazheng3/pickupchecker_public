/**
 * The confirmation email after "Delete account" on the dashboard (lib/account/delete.ts): the members who asked for
 * a deletion by email all asked to be told when it was done, and it is also the notice an owner gets if someone
 * else deleted their account. In the member's language, from alerts@, replies to contact@. It is the last mail the
 * address gets from us.
 *
 * The strings live here and not in lib/i18n/notify: that folder is part of the poller's code fingerprint
 * (poller/deps.json), and a site-only email should not restart the poller hosts.
 */
import { env } from "@/lib/env";
import type { Lang } from "@/lib/i18n/locales";
import { sendPlainEmail } from "./resend";
import { SUPPORT_REPLY_TO } from "./cancelled";

interface Text { subject: string; done: string; plan: (plan: string) => string; kept: string; notYou: string }

const en: Text = {
  subject: "Your PickupChecker account has been deleted",
  done: "Your PickupChecker account has been deleted, together with its alerts, devices and alert history. This can't be undone.",
  plan: (p) => `Your ${p} plan ended at the same time: it won't renew, and you won't be charged again.`,
  kept: "Records of past payments stay with our payment provider, Stripe, as tax law requires.",
  notYou: "If this wasn't you, reply to this email.",
};
const de: Text = {
  subject: "Ihr PickupChecker-Konto wurde gelöscht",
  done: "Ihr PickupChecker-Konto wurde gelöscht, zusammen mit seinen Alarmen, Geräten und dem Alarmverlauf. Das lässt sich nicht rückgängig machen.",
  plan: (p) => `Ihr Tarif ${p} wurde gleichzeitig beendet: Er verlängert sich nicht, und Sie werden nicht erneut belastet.`,
  kept: "Belege früherer Zahlungen bleiben bei unserem Zahlungsdienstleister Stripe, wie es das Steuerrecht verlangt.",
  notYou: "Wenn Sie das nicht waren, antworten Sie bitte auf diese E-Mail.",
};
const fr: Text = {
  subject: "Votre compte PickupChecker a été supprimé",
  done: "Votre compte PickupChecker a été supprimé, avec ses alertes, ses appareils et l’historique de ses alertes. Cette action est irréversible.",
  plan: (p) => `Votre formule ${p} a pris fin en même temps : elle ne sera pas renouvelée et vous ne serez plus prélevé.`,
  kept: "Les justificatifs de vos paiements passés restent chez notre prestataire de paiement, Stripe, comme l’exige la législation fiscale.",
  notYou: "Si vous n’êtes pas à l’origine de cette demande, répondez à cet e-mail.",
};
const es: Text = {
  subject: "Tu cuenta de PickupChecker se ha eliminado",
  done: "Tu cuenta de PickupChecker se ha eliminado, junto con sus alertas, sus dispositivos y el historial de alertas. No se puede deshacer.",
  plan: (p) => `Tu plan ${p} terminó al mismo tiempo: no se renovará y no se te volverá a cobrar.`,
  kept: "Los registros de pagos anteriores se conservan en nuestro proveedor de pagos, Stripe, como exige la normativa fiscal.",
  notYou: "Si no fuiste tú, responde a este correo.",
};

const TEXT: Partial<Record<Lang, Text>> = {
  en,
  ja: {
    subject: "PickupCheckerのアカウントを削除しました",
    done: "PickupCheckerのアカウントを、通知設定・端末・通知履歴とともに削除しました。元に戻すことはできません。",
    plan: (p) => `${p}プランも同時に終了しました。更新されることはなく、以後の請求もありません。`,
    kept: "過去のお支払いの記録は、税法の定めにより決済代行のStripeに残ります。",
    notYou: "お心当たりがない場合は、このメールにご返信ください。",
  },
  ko: {
    subject: "PickupChecker 계정이 삭제되었어요",
    done: "PickupChecker 계정이 알림 설정, 기기, 알림 기록과 함께 삭제되었어요. 되돌릴 수 없어요.",
    plan: (p) => `${p} 요금제도 함께 종료되었어요. 갱신되지 않고 더 이상 청구되지 않아요.`,
    kept: "지난 결제 기록은 세법에 따라 결제 대행사 Stripe에 남아요.",
    notYou: "본인이 한 일이 아니라면 이 이메일에 답장해 주세요.",
  },
  "zh-TW": {
    subject: "你的 PickupChecker 帳號已刪除",
    done: "你的 PickupChecker 帳號已刪除，通知設定、裝置與通知紀錄也一併移除，無法復原。",
    plan: (p) => `你的 ${p} 方案已同時終止：不會續訂，也不會再向你收費。`,
    kept: "過去的付款紀錄依稅法規定仍會保留在我們的付款服務商 Stripe。",
    notYou: "如果這不是你本人的操作，請直接回覆這封信。",
  },
  "zh-HK": {
    subject: "你的 PickupChecker 帳戶已刪除",
    done: "你的 PickupChecker 帳戶已刪除，提醒設定、裝置及提醒紀錄亦已一併移除，無法還原。",
    plan: (p) => `你的 ${p} 方案已同時終止：不會續訂，亦不會再向你收費。`,
    kept: "過往的付款紀錄會按稅務法例繼續保留在我們的付款服務商 Stripe。",
    notYou: "如果這並非你本人的操作，請直接回覆此電郵。",
  },
  de,
  "de-CH": { ...de, plan: (p) => de.plan(p).replace(/ß/g, "ss") },
  fr,
  "fr-CA": fr,
  it: {
    subject: "Il tuo account PickupChecker è stato eliminato",
    done: "Il tuo account PickupChecker è stato eliminato, insieme ai suoi avvisi, ai dispositivi e alla cronologia degli avvisi. L’operazione non si può annullare.",
    plan: (p) => `Il tuo piano ${p} è terminato nello stesso momento: non si rinnoverà e non ti verrà addebitato altro.`,
    kept: "Le ricevute dei pagamenti passati restano presso il nostro fornitore di pagamenti, Stripe, come richiede la normativa fiscale.",
    notYou: "Se non sei stato tu, rispondi a questa email.",
  },
  es,
  "es-MX": { ...es, subject: "Tu cuenta de PickupChecker se eliminó", done: "Tu cuenta de PickupChecker se eliminó, junto con sus alertas, sus dispositivos y el historial de alertas. No se puede deshacer." },
  nl: {
    subject: "Je PickupChecker-account is verwijderd",
    done: "Je PickupChecker-account is verwijderd, samen met de alerts, apparaten en alertgeschiedenis. Dit kan niet ongedaan worden gemaakt.",
    plan: (p) => `Je ${p}-abonnement is tegelijk gestopt: het wordt niet verlengd en je betaalt niets meer.`,
    kept: "Gegevens over eerdere betalingen blijven bij onze betaalprovider Stripe bewaard, zoals de belastingwet vereist.",
    notYou: "Was jij dit niet? Beantwoord dan deze e-mail.",
  },
  sv: {
    subject: "Ditt PickupChecker-konto har raderats",
    done: "Ditt PickupChecker-konto har raderats, tillsammans med dina notiser, enheter och din notishistorik. Det går inte att ångra.",
    plan: (p) => `Din plan ${p} avslutades samtidigt: den förnyas inte och du debiteras inte igen.`,
    kept: "Uppgifter om tidigare betalningar finns kvar hos vår betalleverantör Stripe, som skattelagstiftningen kräver.",
    notYou: "Var det inte du? Svara på det här mejlet.",
  },
  ar: {
    subject: "تم حذف حسابك في PickupChecker",
    done: "تم حذف حسابك في PickupChecker مع تنبيهاته وأجهزته وسجلّ تنبيهاته. لا يمكن التراجع عن ذلك.",
    plan: (p) => `انتهت باقة ${p} في الوقت نفسه: لن تتجدد ولن تُحاسَب مجددًا.`,
    kept: "تبقى سجلات المدفوعات السابقة لدى مزوّد الدفع Stripe كما يقتضي قانون الضرائب.",
    notYou: "إن لم تكن أنت من طلب ذلك، فردّ على هذه الرسالة.",
  },
  tr: {
    subject: "PickupChecker hesabınız silindi",
    done: "PickupChecker hesabınız; bildirim ayarları, cihazları ve bildirim geçmişiyle birlikte silindi. Bu işlem geri alınamaz.",
    plan: (p) => `${p} planınız da aynı anda sona erdi: yenilenmeyecek ve sizden bir daha ücret alınmayacak.`,
    kept: "Geçmiş ödemelerin kayıtları, vergi mevzuatı gereği ödeme sağlayıcımız Stripe’ta kalır.",
    notYou: "Bu işlemi siz yapmadıysanız bu e-postayı yanıtlayın.",
  },
};

/** Subject and plain text. `planName`: the plan the deletion ended (null: there was none running). */
export function deletedEmail(lang: Lang, planName: string | null): { subject: string; text: string } {
  const T = TEXT[lang] ?? en;
  const plan = planName ? [T.plan(planName), ""] : [];
  return { subject: T.subject, text: [T.done, "", ...plan, T.kept, "", T.notYou, "", "— PickupChecker", env.siteUrl()].join("\n") };
}

/** Sends it; returns the provider id. Throws on failure (the caller records it; the deletion stands). */
export async function sendDeletedConfirmation(email: string, lang: Lang, planName: string | null): Promise<string> {
  const { subject, text } = deletedEmail(lang, planName);
  return sendPlainEmail(email, subject, text, SUPPORT_REPLY_TO);
}
