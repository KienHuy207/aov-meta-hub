# aov-meta-hub

AOV Meta Hub — Cẩm nang Meta & Giáo án Liên Quân Mobile đa khu vực (VN/TH/TW).

## Giai đoạn 1 — Từ điển và ảnh cục bộ

`data/master_dictionary.json` là từ điển ID chuẩn: 130 hồ sơ tướng (gồm hai dạng Flowborn), 114 trang bị và 10 ID phép bổ trợ theo đặc tả. Danh sách lấy từ Học viện Garena Việt Nam và bổ sung hai trang bị từ bản cập nhật Vết nứt thời không. Tên khu vực được đối chiếu với Garena Đài Loan, Garena Thái Lan, RoVGuide và AOV Builds; URL tham chiếu được ghi trong `metadata.sources` và tại từng mục. Tên RoV có thể dùng chữ Latin như nguồn Thái Lan. `lane` là đường chính theo nguồn hướng dẫn, không phải giới hạn vị trí của tướng.

Danh mục công khai có thể chậm hơn máy chủ và tên hoặc hiệu ứng có thể khác theo khu vực. Các tên chưa xác minh được lưu là `null` và liệt kê trong `metadata.unverified_fields`. Phép thứ 10 là `dich-chuyen` (**Dịch chuyển**), có tên khu vực trong ghi chú cập nhật của Garena và icon từ bản cập nhật Việt Nam ngày 29.09.2026.

## Tải và kiểm tra lại ảnh

Yêu cầu Python 3.10 trở lên. Từ thư mục gốc:

```sh
python -m pip install -r requirements.txt
python scripts/fetch_assets.py
python scripts/fetch_assets.py --verify-only
python -m unittest discover -s scripts -p 'test_*.py'
```

Script thử lần lượt các URL ảnh đã đối chiếu trong từng mục, ưu tiên nguồn Garena khi có. Nếu mọi nguồn đều lỗi hoặc không có nguồn phù hợp, script tạo ảnh thay thế PNG ghi rõ **NO ICON**. Mỗi ảnh lưu theo `public/assets/<heroes|items|spells>/<id>.png`; `public/assets/manifest.json` ghi URL đã tải hoặc đánh dấu ảnh thay thế. Script xuất kết quả JSON và kiểm tra mỗi ảnh bằng cả xác minh PNG lẫn giải mã đầy đủ. Dùng `--verify-only` để kiểm tra bản hiện tại mà không tải lại.

## Giai đoạn 2 — Cập nhật meta

`scripts/channels.json` liệt kê các kênh đã xác minh và ba trang tin Garena. Script thử tải phụ đề video mới nhất bằng `yt-dlp` mà không tải video (dùng Node.js 22 để hỗ trợ bộ trích xuất YouTube). Nếu không đọc được phụ đề, script ghi rõ trạng thái và tiếp tục với tiêu đề/mô tả và tin cập nhật chính thức. Mẹo tuyển thủ cần trích dẫn phụ đề.

Đặt biến môi trường `GEMINI_API_KEY` rồi chạy `python scripts/update_meta.py`. Script gọi `gemini-3-flash-preview`, tự chuyển sang `gemini-flash-latest` sau thời gian chờ nếu gặp HTTP 503, và giới hạn ID bằng JSON Schema từ từ điển. `data/meta_latest.json` ghi model thực tế, các nguồn đã thử và những hướng dẫn có bằng chứng; danh sách rỗng nghĩa là nguồn không đủ căn cứ để điền dữ liệu, không phải bảng xếp hạng trống của trò chơi. Script giữ bản đã có nếu lần chạy sau không tìm được hướng dẫn hợp lệ hoặc gặp lỗi.

Để đáp ứng giới hạn độ phức tạp schema của Gemini, script chỉ đưa vào enum các ID tướng và trang bị có tên xuất hiện trong nguồn (tối đa 36 mỗi nhóm). Nếu thiếu tối thiểu sáu trang bị được nhắc đến, không thể xác minh một bộ đồ hoàn chỉnh.

Trên GitHub, thêm repository secret `GEMINI_API_KEY` trong **Settings → Secrets and variables → Actions**. Workflow **Update AOV meta** chạy mỗi 3 giờ hoặc chạy thủ công từ tab **Actions**, và chỉ commit khi file meta thay đổi. Chưa triển khai giao diện.
