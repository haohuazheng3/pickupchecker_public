/**
 * 한국어 문구: gear — iPhone Duo 페이지에는 있고 다른 추적 제품(Apple HomeView, Apple TV 4K, Mac Studio) 페이지에는
 * 2026-12-12까지 없던 부분(영어 dict/en/gear.tsx): 나라별 재고 페이지(지역별 재고, 가격, 질문 세 개)와 지역·종류별
 * 재입고 시간 페이지(요일, 모든 매장이 ‘픽업 불가’인 이유, 재입고를 세는 방법, 재고가 뜬 순간 할 일).
 *
 * `name`은 페이지에 나오는 제품 이름("Mac Studio", "Mac Studio M5 Max")이고, 받침에 따라 바뀌는 조사(을/를, 이/가,
 * 은/는, 와/과)를 바로 붙이지 않아요. `label`은 gearTimes와 같은 조사 없는 장소 명사구("서울", "국내")예요.
 * `c: Country`는 영어 데이터라 나라 이름은 countryLabel(한국은 views.tsx처럼 "국내"), 지역 단위는 views.tsx와 같은
 * 한국어 단어로 써요. 거리는 km(views.tsx의 nearMe와 같음). 확인 주기는 15초(전체)와 5초(알림 매장)뿐이에요.
 */
import type { Country } from "@/lib/apple/countries";
import { list, num } from "@/lib/i18n/format";
import { countryLabel } from "@/lib/i18n/places";
import type { Dict } from "../en";

