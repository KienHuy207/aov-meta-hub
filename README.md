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

Chạy `python scripts/update_meta.py` để nạp toàn bộ tướng trong từ điển, đọc bảng Tier Liên Quân, đối chiếu giáo án và khắc chế từ AOV Builds, lấy thống kê RoVGuide, tier Thái Lan từ RoV Meta và đọc tin Garena Việt Nam, Thái Lan, Đài Loan. Bậc C/D được gom vào B và vẫn lưu bậc gốc; khi không có hạng Tier Liên Quân, ưu tiên quy đổi từ thứ hạng tỷ lệ thắng theo đường có nguồn. Bộ lọc Thái Lan ưu tiên tier RoV Meta; hồ sơ chưa có hạng riêng và bộ lọc Đài Loan dùng bảng tham chiếu chung.

Nếu có `GEMINI_API_KEY`, script dùng `gemini-3-flash-preview` theo lô 16 tướng, nghỉ ít nhất 35 giây giữa các lô, với `gemini-flash-latest` dự phòng khi HTTP 503. Khi gặp HTTP 429, script tôn trọng thời gian chờ của API hoặc dừng bổ sung nếu hết hạn mức ngày. Structured Output của mẹo nâng cao và giáo án dị được kiểm tra ID và trích dẫn. Nhãn **AI tổng hợp từ nguồn** phân biệt phần tổng hợp và phần trích nguyên văn; nếu Gemini không khả dụng, dữ liệu công khai và phần AI đã lưu còn căn cứ vẫn được giữ.

Trên GitHub, thêm repository secret `GEMINI_API_KEY` trong **Settings → Secrets and variables → Actions**. Workflow **Update AOV meta** chạy mỗi 6 giờ hoặc chạy thủ công từ tab **Actions**, và chỉ commit khi file meta thay đổi.

## Giai đoạn 3 — Giao diện web

Với Node.js 22 trở lên, chạy `npm ci` rồi `npm run dev`. Kiểm tra bằng `npm run lint` và `npm run build`. Next.js App Router dựng trang tĩnh từ JSON tại thời điểm build và xuất thư mục `out/`; chọn preset **Next.js** khi triển khai trên Vercel. Không cần API hay khóa Gemini để dựng giao diện.

Giao diện dùng icon PNG cục bộ; các mục chưa có dữ liệu hiển thị trạng thái trống. Tab **Giáo án dị** phân biệt lượt đổi đường có nguồn trong 48 giờ và gợi ý đổi đồ khắc chế từ bài hướng dẫn cập nhật trong 14 ngày. Không dùng các mục này làm số liệu mức độ phổ biến. Tab **Ghi chú đội** lưu trên trình duyệt hiện tại.

### Rank Analytics & Esports Analytics

Chế độ **Meta Leo Rank** giữ nguyên bảng tier và gắn nhãn chỉ số leo rank Thái Lan từ RoVGuide. Chế độ **Meta Giải Đấu** ưu tiên tỷ lệ hiện diện (Cấm/Chọn), sau đó đến tỷ lệ thắng, không dùng tier hoặc số liệu leo rank thay cho số liệu giải đấu. Cả hai giữ đủ danh sách tướng; ô không có mẫu hiển thị dấu gạch ngang, không phải 0%.

Snapshot v4 có `esports_stats` trên từng tướng và danh mục `esports_tournaments` ở cấp cao nhất. Các trường Esports hiện để `null` cho tới khi có nguồn được phép sử dụng. Chỉ số là số từ 0 đến 100 và có thể kèm `sample_games`, `source_urls` và `tournaments` (cùng các chỉ số nhưng theo `tournament_id`). Danh mục giải dùng `id`, `name`, `source_url` và số `games` nếu xác minh được. Mỗi mục `pro_builds` dùng `item_ids` từ từ điển, `source_url` và có thể kèm `tournament_id`, `tournament`, `player`, `team`, `played_at` và `game`. Giao diện không lấy dữ liệu ở thời điểm chạy.
