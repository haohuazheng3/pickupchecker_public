/**
 * 通知文（プッシュ、入荷メール、「通知が止まりました」メール、端末名、Stripe 決済ページの一行）、日本語。
 * ポーラーからも送るため、型以外の import はしない。
 */
import type { NotifyText } from "./en";

export const notifyJa: NotifyText = {
  pushTitle: (cfg: string) => cfg,
  pushBody: (where: string, quote: string | null) => `${where}${quote ? `：${quote}` : ""}。タップしてapple.comで受け取りを予約。`,
  stillInStock: "まだ在庫あり",
  testTitle: "PickupCheckerの通知がオンになりました",
  testBody: (time: string, device: string) => `${time}に${device}へテストを送信しました。入荷通知も同じように、数秒で届きます。`,
  device: {
    iphoneApp: "iPhone（ホーム画面のアプリ）",
    iphoneSafari: "iPhone（Safari）",
    androidApp: "Android（インストール済みアプリ）",
    android: (browser: string) => `Android${browser ? `（${browser}）` : ""}`,
    computer: (browser: string) => `パソコン${browser ? `（${browser}）` : ""}`,
    other: "この端末",
  },
  email: {
    subject: (cfg: string, store: string, more: number) => `在庫あり：${cfg}（${store}）${more > 0 ? `ほか${more}件` : ""}`,
    intro: "朗報です。いま店頭受け取りできます：",
    reserve: "購入・受け取り予約",
    store: "店舗",
    tip: "店頭受け取りの在庫はすぐになくなります。Apple Storeアプリかapple.comを開き、「受け取り」を選んで店舗を指定してください。",
    manage: (url: string) => `この通知の管理・一時停止：${url}`,
    htmlTitle: "いま店頭受け取りできます",
    htmlReserve: "apple.comで受け取りを予約",
    htmlStorePage: "店舗ページ →",
    htmlTip: "店頭受け取りの在庫はすぐになくなります。Apple Storeアプリかapple.comで<b>受け取り</b>を選び、店舗を指定してください。",
    htmlManage: "この通知を管理・一時停止",
    cancel: (url: string) => `iPhoneを手に入れましたか？いつでも解約できます：${url}`,
    htmlGotIt: "iPhoneを手に入れましたか？",
    htmlCancel: "いつでも解約できます",
    nudge: (url: string) => `このメールが届いたのは、お客様のアカウントで通知をオンにしたスマートフォンがないためです。スマートフォンの通知なら入荷から約3秒で届きます。ホーム画面からPickupCheckerを開き、「通知をオンにする」をタップしてください：${url}`,
    htmlNudge: (url: string) => `このメールが届いたのは、お客様のアカウントで通知をオンにしたスマートフォンがないためです。<b>スマートフォンの通知なら入荷から約3秒</b>で届きます。ホーム画面からPickupCheckerを開き、<b>通知をオンにする</b>をタップしてください。<a href="${url}" style="color:#0a7f3f">設定方法 →</a>`,
  },
  checkoutSubmit: (plan: string, limit: number, fastSec: number, checkSec: number, alertSec: number) => `${plan}：通知${limit}件。選んだ店舗は${fastSec}秒ごと（全店舗は${checkSec}秒ごと）にチェックし、入荷を確認してから約${alertSec}秒でプッシュ通知。月額、いつでも解約できます。`,
  stopped: {
    deviceWord: { ios: "iPhone", android: "Androidスマートフォン", desktop: "パソコン", other: "端末" },
    subject: (device: string) => `${device}への通知が止まりました。ホーム画面からPickupCheckerを開いてください`,
    gone: (device: string) => `${device}がPickupCheckerの通知を受け付けなくなりました（プッシュサービスから、登録が無効になったと報告がありました）。`,
    byEmail: "通知をオンに戻すまで、入荷通知はメールでお届けします。",
    reopenIos: "ホーム画面から（Safariではなく）PickupCheckerを開き、「マイ通知」ページで「通知をオンにする」をタップしてください。",
    reopenOther: "PickupCheckerを開き、「マイ通知」ページで「通知をオンにする」をタップしてください。",
    causes: "よくある原因：ホーム画面からアプリを削除した、設定で通知をオフにした、iPhoneを復元した。",
  },
  nudge: {
    subject: "iPhone Duoの入荷通知をスマートフォンで、入荷から約3秒で受け取る",
    intro: "PickupCheckerの通知がメールで届いているのは、お客様のアカウントで通知をオンにしたスマートフォンがないためです。メールは遅い経路です。iPhone Duoの入荷は通常1分ほどで売り切れますが、スマートフォンの通知は確認から約3秒で届きます。",
    howTitle: "1分以内にオンにできます：",
    stepsIos: ["iPhoneのSafariでpickupchecker.comを開き、共有ボタンから「ホーム画面に追加」をタップします。", "ホーム画面から（Safariではなく）PickupCheckerを開き、ログインします。", "アカウントページで「通知をオンにする」をタップし、「許可」を選びます。"],
    stepsOther: "Androidやパソコンの場合：pickupchecker.com/accountを開き、「通知をオンにする」をタップしてください。",
    after: "端末で通知をオンにするまでは、通知はメールで届き続けます。オンにした後は通知として届き、メールは止まります。",
    cta: (url: string) => `図解付きの設定ガイド：${url}`,
  },
  cancelled: {
    subject: (plan: string) => `PickupChecker ${plan}プランの解約が完了しました`,
    intro: (plan: string) => `PickupChecker ${plan}のサブスクリプションを解約しました。自動更新はされず、今後の請求もありません。`,
    until: (date: string) => `お支払い済みの期間が終わる${date}までは、通知はこれまでどおり届きます。その後は自動的に止まり、ほかに必要な操作はありません。`,
    resume: (url: string) => `気が変わった場合は、それまでにアカウントを開いて「サブスクリプションを再開」をタップしてください：${url}`,
    confirm: "このメールを解約の確認として保管してください。",
  },
};
