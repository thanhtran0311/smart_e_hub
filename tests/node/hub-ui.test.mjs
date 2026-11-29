import test from "node:test";
import assert from "node:assert/strict";
import { demoStore } from "./seed.mjs";
import { hubMetrics, slotAvailable } from "../../src/domain/resources.js";
import { studentCommand } from "../../src/application/student.js";
import { searchView } from "../../src/pages/student/hub-search.js";
import { tripView } from "../../src/pages/student/pickup-return.js";

const epoch = Date.UTC(2026, 10, 29, 1);
async function setup() {
  const store = await demoStore({ now: () => epoch });
  store.login("student01", "123456");
  const run = (action, input) => store.transaction((state, now) =>
    studentCommand(state, action, input, { user: store.user, now }));
  const depart = () => {
    const reservation = run("bookVehicle", { vehicleId: "E-126", expectedVersion: 1 });
    const pickup = { reservationId: reservation.id, code: reservation.vehicleId };
    run("beginPickup", pickup);
    run("unlockAck", pickup);
    const trip = run("confirmPickup", pickup);
    run("leaveSlot", { tripId: trip.id });
    return trip;
  };
  return { store, run, depart };
}

const option = (html, id) => {
  const match = html.match(new RegExp(`<option value="${id}"[^>]*>[\\s\\S]*?</option>`));
  assert.ok(match, "Hub phải xuất hiện trong danh sách: " + id);
  return match[0];
};
const pin = (html, id) => {
  const match = html.match(new RegExp(`<button[^>]*class="map-pin[^>]*value="${id}"[^>]*>[\\s\\S]*?</button>`));
  assert.ok(match, "Hub phải xuất hiện trên bản đồ: " + id);
  return match[0];
};

test("UC01 tách chỗ trả dùng chung và ô cá nhân, loại ô đang giữ hoặc thiếu xác nhận an toàn", async () => {
  const { store } = await setup();
  const bk = hubMetrics(store.state, "H-04", epoch);
  assert.equal(bk.freeSlots, 1);
  assert.equal(bk.freeSharedSlots, 0);
  assert.equal(bk.totalSharedSlots, 10);
  assert.equal(bk.freePrivateSlots, 1);
  assert.equal(bk.totalPrivateSlots, 1);
  const before = hubMetrics(store.state, "H-02", epoch);
  store.transaction((state) => {
    const slots = state.slots.filter((slot) => slot.hubId === "H-02" && slot.type === "SHARED" && slotAvailable(state, slot));
    slots[0].holdId = "TRIP-RETURN";
    slots[1].blocked = true;
    slots[2].sensorOffline = true;
    slots[3].sensorOccupied = true;
  });
  const after = hubMetrics(store.state, "H-02", epoch);
  assert.equal(after.freeSharedSlots, before.freeSharedSlots - 4);
  assert.equal(after.freePrivateSlots, before.freePrivateSlots);
  assert.equal(after.freeSlots, after.freeSharedSlots + after.freePrivateSlots);
});

test("UC04 danh sách Hub ghi lý do và chặn Hub hết chỗ, offline hoặc có dữ liệu quá hạn", async () => {
  const { store, run, depart } = await setup();
  const trip = depart();
  store.transaction((state) => { state.hubs.find((hub) => hub.id === "H-05").offline = true; });
  let html = tripView(store.state, store.user, epoch);
  assert.match(option(html, "H-04"), /disabled.*Không nhận trả: Hết chỗ trả xe dùng chung \(còn 1 ô cá nhân trống\)/);
  assert.match(option(html, "H-05"), /disabled.*Hub mất kết nối/);
  assert.doesNotMatch(option(html, "H-02"), /disabled/);
  assert.match(option(html, "H-02"), /selected.*chỗ trả xe dùng chung/);
  assert.throws(() => run("requestReturn", { tripId: trip.id, hubId: "H-04" }), /hết chốt/);
  html = tripView(store.state, store.user, epoch + 61_000);
  for (const id of ["H-01", "H-02", "H-03", "H-04"]) {
    assert.match(option(html, id), /disabled.*Dữ liệu Hub quá hạn/);
  }
  assert.match(html, /type="submit" disabled>Giữ chỗ trả xe/);
  assert.match(html, /Chưa có Hub đủ điều kiện nhận trả/);
});