const L = "ko" as const;
const n = (x: number) => num(L, x);
/** 나라: 한국 페이지에서는 "국내", 그 밖에는 나라 이름(views.tsx의 dom과 같음). */
const dom = (c: Country) => (c.cc === "kr" ? "국내" : countryLabel(c.cc, L));
/** 매장을 묶는 단위(views.tsx와 같은 표). */
const REGION_WORD: Record<string, string> = { state: "주", province: "시·도", area: "지역", department: "도", prefecture: "도도부현", emirate: "토후국", canton: "칸톤", region: "지역", county: "주", city: "시" };
const rw = (c: Country) => REGION_WORD[c.regionNoun ?? "area"] ?? "지역";
/** "4/6"(재입고가 있었던 날/추적한 날) → "추적한 6일 중 4일". 모양이 다르면 그대로 붙여요. */
const trackedDays = (s: string) => {
  const m = /^\s*(.+?)\s*(?:\/|of)\s*(.+?)\s*$/.exec(s);
  return m ? `추적한 ${m[2]}일 중 ${m[1]}일` : `추적한 날 중 ${s}`;
};

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `지금 ${name} 재고가 있는 ${dom(c)} Apple Store는 어디인가요?`,
    nearLead: (o) => (o.k === 0
      ? `지금 ${dom(o.c)} Apple Store ${n(o.n)}곳 중 ${o.name} 매장 픽업이 되는 곳은 한 곳도 없어요. 그래서 ‘내 주변’은 어느 매장이 먼저 재입고되느냐의 문제예요. 갈 수 있는 매장에 알림을 걸어 두면 한 곳에 뜨는 순간 몇 초 안에 푸시를 보내요.`
      : `지금 ${dom(o.c)} Apple Store ${n(o.n)}곳 중 ${n(o.k)}곳에서 ${o.name} 매장 픽업이 돼요: ${list(L, o.have.slice(0, 5).map((h) => `${h.store.includes(h.city) ? "" : `${h.city}의 `}${h.store}${o.versions > 1 ? `(${n(o.versions)}종 중 ${n(h.configs)}종)` : ""}`))}${o.k > 5 ? ` 외 ${n(o.k - 5)}곳` : ""}.`),
    nearHead: (c) => [rw(c), "지금 재고 있는 매장"],
    nearCaption: (name, c) => `${dom(c)} ${rw(c)}별 ${name} 픽업 재고, 마지막 확인 기준`,
    nearMe: (name, _c, alert) => `내 위치에서 모든 매장을 가까운 순으로 보려면 이 페이지의 알림 설정을 열고 ‘내 주변’을 누르세요. 거리는 도로 기준 km 추정치이고, 매장마다 길찾기가 연결돼요. [${name} 알림 설정](${alert}).`,
    priceH2: (name, c) => `${dom(c)} ${name} 가격은 얼마인가요?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `${dom(o.c)} Apple 판매가는 ${o.tiers.map((t) => `${t.label} ${t.price}`).join(", ")}(${o.note}), 모든 Apple Store와 apple.com에서 같아요.`
      : `${o.name}의 ${dom(o.c)} Apple 판매가는 ${o.tiers[0]?.price ?? ""}(${o.note}), 모든 Apple Store와 apple.com에서 같아요.`),
    priceHead: ["종류", "Apple 판매가"],
    priceCaption: (name, c) => `${name}: ${dom(c)} Apple 판매가`,
    pickup: (name) => `매장 픽업에는 추가 비용이 없어요. apple.com에서 매장 픽업을 선택해 ${name} 주문을 마칠 때 결제하고, 매장은 고른 픽업 시간대까지 보관해 줘요. 받으러 갈 때는 주문 확인 내역과 신분증을 챙기세요.`,
    faq: {
      priceQ: (name, c) => `${dom(c)} ${name} 가격은 얼마인가요?`,
      taxQ: (name, c) => `${dom(c)} ${name} 가격에 세금이 포함돼 있나요?`,
      taxA: (o) => (o.included
        ? `네. ${dom(o.c)} Apple 판매가에는 세금이 들어 있어서(${o.note}), 매장 픽업 때도 ${o.name} 기준 ${o.price} 그대로 결제해요.`
        : `아니요. ${dom(o.c)} Apple 판매가(${o.name} 기준 ${o.price})는 ${o.note} 금액이고, 세금은 결제할 때 더해져요.`),
      reserveQ: (name, c) => `${dom(c)}에서 ${name} 매장 픽업을 예약할 수 있나요?`,
      reserveA: (o) => `네, 매장에 재고가 뜨면 돼요. apple.com에서 매장 픽업을 선택해 ${o.name} 주문을 마치면 매장이 고른 픽업 시간대까지 보관해 줘요.${o.k === 0 ? " 지금은 재고가 있는 매장이 없으니, 가장 먼저 알려면 알림이 답이에요." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "요일별", unavailable: "‘픽업 불가’", method: "세는 방법", buying: "재고가 뜨면" },
    weekdaysH2: (name, label) => `${label}에서 ${name} 재입고는 무슨 요일에 가장 많나요?`,
    weekdaysLead: (o) => <>{o.label}에서 {o.name} 재입고가 가장 많았던 요일은 <b className="text-ink">{o.day}</b>(추적한 {n(o.span)}일 동안 {n(o.n)}회 중 {n(o.k)}회)예요.</>,
    weekdayHead: "요일",
    weekdaysNote: "요일은 각 매장의 현지 시간 기준이에요. 지금까지 재입고가 많았던 요일은 경향일 뿐, 약속은 아니에요.",
    unavailableH2: (name) => `apple.com에서 ${name} 재고가 모든 매장에서 ‘픽업 불가’로 나오는 이유는 뭔가요?`,
    unavailableLead: (name) => `Apple은 매장에 판매용 ${name} 재고가 따로 잡혀 있을 때만 픽업을 보여 주는데, 대부분의 시간에는 근처 어느 매장에도 그런 재고가 없기 때문이에요.`,
    unavailableBody: (o) => [
      "Apple 픽업 페이지의 ‘픽업 불가’는 고른 시간대에 그 매장에서 건넬 재고가 없다는 뜻이에요. 판단은 매장마다 따로 이뤄져서, 입고분은 그걸 받은 매장에만 나타나요.",
      o.median
        ? `재입고가 손으로 다음에 확인할 때까지 기다려 주는 일은 거의 없어요. ${o.label}의 ${o.name} 재고 표시는 중앙값 약 ${o.median} 만에 Apple 페이지에서 다시 사라졌어요.`
        : "재입고는 손으로 다음에 확인하기 전에 사라질 수 있어요. 재고 표시는 누군가 다 사 갈 때까지만 이어지고, 얼마나 이어졌는지는 이 페이지의 측정 기록이 보여 줘요.",
      o.days
        ? `‘픽업 불가’는 내일에 대해서는 아무것도 말해 주지 않아요. ${o.label}에서는 ${trackedDays(o.days)}에 ${o.name} 재입고가 한 번 이상 있었어요.`
        : "‘픽업 불가’는 내일에 대해서는 아무것도 말해 주지 않아요. 확인한 바로 그 순간의 매장 상태일 뿐이에요.",
    ],
    methodH2: (name) => `PickupChecker는 ${name} 재입고를 어떻게 세나요?`,
    method: (o) => [
      `${o.label}의 모든 Apple Store를 Apple 픽업 페이지에서 직접 확인해요. 모든 매장은 15초마다, 알림이 걸린 매장은 5초마다예요.`,
      `재입고는 한 매장에서 ${o.name}의 한 종류가 ‘픽업 불가’에서 픽업 가능으로 바뀐 것을, 결과가 같은 두 번의 확인으로 확정한 거예요.`,
      "매장에서 재고를 처음 본 순간은 세지 않아요. 그때는 바뀐 게 아무것도 없으니까요.",
      "품절된 뒤 2분 안에 다시 뜬 종류는 새 재입고가 아니라 같은 재입고로 쳐요.",
      "시각과 날짜는 모두 각 매장의 현지 시간이에요. 표시 시간은 재고를 처음 본 확인부터 더는 보이지 않은 첫 확인까지예요.",
    ],
    buyingH2: (name) => `매장에 ${name} 재고가 뜨면 바로 뭘 해야 하나요?`,
    buyingLead: (name) => `곧바로 apple.com에서 주문하세요. ${name} 재고는 주문이 끝나야 내 몫으로 잡히고, 그 전에는 다음 사람이 가져갈 수 있어요.`,
    buying: (o) => [
      o.many
        ? `알림에 있는 매장 링크나 apple.com의 ${o.name} 페이지를 열고, 그 매장에 뜬 종류를 고르세요.`
        : `알림에 있는 매장 링크나 apple.com의 ${o.name} 페이지를 여세요.`,
      "그 매장의 매장 픽업과 가장 이른 픽업 시간대를 고르세요.",
      "바로 결제하세요. 미리 Apple 계정에 로그인하고 결제 수단을 저장해 두면, 재고를 놓치게 만드는 단계를 건너뛸 수 있어요.",
      "고른 시간대에 주문 확인 내역과 신분증을 챙겨 가서 받으세요.",
    ],
  },
};

