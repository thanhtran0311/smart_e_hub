import {
  esc,
  card,
  badge,
  button,
  field,
  form,
  submit,
  select,
  time,
  empty,
  stepHint,
  simBox,
  fillCodeButton,
} from "../../components/ui.js";
import { hubMetrics, isHubOnline, slotAvailable } from "../../domain/resources.js";
import { ChargingSessionService } from "../../application/charging.js";
import { TripService } from "../../application/student.js";
import { Trip } from "../../domain/entities.js";

const hidden = (key, value) =>
  '<input type="hidden" name="' + esc(key) + '" value="' + esc(value) + '">';
const outcome = () =>
  field(
    "Phản hồi thiết bị",
    select("outcome", [
      ["ok", "Xác nhận thành công"],
      ["timeout", "Mô phỏng timeout"],
      ["fault", "Mô phỏng lỗi thiết bị"],
    ]),
  );
const confirmed = ["CONFIRMED", "RESCHEDULED", "REPLACED"];

function heading(id, status, detail) {
  return (
    '<div class="section-head"><div><strong>' +
    esc(id) +
    '</strong><p class="muted">' +
    esc(detail) +
    "</p></div>" +
    badge(status) +
    "</div>"
  );
}

function pickupConfirmation(s, r, params, identity) {
  if (r.status === "UNLOCKED")
    return (
      stepHint("Bước 3/4 · Kiểm tra xe & nhận", "Xe đã mở khóa. Kiểm tra an toàn rồi xác nhận bắt đầu chuyến.") +
      button("Xác nhận đã nhận xe", "confirmPickup", params)
    );
  const connection = ChargingSessionService.chargingConnection(s, r.vehicleId);
  if (!connection)
    return (
      stepHint("Bước 2/4 · Mở khóa thiết bị", "Gửi lệnh mở khóa chốt và nhận phản hồi từ bộ điều khiển xe.") +
      form("unlockAck", identity + simBox("Mô phỏng thiết bị / IoT", outcome()) + submit("Nhận phản hồi mở khóa"))
    );
  const { schedule, port } = connection;
  if (schedule?.status === "CHARGING")
    return (
      stepHint("Bước 2/4 · Ngắt sạc an toàn", "Xe đang cắm sạc tại cổng. Cần ngắt điện an toàn trước khi rút cáp.") +
      form("stopChargingSafely", identity + simBox("Mô phỏng thiết bị / IoT", outcome()) + submit("Yêu cầu ngắt sạc an toàn"))
    );
  if (["STOPPED", "PLUGGED"].includes(schedule?.status) && port &&
      !port.relayOn && !port.sensorRelayOn && !port.sensorOffline)
    return (
      stepHint("Bước 2/4 · Rút cáp sạc", "Nguồn sạc đã ngắt. Xác nhận cảm biến đã rút cáp để tiếp tục mở khóa xe.") +
      simBox("Mô phỏng cảm biến IoT", button("Cảm biến xác nhận đã rút cáp", "disconnectPickupCharger", params))
    );
  return '<p class="muted">Cần đối soát cổng sạc trước khi mở khóa.</p>';
}

function pickupCard(s, r) {
  const params = { reservationId: r.id };
  const identity = hidden("reservationId", r.id);
  let action;
  if (confirmed.includes(r.status)) {
    action =
      stepHint("Bước 1/4 · Xác nhận xe tại Hub", "Nhập hoặc quét mã hiển thị trên xe (" + r.vehicleId + ") để bắt đầu nhận xe.") +
      form(
        "beginPickup",
        identity +
          field(
            "Quét mã xe (nhập mã hiển thị trên xe)",
            '<input required name="code" placeholder="' +
              esc(r.vehicleId) +
              '">',
          ) +
          fillCodeButton("code", r.vehicleId, "Điền mã xe") +
          submit("Bắt đầu nhận xe", "primary", "unlock"),
      ) + button("Hủy giữ xe", "cancelBooking", params, "secondary") +
      '<details><summary>Ghi lý do hủy</summary>' + form("cancelBooking", identity +
        field("Lý do hủy", '<input name="reason" required maxlength="240">') +
        submit("Hủy và lưu lý do", "secondary")) + "</details>";
  } else {
    action = pickupConfirmation(s, r, params, identity);
    action +=
      "<details><summary>Báo sự cố khi nhận xe</summary>" +
      form(
        "reportPickup",
        identity +
          field(
            "Mô tả sự cố",
            '<input name="reason" required placeholder="Ví dụ: Khóa xe bị kẹt">',
          ) +
          submit("Gửi báo cáo và hủy nhận xe"),
      ) +
      "</details>";
  }
  const until = confirmed.includes(r.status) ? r.expiresAt : r.checkInDeadline;
  return (
    '<article class="record">' +
    heading(
      r.vehicleId,
      r.status,
      r.hubId + " · Ô " + r.slotId + " · Hạn " + time(until),
    ) +
    (r.operationError
      ? '<p class="error-line">' + esc(r.operationError) + "</p>"
      : "") +
    action +
    "</article>"
  );
}

