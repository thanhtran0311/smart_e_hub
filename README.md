# Smart E-Mobility Hub

Ứng dụng SPA thuần cho bài tập lớn Công nghệ phần mềm của nhóm 5vang3sao, bao phủ UC01–UC14. HTML, CSS, JavaScript ES modules và dữ liệu mẫu chạy trên máy chủ tĩnh. Toàn bộ tài nguyên giao diện nằm trong dự án.

## Chạy trên máy cá nhân

Mở terminal tại thư mục gốc của repo và chạy một trong hai lệnh sau.

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Hoặc dùng Node.js 22 trở lên.

```powershell
node tools/serve.mjs
```

Mở http://127.0.0.1:8000. Dùng cùng địa chỉ và cổng cho các lần demo để khôi phục đúng dữ liệu đã lưu. Các URL localhost, 127.0.0.1 và các cổng khác nhau có vùng lưu trữ riêng. ES modules và JSON được tải qua HTTP, vì vậy hãy mở ứng dụng qua máy chủ tĩnh.

Có thể nhấp đúp start-demo.bat. Script ưu tiên máy chủ Node nếu Node đã được cài, sau đó dùng Python. Dừng máy chủ bằng Ctrl+C.

## Tài khoản mô phỏng

| Tài khoản | Vai trò | Xe cá nhân | Mật khẩu |
| --- | --- | --- | --- |
| student01 | Sinh viên | PV-01 | 123456 |
| student02 | Sinh viên | PV-02 | 123456 |
| operator01 | Vận hành | — | 123456 |
| dual01 | Sinh viên và Vận hành | PV-03 | 123456 |

Nhấp tên người dùng ở góc phải để đăng xuất. Mỗi tài khoản thấy các màn hình tương ứng với quyền của mình. Router và bộ xử lý use case kiểm tra quyền từ phiên đã đăng nhập.

## Dữ liệu và điều khiển demo

