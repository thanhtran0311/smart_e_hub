import test from "node:test";
import assert from "node:assert/strict";
import { readSeed } from "./seed.mjs";
import { OperationalStore } from "../../src/infrastructure/store.js";
import { studentCommand } from "../../src/application/student.js";
import { operatorCommand, previewDispatch } from "../../src/application/operator.js";
import { processPendingEffects } from "../../src/application/pending-effects.js";

const epoch = Date.UTC(2026, 10, 29, 1);
async function setup(username = "operator01") {
  const seed = await readSeed();
  let time = epoch, saved, failWrites = false;
  const options = { now: () => time, storage: {
    getItem: () => saved,
    setItem: (_key, value) => {
      if (failWrites) throw new Error("Quota");
      saved = value;
    },
  } };
  let store = new OperationalStore(seed, options);
  store.login(username, "123456");
  const run = (action, input = {}) => {
    const result = store.transaction((state, now) =>
      (action.includes(".") ? operatorCommand : studentCommand)(state, action, input, { user: store.user, now }));
    processPendingEffects(store);
    return result;
  };
  let sequence = 0;
  const fillLog = () => {
    for (let i = 0; i < 251; i++)
      run("telemetry.emit", { hubId: "H-03", mode: "corrupt", eventId: "FILL-" + sequence++ });
    assert.equal(store.state.telemetry.length, 250);
  };
  const pendingReturn = () => {
    const reservation = run("bookVehicle", { vehicleId: "E-102", expectedVersion: 1 });
    const pickup = { reservationId: reservation.id, code: "E-102" };
    run("beginPickup", pickup);
    run("unlockAck", pickup);
    const trip = run("confirmPickup", pickup);
    run("leaveSlot", { tripId: trip.id });
    const target = run("requestReturn", { tripId: trip.id, hubId: "H-02" });
    run("lockReturn", { tripId: trip.id, slotId: target.returnSlotId, vehicleId: "E-102" });
    return trip.id;
  };
  return {
    get store() { return store; }, run, fillLog, pendingReturn,
    login: (name) => store.login(name, "123456"),
    reload: () => { store = new OperationalStore(seed, options); },
    failWrites: (value) => { failWrites = value; },
    advance: (milliseconds) => { time += milliseconds; store.heartbeat(); },
  };
}

test("UC04 giữ bằng chứng trả xe qua cắt log, tải lại và lỗi ghi khi đối soát", async () => {
  const f = await setup("student01");
  const tripId = f.pendingReturn();
  const receipt = f.store.state.trips.find((trip) => trip.id === tripId).parkingEvidence;
  f.login("operator01");
  f.fillLog();
  assert.equal(f.store.state.telemetry.some((event) => event.eventId === receipt.eventId), false);
  f.reload();
  f.login("student01");
  f.failWrites(true);
  assert.throws(() => f.run("finishReturn", { tripId }), /Không lưu/);
  assert.equal(f.store.state.trips.find((trip) => trip.id === tripId).status, "PENDING_VERIFICATION");
  f.failWrites(false);
  f.reload();
  assert.equal(f.run("finishReturn", { tripId }).status, "COMPLETED");
  const trip = f.store.state.trips.find((row) => row.id === tripId);
  const slot = f.store.state.slots.find((row) => row.id === trip.returnSlotId);
  assert.equal(slot.vehicleId, "E-102");
  assert.equal(slot.holdId, null);
  assert.equal(f.store.state.vehicles.find((row) => row.id === "E-102").hubId, "H-02");
  assert.throws(() => f.run("finishReturn", { tripId }), /đối soát/);
});

test("UC04 đối soát được receipt schema cũ dù sự kiện gốc đã ra khỏi log", async () => {
  const f = await setup("student01");
  const tripId = f.pendingReturn();
  f.store.transaction((state) => {
    const trip = state.trips.find((row) => row.id === tripId);
    const { eventId, slotId, observedAt } = trip.parkingEvidence;
    trip.parkingEvidence = { eventId, slotId, observedAt };
  });
  f.login("operator01");
  f.fillLog();
  f.reload();
  f.login("student01");
  assert.equal(f.run("finishReturn", { tripId }).status, "COMPLETED");
});

