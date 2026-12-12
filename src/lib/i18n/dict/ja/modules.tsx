/**
 * 日本語: modules — 入荷・店舗・在庫のモジュール（src/components/{restocks,stores,stock}）。
 * `label` は場所を表す名詞句（「東京」「Apple 銀座」「この店舗」「日本」）で届く。助詞はこちらで付ける。
 * 数値は生の値で届くので num() で整形する。所要時間・時刻・日付・割合は整形済み。チェック間隔は15秒と5秒のみ。
 */
import type { ReactNode } from "react";
import { num } from "@/lib/i18n/format";
import type { Dict } from "../en";

const N = (n: number) => num("ja", n);
/** 「日」→「日曜」、それ以外（「明日」など）はそのまま。 */
const dayWord = (day: string) => (day.length === 1 ? `${day}曜` : day);
const CHECK = "15秒ごと、通知設定店舗は5秒ごと";

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => `過去${N(days)}日間、${label}の入荷・完売の記録はありません。最初の記録からグラフが埋まっていきます。`,
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      `過去${N(days)}日間の${label}：入荷${N(restocks)}回・完売${N(soldouts)}回、記録のあった日は${N(activeDays)}日。`,
    busiest: (day: string, restocks: number) => <>最も多かったのは<b className="text-ink">{day}</b>の{N(restocks)}回です。</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}：入荷${N(restocks)}回、完売${N(soldouts)}回`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}：入荷${N(restocks)}回 · 完売${N(soldouts)}回`,
    legendRestocks: "入荷",
    legendSoldouts: "完売",
  },

  last24: {
    title: (label: string) => `${label}のiPhone Duo入荷：過去24時間`,
    asOf: (when: string) => `${when}時点`,
    localTime: (when: string) => `現地時間 ${when}`,
    anAppleStore: "アップルストア",
    unknown: "過去24時間の件数をいま読み込めませんでした。このページのライブ在庫と入荷履歴には影響ありません。",
    none: (label: string, asOf: string) => <><b className="text-ink">過去24時間、{label}でiPhone Duoの入荷はありません</b>（{asOf}時点）。</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>過去24時間で、iPhone Duoは<b className="text-ink">{o.one ? `${o.label}で${N(o.restocks)}回` : `${o.label}のアップルストア${N(o.allStores)}店舗中${N(o.withStores)}店舗で計${N(o.restocks)}回`}</b>入荷しました。最新は<b className="text-ink">{o.config}</b>{o.store != null && <>（{o.store}）</>}、現地時間{o.when}です。</>
    ),
    tileRestocks: "確認済みの入荷 · 24時間",
    tileConfigsBack: "再入荷した構成",
    tileStores: (configs: number, allConfigs: number) => `入荷のあった店舗${configs ? ` · ${N(allConfigs)}構成中${N(configs)}構成` : ""}`,
    tileLatest: (config: string, store: string | null) => <>最新 · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>その前の入荷 · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "それ以前の入荷記録なし",
    caption: (label: string, asOf: string) => `${label}のiPhone Duo、構成別の確認済み入荷（過去24時間・${asOf}時点）`,
    thConfig: "構成",
    thRestocks: "入荷",
    thStores: "店舗",
    thLast: "最新の入荷（現地時間）",
    thNow: "現在の在庫",
    ofStores: (n: number, total: number) => `${N(total)}店舗中${N(n)}`,
    noneIn24: "24時間なし",
    yes: "あり",
    no: "なし",
    countedTitle: "入荷のカウント方法",
    counted: "PickupCheckerが自らapple.comの店頭受け取り在庫をチェックしています。全店舗を15秒ごと、通知の設定された店舗は5秒ごと。入荷は2回のチェックが一致したときだけ記録し、ある店舗を初めて確認したときの在庫は数えません。他サイトの報告は一切混ぜていません。",
    alert: (label: string | null) => `${label != null ? `${label}の` : ""}入荷通知を設定 → 次の入荷は数秒でお知らせ`,
  },

  clock: {
    none: (label: string, days: number) => `過去${N(days)}日間、${label}の入荷記録はまだありません。`,
    thin: (total: number, label: string, days: number, dates: number | null) =>
      `過去${N(days)}日間の${label}の入荷は${N(total)}回${dates != null ? `（${N(dates)}日間）` : ""}。傾向を判断するにはまだ少なすぎます。`,
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>過去{N(days)}日間の{label}の入荷は{N(total)}回。多くは現地時間の<b className="text-ink">{hour}</b>ごろ{day ? <>で、最も多い曜日は<b className="text-ink">{day}</b></> : null}です。</>
    ),
    byHour: (zone: string) => `時間帯別 · ${zone}`,
    byWeekday: "曜日別",
    barReported: (n: number) => `（他サイトの報告 +${N(n)}）`,
    barReportedTitle: (bar: string, n: number) => `${bar}：他サイトの報告 ${N(n)}件`,
    legendOurs: "PickupCheckerが確認",
  },

  feed: {
    empty: "入荷の記録はまだありません。",
    available: "在庫あり",
    soldOut: "在庫切れ",
    soldOutAt: (time: ReactNode) => <>{time}に完売</>,
    since: (time: ReactNode) => <>{time}から</>,
    restockedAt: (time: ReactNode) => <>{time}に入荷</>,
    mapAria: (store: string) => `${store}を地図で表示`,
    map: "地図",
    buyAria: (model: string, config: string) => `apple.comで${model} ${config}を購入`,
    buy: "apple.comで購入",
  },

  byConfig: {
    empty: (label: string, days: number) => `過去${N(days)}日間、${label}で入荷した構成はないため、ランキングはまだありません。`,
    intro: (label: string, days: number) => `過去${N(days)}日間に${label}で入荷した構成を、多い順に。`,
    times: (n: number) => `${N(n)}回`,
    alert: "入荷通知",
  },

  sellout: {
    typical: (label: string, band: string) => `${label}のiPhone Duoの入荷は、通常約${band}で完売しました。`,
    half: (label: string, duration: string) => `${label}の入荷の半数は、${duration}以内に完売しました。`,
    none: (label: string, days: number) => `過去${N(days)}日間、${label}で完売した入荷はまだありません。`,
    whatDuo: "iPhone Duo",
    whatAll: "全iPhone",
    definition: "表示時間とは、Appleの店頭受け取りページがその構成を受け取り可能と表示していた時間で、私たちの2回のチェックの間で決まります。売れた台数や、どれだけ急ぐ必要があるかを示すものではありません。",
    tileHalf: (what: string) => <>半数が完売するまで · {what}</>,
    tileWithin30: "30秒以内に完売",
    tileWithin60: "1分以内に完売",
    tileFastest: (n: number, days: number) => <>最速 · 完売した入荷{N(n)}回・{N(days)}日間</>,
    caption: (days: number) => `iPhone別、過去${N(days)}日間`,
    thIphone: "iPhone",
    thSoldOut: "完売",
    thHalf: "半数が完売",
    thWithin30: "≤ 30秒",
    thWithin60: "≤ 1分",
    thFastest: "最速",
    each: "入荷ごとの記録",
    barNote: (full: string) => `バー＝在庫があった秒数 · ${full}で最大`,
    stillListed: (duration: string) => `在庫あり継続中 · ${duration}`,
    approx: (range: string) => `≈ ${range}`,
    measuredTitle: "測定方法",
    measured: (estimated: boolean) =>
      `「45〜60秒で完売」とは、最初に在庫を確認してから45秒後のチェックではまだ在庫があり、60秒後のチェックではなくなっていた、という意味です。通知の設定された店舗は5秒ごと、それ以外の店舗は15秒ごとにチェックするので、それが各範囲の幅になります${estimated ? "。≈ は最後のチェック時刻を記録し始める前の入荷で、代わりに15秒のチェック周期で範囲を区切っています" : ""}。チェック1回分より短い在庫は2回のチェックの間に出て消えることがあるため、30秒以内に完売した実際の割合は、表示より高くなります。`,
  },

  configTable: {
    title: "この店舗の全構成",
    titleAt: (store: string) => `${store}の全構成`,
    lookupOff: (hasRows: boolean) => `現在、この店舗ではAppleが店頭受け取りの在庫照会を提供していません${hasRows ? "（以下は最後に得られた回答です）" : ""}`,
    tracked: (n: number) => `${N(n)}構成をチェック中`,
    firstSweep: "初回チェック中：1分以内に状況が表示されます",
    inStock: (n: number, total: number) => `${N(total)}構成中${N(n)}構成に在庫`,
    available: "受け取り可能",
    unavailable: "受け取り不可",
    noLookup: "在庫照会なし",
    notChecked: "未チェック",
    since: (ago: ReactNode) => <>{ago}から</>,
    lastAvailable: (ago: ReactNode) => <>最後の在庫：{ago}</>,
    neverHere: "この店舗では在庫を確認したことがありません",
    buy: "購入",
    alertAria: (model: string, config: string, store: string) => `${store}で${model} ${config}が受け取り可能になったら通知`,
    alert: "通知 →",
  },

  matrix: {
    store: "店舗",
    checked: "チェック",
    cellTitle: (model: string, n: number, total: number) => `${model}：${N(total)}構成中${N(n)}構成が受け取り可能`,
  },

  nearby: {
    duo: (short: string, n: number) => `${short} · ${N(n)}`,
    noDuo: (short: string) => `${short}なし`,
  },

  stockByModel: {
    availableNow: (n: number, total: number) => `いま${N(total)}構成中${N(n)}構成が受け取り可能`,
    noneNow: (total: number) => `現在${N(total)}構成とも在庫なし`,
    lookupOff: "現在、この店舗ではAppleが受け取り在庫の照会を提供していません",
    notChecked: "未チェック",
    more: (n: number) => `+${N(n)}`,
    checked: (ago: ReactNode) => <>{ago}にチェック</>,
    alert: "通知 →",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>{ago}にチェック · {CHECK}</>,
    map: "地図で表示",
    alert: "この店舗で入荷通知",
    alsoIn: (region: string) => `${region}のほかの店舗`,
    acrossLine: "州境の向こうの近い店舗",
    elsewhere: "ほかの近い店舗",
  },

  hours: {
    title: "営業時間",
    local: (zone: string) => `現地時間 · ${zone}`,
    today: (hours: string, week: string) => ` · 本日 ${hours} · ${week}`,
    directions: "経路",
    applePage: "apple.comの店舗ページ",
    liveMap: "在庫マップ",
    storePage: "店舗ページ",
    closed: "休業",
    everyDay: (hours: string) => `毎日 ${hours}`,
    openNow: (closes: string) => `営業中 · ${closes}閉店`,
    opensAt: (opens: string) => `${opens}開店`,
    closedToday: (next: string | null) => (next ? `本日休業 · ${next}に開店` : "本日休業"),
    closedNow: (next: string | null) => (next ? `営業時間外 · ${next}に開店` : "営業時間外"),
    nextOpen: (day: string | null, time: string) => `${day == null ? "明日" : dayWord(day)} ${time}`,
  },

  liveStats: {
    inStock: "現在の在庫",
    storesWith: "在庫のある店舗",
    lastCheck: "最終チェック",
    none: "—",
  },

  board: {
    summary: (n: number, stores: number, short: string) => `${N(stores)}店舗中${N(n)}店舗に${short}の在庫あり`,
    lastCheck: (ago: ReactNode) => <>最終チェック {ago}</>,
    firstSweep: "初回チェック中です。",
    noneListed: (model: string, storage: string | null, color: string | null) => `現在、${model}${storage ? ` ${storage}` : ""}${color ? `（${color}）` : ""}の在庫がある店舗はありません。`,
    more: (n: number) => `+${N(n)}`,
    seen: (ago: ReactNode) => <>{ago}に確認</>,
    loading: "在庫を読み込み中",
  },
  duoNow: {
    eyebrow: (label: string) => `${label}のiPhone Duo在庫：現在`,
    /** 判定文。`stamp` は整形済みの日時、`list` は在庫のある店舗（storeItem）を連結したもの。 */
    notNow: (o: { stamp: string; n: number; label: string }) => <><b className="text-ink">{o.stamp}時点で在庫なし</b>：{o.label}のアップルストア{N(o.n)}店舗はいずれも、iPhone Duoを店頭受け取りで扱っていません。</>,
    notNowOne: (o: { stamp: string; name: string }) => <><b className="text-ink">{o.stamp}時点で在庫なし</b>：{o.name}では、店頭受け取りできるiPhone Duoの構成はありません。</>,
    inStock: (o: { stamp: string; k: number; n: number; label: string; list: ReactNode }) => <><b className="text-ink">{o.stamp}時点で在庫あり</b>：{o.label}のアップルストア{N(o.n)}店舗中{N(o.k)}店舗で、iPhone Duoを店頭受け取りできます — {o.list}。</>,
    inStockOne: (o: { stamp: string; k: number; total: number; name: string; list: ReactNode }) => <><b className="text-ink">{o.stamp}時点で在庫あり</b>：{o.name}では、iPhone Duo全{N(o.total)}構成中{N(o.k)}構成を店頭受け取りできます — {o.list}。</>,
    storeItem: (store: ReactNode, configs: number, ago: string | null) => <>{store}（{N(configs)}構成{ago ? `・${ago}から表示` : ""}）</>,
    configItem: (config: string, ago: string | null) => <>{config}{ago ? `（${ago}から表示）` : ""}</>,
    lastIn: (o: { config: string; store: ReactNode | null; when: string; lasted: string | null }) => <>最後の在庫：<b className="text-ink">{o.config}</b>{o.store != null && <>（{o.store}）</>}、{o.when}{o.lasted ? <>（{o.lasted}）</> : null}。</>,
    neverYet: (label: string, since: string) => `${since}に追跡を始めて以来、${label}で確認済みのiPhone Duo入荷はまだありません。`,
    others: (o: { pro: number; max: number; one: boolean; configs: number }) => (o.one ? `この店舗ではiPhone 18 Proが${N(o.configs)}構成中${N(o.pro)}構成、18 Pro Maxが${N(o.max)}構成で受け取り可能です。` : `iPhone 18 Proはそのうち${N(o.pro)}店舗、18 Pro Maxは${N(o.max)}店舗で受け取り可能です。`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>{o.stamp}時点：{o.name}は直近1分以内にチェックに応答しました。</>
        : <>{o.stamp}時点：{o.name}から直近1分以内の応答がありません。状態は不明で、在庫切れとは数えていません。</>)
      : <>{o.stamp}時点：{N(o.total)}店舗中{N(o.fresh)}店舗が直近1分以内に応答しました。{o.stale > 0 ? `${N(o.stale)}店舗は最新の応答がなく、状態不明のため在庫切れとは数えていません。` : ""}</>),
    evidenceNone: (o) => (o.one
      ? `${o.name}からはまだチェックへの応答がありません。状態は不明で、在庫切れとは数えていません。`
      : `${N(o.total)}店舗のいずれからも、まだチェックへの応答がありません。状態は不明で、在庫切れとは数えていません。`),
    howCounted: (o) => {
      const base = "入荷は2回の応答が一致したときだけ数えます（初めて確認したときの在庫は除外）。表示時間は、その構成がまだ見えていた最後のチェックと、見えなくなった最初のチェックの間で決まります。チェックの予定間隔は、通知のある店舗で5秒、全店舗で15秒です。";
      const lanes = [
        o.fast && `通知のある店舗の間隔は中央値${o.fast.p50}（p95 ${o.fast.p95}、${N(o.fast.n)}回${o.fast.slow ? "、予定より遅い" : ""}）`,
        o.round && `全店舗の1巡は${o.round.p50}（p95 ${o.round.p95}、${N(o.round.n)}巡${o.round.slow ? "、予定より遅い" : ""}）`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return base;
      const win = o.win.days ? `直近${N(o.win.days)}日間` : `直近${N(o.win.hours ?? 1)}時間`;
      return `${base}${win}の実測では、${lanes.join("、")}でした。`;
    },
    howLink: "計測方法 →",
    sec: (v) => `${v}秒`,
    technique: "PickupCheckerは各アップルストアについて、Appleの店頭受け取りの在庫状況を照会しています。会員の通知がある店舗は5秒ごと、全店舗は15秒ごとです。入荷は2回の応答が一致したときだけ数え（初めて確認したときの在庫は除外）、表示時間はその構成がまだ見えていた最後のチェックと、見えなくなった最初のチェックの間で決まります。",
    tShare: (range: string) => `入荷のうち${range}の割合`,
    tBusiest: (count: number) => `最多の時間帯 · ${N(count)}回`,
    tHalf: "表示時間の中央値",
    tSince: (date: string) => `${date}以降の確認済み入荷`,
    tToday: "今日これまで",
    mostOften: (config: string, k: number, n: number) => `最多は${config}（${N(n)}回中${N(k)}回）`,
    zone: (tz: string | null): string => (void tz, "現地時間"),
    factsTitle: (label) => `要点：${label}のiPhone Duo`,
    fN: (o) => <>PickupCheckerが{o.since}以降に{o.one ? o.label : `${o.label}のアップルストア${N(o.stores)}店舗`}で確認したiPhone Duoの入荷は<b className="text-ink">{N(o.n)}回</b>、入荷があった日は{N(o.days)}日です。</>,
    fShare: (o) => <>{o.since}以降の{o.label}でのiPhone Duo入荷{N(o.n)}回のうち、<b className="text-ink">{o.pct}</b>は{o.zone}{o.range}の間でした。最も多い時間帯は{o.busiest}（{N(o.busiestN)}回）です。</>,
    fTooFew: (o) => `${o.label}で確認したiPhone Duoの入荷は${N(o.days)}日間で${N(o.n)}回です。いつもの時間帯を示すにはまだ少なく、PickupCheckerは${N(o.minDays)}日以上で${N(o.min)}回以上そろってから示します。`,
    fMedian: (o) => <>{o.label}のiPhone DuoがAppleの店頭受け取りページに表示されていた時間の中央値は<b className="text-ink">約{o.median}</b>です（{o.since}以降に計測した{N(o.n)}回）。</>,
    fTop: (o) => <>{o.label}で最も多く入荷したiPhone Duoの構成は<b className="text-ink">{o.config}</b>で、{o.since}以降の{N(o.n)}回中{N(o.k)}回（{o.pct}）です。</>,
    fToday: (o) => (o.n > 0
      ? <>今日（{o.date}、現地時間）はこれまでに、PickupCheckerが{o.label}でiPhone Duoの入荷を<b className="text-ink">{N(o.n)}回</b>確認しています。</>
      : <>今日（{o.date}、現地時間）は、{o.label}でのiPhone Duoの入荷をまだ確認していません。</>),
    hourByHour: "時間帯別・全店舗 →",
    lastThree: (n: number, label: string) => (n === 1 ? `${label}での直近のiPhone Duo入荷` : `${label}での直近${N(n)}回のiPhone Duo入荷`),
    secs: (n: number) => `${N(n)}秒`,
    mins: (n: number) => `${N(n)}分`,
    listedRange: (low: string, high: string) => `${low}〜${high}表示`,
    listedAbout: (x: string) => `約${x}表示`,
    stillListed: (x: string) => `現在も表示中（${x}）`,
    ago: (x: string) => `${x}前`,
    alerts: (o: { sent: number; stores: number; total: number; days: number; label: string; one: boolean }) => (o.one
      ? `過去${N(o.days)}日間、PickupCheckerは${o.label}のiPhone Duo入荷について、会員に${N(o.sent)}件の通知を送りました。`
      : `過去${N(o.days)}日間、PickupCheckerは${o.label}のアップルストア${N(o.total)}店舗中${N(o.stores)}店舗のiPhone Duo入荷について、会員に${N(o.sent)}件の通知を送りました。`),
    alertMe: (label: string) => `${label}の入荷通知を設定`,
    unknown: "入荷パターンをいま読み込めませんでした。このページのライブ在庫には影響ありません。",
    allModels: (o: { n: number; days: number; peak: string | null }) => `iPhone全3機種：${N(o.days)}日間で${N(o.n)}回入荷${o.peak ? `、最も多いのは${o.peak}ごろ` : ""}。`,
  },
  /**
   * GearNow: the conclusion block that opens a page of the tracked products other than the iPhone Duo (Apple HomeView,
   * Apple TV 4K, Mac Studio). The sentences of duoNow with the product passed as `name`; it begins with "Apple" or
   * "Mac" ("Mac Studio", "Mac Studio M5 Max") and nothing here depends on how it begins or ends. `store` is the store's
   * name alone. `total` is how many versions (種類) the page covers — an Apple HomeView's style and finish, a Mac
   * Studio's chip ("M5 Max", "M5 Ultra", which also arrive as `config`); at 1 the sentence names the product itself and
   * never says 「1種類中1種類」.
   */
  gearNow: {
    eyebrow: (name, label) => `${label}の${name}在庫：現在`,
    notNow: (o) => <><b className="text-ink">{o.stamp}時点で在庫なし</b>：{o.n === 1 ? `${o.label}のアップルストアは` : `${o.label}のアップルストア${N(o.n)}店舗はいずれも`}、{o.name}を店頭受け取りで扱っていません。</>,
    notNowOne: (o) => <><b className="text-ink">{o.stamp}時点で在庫なし</b>：{o.total > 1 ? `${o.store}では、店頭受け取りできる${o.name}の種類はありません。` : `${o.store}は、${o.name}を店頭受け取りで扱っていません。`}</>,
    inStock: (o) => <><b className="text-ink">{o.stamp}時点で在庫あり</b>：{o.label}のアップルストア{N(o.n)}店舗中{N(o.k)}店舗で、{o.name}を店頭受け取りできます — {o.list}。</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">{o.stamp}時点で在庫あり</b>：{o.store}では、{o.name}全{N(o.total)}種類中{N(o.k)}種類を店頭受け取りできます — {o.list}。</>
      : <><b className="text-ink">{o.stamp}時点で在庫あり</b>：{o.store}では、{o.name}を店頭受け取りできます。</>),
    /** 在庫のある店舗の一覧の1件。ページが複数の種類を扱うときだけ、その店舗にある種類の数を添える。 */
    storeItem: (store, configs, total) => (total > 1 ? <>{store}（{N(total)}種類中{N(configs)}種類）</> : <>{store}</>),
    neverYet: (o) => `${o.since}に追跡を始めて以来、${o.label}で確認済みの${o.name}入荷はまだありません。`,
    factsTitle: (name, label) => `要点：${label}の${name}`,
    fN: (o) => <>PickupCheckerが{o.since}以降に{o.one ? o.label : `${o.label}のアップルストア${N(o.stores)}店舗`}で確認した{o.name}の入荷は<b className="text-ink">{N(o.n)}回</b>、入荷があった日は{N(o.days)}日です。</>,
    fShare: (o) => <>{o.since}以降の{o.label}での{o.name}入荷{N(o.n)}回のうち、<b className="text-ink">{o.pct}</b>は{o.zone}{o.range}の間でした。最も多い時間帯は{o.busiest}（{N(o.busiestN)}回）です。</>,
    fTooFew: (o) => `${o.label}で確認した${o.name}の入荷は${N(o.days)}日間で${N(o.n)}回です。いつもの時間帯を示すにはまだ少なく、PickupCheckerは${N(o.minDays)}日以上で${N(o.min)}回以上そろってから示します。`,
    fMedian: (o) => <>{o.label}の{o.name}がAppleの店頭受け取りページに表示されていた時間の中央値は<b className="text-ink">約{o.median}</b>です（{o.since}以降に計測した{N(o.n)}回）。</>,
    fTop: (o) => <>{o.label}で最も多く入荷した{o.name}の種類は<b className="text-ink">{o.config}</b>で、{o.since}以降の{N(o.n)}回中{N(o.k)}回（{o.pct}）です。</>,
    fToday: (o) => (o.n > 0
      ? <>今日（{o.date}、現地時間）はこれまでに、PickupCheckerが{o.label}で{o.name}の入荷を<b className="text-ink">{N(o.n)}回</b>確認しています。</>
      : <>今日（{o.date}、現地時間）は、{o.label}での{o.name}の入荷をまだ確認していません。</>),
    /** `price` は整形済みの価格、`note` はその国の税の注記（「税込」など）。 */
    fPrice: (o) => <>{o.name}のAppleでの価格は<b className="text-ink">{o.price}</b>（{o.note}）で、どのアップルストアでもapple.comでも同じです。</>,
    lastThree: (n, name, label) => (n === 1 ? `${label}での直近の${name}入荷` : `${label}での直近${N(n)}回の${name}入荷`),
    /** 店舗ページ：その店舗の住所・営業時間・経路の上に置く見出し。 */
    storeTitle: (store) => `${store}で受け取る：住所と営業時間`,
  },
  /**
   * GearTimesPage: the restock-times page of the other tracked products (Apple HomeView, Apple TV 4K, Mac Studio) in one
   * place (a country, a region, a city) — its title, headings, table words, questions and link labels. `name` begins
   * with "Apple" or "Mac"; `label` is the bare place noun and takes its particle here. No check interval, nothing about
   * prices.
   */
  gearTimes: {
    /** <title> without the site name; `titleShort` when `title` runs too long. */
    title: (name, label) => `${label}で${name}が入荷するのはいつ？時間帯別の記録`,
    titleShort: (name, label) => `${label}で${name}が入荷するのはいつ？`,
    h1: (name, label) => `${label}で${name}が入荷するのはいつ？`,
    crumb: "入荷時間",
    /** Meta description. `n` = 0 before the first confirmed restock; `pct` and `range` only once a usual hour is known. */
    description: (o) => (o.n === 0
      ? `${o.since}以降、${o.label}で確認済みの${o.name}入荷はまだありません。入荷はPickupCheckerが確認するたびに、時間帯別・日別・アップルストア別でこのページに加わります。`
      : o.pct && o.range
        ? `${o.since}以降に${o.label}で確認した${o.name}の入荷${N(o.n)}回のうち、${o.pct}は店舗の現地時間${o.range}の間でした。時間帯別・日別・店舗別にまとめています。`
        : `${o.since}以降に${o.label}で確認した${o.name}の入荷は${N(o.n)}回、入荷があった日は${N(o.days)}日です。PickupCheckerがAppleの店頭受け取りページを自らチェックした記録を、時間帯別・日別・アップルストア別にまとめています。`),
    updated: (stamp, since) => <>更新：{stamp} · {since}から追跡</>,
    h2: {
      now: (name, label) => `いま${label}で${name}の在庫はある？`,
      hours: (name, label) => `${label}で${name}が入荷するのは何時ごろ？`,
      days: (name, label) => `${label}で${name}が入荷したのはどの日？`,
      stores: (name, label) => `${label}で${name}の入荷が多いアップルストアは？`,
      places: (name, label) => `${label}のどこで${name}の入荷が多い？`,
      versions: (name, label) => `${label}で入荷が多い${name}の種類は？`,
      lasts: (name, label) => `${label}では、入荷した${name}の在庫表示はどれくらい続く？`,
      elsewhere: (name) => `ほかの地域で${name}が入荷するのはいつ？`,
      otherVersions: (name) => `${name}の種類ごとの入荷はいつ？`,
      more: (name) => `${name}について、ほかに見られる情報は？`,
    },
    nav: { now: "現在", hours: "時間帯", days: "日別", stores: "店舗別", places: "地域別", versions: "種類別", lasts: "表示時間", faq: "よくある質問" },
    daysLead: (o) => <>{o.since}以降の<b className="text-ink">{N(o.tracked)}日のうち{N(o.days)}日</b>で、{o.label}での{o.name}の入荷を1回以上確認しています。</>,
    /** `who` is a store or a place (a link). */
    most: (o) => <>{o.label}で確認した{o.name}の入荷が最も多いのは<b className="text-ink">{o.who}</b>で、{N(o.n)}回中{N(o.k)}回です。</>,
    lastsTooFew: (o) => (o.n === 0
      ? `${o.label}の${o.name}で、入荷から完売までの時間を計測できた回はまだありません。PickupCheckerは、計測が${N(o.min)}回そろってから中央値を示します。`
      : `${o.label}の${o.name}で、入荷から完売までの時間を計測できたのはこれまでに${N(o.n)}回です。PickupCheckerは、計測が${N(o.min)}回そろってから中央値を示します。`),
    head: {
      hour: "現地時間", restocks: "入荷", share: "割合", date: "日付", stores: "店舗", busiest: "最多の時間帯",
      store: "アップルストア", city: "都市", place: "地域", version: "種類", last: "最新の入荷", now: "現在在庫のある店舗",
    },
    soFar: "ここまで",
    localNote: "時刻と日付は、いずれも各店舗の現地時間です。",
    faq: {
      scheduleQ: (name, label) => `${label}での${name}の入荷に、決まったスケジュールはある？`,
      /** `fact` is the page's first Key fact, a full sentence. */
      scheduleA: (fact) => `いいえ。Appleは店舗の入荷スケジュールを公表していません。${fact}これらはPickupCheckerがAppleの店頭受け取りページで自ら確認した記録で、次の入荷を約束するものではありません。`,
      whenQ: (name, label) => `${label}の${name}は、何時にチェックすればいい？`,
      whenA: (o) => `自分で確認するなら、${o.zone}${o.range}の間、店頭受け取りを選んだ状態でapple.comを開いておきましょう。これまでの入荷の${o.pct}がこの時間帯でした。それ以外の時間は、入荷通知が見張ります。`,
      whenNone: (o) => `${o.label}では、いつもの時間帯はまだ示せません。PickupCheckerは、${N(o.minDays)}日以上で${N(o.min)}回以上の入荷がそろってから示します。それまでは、行ける店舗に入荷通知を設定しておけば、24時間の見張りを任せられます。`,
      sinceQ: (name, label) => `${label}の${name}は、いつから追跡している？`,
      sinceA: (o) => `${o.since}からです。このページの数値にはすべて、もとになった入荷の回数を添えています。いつもの時間帯は${N(o.minDays)}日以上で${N(o.min)}回以上の入荷がそろってから、表示時間の中央値は計測が${N(o.medianMin)}回そろってから示します。`,
      alertQ: (name, label) => `${label}で${name}が入荷したら、通知を受け取れる？`,
      alertA: (name) => `はい。${name}と、行けるアップルストアを選んでおくと、そのうちの1店舗で店頭受け取りできるようになった瞬間に、PickupCheckerがプッシュ通知を送ります。購入はご自身でapple.comから、店頭受け取りを選んで行います。PickupCheckerはAppleと提携していない独立したサービスです。`,
      /** Answered with duoNow.technique. */
      countQ: (name) => `${name}の入荷はどうやって数えている？`,
    },
    links: {
      live: (name, label) => `${label}の${name}ライブ在庫`,
      times: (name, label) => `${label}の${name}入荷時間`,
    },
    ld: {
      name: (name, label) => `${label}のアップルストアにおける${name}の入荷時間`,
      variables: ["店舗の現地時間（時）", "現地の日付", "アップルストア", "種類", "確認済みの入荷回数", "完売までの表示秒数"],
    },
  },
};