- 5 Hub, 26 xe dùng chung, xe cá nhân, ô đỗ, cổng và lịch sạc có sẵn trong data/*.json. Các Hub có mã H-01 đến H-05 tương ứng Metro, KTX A, Thư viện, Bách khoa và KTX B.
- H-01 có xe E-102 phù hợp để bắt đầu demo. H-02 có nhiều chỗ trả xe dùng chung. H-04 đã đầy khu trả xe dùng chung, chỉ còn một ô đỗ cá nhân; danh sách Hub nhận trả hiển thị lý do và không cho chọn Hub này. Cả 5 Hub mặc định trực tuyến; H-05 (KTX B) có 4 xe khả dụng, 2 chỗ trả dùng chung, 2 ô cá nhân trống và 2 cổng sạc.
- Phiên cũ còn giữ KTX B offline từ seed ban đầu được cập nhật khi tải lại và giữ nguyên dữ liệu nghiệp vụ. Khi cần thử mất kết nối, Operator chủ động phát gói Hub mất kết nối trong Telemetry IoT; trạng thái này vẫn được lưu qua lần tải lại.
- Bản đồ tách số xe khả dụng, chỗ trả xe dùng chung và ô đỗ cá nhân trống. Bộ lọc chỉ thu hẹp danh sách xe; số xe khả dụng trên ghim Hub vẫn là tổng xe đủ điều kiện cho thuê tại Hub. Xe nguồn giảm khi đặt giữ; xe đích tăng sau khi hoàn tất trả xe đủ điều kiện.
- CHG-01-01 đang có phiên sạc của student02 (PV-02) và lịch tương lai của dual01 (PV-03). CHG-01-02 trống để student01 thử sạc ngay.
- E-304 tại H-03 có phiên sạc mẫu trên CHG-03-01 để demo ngắt sạc, xác nhận rút cáp rồi mở khóa. Dữ liệu này có sẵn ở phiên mới hoặc sau khi khôi phục dữ liệu mẫu.
- Nút Điều khiển demo ở cuối sidebar tăng thời gian thêm 1, 2, 15 hoặc 60 phút. Dùng chức năng này để thử hết hạn giữ xe, check-in và thay đổi chỉ số năng lượng. Nhánh khôi phục dữ liệu có hộp xác nhận.
- Mỗi 15 giây, nguồn telemetry giả lập gửi heartbeat cho các Hub trực tuyến, xử lý thời hạn và cập nhật UI. Hub đã bị ngắt kết nối thủ công giữ nguyên dữ liệu cũ đến khi phát gói hợp lệ.
- Trạng thái vận hành được lưu trong IndexedDB. Khi mở lần đầu sau khi nâng cấp, ứng dụng đọc dữ liệu demo cũ từ localStorage và loại bỏ ví/cọc. Các tab cùng địa chỉ demo dùng chung dữ liệu vận hành, còn tài khoản đang đăng nhập được giữ riêng theo từng tab. Tải lại tab vẫn giữ tài khoản, đơn, chuyến, lịch và đồng hồ.

## Cấu trúc thư mục

- [src/](src/) chứa mã SPA, được chia theo tầng giao diện, ứng dụng, nghiệp vụ và hạ tầng.
- [assets/](assets/) chứa font, biểu tượng và bản đồ dùng khi chạy. [data/](data/) chứa dữ liệu mẫu và cấu hình demo.
- [tests/](tests/) gồm ca kiểm thử Node, Playwright và kiểm tra thủ công. [tools/](tools/) chứa máy chủ demo cục bộ.
- [docs/](docs/) chứa tài liệu thiết kế, bàn giao và đối chiếu.

Xem [cây thư mục và kiến trúc chi tiết](docs/repository-structure.md).

Xem [PDF Submit 3](docs/references/submission-3.pdf), [Deployment View](docs/submission-3/deployment-view.md), [Implementation View](docs/submission-3/development-view.md) và [44 lớp cùng 184 phương thức](docs/submission-3/class-and-method-descriptions.md).

## Đối chiếu use case và cách kiểm tra

| UC | Route sau dấu # | Module | Dấu hiệu hoàn tất |
| --- | --- | --- | --- |
| 01 | /student/hub-search | student.searchHubs, hub-search.js | Tìm theo tên, khu vực hoặc bán kính từ mốc demo, lọc loại xe và pin |
| 02 | /student/hub-search | student.validateBooking → confirmReservation | Xem trước kèm version, giữ xe 15 phút sau xác nhận |
| 03 | /student/pickup-return | student.beginPickup → leaveSlot | Xác nhận ngắt sạc và rút cáp trước khi mở khóa xe còn nối sạc. Ô nguồn chỉ trống sau xác nhận xe rời ô |
| 04 | /student/pickup-return | student.requestReturn → finishReturn | Chuyến hoàn tất, xe và ô đích nhất quán |
| 05 | /student/parking-charging | student.bookParking → leaveParking | Giữ khung giờ, kiểm tra trùng lịch; ô đổi theo cảm biến |
| 06 | /student/parking-charging | student.bookCharging | Giữ lịch theo khung giờ, kiểm tra trùng và công suất |
| 07 | /student/parking-charging | student.plugCharger → unplugCharger | Ngắt điện rồi rút đầu cắm mới mở cổng |
| 08 | /operator/network-dashboard | networkSnapshot, operator views | Tải, công suất, kết nối và thời điểm cập nhật, xuất JSON hoặc CSV |
| 09 | /operator/vehicle-dispatch | operator dispatch | Giữ sức chứa đích và bàn giao theo từng xe |
| 10 | /operator/charging-schedule | proposeSchedule, schedule.apply, processPendingEffects | Lưu kế hoạch và lệnh, ghi phản hồi từng cổng đủ điều kiện |
| 11 | /operator/incidents | recordIncident, operator incident | Ngắt an toàn, cách ly, gửi lại phiếu cùng mã và xử lý đơn bị ảnh hưởng |
| 12 | /operator/what-if | simulation.run, simulation.template | Lưu và chạy lại mẫu, dự báo thiếu xe, đầy ô và quá tải sạc |
| 13 | /operator/what-if | recommendation apply/batch/compensate | Kiểm tra lại live state, áp dụng theo lựa chọn và audit |
| 14 | /operator/telemetry | telemetry.emit, checkSensorTimeouts | Gói Hub, xe, ô và cổng, cảnh báo lỗi và timeout từng thiết bị |

Kịch bản xuyên suốt nằm trong [docs/final/demo-script.md](docs/final/demo-script.md). Danh sách kiểm tra thủ công nằm trong [tests/manual/test-cases.md](tests/manual/test-cases.md).

## Chạy kiểm thử

Kiểm thử nghiệp vụ chỉ cần Node.js 22 trở lên và thư viện chuẩn.

```powershell
node --test "tests/node/*.test.mjs"
```

Các ca kiểm thử bao gồm tranh cùng tài nguyên, check-in sát hạn, lỗi ghi giữa giao dịch, đổi chốt trả, một xe chiếm ô, điều phối 4/5 xe, ô đích bị cách ly, lệnh sạc sau commit, phiên sạc lỗi, phiếu bảo trì gửi lại, dữ liệu mô phỏng cũ và telemetry cảm biến. Bộ hồi quy còn kiểm tra bằng chứng trả xe và chống telemetry cũ/trùng sau khi cắt log 250 bản ghi, tải lại, lỗi ghi; chặn bàn giao khi cảm biến ô đích offline hoặc quá hạn rồi thử lại sau phục hồi.

Kiểm thử trình duyệt là công cụ phát triển tùy chọn. Nó dùng Playwright và Edge đã cài trên máy. Khi Playwright được cài riêng, đặt PLAYWRIGHT_MODULE thành đường dẫn thư mục package. Với máy chủ đang chạy, thực hiện như sau.

```powershell
$env:PLAYWRIGHT_MODULE='C:/duong-dan-toi/playwright'
$env:DEMO_URL='http://127.0.0.1:8000'
node tests/browser/browser-smoke.mjs
node tests/browser/storage-migration.mjs
node tests/browser/contention-100.mjs
```

Đặt DEMO_SCREENSHOT thành đường dẫn PNG nếu cần chụp màn bản đồ. Mỗi lần kiểm thử dùng browser context riêng, có seed riêng. Bộ storage-migration kiểm tra nâng cấp phiên cũ từ localStorage và IndexedDB, giữ đơn/phiên sạc/tài khoản và bỏ ví/cọc. Bộ contention-100 xếp đủ 100 yêu cầu qua Web Locks cho từng UC02/05/06/09, xác minh chỉ một yêu cầu thành công và trạng thái đã lưu nhất quán. Kết quả lần chạy bàn giao được ghi trong docs/final/verification.md.

## Các giả định và giới hạn MVP

- Phạm vi triển khai theo bản nộp 3, mục 2.3. Xác thực, telemetry, relay, khóa xe, đội vận chuyển và bảo trì đều được mô phỏng phía client. Phân quyền trong UI phục vụ minh họa thiết kế. Dữ liệu tài khoản mẫu nằm trong tệp tĩnh.
- Demo dùng Web Locks để tuần tự hóa giao dịch giữa các tab cùng origin trong một hồ sơ trình duyệt. Mỗi giao dịch đọc lại snapshot đã commit trước khi kiểm tra version. Các trình duyệt, hồ sơ và thiết bị khác nhau có dữ liệu độc lập. Chạy demo bằng trình duyệt hỗ trợ Web Locks trên localhost hoặc 127.0.0.1.
- Đặt chỗ đỗ chỉ quản lý tài nguyên và khung giờ. Quá hạn check-in sẽ hết hạn đơn và hủy lịch sạc phụ thuộc; trạng thái vật lý vẫn được đối chiếu từ cảm biến. Demo không có ví, tiền cọc hoặc phạt tiền. Phiên đã lưu từ bản cũ được loại bỏ các trường này khi nạp, giữ lại đơn, chuyến và lịch sạc.
- What-if dự báo theo bước 15 phút trên bản chụp mạng lưới. Lượt lấy xe, tỷ lệ xe đến và nhu cầu sạc là giả định demo. Kết quả hiển thị cả độ mới của dữ liệu đầu vào.
- Phiên sạc ước tính kWh từ công suất và thời gian mô phỏng, chi phí từ CHARGING_RATE_VND_KWH trong cấu hình. UI luôn ghi rõ chi phí sạc ước tính (giả lập), chỉ để tham khảo và không thực hiện thanh toán.
- Bản đồ và tọa độ tìm bán kính là dữ liệu mô phỏng khu đô thị. Phông Inter được đóng gói để chạy ngoại tuyến.
