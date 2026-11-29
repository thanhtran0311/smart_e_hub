# Kiểm tra thủ công Smart E-Hub

Khôi phục seed trước mỗi nhóm nếu muốn có trạng thái ban đầu như nhau. Mọi thay đổi của hai vai trò phải được thực hiện trong cùng trình duyệt và cùng origin.

| Ca | Trạng thái trước | Thao tác | Kết quả cần kiểm tra |
| --- | --- | --- | --- |
| M01 | Chưa đăng nhập | Tìm Metro, lọc scooter, pin ≥70%, chọn Hub trực tiếp trên map | Ghim Hub và danh sách xe khớp bộ lọc; không còn danh sách nút Hub lặp bên dưới |
| M02 | Guest | Mở URL operator trực tiếp | Hiện đăng nhập, chưa cho thực hiện thao tác vận hành |
| M03 | student01 | Mở #/operator/network-dashboard | Báo thiếu quyền, đưa về màn Sinh viên |
| M04 | Guest | Nhập sai mật khẩu, sửa lại | Lỗi trong hộp thoại, đăng nhập hợp lệ chuyển đúng phân hệ |
| M05 | E-102 AVAILABLE | Đặt xe, reload, Back, Forward | Giữ đơn và xe RESERVED, route có thể khôi phục |
| M06 | Đơn xe mới | Tăng 15 phút | Đơn EXPIRED, xe docked được xét lại trước khi mở cấp phát |
| M07 | Giữ xe còn 1 phút | Bắt đầu nhận, tăng 1 phút | Đơn tiếp tục check-in theo hạn riêng |
| M08 | CHECKING_IN | Phản hồi mở khóa timeout, sau đó thành công | Timeout giữ trạng thái, lần xác nhận mới cho tiếp tục |
| M09 | Xe đã mở khóa | Xác nhận nhận, sau đó cảm biến rời ô | Ô chỉ trống ở bước cảm biến |
| M10 | Chuyến đang chạy | Giữ ô H-02, thử mã ô sai, sửa lại | Mã sai bị từ chối, sau khóa và hoàn tất các bản ghi khớp |
| M11 | PV-01 chưa đặt ô | Đặt khung giờ hiện tại | Đơn CONFIRMED, ô vật lý vẫn trống, UI không có ví hoặc cọc |
| M12 | Đơn ô đã giữ | Hủy, rồi tải lại | Đơn CANCELLED, ô giữ trạng thái vật lý |
| M13 | Xe cá nhân đã vào ô | Đặt CHG-01-02, quét mã, đóng relay timeout | Cổng chờ, kWh chưa tăng |
| M14 | Đã cắm | Đóng relay thành công, tăng thời gian, dừng sạc | kWh tăng, chi phí ghi rõ ước tính giả lập, xác nhận ngắt nguồn giữ cổng đến lúc rút đầu cắm |
| M15 | Đơn đỗ đã hết giờ ân hạn | Tăng 15 rồi 1 phút | Đơn EXPIRED một lần, lịch liên quan bị hủy, tài khoản giữ nguyên |
| M16 | H-01 và H-02 online | Tạo lệnh 5 xe, xác nhận rời Hub | Đích giữ 5 chỗ, ô nguồn được giải phóng theo xác nhận |
| M17 | Lệnh đang vận chuyển | 4 xe đến, 1 xe chưa bàn giao | PARTIALLY_COMPLETED, 4 xe tại đích, chỗ thừa nhả, xe thất bại chờ kiểm tra |
| M18 | Lệnh PENDING đã gửi phân công | Hủy lệnh, sau đó xác nhận đội đã thu hồi và xe chưa rời Hub | Giữ nguyên ô đích khi chờ xác nhận. Sau xác nhận mới nhả ô và mở lại xe đủ điều kiện |
| M19 | CHG-01-01 đang sạc | Áp dụng kế hoạch ưu tiên | Lưu kế hoạch và lệnh chờ cho lịch tương lai, phiên đang chạy giữ nguyên |
| M20 | Xe có đơn đặt trước | Ghi sự cố, cách ly, gửi phiếu lỗi rồi gửi lại | Chặn cấp phát, đơn AFFECTED, mã phiếu nhất quán |
| M21 | Cổng đang sạc bị báo sự cố | Cách ly ngay | PENDING_CHECK, yêu cầu dừng sạc và rút cáp an toàn trước khi tiếp tục |
| M22 | Đơn AFFECTED | Thay tài nguyên hoặc hủy, nghiệm thu sửa chữa | Trạng thái đơn và lịch phụ thuộc có kết quả, người dùng được thông báo |
| M23 | Nhu cầu đích 500% | Chạy what-if | Có snapshot, thời gian và đánh dấu dữ liệu cũ, vận hành chưa bị thay đổi |
| M24 | Có khuyến nghị PENDING | Chọn áp dụng một phần, rồi xử lý bù | Có audit, lệnh chưa gửi có thể hủy. Lệnh đã gửi chờ xác nhận thu hồi, lệnh đã chạy cần đối soát |
| M25 | Snapshot đã có | Thay đổi xe qua điều phối rồi áp dụng khuyến nghị cũ | Revalidation chặn phần không còn hợp lệ |
| M26 | Có gói telemetry hợp lệ | Gửi lại, gửi cũ, gửi sai | Log phân loại, dữ liệu mới nhất được bảo toàn |
| M27 | H-01 online | Phát offline, thử commit, sau đó phát live | Dữ liệu cũ có thời điểm, commit bị chặn đến khi có live |
| M28 | Đang có chuyến/lịch | Reload và đăng xuất/đăng nhập | Trạng thái nghiệp vụ giữ trong cùng origin |
| M29 | Rộng 390px | Mở menu, đổi trang, thao tác form | Nội dung vừa màn, bảng cuộn riêng, nút có thể chạm |
| M30 | Phiên đã thay đổi | Chọn reset, hủy xác nhận, sau đó xác nhận | Hủy giữ dữ liệu, xác nhận nạp seed và thoát tài khoản |
| M31 | Xe E-102 đã mở khóa | Operator cho Hub mất kết nối rồi Sinh viên xác nhận nhận xe | Chưa tạo chuyến cho đến khi Hub và chốt được đối chiếu lại |
| M32 | Đã giữ chốt trả | Báo hỏng chốt, dùng Đổi chốt trả xe | Chốt lỗi được nhả sau khi giữ được chốt thay thế |
| M33 | Một xe có hai khung đỗ liền nhau | Giữ xe ở ô đầu sau giờ, thử check-in ô thứ hai rồi xác nhận xe rời ô đầu | Ban đầu bị chặn, sau xác nhận rời ô mới được check-in |
| M34 | Lệnh điều phối PENDING | Báo sự cố ô đích rồi thử xác nhận xe rời Hub | Xe vẫn ở Hub nguồn và lệnh vẫn PENDING |
| M35 | Có hai cổng đã cắm trong khung giờ | Chọn một cổng mô phỏng timeout rồi áp dụng kế hoạch | Hai lệnh có kết quả riêng, cổng timeout giữ trạng thái chưa cấp điện |
| M36 | CHG-01-01 gặp lỗi ngắt sạc | Operator yêu cầu ngắt điện, student02 rút cáp rồi Operator cách ly | Ghi mã lỗi/lệnh, chỉ cách ly sau xác nhận ngắt và rút |
| M37 | Cảm biến ô/cổng chưa đăng ký | Phát gói hợp lệ, tăng hai phút, phát gói mới | Timeout riêng cảm biến, Hub vẫn trực tuyến và cảm biến phục hồi từ gói mới |
| M38 | What-if đã có đề xuất chuyển hướng | Lưu mẫu, chạy lại, áp dụng đề xuất rồi mở Thông báo bằng Sinh viên | Hiện dự báo xe, ô, sạc và thông báo đúng người nhận |
| M39 | Seed mới, H-04 còn một ô cá nhân | Chọn Bách khoa trên bản đồ, rồi mở danh sách Hub trả xe khi có chuyến | Ghim và chi tiết ghi 0 chỗ trả dùng chung, 1 ô cá nhân; Hub nhận trả bị vô hiệu hóa kèm lý do hết chỗ dùng chung |
| M40 | Operator chủ động phát mất kết nối cho H-05, Hub khác quá hạn dữ liệu | Mở danh sách Hub nhận trả | Có lý do mất kết nối/quá hạn ngay trong option; chỉ chọn Hub còn chỗ dùng chung và dữ liệu hiện hành |
| M41 | Metro có 8 xe khả dụng, KTX A có 1 | Đặt xe Metro, nhận và hoàn tất trả tại KTX A | Map Metro còn 7, KTX A tăng lên 2; bộ lọc pin chỉ đổi danh sách phù hợp, không đổi định nghĩa số xe trên ghim |
| M42 | Seed mới hoặc phiên cũ chưa thay đổi KTX B | Tải lại trang, chọn KTX B trên map và trong danh sách nhận trả | 5/5 Hub trực tuyến; KTX B hiển thị xe, hai loại ô và cổng sạc; có thể đặt và trả xe bình thường |
| M43 | Chuyến đã xác nhận chốt/khóa, đang chờ đối soát | Tạo đủ telemetry để sự kiện chốt ra khỏi log 250 bản ghi, tải lại rồi hoàn tất trả xe | Bằng chứng trong chuyến còn nguyên; chuyến hoàn tất, xe và ô đích nhất quán; cảm biến mới hơn báo ô trống vẫn chặn đối soát |
| M44 | Thiết bị đã nhận gói hợp lệ | Sau khi cắt log và tải lại, gửi lại gói cũ/trùng hoặc cùng dấu thời gian | Không thay đổi công suất/trạng thái tài nguyên và không khôi phục kết nối; gói hợp lệ mới hơn mới được áp dụng |
| M45 | Lệnh điều phối IN_TRANSIT có chỗ giữ tại Hub đích | Cho cảm biến ô đích offline hoặc quá hạn, thử Đã đến, phát telemetry hợp lệ rồi thử lại | Lần đầu báo lý do và giữ nguyên xe, lệnh, chỗ giữ; sau phục hồi bàn giao được từng xe |
| M46 | Sinh viên đã mở khóa xe hoặc đã xác minh chốt trả | Xác nhận nhận xe, đóng popup Đã hiểu; cuối chuyến Đối soát & hoàn tất, đóng popup; thử lại với lỗi lưu dữ liệu | Chỉ sau commit thành công mới hiện Nhận xe thành công / Trả xe thành công, đúng mã xe, mã chuyến và Hub; mở khóa/chờ đối soát/lỗi lưu chưa báo thành công; popup dùng được trên desktop và mobile |
| M47 | Phiên cũ trong localStorage hoặc IndexedDB có ví/cọc và đơn/phiên sạc đang lưu | Mở bản mới rồi tải lại | Snapshot IndexedDB bỏ trường ví/cọc, giữ đơn/phiên sạc và tài khoản theo tab; KTX B mặc định cũ được nâng cấp trực tuyến |

Các ca cạnh tranh version, lỗi ghi kho lưu trữ và rollback được kiểm tra tự động bằng Node trong student.test.mjs, operator.test.mjs và store.test.mjs. Bộ reliability.test.mjs tự động tạo log vượt 250 bản ghi để kiểm tra M43–M44, tải lại, lỗi ghi và phục hồi cảm biến tại M45; browser-smoke.mjs kiểm tra M45–M46 trên UI, gồm lỗi ghi IndexedDB; storage-migration.mjs kiểm tra M47. Bộ contention-100.mjs kiểm tra 100 yêu cầu đồng thời cho từng UC02/05/06/09. Kết quả kiểm tra thực tế được ghi trong docs/final/verification.md.
