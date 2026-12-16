import { dateKeyWib } from "@/lib/format";
import type { Order, SessionType, StatusEvent } from "@/lib/types";

/**
 * Courier performance log (driver side only). One entry per completed leg, so
 * a courier who picked up and delivered the same order gets credit for both,
 * and a leg done by another courier never shows up here.
 */
export interface DriverLeg {
  order: Order;
  leg: SessionType;
  /** ISO time the leg was completed. */
  at: string;
  /** YYYY-MM-DD (WIB) of `at`, used to group the daily address log. */
  dayKey: string;
  event?: StatusEvent;
}

export interface DriverDay {
  dayKey: string;
  legs: DriverLeg[];
  pickup: number;
  delivery: number;
}

export interface DriverPerformance {
  total: number;
  pickup: number;
  delivery: number;
  today: number;
  todayPickup: number;
  todayDelivery: number;
}

/** First "dicuci" event is the courier handing the laundry to the outlet. */
function pickupEvent(order: Order): StatusEvent | undefined {
  return order.history.find((event) => event.status === "dicuci");
}

function deliveryEvent(order: Order): StatusEvent | undefined {
  return [...order.history].reverse().find((event) => event.status === "selesai");
}

export function driverLegs(orders: Order[], driverId: string): DriverLeg[] {
  const legs: DriverLeg[] = [];

  for (const order of orders) {
    if (order.deletedAt) continue;

    // Per-leg credit first; a bare `driverId` on older rows is the last actor.
    const pickupBy =
      order.pickupDriverId ??
      (order.status !== "menunggu" ? order.driverId : undefined);
    const deliveryBy =
      order.deliveryDriverId ??
      (order.status === "selesai" ? order.driverId : undefined);

    if (order.status !== "menunggu" && pickupBy === driverId) {
      const event = pickupEvent(order);
      const at = event?.at ?? order.createdAt;
      legs.push({ order, leg: "pickup", at, dayKey: dateKeyWib(at), event });
    }

    if (order.status === "selesai" && deliveryBy === driverId) {
      const event = deliveryEvent(order);
      const at = event?.at ?? order.createdAt;
      legs.push({ order, leg: "delivery", at, dayKey: dateKeyWib(at), event });
    }
  }

  return legs.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/** Legs grouped per completion day, newest day first. */
export function groupLegsByDay(legs: DriverLeg[]): DriverDay[] {
  const days = new Map<string, DriverDay>();
  for (const leg of legs) {
    const day =
      days.get(leg.dayKey) ??
      { dayKey: leg.dayKey, legs: [], pickup: 0, delivery: 0 };
    day.legs.push(leg);
    if (leg.leg === "pickup") day.pickup += 1;
    else day.delivery += 1;
    days.set(leg.dayKey, day);
  }
  return [...days.values()].sort((a, b) => b.dayKey.localeCompare(a.dayKey));
}

export function driverPerformance(
  legs: DriverLeg[],
  todayKey: string,
): DriverPerformance {
  const todayLegs = legs.filter((leg) => leg.dayKey === todayKey);
  return {
    total: legs.length,
    pickup: legs.filter((leg) => leg.leg === "pickup").length,
    delivery: legs.filter((leg) => leg.leg === "delivery").length,
    today: todayLegs.length,
    todayPickup: todayLegs.filter((leg) => leg.leg === "pickup").length,
    todayDelivery: todayLegs.filter((leg) => leg.leg === "delivery").length,
  };
}
