import { test } from "node:test";
import assert from "node:assert/strict";
import {
  driverLegs,
  driverPerformance,
  groupLegsByDay,
} from "@/lib/driver-history";
import type { Order } from "@/lib/types";

function order(patch: Partial<Order>): Order {
  return {
    code: "Z1-261104-001",
    customerName: "Nadia",
    phone: "0813",
    service: "Cuci Kering",
    weight: "3 kg",
    total: 29_000,
    zoneId: "Z1",
    schedule: "14.00",
    landmark: "Jl. Sukabirus 12",
    status: "selesai",
    createdAt: "2026-11-04T06:00:00.000Z",
    history: [
      { status: "menunggu", at: "2026-11-04T06:00:00.000Z", by: "Admin" },
      { status: "dicuci", at: "2026-11-04T07:00:00.000Z", by: "Rizky" },
      { status: "dicuci", at: "2026-11-04T08:00:00.000Z", by: "Outlet" },
      { status: "siap", at: "2026-11-04T09:00:00.000Z", by: "Admin" },
      { status: "selesai", at: "2026-11-04T11:00:00.000Z", by: "Fajar" },
    ],
    ...patch,
  };
}

test("driverLegs credits each leg to the courier who did it", () => {
  const orders = [order({ pickupDriverId: "u-rizky", deliveryDriverId: "u-fajar" })];
  const rizky = driverLegs(orders, "u-rizky");
  assert.equal(rizky.length, 1);
  assert.equal(rizky[0].leg, "pickup");
  assert.equal(rizky[0].at, "2026-11-04T07:00:00.000Z");
  const fajar = driverLegs(orders, "u-fajar");
  assert.deepEqual(fajar.map((leg) => leg.leg), ["delivery"]);
  assert.equal(driverLegs(orders, "u-dimas").length, 0);
});

test("driverLegs skips deleted orders and untouched pickups", () => {
  const orders = [
    order({ pickupDriverId: "u-rizky", deletedAt: "2026-11-04T12:00:00.000Z" }),
    order({ code: "Z1-261104-002", status: "menunggu", driverId: "u-rizky" }),
  ];
  assert.equal(driverLegs(orders, "u-rizky").length, 0);
});

test("performance and daily groups count today separately", () => {
  const orders = [
    order({ pickupDriverId: "u-rizky", deliveryDriverId: "u-rizky" }),
    order({
      code: "Z1-261103-001",
      pickupDriverId: "u-rizky",
      status: "dicuci",
      history: [{ status: "dicuci", at: "2026-11-03T07:00:00.000Z", by: "Rizky" }],
    }),
  ];
  const legs = driverLegs(orders, "u-rizky");
  const perf = driverPerformance(legs, "2026-11-04");
  assert.deepEqual(perf, {
    total: 3,
    pickup: 2,
    delivery: 1,
    today: 2,
    todayPickup: 1,
    todayDelivery: 1,
  });
  const days = groupLegsByDay(legs);
  assert.deepEqual(days.map((day) => [day.dayKey, day.legs.length]), [
    ["2026-11-04", 2],
    ["2026-11-03", 1],
  ]);
});