test("UC04 từ chối receipt sai xe hoặc cảm biến mới hơn xác nhận ô trống sau khi cắt log", async () => {
  const f = await setup("student01");
  const tripId = f.pendingReturn();
  const trip = f.store.state.trips.find((row) => row.id === tripId);
  const receipt = structuredClone(trip.parkingEvidence);
  f.store.transaction((state) => {
    state.trips.find((row) => row.id === tripId).parkingEvidence.vehicleId = "WRONG-VEHICLE";
  });
  assert.throws(() => f.run("finishReturn", { tripId }), /đối soát/);
  f.store.transaction((state) => { state.trips.find((row) => row.id === tripId).parkingEvidence = receipt; });
  f.advance(1);
  f.login("operator01");
  f.run("telemetry.emit", { hubId: "H-02", deviceId: trip.returnSlotId, occupied: false });
  f.fillLog();
  f.reload();
  f.login("student01");
  assert.throws(() => f.run("finishReturn", { tripId }), /đối soát/);
  assert.equal(f.store.state.trips.find((row) => row.id === tripId).status, "PENDING_VERIFICATION");
});

test("UC14 giữ mốc xác nhận chốt trả xe sau cắt log, không áp lại gói trước bằng chứng", async () => {
  const f = await setup("student01");
  const tripId = f.pendingReturn();
  const receipt = f.store.state.trips.find((trip) => trip.id === tripId).parkingEvidence;
  f.login("operator01");
  f.fillLog();
  f.reload();
  f.advance(1);
  const before = f.store.state.slots.find((slot) => slot.id === receipt.slotId);
  for (const timestamp of [receipt.observedAt - 1, receipt.observedAt]) {
    f.run("telemetry.emit", { hubId: receipt.hubId, deviceId: receipt.slotId,
      eventId: "BEFORE-DOCK-" + timestamp, timestamp, occupied: false });
    assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_STALE");
    assert.deepEqual(f.store.state.slots.find((slot) => slot.id === receipt.slotId), before);
  }
  f.run("telemetry.emit", { hubId: receipt.hubId, deviceId: receipt.slotId,
    eventId: receipt.eventId, occupied: false });
  assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_DUPLICATE");
  f.login("student01");
  assert.equal(f.run("finishReturn", { tripId }).status, "COMPLETED");
});

test("UC14 bỏ gói Hub cũ/trùng sau cắt log và reload, không ghi đè công suất hoặc khôi phục kết nối", async () => {
  const f = await setup();
  const old = { hubId: "H-01", eventId: "OLD", timestamp: epoch - 3000, powerKw: 1 };
  f.run("telemetry.emit", old);
  f.run("telemetry.emit", { hubId: "H-01", eventId: "NEW", timestamp: epoch - 1000, powerKw: 39 });
  f.fillLog();
  f.reload();
  const expectIgnored = (packet, result) => {
    const before = f.store.state.hubs.find((hub) => hub.id === "H-01");
    f.run("telemetry.emit", packet);
    assert.equal(f.store.state.telemetry.at(-1).result, result);
    assert.deepEqual(f.store.state.hubs.find((hub) => hub.id === "H-01"), before);
  };
  expectIgnored(old, "IGNORED_DUPLICATE");
  expectIgnored({ ...old, eventId: "LATE", timestamp: epoch - 2000 }, "IGNORED_STALE");
  expectIgnored({ ...old, eventId: "SAME-TIME", timestamp: epoch - 1000 }, "IGNORED_STALE");
  expectIgnored({ ...old, timestamp: epoch }, "IGNORED_DUPLICATE");
  expectIgnored({ hubId: "H-01", mode: "duplicate", powerKw: 0 }, "IGNORED_DUPLICATE");
  f.run("telemetry.emit", { hubId: "H-01", mode: "offline" });
  expectIgnored(old, "IGNORED_DUPLICATE");
  f.run("telemetry.emit", { hubId: "H-01", eventId: "RECOVER", timestamp: epoch, powerKw: 37 });
  assert.equal(f.store.state.telemetry.at(-1).result, "APPLIED");
  assert.equal(f.store.state.hubs[0].offline, false);
  assert.equal(f.store.state.hubs[0].measuredPowerKw, 37);
});

test("UC14 dấu thời gian từng xe, ô và cổng không phụ thuộc log 250 bản ghi", async () => {
  for (const [collection, deviceId, payload] of [
    ["vehicles", "E-102", { battery: 85 }],
    ["slots", "P-01-14", { occupied: false }],
    ["ports", "CHG-01-02", { plugged: false, relayOn: false }],
  ]) {
    const f = await setup();
    const packet = { hubId: "H-01", deviceId, ...payload, eventId: "ACCEPTED", timestamp: epoch - 1000 };
    f.run("telemetry.emit", packet);
    f.fillLog();
    f.reload();
    const resource = f.store.state[collection].find((row) => row.id === deviceId);
    f.run("telemetry.emit", { ...packet, eventId: "SAME-TIMESTAMP" });
    assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_STALE", deviceId);
    assert.deepEqual(f.store.state[collection].find((row) => row.id === deviceId), resource);
    f.run("telemetry.emit", { ...packet, mode: "duplicate", eventId: undefined });
    assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_DUPLICATE", deviceId);
  }
});