function returnHubChoice(hub, stats) {
  let reason = "";
  if (hub.offline) reason = "Hub mất kết nối";
  else if (!stats.online) reason = "Dữ liệu Hub quá hạn";
  else if (!stats.totalSharedSlots) reason = "Không có khu trả xe dùng chung";
  else if (!stats.freeSharedSlots) reason = "Hết chỗ trả xe dùng chung";
  const label = reason
    ? hub.name + " — Không nhận trả: " + reason +
      (stats.online && stats.freePrivateSlots ? " (còn " + stats.freePrivateSlots + " ô cá nhân trống)" : "")
    : hub.name + " — " + stats.freeSharedSlots + " chỗ trả xe dùng chung";
  return [hub.id, label, undefined, Boolean(reason)];
}

function journeyCard(s, t, now) {
  const identity = hidden("tripId", t.id);
  let body = "";
  if (!t.departed)
    body =
      stepHint("Bước 4/4 · Đưa xe rời ô đỗ", "Đưa xe ra khỏi ô nguồn. Ô đỗ chỉ được giải phóng khi cảm biến xác nhận xe rời vị trí.") +
      simBox("Mô phỏng cảm biến IoT", button("Cảm biến xác nhận xe rời ô", "leaveSlot", { tripId: t.id }));
  else if (t.status === "ACTIVE") {
    const choices = s.hubs.map((hub) => returnHubChoice(hub, hubMetrics(s, hub.id, now)));
    const available = choices.filter((choice) => !choice[3]);
    const selected = available.find(([id]) => id !== t.pickupHubId)?.[0] || available[0]?.[0] || "";
    if (!available.length) choices.unshift(["", "Chưa có Hub nhận trả xe", undefined, true]);
    body =
      stepHint("Trả xe 1/3 · Chọn Hub đích", "Chọn Hub còn chỗ trả xe dùng chung. Hub chưa nhận trả được ghi rõ lý do trong danh sách.") +
      form(
        "requestReturn",
        identity +
          field(
            "Hub muốn trả xe",
            select(
              "hubId",
              choices,
              selected,
            ),
          ) +
          '<button class="btn primary" type="submit"' + (available.length ? "" : " disabled") + '>Giữ chỗ trả xe</button>',
      ) +
      (available.length ? "" : empty("Chưa có Hub đủ điều kiện nhận trả. Hãy chờ chỗ trống hoặc liên hệ vận hành để được hỗ trợ."));
  } else if (t.status === "RETURN_PENDING") {
    body =
      stepHint("Trả xe 2/3 · Đưa xe vào chốt & khóa", "Đưa xe vào đúng chốt đã giữ, kiểm tra mã và xác minh khóa an toàn.") +
      form(
        "lockReturn",
        identity +
          field(
            "Mã xe tại chốt",
            '<input required name="vehicleId" value="' + esc(t.vehicleId) + '">',
          ) +
          field(
            "Mã ô trả",
            '<input required name="slotId" value="' + esc(t.returnSlotId) + '">',
          ) +
          simBox(
            "Mô phỏng cảm biến & khóa chốt",
            field("Cảm biến chốt trả", select("dockEvidence", [["occupied", "Xác nhận xe đã vào chốt"], ["missing", "Chưa có bằng chứng"]])) +
              outcome(),
          ) +
          submit("Xác minh chốt & khóa xe", "success", "lock"),
      ) + '<details><summary>Đổi chốt trả xe</summary>' +
      form(
        "requestReturn",
        identity +
          field("Chốt trả thay thế", select("slotId", s.slots.filter((slot) =>
            slot.type === "SHARED" && slotAvailable(s, slot) &&
            isHubOnline(s, slot.hubId, now)
          ).map((slot) => [slot.id, slot.id + " · " + s.hubs.find((hub) => hub.id === slot.hubId).name]))) +
          submit("Giữ chốt trả khác", "secondary"),
      ) + "</details>";
  } else {
    body =
      stepHint("Trả xe 3/3 · Đối soát & hoàn tất", "Ghi nhận tình trạng xe sau chuyến (nếu có sự cố) rồi chốt hoàn tất hành trình.") +
      form(
        "finishReturn",
        identity +
          field(
            "Tình trạng sau chuyến",
            select("issue", [
              ["", "Bình thường"],
              ["true", "Cần kiểm tra kỹ thuật"],
            ]),
          ) +
          field("Mô tả sự cố (tùy chọn)", '<input name="issueDescription" maxlength="240">') +
          submit("Đối soát & hoàn tất chuyến", "success", "check"),
      );
  }
  return (
    '<article class="record">' +
    heading(
      t.vehicleId,
      t.status,
      t.id + (t.returnSlotId ? " · Ô trả " + t.returnSlotId : ""),
    ) +
    (t.operationError
      ? '<p class="error-line">' + esc(t.operationError) + "</p>"
      : "") +
    body +
    "</article>"
  );
}

