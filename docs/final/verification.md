# Xác minh Smart E-Hub theo Submit 3

Kiểm tra ngày 29 tháng 11 năm 2026, múi giờ Asia/Saigon. Phạm vi là SPA cục bộ sau khi bỏ ví/cọc, làm rõ hai loại chỗ đỗ, bỏ danh sách Hub lặp dưới map và đưa KTX B về trực tuyến mặc định; bổ sung sửa bằng chứng trả xe, chống telemetry cũ/trùng và kiểm tra cảm biến ô đích lúc bàn giao. Đã hợp nhất `origin/main` tại `1b34383`, giữ IndexedDB, kiểm thử tranh chấp 100 yêu cầu và các sửa UC05/10/11. Các PDF tham chiếu được giữ nguyên.

## Kiểm thử tự động

Chạy `node --test "tests/node/*.test.mjs"` với Node.js 24.11.1. Kết quả **75 đạt, 0 lỗi, 0 bỏ qua**.

| Bộ test | Số ca | Hành vi đã kiểm tra |
| --- | --- | --- |
| `store.test.mjs` | 10 | Seed và liên kết, lỗi ghi rollback, khôi phục/reset, freshness, snapshot cũ thiếu collection, loại bỏ ví/cọc cũ, cập nhật KTX B offline mặc định cũ và giữ đơn đã lưu, bảo toàn offline mô phỏng, hai phiên tranh cùng xe |
| `student.test.mjs` | 19 | Đặt bằng version, tìm theo bán kính, chốt nhận và Hub offline, đổi chốt trả, đối soát sau lỗi ghi, đặt/hủy/check-in/hết hạn không thay đổi tài khoản, ghi nhận đến đúng giờ nhưng ô chưa bàn giao, chống trùng lịch, sạc an toàn và chi phí ước tính giả lập |
| `operator.test.mjs` | 30 | Phân công sau commit, ô đích lỗi, bàn giao 4/5, version lịch sạc, phản hồi từng cổng, ngắt an toàn, bảo trì và xử lý đơn bị ảnh hưởng không có cọc, loại lịch phụ thuộc bị ảnh hưởng khỏi UC10, chặn cổng mất kết nối lúc duyệt, mô phỏng và khuyến nghị, phân quyền, telemetry |
| `uml.test.mjs` | 1 | Đủ 184 phương thức đúng tên và lớp khai báo trong mô hình UML |
| `hub-ui.test.mjs` | 5 | Tách loại ô và loại ô không an toàn; lý do/vô hiệu hóa Hub hết chỗ, offline, dữ liệu quá hạn; KTX B mặc định online, nhận trả và đặt xe được; số xe khả dụng độc lập bộ lọc; số xe nguồn/đích sau hoàn tất chuyến |
| `reliability.test.mjs` | 10 | Bằng chứng trả xe qua cắt log, tải lại, lỗi ghi và receipt cũ; từ chối receipt sai hoặc quan sát mới mâu thuẫn; giữ mốc chốt trả; chống telemetry cũ/trùng cho Hub, xe, ô, cổng sau cắt log và reload; tương thích snapshot thiếu cache; rollback và hết cửa sổ lưu mã gói; chặn bàn giao khi cảm biến đích offline/quá hạn, giữ chỗ rồi thử lại sau phục hồi |

## Trình duyệt

Chạy `node tests/browser/browser-smoke.mjs` và `node tests/browser/storage-migration.mjs` trên Edge headless qua Playwright, máy chủ Node tĩnh lắng nghe ở `http://127.0.0.1:8176/`. Kết quả **9/9 nhóm đạt** (8 nhóm smoke và 1 nhóm nâng cấp dữ liệu), desktop 1365 × 920 và mobile 390 × 844. Selector điều hướng chọn link trong sidebar để tránh link bị ẩn trong mục thu gọn.

