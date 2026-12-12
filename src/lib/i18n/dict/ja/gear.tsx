/**
 * 日本語: gear — iPhone Duoのページにあって、ほかの追跡製品（Apple HomeView、Apple TV 4K、Mac Studio）のページに
 * 2026-12-12まで欠けていた節（英語 dict/en/gear.tsx）：国別の在庫ページ（地域別の在庫、価格、3つの質問）と、
 * 各地域・各種類の入荷時間ページ（曜日、「受け取り不可」の理由、入荷の数え方、在庫が出た瞬間にすること）。
 *
 * `name` はページに出る製品名（「Mac Studio」「Mac Studio M5 Max」）。`label` は gearTimes と同じく助詞なしの場所の
 * 名詞句（「オハイオ州」「日本」）で、助詞はこちらで付ける。`c: Country` は英語データ：国名は countryLabel、地域の
 * 呼び方は views.tsx と同じ日本語の対応表で書く。距離は km（views.tsx の nearMe と同じ）。チェック間隔は15秒と5秒のみ。
 */
import type { Country } from "@/lib/apple/countries";
import { list, num } from "@/lib/i18n/format";
import { countryLabel } from "@/lib/i18n/places";
import type { Dict } from "../en";

const L = "ja" as const;
const N = (n: number) => num(L, n);
const country = (c: Pick<Country, "cc">) => countryLabel(c.cc, L);
/** 店舗をまとめる単位（views.tsx と同じ対応表）。 */
const NOUN: Record<string, string> = { state: "州", province: "州", area: "エリア", department: "県", prefecture: "都道府県", emirate: "首長国", canton: "州", region: "地域", county: "県", city: "市" };
const noun = (c: Country) => NOUN[c.regionNoun ?? "area"] ?? "エリア";
/** 「4/6」（入荷のあった日／追跡日数）→「追跡した6日のうち4日」。形が違えばそのまま添える。 */
const trackedDays = (s: string) => {
  const m = /^\s*(.+?)\s*(?:\/|of)\s*(.+?)\s*$/.exec(s);
  return m ? `追跡した${m[2]}日のうち${m[1]}日` : `追跡した日のうち${s}`;
};

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `いま${name}の在庫がある${country(c)}のアップルストアは？`,
    nearLead: (o) => (o.k === 0
      ? `いま${o.name}を店頭受け取りできる店舗は、${country(o.c)}のアップルストア${N(o.n)}店舗のうち1店舗もありません。つまり「近く」の答えは、どの店舗に先に入荷するか次第です。行ける店舗に入荷通知を設定しておけば、在庫が出てから数秒でプッシュ通知を送信します。`
      : `いま${country(o.c)}のアップルストア${N(o.n)}店舗中${N(o.k)}店舗で、${o.name}を店頭受け取りできます：${list(L, o.have.slice(0, 5).map((h) => {
        const where = h.store.includes(h.city) ? [] : [h.city];
        const kinds = o.versions > 1 ? [`${N(o.versions)}種類中${N(h.configs)}種類`] : [];
        const note = [...where, ...kinds];
        return note.length ? `${h.store}（${note.join("・")}）` : h.store;
      }))}${o.k > 5 ? `、ほか${N(o.k - 5)}店舗` : ""}。`),
    nearHead: (c) => [noun(c), "いま在庫のある店舗"],
    nearCaption: (name, c) => `${country(c)}の${noun(c)}別の${name}受け取り在庫（前回のチェック時点）`,
    nearMe: (name, _c, alert) => `現在地から全店舗を近い順に並べるなら、このページの入荷通知の設定を開いて「現在地から探す」をタップ。距離は道のりのkm（推定）で、各店舗から経路を開けます。[${name}の入荷通知を設定](${alert})。`,
    priceH2: (name, c) => `${country(c)}での${name}の価格は？`,
    priceLead: (o) => (o.tiers.length > 1
      ? `${country(o.c)}でのAppleの価格は${o.note}で、${list(L, o.tiers.map((t) => `${t.label}が${t.price}`))}です。どのアップルストアでも、apple.comと同じ価格です。`
      : `${country(o.c)}での${o.name}のAppleの価格は${o.note}で${o.tiers[0]?.price ?? ""}、どのアップルストアでもapple.comでも同じです。`),
    priceHead: ["種類", "Appleの価格"],
    priceCaption: (name, c) => `${name}：${country(c)}でのAppleの価格`,
    pickup: (name) => `店頭受け取りに追加料金はかかりません。apple.comで「受け取り」を選んで${name}を注文するときに支払い、店舗は選んだ受け取り時間帯まで確保してくれます。受け取りには、ご注文の確認と身分証明書を持参してください。`,
    faq: {
      priceQ: (name, c) => `${country(c)}での${name}の価格は？`,
      taxQ: (name, c) => `${country(c)}の${name}の価格は税込みですか？`,
      taxA: (o) => (o.included
        ? `はい。${country(o.c)}でのAppleの価格は${o.note}で、${o.name}なら${o.price}です。店頭受け取りで支払うのも、この金額です。`
        : `いいえ。${country(o.c)}でのAppleの価格は${o.note}で、${o.name}なら${o.price}です。税は購入手続きで加算されます。`),
      reserveQ: (name, c) => `${country(c)}で${name}の店頭受け取りを予約できますか？`,
      reserveA: (o) => `はい、店舗に在庫が出ればできます。apple.comで「受け取り」を選んで${o.name}を注文すると、選んだ受け取り時間帯まで店舗が確保します。${o.k === 0 ? "いまはどの店舗にも在庫がないので、一番乗りしたいなら入荷通知です。" : ""}`,
    },
  },

  times: {
    nav: { weekdays: "曜日別", unavailable: "「受け取り不可」", method: "数え方", buying: "在庫が出たら" },
    weekdaysH2: (name, label) => `${label}で${name}の入荷が最も多いのは何曜日？`,
    weekdaysLead: (o) => <>{o.label}で{o.name}の入荷が最も多いのは<b className="text-ink">{o.day}</b>で、追跡した{N(o.span)}日間の{N(o.n)}回中{N(o.k)}回です。</>,
    weekdayHead: "曜日",
    weekdaysNote: "曜日は各店舗の現地時間で数えています。これまで入荷が多い曜日は傾向であって、約束ではありません。",
    unavailableH2: (name) => `apple.comで、どの店舗も${name}が「受け取り不可」なのはなぜ？`,
    unavailableLead: (name) => `Appleが店頭受け取りを表示するのは、店舗に販売用の${name}が確保されている間だけで、たいていの時間、近くの店舗にはそれがないからです。`,
    unavailableBody: (o) => [
      "Appleの受け取りページの「受け取り不可」は、選んだ時間帯にその店舗で渡せる在庫がない、という意味です。判定は店舗ごとで、入荷はそれを受け取った店舗にだけ表示されます。",
      o.median
        ? `入荷が、手で次に確認するまで待ってくれることはまずありません。${o.label}の${o.name}の在庫表示は、中央値で約${o.median}でAppleの表示から再び消えています。`
        : "入荷は、手で次に確認する前に消えていることがあります。在庫表示は誰かが買い切るまでしか続かず、どれだけ続いたかはこのページの計測が示しています。",
      o.days
        ? `「受け取り不可」は、明日のことまでは示しません。${o.label}では、${trackedDays(o.days)}に${o.name}の入荷が1回以上ありました。`
        : "「受け取り不可」は、明日のことまでは示しません。わかるのは、確認したその瞬間の店舗の状態だけです。",
    ],
    methodH2: (name) => `PickupCheckerは${name}の入荷をどう数えている？`,
    method: (o) => [
      `${o.label}の全アップルストアを、Appleの受け取りページそのものでチェックしています：全店舗は15秒ごと、通知の設定された店舗は5秒ごとです。`,
      `入荷とは、ある店舗で${o.name}のいずれかの種類が「受け取り不可」から受け取り可能に変わり、それを一致した2回のチェックで確認したものです。`,
      "店舗で初めて在庫を確認したときは数えません。そのとき何かが変わったわけではないからです。",
      "完売してから2分以内に戻った種類は、新しい入荷ではなく同じ入荷として扱います。",
      "時刻と日付はいずれも各店舗の現地時間です。在庫表示の時間は、最初に在庫を確認したチェックから、在庫がなくなったことを確認した最初のチェックまでです。",
    ],
    buyingH2: (name) => `店舗に${name}の在庫が出たら、すぐに何をすればいい？`,
    buyingLead: (name) => `すぐにapple.comで注文してください。${name}があなたのために確保されるのは注文が完了してからで、それまでは次の人が買えてしまいます。`,
    buying: (o) => [
      o.many
        ? `通知にある店舗のリンク、またはapple.comの${o.name}のページを開き、その店舗にある種類を選びます。`
        : `通知にある店舗のリンク、またはapple.comの${o.name}のページを開きます。`,
      "その店舗での店頭受け取りと、いちばん早い受け取り時間帯を選びます。",
      "すぐに支払います。あらかじめAppleアカウントにサインインし、支払い方法を登録しておけば、在庫を逃す原因になる手順を省けます。",
      "選んだ時間帯に、ご注文の確認と身分証明書を持って受け取ります。",
    ],
  },
};
