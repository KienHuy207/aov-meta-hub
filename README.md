# aov-meta-hub

AOV Meta Hub — Cẩm nang Meta & Giáo án Liên Quân Mobile đa khu vực (VN/TH/TW).

## Giai đoạn 1 — Từ điển và ảnh cục bộ

`data/master_dictionary.json` là từ điển ID chuẩn: 130 hồ sơ tướng (gồm hai dạng Flowborn), 114 trang bị và 10 ID phép bổ trợ theo đặc tả. Danh sách lấy từ Học viện Garena Việt Nam và bổ sung hai trang bị từ bản cập nhật Vết nứt thời không. Tên khu vực được đối chiếu với Garena Đài Loan, Garena Thái Lan, RoVGuide và AOV Builds; URL tham chiếu được ghi trong `metadata.sources` và tại từng mục. Tên RoV có thể dùng chữ Latin như nguồn Thái Lan. `lane` là đường chính theo nguồn hướng dẫn, không phải giới hạn vị trí của tướng.

Danh mục công khai có thể chậm hơn máy chủ và tên hoặc hiệu ứng có thể khác theo khu vực. Các tên chưa xác minh được lưu là `null` và liệt kê trong `metadata.unverified_fields`. Riêng `chuyen-sinh` vẫn giữ đúng ID yêu cầu, nhưng Học viện Garena VN chỉ ghi nhận **Chuyển sinh** là phù hiệu; mục này không phải một phép bổ trợ đã xác minh. Các kỹ năng khác trong bản cập nhật, ví dụ **Dịch chuyển**, không được thêm ngoài danh sách ID đã chốt.

## Tải và kiểm tra lại ảnh

Yêu cầu Python 3.10 trở lên. Từ thư mục gốc:

```sh
python -m pip install -r requirements.txt
python scripts/fetch_assets.py
python scripts/fetch_assets.py --verify-only
python -m unittest discover -s scripts -p 'test_*.py'
```

Script thử lần lượt các URL ảnh đã đối chiếu trong từng mục, ưu tiên nguồn Garena khi có. Nếu mọi nguồn đều lỗi hoặc không có nguồn phù hợp, script tạo ảnh thay thế PNG ghi rõ **NO ICON**. Mỗi ảnh lưu theo `public/assets/<heroes|items|spells>/<id>.png`; `public/assets/manifest.json` ghi URL đã tải hoặc đánh dấu ảnh thay thế. Script xuất kết quả JSON và kiểm tra mỗi ảnh bằng cả xác minh PNG lẫn giải mã đầy đủ. Dùng `--verify-only` để kiểm tra bản hiện tại mà không tải lại.

Chưa có giao diện, dữ liệu meta, API hay tự động hóa cập nhật trong giai đoạn này.