test("KTX B mặc định trực tuyến, hiển thị tài nguyên, nhận trả và cho đặt xe bình thường", async () => {
  const { store, run, depart } = await setup();
  const before = hubMetrics(store.state, "H-05", epoch);
  assert.equal(before.online, true);
  assert.equal(before.availableVehicles, 4);
  assert.equal(before.freeSharedSlots, 2);
  assert.equal(before.freePrivateSlots, 2);
  assert.equal(before.freePorts, 2);
  const html = searchView(store.state, store.user, { hubId: "H-05" }, epoch);
  assert.match(pin(html, "H-05"), /4 xe khả dụng/);
  assert.doesNotMatch(pin(html, "H-05"), /Mất kết nối|class="map-pin[^"]*offline/);
  const trip = depart();
  assert.doesNotMatch(option(tripView(store.state, store.user, epoch), "H-05"), /disabled/);
  const pending = run("requestReturn", { tripId: trip.id, hubId: "H-05" });
  run("lockReturn", { tripId: trip.id, vehicleId: trip.vehicleId, slotId: pending.returnSlotId });
  run("finishReturn", { tripId: trip.id });
  assert.equal(hubMetrics(store.state, "H-05", epoch).availableVehicles, 5);
  const reservation = run("bookVehicle", { vehicleId: "E-501", expectedVersion: 1 });
  assert.equal(reservation.hubId, "H-05");
  assert.equal(reservation.status, "CONFIRMED");
});

test("UC01 map ghi xe khả dụng riêng với số xe phù hợp bộ lọc", async () => {
  const { store } = await setup();
  const html = searchView(store.state, store.user, { hubId: "H-01", high: true }, epoch);
  assert.match(pin(html, "H-01"), /8 xe khả dụng/);
  const matches = store.state.vehicles.filter((vehicle) => vehicle.hubId === "H-01" &&
    vehicle.soc >= store.state.config.params.DEFAULT_SOC_FILTER_PCT);
  assert.ok(matches.length < 8);
  assert.match(html, new RegExp(matches.length + " xe phù hợp bộ lọc"));
  const bk = pin(html, "H-04");
  assert.match(bk, /0 chỗ trả xe dùng chung/);
  assert.match(bk, /1 ô đỗ cá nhân trống/);
});

test("UC02–04 map giảm xe nguồn khi đặt giữ và tăng xe đích sau hoàn tất trả xe", async () => {
  const { store, run, depart } = await setup();
  const trip = depart();
  let html = searchView(store.state, store.user, {}, epoch);
  assert.match(pin(html, "H-01"), /7 xe khả dụng/);
  assert.match(pin(html, "H-02"), /1 xe khả dụng/);
  const targetBefore = hubMetrics(store.state, "H-02", epoch).freeSharedSlots;
  const pending = run("requestReturn", { tripId: trip.id, hubId: "H-02" });
  assert.equal(hubMetrics(store.state, "H-02", epoch).freeSharedSlots, targetBefore - 1);
  run("lockReturn", { tripId: trip.id, vehicleId: trip.vehicleId, slotId: pending.returnSlotId });
  assert.equal(hubMetrics(store.state, "H-02", epoch).availableVehicles, 1);
  run("finishReturn", { tripId: trip.id });
  html = searchView(store.state, store.user, {}, epoch);
  assert.match(pin(html, "H-01"), /7 xe khả dụng/);
  assert.match(pin(html, "H-02"), /2 xe khả dụng/);
  assert.equal(hubMetrics(store.state, "H-02", epoch).freeSharedSlots, targetBefore - 1);
});
