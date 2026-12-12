/**
 * 繁體中文（香港）: gear — the sections the iPhone Duo's pages have and the other tracked products' pages (Apple HomeView,
 * Apple TV 4K, Mac Studio) lacked until 2026-12-12 (English: dict/en/gear.tsx): a country's stock page (where it is now
 * by region, what it costs, three questions) and the restock-times pages of every place and version (星期, why every
 * store shows 「沒有貨」, how a restock is counted, what to do the moment a store lists it).
 *
 * `name` is the product as the page writes it ("Mac Studio", "Mac Studio M5 Max") and sits between half-width spaces;
 * `label` is a bare place noun, as in gearTimes. `c: Country` is English data: the country's name is cnOf(), its region
 * word rn() (common.tsx). Distances in kilometres, as views.tsx's nearMe. panDict (index.ts) spaces the strings; the
 * JSX writes its spaces itself. Only 15 s and 5 s intervals.
 */
import type { Dict } from "../en";
import { list } from "@/lib/i18n/format";
import { L, cnOf, n, rn } from "./common";

/** "4/6" (days with a restock / days tracked) → "追蹤的 6 日中，有 4 日". Anything else goes in as it is. */
const trackedDays = (s: string) => {
  const m = /^\s*(.+?)\s*(?:\/|of)\s*(.+?)\s*$/.exec(s);
  return m ? `追蹤的 ${m[2]} 日中，有 ${m[1]} 日` : `追蹤的日子中有 ${s}`;
};

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `${cnOf(c)}現時哪幾間 Apple Store 有 ${name}？`,
    nearLead: (o) => (o.k === 0
      ? `${cnOf(o.c)} ${n(o.n)} 間 Apple Store 現時都沒有開放 ${o.name} 取貨，所以「附近哪裏有貨」要看哪間分店先補貨。在你去得到的分店設定提醒，任何一間一上架，推送幾秒內發出。`
      : `${cnOf(o.c)} ${n(o.n)} 間 Apple Store 中，現時有 ${n(o.k)} 間可取貨 ${o.name}：${list(L, o.have.slice(0, 5).map((h) => `${h.store}${h.store.includes(h.city) ? "" : ` · ${h.city}`}${o.versions > 1 ? ` · ${n(o.versions)} 款中 ${n(h.configs)} 款` : ""}`))}${o.k > 5 ? `，另有 ${n(o.k - 5)} 間` : ""}。`),
    nearHead: (c) => [rn(c), "現時有貨分店"],
    nearCaption: (name, c) => `${cnOf(c)}各${rn(c)}的 ${name} 取貨現貨（最近一次檢查）`,
    nearMe: (name, _c, alert) => `想按你所在的位置排列每間分店，打開本頁的提醒設定，按「我附近」：距離按行車路線估算（公里），每間分店都附路線連結。[設定 ${name} 提醒](${alert})。`,
    priceH2: (name, c) => `${name} ${cnOf(c)}價錢是多少？`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Apple ${cnOf(o.c)}的價錢（${o.note}）：${o.tiers.map((t) => `${t.label} ${t.price}`).join("、")}。每間 Apple Store 都與 apple.com 同價。`
      : `${o.name} 在 Apple ${cnOf(o.c)}的價錢是 ${o.tiers[0]?.price ?? ""}（${o.note}），每間 Apple Store 和 apple.com 都一樣。`),
    priceHead: ["款式", "Apple 價錢"],
    priceCaption: (name, c) => `${name}：Apple ${cnOf(c)}價錢`,
    pickup: (name) => `店舖提取不另收費：在 apple.com 選擇店舖提取並訂購 ${name} 時付款，分店會在你揀選的時段為你保留。取貨時請帶同訂單確認及身份證明文件。`,
    faq: {
      priceQ: (name, c) => `${name} ${cnOf(c)}價錢是多少？`,
      taxQ: (name, c) => `${cnOf(c)}的 ${name} 價錢已包含稅項嗎？`,
      taxA: (o) => (o.c.cc === "hk"
        ? `香港不設銷售稅：Apple 的價錢（${o.name} 為 ${o.price}）就是你店舖提取時要付的金額。`
        : o.included
          ? `是：Apple ${cnOf(o.c)}的價錢已包含稅項（${o.note}），${o.name} 為 ${o.price}，店舖提取時付的就是這個金額。`
          : `不是：Apple ${cnOf(o.c)}的價錢（${o.name} 為 ${o.price}）${o.note}，稅項會在結帳時另外加上。`),
      reserveQ: (name, c) => `在${cnOf(c)}可以預留 ${name} 到店提取嗎？`,
      reserveA: (o) => `可以，只要有分店上架：在 apple.com 選擇店舖提取並訂購 ${o.name}，分店會在你揀選的時段為你保留。${o.k === 0 ? "現時沒有分店有貨，提醒就是搶先一步的方法。" : ""}`,
    },
  },

  times: {
    nav: { weekdays: "按星期", unavailable: "「沒有貨」", method: "計算方法", buying: "一上架怎樣做" },
    weekdaysH2: (name, label) => `${label}的 ${name} 星期幾最常補貨？`,
    weekdaysLead: (o) => <>{o.label}的 {o.name} 補貨最多的一日是 <b className="text-ink">{o.day}</b>：追蹤 {n(o.span)} 日以來的 {n(o.n)} 次補貨中，佔 {n(o.k)} 次。</>,
    weekdayHead: "星期",
    weekdaysNote: "以各分店自己的當地日子計算。至今補貨較多的星期只是一種規律，並非保證。",
    unavailableH2: (name) => `為何 apple.com 上每間分店的 ${name} 都顯示「沒有貨」？`,
    unavailableLead: (name) => `因為只有分店留有可出售的 ${name} 時，Apple 才會開放店舖提取，而大部分時間，你附近沒有一間分店有。`,
    unavailableBody: (o) => [
      "Apple 取貨頁面顯示「沒有貨」，意思是該分店在你揀選的時段沒有貨可以交給你。這是逐間分店判斷的：到貨只會出現在收到貨的那間分店。",
      o.median
        ? `補貨很少會等到你下一次手動查看：${o.label}的 ${o.name} 上架時間中位數約為 ${o.median}，之後 Apple 便再次顯示沒有貨。`
        : "補貨可能在你下一次手動查看前已經沒有了：上架只會維持到有人買光為止，本頁的計時記錄顯示至今維持了多久。",
      o.days
        ? `「沒有貨」說明不了明天：${o.label}${trackedDays(o.days)}最少有一次 ${o.name} 補貨。`
        : "「沒有貨」說明不了明天：它只反映你查看那一刻分店的情況。",
    ],
    methodH2: (name) => `PickupChecker 怎樣計算一次 ${name} 補貨？`,
    method: (o) => [
      `${o.label}每間 Apple Store 都直接在 Apple 自己的取貨頁面檢查：所有分店每 15 秒一次，有提醒的分店每 5 秒一次。`,
      `一次補貨，是指某款 ${o.name} 在一間分店由「沒有貨」變成可供取貨，並經兩次結果一致的檢查確認。`,
      "第一次見到某間分店有貨時不計算：那一刻沒有任何改變。",
      "某款售罄後兩分鐘內再上架，算同一次補貨，不算新的一次。",
      "鐘點和日期均為各分店自己的當地時間；上架時間由第一次見到有貨的檢查起計，到第一次不再見到的檢查為止。",
    ],
    buyingH2: (name) => `分店一上架 ${name}，我應該即時做甚麼？`,
    buyingLead: (name) => `即時在 apple.com 訂購：訂單完成後 ${name} 才會為你保留，在此之前，下一位買家隨時可以買走。`,
    buying: (o) => [
      o.many
        ? `打開提醒內的分店連結，或 apple.com 上的 ${o.name} 頁面，揀選該分店上架的款式。`
        : `打開提醒內的分店連結，或 apple.com 上的 ${o.name} 頁面。`,
      "選擇在該分店店舖提取，並揀最早的時段。",
      "立即付款：預先登入 Apple 帳戶並儲存付款方式，就能省去最容易令你錯過上架的步驟。",
      "在你揀選的時段帶同訂單確認及身份證明文件取貨。",
    ],
  },
};
