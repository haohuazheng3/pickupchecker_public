/**
 * 台灣中文：gear —— iPhone Duo 的頁面有、其他追蹤產品（Apple HomeView、Apple TV 4K、Mac Studio）的頁面到 2026-12-12
 * 才補上的段落（英文 dict/en/gear.tsx）：各國的現貨頁（依地區的現貨、價格、三個問題），以及各地點、各款式的補貨時段頁
 * （星期、為什麼每家都顯示「無法取貨」、怎麼計算補貨、門市一上架該做什麼）。
 *
 * `name` 是頁面上的產品名（「Mac Studio」「Mac Studio M5 Max」）；`label` 和 gearTimes 一樣是不帶介詞的地點名詞
 * （「台灣」「台北市」）。`c: Country` 是英文資料：國名用 util 的 cn，地區層級用 regionZh。距離以公里計（同 views.tsx
 * 的 nearMe）。zs() 補中英之間的空格。檢查間隔只寫 15 秒與 5 秒。
 */
import type { Country } from "@/lib/apple/countries";
import type { Dict } from "../en";
import { list } from "../../format";
import { L, cn, n, regionZh, zs } from "./util";

const C = (c: Country) => cn(c.cc);
/** 「4/6」（有補貨的天數／追蹤天數）→「追蹤的 6 天中，有 4 天」。形式不同就照原樣放進句子。 */
const trackedDays = (s: string) => {
  const m = /^\s*(.+?)\s*(?:\/|of)\s*(.+?)\s*$/.exec(s);
  return m ? `追蹤的 ${m[2]} 天中，有 ${m[1]} 天` : `追蹤的日子中有 ${s}`;
};

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => zs(`${C(c)}現在哪幾家 Apple 直營店有 ${name}？`),
    nearLead: (o) => zs(o.k === 0
      ? `${C(o.c)}的 ${n(o.n)} 家 Apple 直營店目前都沒有上架 ${o.name}門市取貨，所以「我附近哪家有」問的其實是哪家先補貨。在你到得了的門市設好通知，一上架，推播幾秒內就發出。`
      : `${C(o.c)}的 ${n(o.n)} 家 Apple 直營店中，現在有 ${n(o.k)} 家可以取貨 ${o.name}：${list(L, o.have.slice(0, 5).map((h) => {
        const note = [...(h.store.includes(h.city) ? [] : [h.city]), ...(o.versions > 1 ? [`${n(o.versions)} 種款式中 ${n(h.configs)} 種`] : [])];
        return note.length ? `${h.store}（${note.join("，")}）` : h.store;
      }))}${o.k > 5 ? `，另外還有 ${n(o.k - 5)} 家` : ""}。`),
    nearHead: (c) => [regionZh(c), "有貨門市"],
    nearCaption: (name, c) => zs(`${C(c)}各${regionZh(c)}的 ${name}門市取貨現貨（上次檢查）`),
    nearMe: (name, _c, alert) => zs(`想依你的位置排出每家門市的遠近，打開本頁的通知設定並點「我附近」：距離以公里計、依道路估算，每家門市都附導航連結。[設定 ${name}補貨通知](${alert})。`),
    priceH2: (name, c) => zs(`${name}在${C(c)}多少錢？`),
    priceLead: (o) => zs(o.tiers.length > 1
      ? `Apple 在${C(o.c)}的售價（${o.note}）：${o.tiers.map((t) => `${t.label} ${t.price}`).join("、")}。每家 Apple 直營店的價格都和 apple.com 一樣。`
      : `${o.name}在${C(o.c)}的 Apple 售價是 ${o.tiers[0]?.price ?? ""}（${o.note}），每家 Apple 直營店和 apple.com 都一樣。`),
    priceHead: ["款式", "Apple 售價"],
    priceCaption: (name, c) => zs(`${name}：Apple 在${C(c)}的售價`),
    pickup: (name) => zs(`門市取貨不另收費：在 apple.com 選擇門市取貨並訂購 ${name}時付款，門市會依你選的時段替你保留。取貨時記得帶訂單確認信和身分證件。`),
    faq: {
      priceQ: (name, c) => zs(`${name}在${C(c)}多少錢？`),
      taxQ: (name, c) => zs(`${C(c)}的 ${name}售價含稅嗎？`),
      taxA: (o) => zs(o.included
        ? `含稅：Apple 在${C(o.c)}的售價已經${o.note}，${o.name}是 ${o.price}，門市取貨時付的就是這個金額。`
        : `不含稅：Apple 在${C(o.c)}的售價（${o.name}是 ${o.price}）為${o.note}價格，稅金會在結帳時另外加上。`),
      reserveQ: (name, c) => zs(`在${C(c)}可以預約 ${name}門市取貨嗎？`),
      reserveA: (o) => zs(`可以，只要有門市上架：在 apple.com 選擇門市取貨並訂購 ${o.name}，門市會依你選的時段替你保留。${o.k === 0 ? "現在沒有門市上架，想搶第一，就先設好通知。" : ""}`),
    },
  },

  times: {
    nav: { weekdays: "依星期", unavailable: "「無法取貨」", method: "怎麼計算", buying: "上架時怎麼做" },
    weekdaysH2: (name, label) => zs(`${label}的 ${name}星期幾最常補貨？`),
    weekdaysLead: (o) => <>{zs(`${o.label}的 ${o.name}補貨最多的一天是`)}<b className="text-ink">{o.day}</b>{zs(`：追蹤 ${n(o.span)} 天以來的 ${n(o.n)} 次補貨中，占了 ${n(o.k)} 次。`)}</>,
    weekdayHead: "星期",
    weekdaysNote: "以各門市自己的當地日期計算。到目前補貨較多的星期只是一種規律，不是保證。",
    unavailableH2: (name) => zs(`為什麼 apple.com 上每家門市的 ${name}都顯示「無法取貨」？`),
    unavailableLead: (name) => zs(`因為只有在門市留有可販售的 ${name}時，Apple 才會開放門市取貨，而大多數時候，你附近沒有任何一家門市有。`),
    unavailableBody: (o) => [
      zs("Apple 取貨頁面上的「目前無法取貨」，意思是那家門市在你選的時段沒有貨可以交給你。這是一家一家分開判斷的：到貨只會出現在收到貨的那家門市。"),
      o.median
        ? zs(`補貨很少等得到你下一次手動查看：${o.label}的 ${o.name}上架時間中位數約 ${o.median}，之後 Apple 就又顯示沒貨。`)
        : zs("補貨可能在你下一次手動查看前就沒了：上架只會持續到有人買光為止，本頁的計時紀錄會告訴你到目前持續了多久。"),
      o.days
        ? zs(`「無法取貨」說明不了明天：${o.label}${trackedDays(o.days)}至少補過一次 ${o.name}。`)
        : zs("「無法取貨」說明不了明天：它只描述你查看那一刻的門市狀態。"),
    ],
    methodH2: (name) => zs(`PickupChecker 怎麼計算一次 ${name}補貨？`),
    method: (o) => [
      zs(`${o.label}的每家 Apple 直營店都直接在 Apple 自己的取貨頁面上檢查：所有門市每 15 秒一次，有通知的門市每 5 秒一次。`),
      zs(`一次補貨，是指某個 ${o.name}款式在一家門市從「無法取貨」變成可以取貨，並經兩次結果一致的檢查確認。`),
      "第一次看到某家門市有貨時不算：那時什麼都沒有改變。",
      "某個款式賣完後兩分鐘內又上架，算同一次補貨，不算新的一次。",
      "時間與日期都是各門市的當地時間；上架時間從第一次看到有貨的檢查算起，到第一次不再看到的檢查為止。",
    ],
    buyingH2: (name) => zs(`門市一上架 ${name}，我該馬上做什麼？`),
    buyingLead: (name) => zs(`立刻在 apple.com 下單：訂單送出後 ${name}才會替你保留，在那之前，下一位買家隨時可能買走。`),
    buying: (o) => [
      o.many
        ? zs(`打開通知裡的門市連結，或 apple.com 上的 ${o.name}頁面，選擇那家門市上架的款式。`)
        : zs(`打開通知裡的門市連結，或 apple.com 上的 ${o.name}頁面。`),
      "選擇在那家門市取貨，並選最早的時段。",
      zs("馬上付款：事先登入 Apple 帳號並存好付款方式，就能省掉最容易讓你錯過上架的步驟。"),
      "在你選的時段帶著訂單確認信和身分證件取貨。",
    ],
  },
};