- Chọn Hub trực tiếp trên map, lọc bán kính và pin, đặt E-102, xác nhận khóa, rời ô, tải lại và trả xe. Nhận xe và hoàn tất trả xe hiện popup đúng xe/chuyến/Hub sau commit, đóng bằng Đã hiểu; lỗi ghi, bước mở khóa và chờ đối soát không hiện popup thành công. Kiểm tra popup trên desktop và mobile, lấy focus vào Đã hiểu và không tràn ngang. Không còn danh sách Hub lặp bên dưới. Bách khoa hiển thị 0 chỗ trả xe dùng chung, 1 ô cá nhân và bị vô hiệu hóa trong danh sách nhận trả. KTX B trực tuyến, hiển thị tài nguyên và được chọn nhận trả. Sau hoàn tất chuyến Metro → KTX A, số xe khả dụng trên map là 7 và 2.
- Xe dùng chung đang sạc giữ khóa khi timeout, chỉ mở khóa sau ngắt điện và rút cáp.
- Đặt ô và check-in không có ví/cọc, đặt cổng, ghi kWh và chi phí sạc ước tính (giả lập), ngắt điện rồi rút cáp. Kiểm tra UI và snapshot không còn dữ liệu ví/cọc.
- Trang giới thiệu, đăng nhập theo vai trò, thông tin tài khoản và các nhãn điều hướng.
- Chặn route sai vai trò, tạo lệnh điều phối, phát offline cho cảm biến ô đích và thử bàn giao: UI hiện lý do, lệnh/xe còn IN_TRANSIT và chỗ giữ còn nguyên. Sau telemetry mới, thử lại thành công và bàn giao 4/5 xe.
- Áp dụng kế hoạch sạc có lệnh chờ, bỏ gói trùng, nhận gói từ ô, lưu/chạy mẫu What-if, gửi khuyến nghị, tạo sự cố và xuất CSV.
- Điều hướng mobile, kiểm tra tràn ngang, đăng xuất và mở thông báo đã gửi sau khi đăng nhập Sinh viên. Bộ thu lỗi ghi nhận 0 lỗi JavaScript hoặc HTTP trong các luồng này.
- Hai tab xác nhận cùng version xe, chỉ một đơn được ghi và phiên đăng nhập của từng tab được giữ riêng.
- Nâng cấp snapshot cũ từ cả localStorage và IndexedDB: bỏ các trường ví/cọc, giữ đúng mã đơn và phiên sạc, giữ tài khoản của tab và cập nhật KTX B mặc định cũ; tải lại vẫn giữ kết quả. Lỗi ghi IndexedDB ở bước nhận/trả xe không mở popup thành công; thử lại sau lỗi mới hiện popup sau commit.

Đã xem ảnh desktop và mobile: 5/5 Hub trực tuyến mặc định, KTX B hiện tài nguyên như các Hub khác; nhãn số xe và hai loại chỗ được tách rõ, các ghim không chồng lên nhau và trang không tràn ngang. Test mất kết nối chủ động phát gói offline thay vì dựa vào seed.

Đã xem ảnh popup nhận xe trên mobile và trả xe trên desktop: tiêu đề, thông tin xe/chuyến/Hub và nút Đã hiểu hiển thị đầy đủ, không bị cắt hoặc tràn khung.

## Tranh chấp 100 yêu cầu

Chạy `node tests/browser/contention-100.mjs` trên Edge headless với IndexedDB thực. Mỗi ca có 4 tab, mỗi tab gửi 25 yêu cầu; giữ Web Lock tới khi đủ 100 yêu cầu đang chờ, sau đó mới thả khóa. Cả 4 ca đạt, tổng 400 yêu cầu:

| Ca | Thành công | Từ chối do tài nguyên thay đổi | Kết quả đã lưu |
| --- | --- | --- | --- |
| UC02 cùng xe | 1 | 99 | Một đơn và đúng liên kết xe |
| UC05 cùng ô | 1 | 99 | Một đơn, không phát sinh ví/cọc |
| UC06 cùng cổng | 1 | 99 | Một lịch và đúng liên kết cổng |
| UC09 cùng sức chứa đích | 1 | 99 | Một lệnh và một chỗ giữ |

## Tài liệu thiết kế

Kiểm thử UML xác minh 184 phương thức đúng tên và lớp khai báo. Các mô tả Markdown, schema, kịch bản demo và [danh mục ca thủ công](../../tests/manual/test-cases.md) đã được đồng bộ với việc bỏ ví/cọc và chỉ giữ chi phí sạc giả lập. Schema, hướng dẫn test và ca M43–M45 mô tả thêm bằng chứng độc lập với log, mốc telemetry lưu bền và bàn giao sau phục hồi cảm biến. Các PDF thiết kế không được chỉnh sửa trong đợt này.