test("UC14 phiên cũ thiếu cache mã gói vẫn giữ mốc mới nhất của cảm biến sau cắt log", async () => {
  const f = await setup();
  f.run("telemetry.emit", { hubId: "H-01", eventId: "LAST", timestamp: epoch - 1000, powerKw: 39 });
  f.store.transaction((state) => {
    const sensor = state.sensors.find((row) => row.id === "H-01");
    delete sensor.lastEventId;
    delete sensor.recentEvents;
  });
  f.fillLog();
  f.reload();
  f.run("telemetry.emit", { hubId: "H-01", eventId: "UNSEEN", timestamp: epoch - 2000, powerKw: 1 });
  assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_STALE");
  assert.equal(f.store.state.hubs[0].measuredPowerKw, 39);
});

test("UC14 cache chống trùng cùng rollback với cập nhật tài nguyên khi lỗi ghi", async () => {
  const f = await setup();
  const packet = { hubId: "H-01", eventId: "RETRY-AFTER-QUOTA", powerKw: 12 };
  const before = f.store.state;
  f.failWrites(true);
  assert.throws(() => f.run("telemetry.emit", packet), /Không lưu/);
  assert.equal(f.store.state, before);
  f.failWrites(false);
  f.run("telemetry.emit", packet);
  assert.equal(f.store.state.telemetry.at(-1).result, "APPLIED");
  f.run("telemetry.emit", packet);
  assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_DUPLICATE");
});

test("UC14 dọn mã gói ngoài cửa sổ chấp nhận nhưng vẫn giữ mốc chống dữ liệu cũ", async () => {
  const f = await setup();
  const old = { hubId: "H-01", eventId: "BEFORE-WINDOW", timestamp: epoch, powerKw: 1 };
  f.run("telemetry.emit", old);
  f.advance(61_000);
  f.run("telemetry.emit", { hubId: "H-01", eventId: "AFTER-WINDOW", powerKw: 39 });
  assert.deepEqual(f.store.state.sensors.find((sensor) => sensor.id === "H-01").recentEvents.map((event) => event.eventId), ["AFTER-WINDOW"]);
  f.fillLog();
  f.reload();
  f.run("telemetry.emit", old);
  assert.equal(f.store.state.telemetry.at(-1).result, "IGNORED_STALE");
  assert.equal(f.store.state.hubs[0].measuredPowerKw, 39);
});

test("UC09 giữ chỗ và lệnh IN_TRANSIT khi cảm biến đích quá hạn/offline; phục hồi rồi bàn giao từng xe", async () => {
  const f = await setup();
  const preview = previewDispatch(f.store.state, "H-01", "H-02");
  f.run("dispatch.create", { sourceId: "H-01", destId: "H-02", vehicleIds: preview.vehicles.slice(0, 2).map((v) => v.id),
    versions: preview.versions, capacityVersion: preview.capacityVersion });
  const order = f.store.state.orders.at(-1);
  f.run("dispatch.start", { id: order.id });
  const [first, second] = order.items;
  const sensor = { hubId: "H-02", deviceId: first.slotId, occupied: false };
  f.run("telemetry.emit", sensor);
  f.advance(61_000);
  const expectBlocked = () => {
    const before = f.store.state;
    assert.throws(() => f.run("dispatch.receive", { id: order.id, vehicleId: first.vehicleId, success: true }), /cảm biến|Cảm biến/);
    assert.equal(f.store.state, before);
    assert.equal(f.store.state.orders.at(-1).status, "IN_TRANSIT");
    assert.equal(f.store.state.slots.find((slot) => slot.id === first.slotId).holdId, order.id);
  };
  expectBlocked();
  f.run("telemetry.emit", { ...sensor, mode: "sensorOffline" });
  expectBlocked();
  f.run("dispatch.receive", { id: order.id, vehicleId: second.vehicleId, success: true });
  assert.equal(f.store.state.orders.at(-1).status, "IN_TRANSIT");
  f.run("telemetry.emit", sensor);
  f.run("dispatch.receive", { id: order.id, vehicleId: first.vehicleId, success: true });
  assert.equal(f.store.state.orders.at(-1).status, "COMPLETED");
  assert.equal(f.store.state.slots.some((slot) => slot.holdId === order.id), false);
});