export function tripView(s, user, now = Date.now()) {
  const reservations = s.reservations
    .filter((r) => r.userId === user.id && r.type === "VEHICLE")
    .slice()
    .reverse();
  const trips = s.trips
    .filter((r) => r.userId === user.id)
    .slice()
    .reverse();
  const pickups = reservations
    .filter((r) => [...confirmed, "CHECKING_IN", "UNLOCKED"].includes(r.status))
    .map((r) => pickupCard(s, r))
    .join("");
  const journeys = trips
    .filter((t) => t.status !== "COMPLETED")
    .map((t) => journeyCard(s, t, now))
    .join("");
  return (
    '<div class="page-heading"><div><h1>Nhận &amp; Trả xe dùng chung</h1><p>Nhận xe đã giữ và xác nhận trả xe tại Hub đích.</p></div></div><div class="grid trip-columns">' +
    card(
      "Xe đang giữ",
      pickups ||
        empty("Bạn chưa giữ xe. Chọn một phương tiện trên bản đồ Hub.") +
          '<a class="btn secondary" href="#/student/hub-search">Tra cứu xe</a>',
      "pickup-panel",
    ) +
    card(
      "Chuyến đang thực hiện",
      journeys || empty("Chuyến đi sẽ xuất hiện sau khi bạn xác nhận nhận xe."),
      "return-panel",
    ) +
    "</div>" +
    card(
      "Lịch sử đặt và di chuyển",
      [...trips, ...reservations]
        .map(
          (r) =>
            '<div class="list-row"><span>' +
            esc(r.id) +
            " · " +
            esc(r.vehicleId) +
            "</span>" +
            badge(r.status) +
            "</div>" + (r instanceof Trip && r.status === "COMPLETED"
              ? completedTripDetails(TripService.getTripSummary(s, r.id, user, now)) : ""),
        )
        .join("") || empty("Chưa có hành trình."),
    )
  );
}

function completedTripDetails(trip) {
  return '<details><summary>' + esc(trip.durationMinutes) + ' phút · Chi tiết chuyến</summary><p class="muted">' +
    esc(trip.pickupHubId) + ' → ' + esc(trip.returnHubId || "—") + ' · ' + time(trip.start) + ' – ' + time(trip.end) +
    (trip.issueDescription ? '<br>' + esc(trip.issueDescription) : '') + '</p></details>';
}
