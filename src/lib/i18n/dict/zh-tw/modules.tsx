/**
 * 台灣中文：modules —— 補貨、門市與現貨模組。`label` 是頁面給的地點名詞（「台灣」「台北」「Apple 信義 A13」
 * 「這家店」），句子自己接上；數字到這裡是原始數字，在這裡加千分位。檢查間隔只寫 15 秒與 5 秒。
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import { colorLabel } from "../../places";
import { L, n, zs } from "./util";

const CHECK = "每 15 秒，有通知的門市每 5 秒";

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => zs(`${label}最近 ${days} 天還沒有補貨或售完紀錄，第一筆出現後圖表就會開始累積。`),
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      zs(`${label}最近 ${days} 天共補貨 ${n(restocks)} 次、售完 ${n(soldouts)} 次，分布在 ${activeDays} 個不同的日子。`),
    busiest: (day: string, restocks: number) => <>最多的一天是 <b className="text-ink">{day}</b>，共 {n(restocks)} 次。</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}：補貨 ${restocks} 次，售完 ${soldouts} 次`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}：補貨 ${restocks} · 售完 ${soldouts}`,
    legendRestocks: "補貨",
    legendSoldouts: "售完",
  },

  last24: {
    title: (label: string) => zs(`${label}過去 24 小時的 iPhone Duo 補貨`),
    asOf: (when: string) => `截至 ${when}`,
    localTime: (when: string) => `當地時間 ${when}`,
    anAppleStore: "一家 Apple 直營店",
    unknown: "暫時讀不到過去 24 小時的統計；本頁的即時現貨與補貨紀錄不受影響。",
    none: (label: string, asOf: string) => <><b className="text-ink">{zs(`${label}過去 24 小時沒有 iPhone Duo 補貨`)}</b>（截至 {asOf}）。</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>過去 24 小時，iPhone Duo <b className="text-ink">{zs(o.one ? `在${o.label}補貨 ${n(o.restocks)} 次` : `在${o.label} ${o.allStores} 家 Apple 直營店中的 ${o.withStores} 家補貨 ${n(o.restocks)} 次`)}</b>；最近一次：<b className="text-ink">{o.config}</b>{o.store != null && <>，在 {o.store}</>}，當地時間 {o.when}。</>
    ),
    tileRestocks: "確認補貨 · 24 小時",
    tileConfigsBack: "回補的規格",
    tileStores: (configs: number, allConfigs: number) => `有補貨的門市${configs ? ` · ${allConfigs} 種規格中 ${configs} 種` : ""}`,
    tileLatest: (config: string, store: string | null) => <>最近一次 · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>再之前一次 · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "沒有更早的補貨紀錄",
    caption: (label: string, asOf: string) => zs(`${label}各 iPhone Duo 規格過去 24 小時確認的補貨，截至 ${asOf}`),
    thConfig: "規格",
    thRestocks: "補貨",
    thStores: "門市",
    thLast: "上次補貨（當地時間）",
    thNow: "現在有貨",
    ofStores: (k: number, total: number) => `${total} 家中 ${k} 家`,
    noneIn24: "24 小時內沒有",
    yes: "有",
    no: "沒有",
    countedTitle: "補貨怎麼算",
    counted: "PickupChecker 自己檢查 apple.com 的門市取貨狀態：每家門市每 15 秒一次，有通知的門市每 5 秒一次。兩次檢查結果一致才記為補貨；第一次看到某家門市不算；其他追蹤網站的回報從不混入。",
    alert: (label: string | null) => zs(`設定${label != null ? `${label}的` : ""}補貨通知 → 下一次幾秒內就知道`),
  },

  clock: {
    none: (label: string, days: number) => zs(`${label}最近 ${days} 天還沒有補貨紀錄。`),
    thin: (total: number, label: string, days: number, dates: number | null) =>
      zs(`${label}最近 ${days} 天補貨 ${n(total)} 次${dates != null ? `（分布在 ${dates} 天）` : ""}，還太少，看不出規律。`),
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>{zs(`${label}最近 ${days} 天補貨 ${n(total)} 次，多半落在當地時間`)}<b className="text-ink">{hour}</b>前後{day ? <>，<b className="text-ink">{day}</b>最多</> : null}。</>
    ),
    byHour: (zone: string) => `依小時 · ${zone}`,
    byWeekday: "依星期",
    barReported: (k: number) => `（另有其他追蹤網站回報 ${k} 次）`,
    barReportedTitle: (bar: string, k: number) => `${bar}：其他追蹤網站回報 ${k} 次`,
    legendOurs: "PickupChecker 確認",
  },

  feed: {
    empty: "還沒有補貨紀錄。",
    available: "有現貨",
    soldOut: "已售完",
    soldOutAt: (time: ReactNode) => <>{time} 售完</>,
    since: (time: ReactNode) => <>{time} 上架</>,
    restockedAt: (time: ReactNode) => <>{time} 補貨</>,
    mapAria: (store: string) => zs(`在地圖上查看${store}`),
    map: "地圖",
    buyAria: (model: string, config: string) => `在 apple.com 購買 ${model} ${config}`,
    buy: "前往 apple.com 購買",
  },

  byConfig: {
    empty: (label: string, days: number) => zs(`${label}最近 ${days} 天還沒有任何規格補貨，所以還沒有排名。`),
    intro: (label: string, days: number) => zs(`${label}最近 ${days} 天補貨過的規格，次數多的在前。`),
    times: (k: number) => `${n(k)} 次`,
    alert: "通知我",
  },

  sellout: {
    typical: (label: string, band: string) => zs(`在${label}，iPhone Duo 補貨通常約 ${band}就賣完。`),
    half: (label: string, duration: string) => zs(`在${label}，一半的補貨在 ${duration}內就賣完。`),
    none: (label: string, days: number) => zs(`${label}最近 ${days} 天還沒有賣完的補貨。`),
    whatDuo: "iPhone Duo",
    whatAll: "所有 iPhone",
    definition: zs("上架時間是 Apple 取貨頁面把該規格顯示為可取貨的時間長度，以我們的兩次檢查為界；它不代表賣出幾支手機，也不代表你得多快。"),
    tileHalf: (what: string) => <>一半在這時間內賣完 · {what}</>,
    tileWithin30: "30 秒內賣完",
    tileWithin60: "1 分鐘內賣完",
    tileFastest: (k: number, days: number) => <>最快 · {days} 天內 {n(k)} 次售完</>,
    caption: (days: number) => `依機型，最近 ${days} 天`,
    thIphone: "iPhone",
    thSoldOut: "售完次數",
    thHalf: "一半賣完於",
    thWithin30: "≤ 30 秒",
    thWithin60: "≤ 1 分鐘",
    thFastest: "最快",
    each: "每一次補貨",
    barNote: (full: string) => `長條 = 上架秒數 · ${full}為滿格`,
    stillListed: (duration: string) => `仍在架上 · ${duration}`,
    approx: (range: string) => `≈ ${range}`,
    measuredTitle: "怎麼量的",
    measured: (estimated: boolean) =>
      `「45–60 秒內賣完」的意思是：我們第一次看到該規格上架後，45 秒那次檢查時它還在，60 秒那次檢查時已經沒了。有通知的門市每 5 秒檢查一次，其他門市每 15 秒一次，所以每個區間就是這麼寬${estimated ? "；標 ≈ 的是我們開始記錄「上一次檢查」之前的補貨，改以 15 秒一輪為界" : ""}。比一次檢查間隔還短的上架，可能在兩次檢查之間出現又消失，所以 30 秒內賣完的實際比例比這裡顯示的更高。`,
  },

  configTable: {
    title: "這家店的所有規格",
    titleAt: (store: string) => zs(`${store}的所有規格`),
    lookupOff: (hasRows: boolean) => `Apple 目前沒有開放這家門市的取貨查詢${hasRows ? "（下方是它最後一次的回應）" : ""}`,
    tracked: (k: number) => `追蹤 ${k} 種規格`,
    firstSweep: "第一輪檢查進行中，一分鐘內就會出現狀態",
    inStock: (k: number, total: number) => `${total} 款中 ${k} 款有現貨`,
    available: "有現貨",
    unavailable: "無現貨",
    noLookup: "不提供取貨查詢",
    notChecked: "尚未檢查",
    since: (ago: ReactNode) => <>{ago}上架</>,
    lastAvailable: (ago: ReactNode) => <>上次有貨：{ago}</>,
    neverHere: "這裡從未出現現貨",
    buy: "購買",
    alertAria: (model: string, config: string, store: string) => zs(`${store}有 ${model} ${config}時通知我`),
    alert: "通知我 →",
  },

  matrix: {
    store: "門市",
    checked: "檢查時間",
    cellTitle: (model: string, k: number, total: number) => `${model}：${total} 款中 ${k} 款有現貨`,
  },

  nearby: {
    duo: (short: string, k: number) => `${short} · ${k}`,
    noDuo: (short: string) => `無 ${short}`,
  },

  stockByModel: {
    availableNow: (k: number, total: number) => `${total} 款中現在有 ${k} 款`,
    noneNow: (total: number) => `${total} 款現在都沒有`,
    lookupOff: "Apple 目前沒有開放這裡的取貨查詢",
    notChecked: "尚未檢查",
    more: (k: number) => `+${k}`,
    checked: (ago: ReactNode) => <>檢查於 {ago}</>,
    alert: "通知我 →",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>檢查於 {ago} · {CHECK}</>,
    map: "在地圖上查看",
    alert: "設定這家的通知",
    alsoIn: (region: string) => zs(`${region}其他門市`),
    acrossLine: "州界另一側最近的門市",
    elsewhere: "其他地方最近的門市",
  },

  hours: {
    title: "營業時間",
    local: (zone: string) => `當地時間 · ${zone}`,
    today: (hours: string, week: string) => ` · 今日 ${hours} · ${week}`,
    directions: "路線",
    applePage: "apple.com 門市頁面",
    liveMap: "即時地圖",
    storePage: "門市頁面",
    closed: "休息",
    everyDay: (hours: string) => `每日 ${hours}`,
    openNow: (closes: string) => `營業中 · ${closes} 打烊`,
    opensAt: (opens: string) => `${opens} 開門`,
    closedToday: (next: string | null) => (next ? `今日休息 · ${next} 開門` : "今日休息"),
    closedNow: (next: string | null) => (next ? `已打烊 · ${next} 開門` : "已打烊"),
    nextOpen: (day: string | null, time: string) => `${day ?? "明天"} ${time}`,
  },

  liveStats: {
    inStock: "目前有現貨",
    storesWith: "有貨門市",
    lastCheck: "上次檢查",
    none: "—",
  },

  board: {
    summary: (k: number, stores: number, short: string) => `${stores} 家門市中有 ${k} 家有 ${short} 現貨`,
    lastCheck: (ago: ReactNode) => <>上次檢查 {ago}</>,
    firstSweep: "第一輪檢查進行中。",
    noneListed: (model: string, storage: string | null, color: string | null) => `目前沒有門市上架 ${model}${storage ? ` ${storage}` : ""}${color ? ` ${colorLabel(color, L)}` : ""}。`,
    more: (k: number) => `+${k}`,
    seen: (ago: ReactNode) => <>{ago}看到</>,
    loading: "載入現貨中",
  },
  duoNow: {
    eyebrow: (label: string) => zs(`${label}現在的 iPhone Duo 現貨`),
    /** 判斷句。`stamp` 是已格式化的日期時間；`list` 是有貨門市（storeItem）串起來。 */
    notNow: (o: { stamp: string; n: number; label: string }) => <><b className="text-ink">截至 {o.stamp} 沒有現貨</b>：{zs(`${o.label}的 ${n(o.n)} 家 Apple 直營店都沒有可取貨的 iPhone Duo`)}。</>,
    notNowOne: (o: { stamp: string; name: string }) => <><b className="text-ink">截至 {o.stamp} 沒有現貨</b>：{zs(`${o.name}沒有任何可取貨的 iPhone Duo 規格`)}。</>,
    inStock: (o: { stamp: string; k: number; n: number; label: string; list: ReactNode }) => <><b className="text-ink">截至 {o.stamp} 有現貨</b>：{zs(`${o.label}的 ${n(o.n)} 家 Apple 直營店中，有 ${n(o.k)} 家可以取貨 iPhone Duo`)}——{o.list}。</>,
    inStockOne: (o: { stamp: string; k: number; total: number; name: string; list: ReactNode }) => <><b className="text-ink">截至 {o.stamp} 有現貨</b>：{zs(`${o.name}的 ${n(o.total)} 種 iPhone Duo 規格中，有 ${n(o.k)} 種可以取貨`)}——{o.list}。</>,
    storeItem: (store: ReactNode, configs: number, ago: string | null) => <>{store}（{n(configs)} 種規格{ago ? `，${ago}上架` : ""}）</>,
    configItem: (config: string, ago: string | null) => <>{config}{ago ? `（${ago}上架）` : ""}</>,
    lastIn: (o: { config: string; store: ReactNode | null; when: string; lasted: string | null }) => <>上次有貨：<b className="text-ink">{o.config}</b>{o.store != null && <>，在 {o.store}</>}，{o.when}{o.lasted ? <>（{o.lasted}）</> : null}。</>,
    neverYet: (label: string, since: string) => zs(`自 ${since} 開始追蹤以來，${label}還沒有確認過的 iPhone Duo 補貨。`),
    others: (o: { pro: number; max: number; one: boolean; configs: number }) => (o.one ? `這家店的 iPhone 18 Pro 有 ${n(o.configs)} 種規格中的 ${n(o.pro)} 種可以取貨，18 Pro Max 有 ${n(o.max)} 種。` : `iPhone 18 Pro 在其中 ${n(o.pro)} 家有貨，18 Pro Max 在 ${n(o.max)} 家。`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>截至 {o.stamp}：{zs(`${o.name}在最近一分鐘內回應了我們的檢查`)}。</>
        : <>截至 {o.stamp}：{zs(`${o.name}最近一分鐘沒有回應`)}——狀態不明，不算作售完。</>)
      : <>截至 {o.stamp}：{n(o.total)} 家門市中有 {n(o.fresh)} 家在最近一分鐘內回應{o.stale > 0 ? `；${n(o.stale)} 家沒有最新回應——狀態不明，不算作售完` : ""}。</>),
    evidenceNone: (o) => zs(o.one
      ? `${o.name}還沒有回應任何檢查——狀態不明，不算作售完。`
      : `${n(o.total)} 家門市都還沒有回應檢查——狀態不明，不算作售完。`),
    howCounted: (o) => {
      const base = "兩次回應一致才算補貨（第一次看到某家門市時的狀態不算）；上架時間落在最後一次仍看到該規格的檢查與第一次不再看到的檢查之間。依計畫，有通知的門市每 5 秒檢查一次，所有門市每 15 秒一次";
      const lanes = [
        o.fast && `有通知門市的間隔中位數 ${o.fast.p50}（p95 ${o.fast.p95}，${n(o.fast.n)} 次${o.fast.slow ? "，比計畫慢" : ""}）`,
        o.round && `完整一輪 ${o.round.p50}（p95 ${o.round.p95}，${n(o.round.n)} 輪${o.round.slow ? "，比計畫慢" : ""}）`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return `${base}。`;
      const win = o.win.days ? `最近 ${n(o.win.days)} 天` : `最近 ${n(o.win.hours ?? 1)} 小時`;
      return `${base}；${win}實測：${lanes.join("，")}。`;
    },
    howLink: "我們怎麼量測 →",
    sec: (v) => `${v} 秒`,
    technique: "PickupChecker 逐家 Apple 直營店查詢 Apple 的門市取貨供應狀況：有會員通知的門市每 5 秒一次，所有門市每 15 秒一次。兩次回應一致才算補貨（第一次看到某家門市時的狀態不算）；上架時間落在最後一次仍看到該規格的檢查與第一次不再看到的檢查之間。",
    tShare: (range: string) => `的補貨落在 ${range}`,
    tBusiest: (count: number) => `補貨最多的一小時 · ${n(count)} 次`,
    tHalf: "上架時間中位數",
    tSince: (date: string) => `${date} 起確認的補貨`,
    tToday: "今天到目前為止",
    mostOften: (config: string, k: number, total: number) => `最常補貨：${config}（${n(total)} 次中 ${n(k)} 次）`,
    zone: (tz: string | null): string => (void tz, "當地時間"),
    factsTitle: (label) => zs(`重點數據：${label}的 iPhone Duo`),
    fN: (o) => <>{zs(`PickupChecker 自${o.since}起在${o.one ? o.label : `${o.label}的 ${n(o.stores)} 家 Apple 直營店`}確認了 `)}<b className="text-ink">{n(o.n)}</b>{zs(` 次 iPhone Duo 補貨，分布在 ${n(o.days)} 個不同日子。`)}</>,
    fShare: (o) => <>{zs(`${o.label}自${o.since}起的 ${n(o.n)} 次 iPhone Duo 補貨中，`)}<b className="text-ink">{o.pct}</b>{zs(` 落在${o.zone}${o.range}；補貨最多的一小時是${o.busiest}（${n(o.busiestN)} 次）。`)}</>,
    fTooFew: (o) => zs(`${o.label}在 ${n(o.days)} 天內確認的 iPhone Duo 補貨共 ${n(o.n)} 次，次數還太少，說不出通常的時段；PickupChecker 要在 ${n(o.minDays)} 個不同日子累積 ${n(o.min)} 次補貨才會標出。`),
    fMedian: (o) => <>{zs(`${o.label}的 iPhone Duo 在 Apple 取貨頁面上架時間的中位數約 `)}<b className="text-ink">{o.median}</b>{zs(`（自${o.since}起計時的 ${n(o.n)} 次）。`)}</>,
    fTop: (o) => <>{zs(`${o.label}最常補貨的 iPhone Duo 規格是 `)}<b className="text-ink">{o.config}</b>{zs(`：自${o.since}起 ${n(o.n)} 次補貨中占 ${n(o.k)} 次（${o.pct}）。`)}</>,
    fToday: (o) => (o.n > 0
      ? <>{zs(`今天（${o.date}，當地時間）到目前為止，PickupChecker 在${o.label}確認了 `)}<b className="text-ink">{n(o.n)}</b>{zs(" 次 iPhone Duo 補貨。")}</>
      : <>{zs(`今天（${o.date}，當地時間）到目前為止，${o.label}還沒有確認過的 iPhone Duo 補貨。`)}</>),
    hourByHour: "每小時、每家門市 →",
    lastThree: (k: number, label: string) => zs(k === 1 ? `${label}最近一次 iPhone Duo 補貨` : `${label}最近 ${n(k)} 次 iPhone Duo 補貨`),
    secs: (x: number) => `${n(x)} 秒`,
    mins: (x: number) => `${n(x)} 分鐘`,
    listedRange: (low: string, high: string) => `上架 ${low}–${high}`,
    listedAbout: (x: string) => `上架約 ${x}`,
    stillListed: (x: string) => `仍在架上（${x}）`,
    ago: (x: string) => `${x}前`,
    alerts: (o: { sent: number; stores: number; total: number; days: number; label: string; one: boolean }) => zs(o.one
      ? `過去 ${n(o.days)} 天，PickupChecker 針對${o.label}的 iPhone Duo 補貨，向會員發出 ${n(o.sent)} 則通知。`
      : `過去 ${n(o.days)} 天，PickupChecker 針對${o.label} ${n(o.total)} 家 Apple 直營店中 ${n(o.stores)} 家的 iPhone Duo 補貨，向會員發出 ${n(o.sent)} 則通知。`),
    alertMe: (label: string) => zs(`設定${label}的補貨通知`),
    unknown: "暫時讀不到補貨規律；本頁的即時現貨不受影響。",
    allModels: (o: { n: number; days: number; peak: string | null }) => `三款 iPhone 合計：${n(o.days)} 天內補貨 ${n(o.n)} 次${o.peak ? `，最多在 ${o.peak} 前後` : ""}。`,
  },
  /**
   * GearNow: the same block as duoNow with the product as a parameter. `name` is the product as the page writes it; it
   * begins with "Apple" or "Mac" ("Apple TV 4K", "Mac Studio M5 Max") and zs() sets the space after it. `store` is the
   * store's name. `total` is how many versions (款式) the page covers — an Apple HomeView's style and finish, a Mac
   * Studio's chip ("M5 Max", "M5 Ultra", which also arrive as `config`); at 1 the sentence names the product itself.
   */
  gearNow: {
    eyebrow: (name, label) => zs(`${label}現在的 ${name}現貨`),
    notNow: (o) => <><b className="text-ink">截至 {o.stamp} 沒有現貨</b>：{zs(o.n === 1 ? `${o.label}的 Apple 直營店沒有可取貨的 ${o.name}` : `${o.label}的 ${n(o.n)} 家 Apple 直營店都沒有可取貨的 ${o.name}`)}。</>,
    notNowOne: (o) => <><b className="text-ink">截至 {o.stamp} 沒有現貨</b>：{zs(o.total > 1 ? `${o.store}沒有任何可取貨的 ${o.name}款式` : `${o.store}沒有可取貨的 ${o.name}`)}。</>,
    inStock: (o) => <><b className="text-ink">截至 {o.stamp} 有現貨</b>：{zs(`${o.label}的 ${n(o.n)} 家 Apple 直營店中，有 ${n(o.k)} 家可以取貨 ${o.name}`)}——{o.list}。</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">截至 {o.stamp} 有現貨</b>：{zs(`${o.store}的 ${n(o.total)} 種 ${o.name}款式中，有 ${n(o.k)} 種可以取貨`)}——{o.list}。</>
      : <><b className="text-ink">截至 {o.stamp} 有現貨</b>：{zs(`${o.store}有可取貨的 ${o.name}`)}。</>),
    storeItem: (store, configs, total) => (total > 1 ? <>{store}（{n(total)} 種款式中 {n(configs)} 種）</> : <>{store}</>),
    neverYet: (o) => zs(`自 ${o.since} 開始追蹤以來，${o.label}還沒有確認過的 ${o.name}補貨。`),
    factsTitle: (name, label) => zs(`重點數據：${label}的 ${name}`),
    fN: (o) => <>{zs(`PickupChecker 自${o.since}起在${o.one ? o.label : `${o.label}的 ${n(o.stores)} 家 Apple 直營店`}確認了 `)}<b className="text-ink">{n(o.n)}</b>{zs(` 次 ${o.name}補貨，分布在 ${n(o.days)} 個不同日子。`)}</>,
    fShare: (o) => <>{zs(`${o.label}自${o.since}起的 ${n(o.n)} 次 ${o.name}補貨中，`)}<b className="text-ink">{o.pct}</b>{zs(` 落在${o.zone}${o.range}；補貨最多的一小時是${o.busiest}（${n(o.busiestN)} 次）。`)}</>,
    fTooFew: (o) => zs(`${o.label}在 ${n(o.days)} 天內確認的 ${o.name}補貨共 ${n(o.n)} 次，次數還太少，說不出通常的時段；PickupChecker 要在 ${n(o.minDays)} 個不同日子累積 ${n(o.min)} 次補貨才會標出。`),
    fMedian: (o) => <>{zs(`${o.label}的 ${o.name}在 Apple 取貨頁面上架時間的中位數約 `)}<b className="text-ink">{o.median}</b>{zs(`（自${o.since}起計時的 ${n(o.n)} 次）。`)}</>,
    fTop: (o) => <>{zs(`${o.label}最常補貨的 ${o.name}款式是 `)}<b className="text-ink">{o.config}</b>{zs(`：自${o.since}起 ${n(o.n)} 次補貨中占 ${n(o.k)} 次（${o.pct}）。`)}</>,
    fToday: (o) => (o.n > 0
      ? <>{zs(`今天（${o.date}，當地時間）到目前為止，PickupChecker 在${o.label}確認了 `)}<b className="text-ink">{n(o.n)}</b>{zs(` 次 ${o.name}補貨。`)}</>
      : <>{zs(`今天（${o.date}，當地時間）到目前為止，${o.label}還沒有確認過的 ${o.name}補貨。`)}</>),
    /** `price` 已格式化；`note` 是該國的稅別說明。 */
    fPrice: (o) => <>{zs(`${o.name}的 Apple 售價是 `)}<b className="text-ink">{o.price}</b>{zs(`（${o.note}），每家 Apple 直營店和 apple.com 都一樣。`)}</>,
    lastThree: (k, name, label) => zs(k === 1 ? `${label}最近一次 ${name}補貨` : `${label}最近 ${n(k)} 次 ${name}補貨`),
    /** 門市頁：門市地址、營業時間與路線上方的標題。 */
    storeTitle: (store) => zs(`在${store}取貨：地址與營業時間`),
  },
  /**
   * GearTimesPage: the restock-times page of the other tracked products (Apple HomeView, Apple TV 4K, Mac Studio) in one
   * place (a country, a region, a city) — its title, headings, table words, questions and link labels. `name` begins
   * with "Apple" or "Mac"; `label` is a bare place noun; zs() adds the spaces between Chinese and Latin text. No check
   * interval, nothing about prices.
   */
  gearTimes: {
    /** <title> without the site name; `titleShort` when `title` runs too long. */
    title: (name, label) => zs(`${label}的 ${name}什麼時候補貨？每小時統計`),
    titleShort: (name, label) => zs(`${label}的 ${name}什麼時候補貨？`),
    h1: (name, label) => zs(`${label}的 ${name}什麼時候補貨？`),
    crumb: "補貨時段",
    /** Meta description. `n` = 0 before the first confirmed restock; `pct` and `range` only once a usual hour is known. */
    description: (o) => zs(o.n === 0
      ? `自${o.since}起，${o.label}還沒有確認過的 ${o.name}補貨。PickupChecker 一確認補貨，就會依小時、依日期、依 Apple 直營店列在這裡。`
      : o.pct && o.range
        ? `${o.label}自${o.since}起確認的 ${n(o.n)} 次 ${o.name}補貨中，${o.pct} 落在門市當地時間${o.range}。每小時、每天、每家門市都列出來。`
        : `${o.label}自${o.since}起確認了 ${n(o.n)} 次 ${o.name}補貨，分布在 ${n(o.days)} 個不同日子：依小時、依日期、依 Apple 直營店整理，全部來自 PickupChecker 自己對 Apple 取貨頁面的檢查。`),
    updated: (stamp, since) => <>更新於 {stamp} · {zs(`自${since}起追蹤`)}</>,
    h2: {
      now: (name, label) => zs(`${label}現在有 ${name}現貨嗎？`),
      hours: (name, label) => zs(`${label}的 ${name}通常幾點補貨？`),
      days: (name, label) => zs(`${label}的 ${name}哪幾天補過貨？`),
      stores: (name, label) => zs(`${label}哪幾家 Apple 直營店最常補貨 ${name}？`),
      places: (name, label) => zs(`${label}哪些地方最常補貨 ${name}？`),
      versions: (name, label) => zs(`${label}哪一種 ${name}款式最常補貨？`),
      lasts: (name, label) => zs(`${label}的 ${name}補貨後會上架多久？`),
      elsewhere: (name) => zs(`其他地方的 ${name}什麼時候補貨？`),
      otherVersions: (name) => zs(`每種 ${name}款式什麼時候補貨？`),
      more: (name) => zs(`關於 ${name}，還有什麼可以看？`),
    },
    nav: { now: "現在", hours: "時段", days: "每日", stores: "依門市", places: "依地區", versions: "依款式", lasts: "上架多久", faq: "常見問題" },
    daysLead: (o) => <>{zs(`自${o.since}起的 `)}<b className="text-ink">{n(o.tracked)} 天中有 {n(o.days)} 天</b>{zs(`，${o.label}至少有一次確認過的 ${o.name}補貨。`)}</>,
    /** `who` is a store or a place (a link). */
    most: (o) => <>{zs(`${o.label}確認過的 ${o.name}補貨，最多的是 `)}<b className="text-ink">{o.who}</b>{zs(`：${n(o.n)} 次中占 ${n(o.k)} 次。`)}</>,
    lastsTooFew: (o) => zs(o.n === 0
      ? `${o.label}還沒有任何一次 ${o.name}補貨量到從上架到售完的時間；PickupChecker 要累積 ${n(o.min)} 次計時才會標出中位數。`
      : `${o.label}到目前有 ${n(o.n)} 次 ${o.name}補貨量到從上架到售完的時間；PickupChecker 要累積 ${n(o.min)} 次計時才會標出中位數。`),
    head: {
      hour: "當地時段", restocks: "補貨次數", share: "占比", date: "日期", stores: "門市", busiest: "最忙時段",
      store: "Apple 直營店", city: "城市", place: "地區", version: "款式", last: "上次補貨", now: "現在有貨的門市",
    },
    soFar: "到目前",
    localNote: "時段與日期都是各門市的當地時間。",
    faq: {
      scheduleQ: (name, label) => zs(`${label}的 ${name}有固定的補貨時間表嗎？`),
      /** `fact` is the page's first Key fact, a full sentence. */
      scheduleA: (fact) => zs(`沒有：Apple 不公布門市的補貨時間表。${fact}這些是 PickupChecker 自己在 Apple 取貨頁面確認到的紀錄，不是下一次補貨的保證。`),
      whenQ: (name, label) => zs(`${label}的 ${name}，應該幾點查？`),
      whenA: (o) => zs(`如果要自己手動查，在${o.zone}${o.range}就開著 apple.com、選好門市取貨：到目前 ${o.pct} 的補貨都落在這個時段。其他時間交給通知來盯。`),
      whenNone: (o) => zs(`${o.label}還沒有通常的時段：PickupChecker 要在 ${n(o.minDays)} 個不同日子累積 ${n(o.min)} 次補貨才會標出。在那之前，替你到得了的門市設定通知，讓通知全天候替你盯。`),
      sinceQ: (name, label) => zs(`${label}的 ${name}從什麼時候開始追蹤？`),
      sinceA: (o) => zs(`自${o.since}起。本頁每個數字都寫明根據幾次補貨：通常的時段要在 ${n(o.minDays)} 個不同日子累積 ${n(o.min)} 次補貨才會標出，上架時間中位數要有 ${n(o.medianMin)} 次計時才會標出。`),
      alertQ: (name, label) => zs(`${label}的 ${name}補貨時，可以收到通知嗎？`),
      alertA: (name) => zs(`可以。選好 ${name}和你到得了的 Apple 直營店，其中一家一上架可取貨，PickupChecker 就立刻送出推播。接著由你自己在 apple.com 下單並選擇門市取貨；PickupChecker 是獨立網站，與 Apple 沒有任何關係。`),
      /** Answered with duoNow.technique. */
      countQ: (name) => zs(`一次 ${name}補貨是怎麼算的？`),
    },
    links: {
      live: (name, label) => zs(`${label}的 ${name}即時現貨`),
      times: (name, label) => zs(`${label}的 ${name}補貨時段`),
    },
    ld: {
      name: (name, label) => zs(`${label} Apple 直營店的 ${name}補貨時段`),
      variables: ["門市當地小時", "當地日期", "Apple 直營店", "款式", "確認的補貨次數", "售完前上架的秒數"],
    },
  },
};
