# Đánh giá DragonBallOffline v1.0.32 trên Windows

Ngày 30/12/2026 · Source `417a19a` · [Release của tác giả](https://github.com/duykhang020806/DragonBallOffline/releases/tag/v1.0.32)

**GO để chơi thử trên PC. NO-GO để chọn làm nền custom dài hạn cho cả Windows và Android ở thời điểm này.** JAR chạy được qua emulator và giữ tiến trình sau khi đóng hẳn. Ba rủi ro lớn nhất là thiếu source Java của gameplay chính, quy trình build phụ thuộc binary và chưa chứng minh được bot cùng giao dịch đáp ứng nhu cầu chơi solo.

## 1. Cấu trúc bản phát hành và dữ liệu save

Đã đối chiếu SHA-256 của JAR, JAD và APK với GitHub Releases và kiểm tra đọc toàn bộ ZIP của JAR và APK. Kết quả khớp. Đây là kiểm tra tính toàn vẹn của file tải về, chưa đánh giá độ an toàn của ứng dụng.

| File | Kết quả kiểm tra trực tiếp |
| --- | --- |
| JAR | 33.338.814 byte, 3.125 entry. Trong 546 class có 528 class ở `x/`, 17 ở `mod/` và `main/GameMidlet.class`. Manifest khai báo MIDP 2.0, CLDC 1.1. |
| JAD | 259 byte. Tên JAR, kích thước, phiên bản và entry point khớp manifest. |
| APK | 176.617.426 byte, 6.100 entry, 22 DEX, 72 entry dưới `lib/`. DEX 21 chứa 2.572 class, DEX 22 chứa 32 class theo header DEX. |

Cả hai gói có 1.701 entry `x1/`, 355 `img_by_name/`, 293 `map/` và 182 `mymap/`. Riêng APK có thêm 2.309 entry `x3/` chiếm 121.580.723 byte sau nén. Điều này giải thích phần lớn chênh lệch dung lượng. [repack_j2me.py](../scripts/repack_j2me.py) chỉ đưa x3 vào khi chọn `--include-x3`. Số file map không cho biết số khu vực chơi được.

### RMS và khả năng phục hồi

[xmf7.smali](../smali_c21/x/xmf7.smali) dùng RecordStore, có tên `nro_offline_release_v1` và tiền tố `nro_offline_release_v1_s` cho slot bổ sung. [J2meLowerAndBridge.java](../tools/j2me/J2meLowerAndBridge.java) ánh xạ thao tác SaveNow sang [x15f.smali](../smali_c21/x/x15f.smali). Trên FreeJ2ME-Plus, bộ dữ liệu nằm trong `rms/65c24a99_RHJhZ29uQm95/` cạnh thư mục chạy emulator.

- Payload quan sát được bắt đầu bằng ASCII `NRR1` (hex `4E 52 52 31`). Tám byte cuối gồm `CRC1` (hex `43 52 43 31`) và CRC32 lưu dưới dạng số nguyên 4 byte big-endian.
- Tính lại CRC32 trên tất cả byte trước `CRC1` cho 6 record. Cả 6 đều khớp. Bộ đầu có 3 record dài 3.305 byte, bộ review có 3 record dài 3.313 byte. Ví dụ record `.1` bộ đầu cho kết quả `EA9619DF`. Kích thước này chỉ đúng với mẫu thử.
- Ba file `.1/.2/.3` thuộc cùng một RecordStore. Không suy ra mỗi file là một slot nhân vật. Khi backup cần đóng emulator và giữ cả thư mục RMS gồm metadata `.rms`. Đã khôi phục bản ZIP sang thư mục riêng và tải được nhân vật. Chưa kiểm tra chuyển save sang Android.

## 2. Khởi động trên PC

Môi trường thử gồm Windows, JDK 17, FreeJ2ME-Plus AWT, JAR gốc và JAD cùng thư mục. Lần đầu với canvas 240×320 chỉ thấy trắng. Khi chuyển sang 480×320, encoding ISO-8859-1 và tắt Java2D D3D, menu hiển thị và nhập liệu hoạt động. Đã thay đổi nhiều biến cùng lúc nên chưa xác định nguyên nhân màn hình trắng.

Thử nghiệm không khởi động Java server riêng, MySQL hay Termux. Lần chạy lại đặt HTTP/HTTPS proxy của JVM về `127.0.0.1:1`. Log có thông báo đóng HTTP connection. Chưa ngắt toàn bộ mạng, nên chưa kết luận game luôn chạy được khi mất Internet. Log cũng báo thiếu một số ảnh như `x1/bg/light.png` và `x1/mainImage/glass0.png`. Vẫn vào được map, chưa kiểm tra hết hiệu ứng.

## 3. Gameplay và giao dịch

Phiên gốc dùng nhân vật Namec `fghij`, chế độ Gốc. Phiên review dùng bản sao RMS tách riêng. Nhận đệ tử bằng menu thử nghiệm chỉ chứng minh tính năng cấp và lưu đệ tử. Phần thưởng theo tiến trình tự nhiên cần kiểm tra riêng.

| Hạng mục | Quan sát trực tiếp trên FreeJ2ME-Plus | Giới hạn hoặc bằng chứng bổ sung |
| --- | --- | --- |
| Khởi đầu và nhiệm vụ | Thấy 3 slot, 3 chế độ. Tạo nhân vật, di chuyển, đổi map, nói chuyện với Moori, thu hoạch 5/5 đậu và nhận nhiệm vụ đánh 5 mộc nhân. | Chưa hoàn tất cốt truyện hay thử hai độ khó còn lại. |
| Boss | Mở danh sách boss, thấy thông báo xuất hiện và Tiểu đội trưởng giao chiến ở Làng Mori. Nhân vật kiệt sức, hồi sinh tại chỗ rồi có thể về nhà sau lần kiệt sức tiếp theo. | Chưa xác định đòn kết liễu, quyền nhận đồ, tỷ lệ drop hoặc chu kỳ hồi sinh. |
| Bot | Popup Admin hiển thị `Clients: 1`, `Sessions: 1`, `Bot player: 1/15`. Quan sát nhân vật khác tham chiến và vật phẩm rơi trong làng. | Con số 1/15 là giá trị UI. Chưa chứng minh 15 bot đồng thời hay bot tự làm nhiệm vụ. [SmartBotAI.java](../j2me_src/mod/SmartBotAI.java) xử lý lời mời PK, kiểm tra trạng thái và tìm ứng viên. [xle6.smali](../smali_c21/x/xle6.smali) gọi tick và callback kết thúc đấu. Chưa hoàn thành một trận PK theo lời mời. |
| Đệ tử | Menu liệt kê 5 lựa chọn và cảnh báo khi đổi. Nhận đệ tử thường, xem sức mạnh 2.000 và sức đánh 29. Đóng hẳn rồi mở lại vẫn còn đệ tử. | Chưa thử 4 loại còn lại, đổi khi có đồ hoặc hợp thể. |
| Trang bị | Lấy Rada cấp 1 từ rương, tháo ra túi và đeo lại. Chí mạng đổi 1% → 0% → 1%. Sau restart vẫn đeo đúng Rada. | Chưa kiểm tra nâng cấp, ghép hoặc chuyển đồ sang đệ tử. |
| Save | Bấm Lưu game, thấy thông báo xác nhận. Sau restart vẫn có nhân vật, đệ tử, Rada và 199 ngọc sau hồi sinh từ mức 200. | Đã thử restore ZIP ở thư mục khác. Chưa thử crash giữa lúc lưu hay xung đột nhiều slot. |

### Giao dịch — kết quả đọc source, chưa nghiệm thu trên hai máy

| Luồng | Bằng chứng và đánh giá | Cần kiểm tra thực tế |
| --- | --- | --- |
| Thương nhân | [xbdf.smali](../smali_c21/x/xbdf.smali) đoạn 2982–3166 kiểm tra thương nhân còn hiện diện, đang bay, sắp rời đi và giao dịch đang mở. Có nhánh chỉ cho xem mặt hàng LAN. | Mua tại chỗ, hủy, thử khi túi đầy hoặc NPC rời map. Đối chiếu tiền và đồ sau restart. |
| Ký gửi | [xb73.smali](../smali_c21/x/xb73.smali) có logic đổi ngày chợ, kiểm tra listing và gọi [xbj4.smali](../smali_c21/x/xbj4.smali) để xử lý giao dịch. [AdminMenu.java](../j2me_src/mod/AdminMenu.java) có `syncKyGuiBuffItems`. | Đăng bán, rút, mua và nhận tiền. Chưa có bằng chứng bot tự định giá hoặc mua hàng của người chơi. |
| LAN | `xb73.smali` dòng 3661 có nhánh chợ LAN chỉ xem. `xbdf.smali` dòng 2982 chặn giao dịch xuyên máy trong một nhánh. [xfgk.smali](../smali_c21/x/xfgk.smali) và `xbj4.smali` có trạng thái chờ, giữ tiền và hoàn trả. Mỗi luồng có giới hạn riêng. | Chưa có phiên host/client thứ hai. Chưa xác nhận giao dịch trực tiếp, mua từ chợ LAN hay khôi phục khi mất kết nối. Không tính các luồng này là đã hỗ trợ đầy đủ. |

Bằng chứng local dưới `%LOCALAPPDATA%/NgocRongOffline/` để giữ dữ liệu chơi ngoài Git. Thư mục `qa-v1.0.32/` có `play.png`, `verify.png` và backup. Thư mục `review-1032/test/` có `boss.png`, `admin3.png`, `petok.png`, `equipped.png`, `unequip.png`, `reequip.png`, `savereview.png`, `restored.png` và `playthrough.log`.

## 4. Khả năng custom và build

| Phần | Có gì trong Git | Tác động |
| --- | --- | --- |
| Java Android | `mod_src/` có 23 file Java, gồm mod, updater, lớp tích hợp Android và stub phục vụ biên dịch. | Chỉ một phần source được đóng vào DEX 22. Không thể coi 23 file này là toàn bộ game. |
| Java J2ME | `j2me_src/` có 6 file. Năm tên chung với Android gồm AdminMenu, SmartBotAI, BotNameGen, CostumeEffectManager và ModLog. Cả năm cặp khác nội dung. J2meBridge chỉ có ở nhánh J2ME, XAccess được sinh trong pipeline. | Một thay đổi ở Android không tự áp dụng lên PC. Cần kiểm thử cả hai luồng khi thay đổi hành vi chung. |
| Logic chính | `smali_c21/` có 2.572 file Smali, riêng `x/` có 528 file, 20.998.343 byte. Tên class và method phần lớn bị obfuscate. | Có thể lần theo hành vi, nhưng sửa nhiệm vụ, AI, kinh tế và serialization khó hơn nhiều so với Java có tên rõ ràng. |
| Binary | [repack_apk.py](../scripts/repack_apk.py) thay DEX 5, 8, 12, 13, 21 và thêm DEX 22. Cả 6 file trong `patched_dex/` trùng từng byte với DEX tương ứng của APK đã tải. | Không thấy bộ source và quy trình tái tạo đầy đủ DEX 5/8/12/13. Các phần khác còn phụ thuộc Base APK ngoài Git. |

**Rủi ro build và cập nhật**

1. [build_apk.ps1](../scripts/build_apk.ps1) dòng 51 và 64 yêu cầu 31 class cả trước và sau D8. DEX 22 trong Git và release đều khai báo 32 class. Đây là sai khác đã đo, chưa chạy Android build để xác định bước nào sẽ lỗi. Cần đối chiếu danh sách class trước khi sửa điều kiện.
2. [build_j2me.ps1](../scripts/build_j2me.ps1) cần Base APK và toolchain chuyển đổi. [build-j2me.yml](../.github/workflows/build-j2me.yml) dòng 51 tải APK từ release của chính repo chạy workflow. Repo private chưa có release tại lúc kiểm tra. Chỉ push source chưa đủ để workflow lấy APK.
3. [AutoUpdater.java](../mod_src/mod/AutoUpdater.java) dòng 21–23 truy vấn release của `duykhang020806/DragonBallOffline`. Remote Git `origin` không đổi nguồn cập nhật Android. Bản custom có thể nhận thông báo từ upstream. Chưa thử cài đè hay xác minh tương thích chữ ký.

## 5. Quyết định

**GO cho bản tham chiếu và chơi thử PC.** Có thể kiểm tra vòng chơi cơ bản ngay với bản phát hành. Đổi lại phải dùng emulator, nhập chat bất tiện và vẫn còn cảnh báo tài nguyên.

**NO-GO cho nền tảng custom lâu dài hiện tại.** Chưa nên đầu tư launcher EXE hoặc phát hành APK riêng khi chưa tái tạo được cả hai build và chưa kiểm chứng bot, giao dịch, save trên Android. Giữ repo này làm mốc so sánh. Nếu ưu tiên làm chủ gameplay, nên đánh giá nền tảng có source được phép sử dụng và chung logic cho hai hệ máy. Chi phí ban đầu cao hơn vì phải kiểm tra lại độ đầy đủ tính năng.

Chỉ xét lại quyết định khi có thể build sạch từ đầu với nguồn binary và quyền sử dụng rõ ràng, giải thích được chênh lệch 31/32, kiểm tra cập nhật không làm mất save, thử mất mạng thực sự trên cả hai nền tảng và xác minh bot cùng giao dịch qua nhiều phiên. LAN là tiêu chí bổ sung nếu dự định hỗ trợ chơi chung.
