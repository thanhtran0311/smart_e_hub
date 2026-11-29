# Xác minh Smart E-Hub theo Submit 3

Kiểm tra ngày 29 tháng 11 năm 2026, múi giờ Asia/Saigon. Phạm vi là SPA cục bộ sau khi bỏ ví và tiền cọc, seed trong `data/` và các bộ kiểm thử của dự án. Các PDF tham chiếu được giữ nguyên.

## Kiểm thử tự động

Chạy `node --test "tests/node/*.test.mjs"` với Node.js 24.11.1. Kết quả **55 đạt, 0 lỗi, 0 bỏ qua**.

| Bộ test | Số ca | Hành vi đã kiểm tra |
| --- | --- | --- |
| `store.test.mjs` | 9 | Seed và liên kết, lỗi ghi rollback, khôi phục/reset, freshness, snapshot cũ thiếu collection, loại bỏ dữ liệu ví/cọc cũ và giữ đơn cùng phiên sạc, hai phiên tranh cùng xe |
| `student.test.mjs` | 18 | Đặt bằng version, tìm theo bán kính, chốt nhận và Hub offline, đổi chốt trả, đối soát sau lỗi ghi, đặt/hủy/check-in/hết hạn không thay đổi tài khoản, chống trùng lịch, sạc an toàn và chi phí ước tính giả lập |
| `operator.test.mjs` | 27 | Phân công sau commit, ô đích lỗi, bàn giao 4/5, version lịch sạc, phản hồi từng cổng, ngắt an toàn, bảo trì và xử lý đơn bị ảnh hưởng không có cọc, mô phỏng và khuyến nghị, phân quyền, telemetry |
| `uml.test.mjs` | 1 | Đủ 184 phương thức đúng tên và lớp khai báo trong mô hình UML |

## Trình duyệt

Chạy `node tests/browser/browser-smoke.mjs` trên Edge headless qua Playwright, máy chủ Node tĩnh lắng nghe ở `http://127.0.0.1:8175/`. Kết quả **8/8 nhóm đạt**, desktop 1365 × 920 và mobile 390 × 844. Selector điều hướng chọn link trong sidebar để tránh link bị ẩn trong mục thu gọn.

- Tìm Hub, lọc bán kính, đặt E-102, xác nhận khóa, rời ô, tải lại và trả xe.
- Xe dùng chung đang sạc giữ khóa khi timeout, chỉ mở khóa sau ngắt điện và rút cáp.
- Đặt ô và check-in không có ví/cọc, đặt cổng, ghi kWh và chi phí sạc ước tính (giả lập), ngắt điện rồi rút cáp. Kiểm tra UI và snapshot không còn dữ liệu ví/cọc.
- Trang giới thiệu, đăng nhập theo vai trò, thông tin tài khoản và các nhãn điều hướng.
- Chặn route sai vai trò, tạo lệnh điều phối và bàn giao 4/5 xe.
- Áp dụng kế hoạch sạc có lệnh chờ, bỏ gói trùng, nhận gói từ ô, lưu/chạy mẫu What-if, gửi khuyến nghị, tạo sự cố và xuất CSV.
- Điều hướng mobile, kiểm tra tràn ngang, đăng xuất và mở thông báo đã gửi sau khi đăng nhập Sinh viên. Bộ thu lỗi ghi nhận 0 lỗi JavaScript hoặc HTTP trong các luồng này.
- Hai tab xác nhận cùng version xe, chỉ một đơn được ghi và phiên đăng nhập của từng tab được giữ riêng.

## Tài liệu thiết kế

Kiểm thử UML xác minh 184 phương thức đúng tên và lớp khai báo. Các mô tả Markdown, schema, kịch bản demo và [danh mục ca thủ công](../../tests/manual/test-cases.md) đã được đồng bộ với việc bỏ ví/cọc và chỉ giữ chi phí sạc giả lập. Các PDF thiết kế không được chỉnh sửa trong đợt này.
