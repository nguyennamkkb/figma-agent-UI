# Flow seminar — 5 bước lõi + 2 module nâng cao

> **Trạng thái:** đã áp dụng thứ tự 5 bước + 2 module vào sheet `Kịch bản demo` (bỏ PREP) ngày 2026-12-03; nội dung chi tiết vẫn có thể chỉnh.
> **Mục tiêu:** seminar trả lời được các câu hỏi kiểu “làm cái này đi, làm cái kia đi” bằng một pipeline rõ ràng, có output và tiêu chí cho từng bước.
> **Cấu trúc:** 5 bước lõi để chạy liền mạch; 2 module nâng cao (visual phức tạp, Lottie) chạy nếu còn thời gian hoặc dùng làm teaser.

## 1. Nguyên tắc

- Mỗi bước tạo ra một **artifact** làm input cho bước sau; không phải 5 demo rời nhau.
- Mỗi bước có: input → thao tác trên tool → output → tiêu chí kiểm tra → lỗi thường gặp.
- Luôn có một **decision gate**: vẽ 3 hướng → chọn 1 → mới dựng flow tiếp.
- Không trộn “3 phương án thiết kế” với “3 mức L1/L2/L3”; đây là hai bài khác nhau.

## 2. Flow đề xuất

| # | Bước | Input | Output | Tiêu chí chính | Tool / skill | Thời lượng |
|---|---|---|---|---|---|---|
| 1 | Ảnh → ý tưởng | 1 ảnh app khác | Read sheet + 1 màn mẫu | Học 3 pattern, đổi 2 điểm, không copy pixel | Vẽ từ ảnh / `screen-from-image` | 6′ |
| 2 | 3 hướng thiết kế | Màn mẫu bước 1 | 3 frame cạnh nhau, cùng L3 | Đủ chức năng, khác hướng rõ, chọn được 1 | Sửa màn (cần thêm “Số phương án”) hoặc `Redesign app → Bắt đầu` | 7′ |
| 3 | Dựng flow chức năng | Hướng đã chọn + token/component | 3–5 frame flow | State/link/CTA/ad đủ, không mất màn | `Redesign app → Dựng flow` / `figma-ui-flow` | 7′ |
| 4 | Sửa onboarding | 5 frame Onboarding 01–05 | 5 frame đã sửa | Đúng thứ tự, copy/CTA/ad đúng | `Redesign app → Dựng flow` hoặc sửa flow | 5′ |
| 5 | Dựng template trang dự án | File mới | Cover · Foundations · Components · Templates · Screens | Đủ trang, token/style, không có màn rác | `figma-ui-flow` (`manage_pages`, `render_foundations`) | 5–8′ |
| 6 | **Module: Học visual phức tạp** | 1 ảnh paywall/sale/hero | 1 màn/visual mới | Đọc 4 lớp visual, giữ CTA/price, không clone | Vẽ từ ảnh / Clone visual / `ui-visual` | 5–6′ (tuỳ chọn) |
| 7 | **Module: Lottie cơ bản** | Frame đích + mô tả hiệu ứng | File Lottie + preview | Loop mượt, <30KB, có fallback | `Lottie` / `lottie-motion` | 4–5′ (tuỳ chọn) |

**Tổng lõi:** 30–33′ demo + 5′ mở đầu + 7–10′ Q&A ≈ **45′**.
**Nếu chạy cả 2 module:** +9–11′ → **55–60′**; nên chọn 1 module live, module còn lại để teaser.
Bản 35′: live bước 1, 2, 4; bước 3, 5 và 2 module dùng ảnh/slide hoặc teaser 2′.

### Phương án B — giữ thứ tự gốc

Nếu muốn giữ đúng thứ tự bạn đã nêu (1 ảnh → 2 flow → 3 ba hướng → 4 onboarding → 5 template):

- Ghi rõ bước 2 là **flow nháp L1/L2**, chỉ để chứng minh tái dùng mẫu.
- Sau bước 3 chọn hướng, phải làm lại flow ở L3; nói trước với khán giả để họ không tưởng flow bước 2 là bản cuối.
- Nếu không muốn làm lại, đảo bước 2 và 3 như bảng trên.

## 3. Chi tiết 5 bước lõi + 2 module

### Bước 1 — Vẽ lại từ ảnh

- **Mục tiêu:** lấy ý tưởng từ app khác, không clone.
- **Input:** 1 ảnh reference ngoài file (Pinterest, app khác, Dribbble).
- **Thao tác figma-tool:**
  - `Vẽ từ ảnh` → `Ảnh/link`: dán ảnh reference.
  - `Số màn`: `1 màn`.
  - `Dùng ảnh`: `Có + tham chiếu`; `MCP ảnh`: `muse2api`.
  - `Thêm`: `Đặt ảnh mẫu bên trái, frame mới bên phải; không sửa Home; chỉ lấy ý tưởng, không copy logo/asset; chữ tiếng Việt`.
  - `Copy`.
- **Output:** read sheet + 1 frame mẫu mới, đặt bên phải ảnh mẫu; không sửa Home.
- **Tiêu chí đạt:**
  - Nêu được 3 pattern học từ ảnh.
  - Nêu 2 điểm cố ý đổi (màu, nhịp, card, icon…).
  - Không copy logo/ảnh/asset nguyên bản.
  - Frame mới nằm bên phải ảnh mẫu, không đè hay sửa Home.
  - Text thật, không nằm trong ảnh.
- **Lỗi thường gặp:** vẽ ngay không đọc ảnh; clone pixel; bịa chức năng; ảnh lệch style; đặt frame cạnh Home hoặc sửa Home gốc.

### Bước 2 — 3 hướng thiết kế

- **Mục tiêu:** tạo decision gate để khán giả thấy cách chọn hướng.
- **Input:** frame mẫu từ bước 1.
- **Thao tác figma-tool (đề xuất thêm control):**
  - `Sửa màn` → `Phạm vi sửa: Cả màn` → `Màn/loại`: chọn loại màn.
  - `Link › Frame cần sửa`: dán link frame mẫu (bản copy).
  - `Mức`: `L3`.
  - `Số phương án`: `3`.
  - `Khác nhau về`: `Phong cách` / `Bố cục` / `Cả hai`.
  - `Giữ`: `Chức năng`, `Nút CTA`.
  - `Thêm`: `Vẽ 3 bản cạnh nhau, cùng L3, không sửa bản gốc; chờ tôi chọn trước khi làm tiếp`.
  - `Copy`.
- **Output:** 3 frame cạnh nhau, cùng nội dung/chức năng.
- **Tiêu chí đạt:**
  - 3 bản khác hướng rõ, không chỉ khác màu.
  - Cùng level L3, cùng chức năng/CTA.
  - Mỗi bản có 1 câu giải thích hướng.
  - Chọn được 1 bản trước khi dựng flow.
- **Lỗi thường gặp:** 3 bản giống nhau; trộn L1/L2/L3; bản nào cũng mất chức năng; không dừng chờ chọn.

**Nếu muốn dạy level:** làm bảng riêng cùng một màn ở L1 / L2 / L3, không đặt cùng hàng với 3 phương án.

### Bước 3 — Dựng flow chức năng

- **Mục tiêu:** dùng mẫu/hướng đã chọn để dựng một luồng hoàn chỉnh.
- **Input:** frame hướng đã chọn + token/component đã chốt.
- **Thao tác figma-tool:**
  - `Redesign app` → `Việc: Dựng flow`.
  - `Phạm vi: Section link` (hoặc `Một flow` nếu có `FL-NN`).
  - `Flow/link`: dán link section flow.
  - `Mức: L3`.
  - `Giữ: Chức năng, luồng; Vị trí quảng cáo; CTA mua; Chữ / copy`.
  - `Thêm`: danh sách màn/state cần có; `Copy`.
- **Output:** 3–5 frame flow có state/link/CTA/ad.
- **Tiêu chí đạt:**
  - Đủ màn, state, link, CTA, ad.
  - Không mất chức năng so với baseline.
  - Dùng token/component từ màn mẫu, không hard-code style.
- **Lỗi thường gặp:** flow thiếu state; đổi style mỗi màn; bỏ ad/CTA; coi flow nháp là bản cuối.

### Bước 4 — Sửa onboarding

- **Mục tiêu:** sửa một flow onboarding thật, không phải một màn lẻ.
- **Input:** 5 frame Onboarding 01–05.
- **Thao tác figma-tool:**
  - `Redesign app` → `Dựng flow` → `Section link`.
  - Link section onboarding.
  - `Mức: L3`.
  - `Giữ: Chức năng, luồng; Vị trí quảng cáo; CTA mua; Chữ / copy`.
  - `Thêm`: `5 màn: 36612:48801, 36612:49351, 36612:50404, 36612:50184, 36612:50482; CTA Next 1–4, Get Started 5; ad chỉ 1–3; không có prototype link`.
  - `Copy`.
- **Output:** 5 frame onboarding đã sửa.
- **Tiêu chí đạt:**
  - Đúng thứ tự và tính năng từng màn.
  - CTA đúng bước; ad đúng màn 1–3.
  - Không thêm/bớt màn.
- **Lỗi thường gặp:** sửa lẻ từng màn; mất ad; đổi CTA; không kiểm tra parity.

### Bước 5 — Dựng template trang dự án mới

- **Mục tiêu:** tạo bộ khung trang cho dự án mới, không phải sửa màn.
- **Input:** file mới hoặc page riêng (không dùng `AI Body- F2`).
- **Cách làm:** dùng `figma-ui-flow` (`manage_pages{template}`, `render_foundations`), không chỉ prompt.
- **Output:** Cover · Foundations · Components · Templates · Screens.
- **Tiêu chí đạt:**
  - Đủ page skeleton, không có màn rác.
  - Có token/style/foundations cơ bản.
  - Cover đúng tên dự án.
- **Lỗi thường gặp:** dựng trên file test; làm quá lâu; thiếu foundations.

### Module 6 — Học visual phức tạp (paywall, sale, màn đặc biệt)

- **Mục tiêu:** đọc một visual nhiều lớp (ảnh, ánh sáng, hiệu ứng, typography) rồi vẽ lại cho đúng brand — không clone pixel.
- **Input:** 1 ảnh paywall/sale/hero/special screen + frame đích.
- **Thao tác figma-tool:**
  - Nếu là **cả màn** (paywall/sale): `Vẽ từ ảnh` → `Số màn: 1 màn` → `Dùng ảnh: Có + tham chiếu` → `MCP ảnh: muse2api` → `Thêm`: `Học 4 lớp: nền, chủ thể, ánh sáng/hiệu ứng, typography/CTA; giữ price/legal/CTA; không copy logo/asset`.
  - Nếu là **visual block** (hero, banner, popup, thẻ VIP): `Clone visual` → `Việc: Sao chép + đổi` → `Loại: Hero/Popup/Banner/Thẻ VIP` → `Mức: L3` → `Đổi: Chủ thể, Chữ, Màu theo brand, Bố cục` → `Thêm`: `Học visual, không copy asset; giữ CTA/price`.
  - `Copy`.
- **Output:** 1 màn/visual mới + ảnh so sánh cạnh reference.
- **Tiêu chí đạt:**
  - Nêu được 4 lớp visual của ảnh gốc.
  - Nêu 3 điểm học và 2 điểm cố ý đổi.
  - Không copy logo/asset/ảnh gốc.
  - CTA, price, legal vẫn đọc được; hiệu ứng không che nội dung.
  - Có screenshot before/after; ảnh không quá nặng.
- **Lỗi thường gặp:** clone pixel; gradient/glow vô tội vạ; ảnh nặng; chữ chìm; CTA/price bị hiệu ứng che.

### Module 7 — Lottie cho hiệu ứng cơ bản

- **Mục tiêu:** tạo 1–2 hiệu ứng ngắn (loading, success, icon, button) và gắn vào màn đúng trạng thái.
- **Input:** link section chứa asset/mẫu + frame đích + mô tả hiệu ứng (thời lượng, loop, màu).
- **Thao tác figma-tool:**
  - `Lottie` → `Việc: Dựng` → `Link section chứa asset / mẫu`: dán link section (không phải tên frame).
  - `Loại`: Loading / Thành công / Icon động / Nút CTA.
  - `Mô tả`: `1.2s, loop, màu brand, không che CTA`.
  - `Nền tảng`: iOS/Android/Web.
  - `Copy`; sau đó dùng `lottie-motion` để xuất file và gắn/preview trong frame đích.
- **Output:** file `.json`/`.lottie` + preview trong Figma.
- **Tiêu chí đạt:**
  - Dùng đúng link section mẫu; không dựng lại asset từ đầu.
  - Loop không giật ở điểm nối; 1–2s; <30KB.
  - Có static fallback / reduced motion.
  - Hiệu ứng phục vụ trạng thái (loading, success), không trang trí vô ích.
  - Không che CTA/price; không chạy mãi ngoài ý muốn.
- **Lỗi thường gặp:** không dán link section mẫu; dựng lệch asset; loop giật; file nặng; chạy mãi; không có fallback; lệch brand.

## 4. Thay đổi figma-tool đề xuất

- `Sửa màn`: thêm `Số phương án` (1 / 3) và `Khác nhau về` (Phong cách / Bố cục / Cả hai).
  - Prompt phải có câu: “Vẽ 3 bản cạnh nhau, cùng L3, không sửa bản gốc, chờ duyệt trước khi chọn.”
- `Sửa màn`: bấm lại chip `Màn / loại` đang chọn để bỏ loại màn; khi bỏ chọn, chip `Đọc hiểu chức năng` tự bật để agent đọc màn trước khi sửa.
- `Sửa màn`: giữ `Phạm vi sửa: Cả màn / Section` và câu “Chỉ sửa section này, không đụng phần còn lại của màn.”
- `Redesign app`: giữ `Giữ: Chức năng, luồng` (đã thêm).
- **Không nên** thêm “3 level” vào cùng control 3 phương án; nếu cần, làm mode/bảng `So sánh mức` riêng.
- Bước 5 có thể thêm mode `Dựng bộ trang` (project name, platform, theme), nhưng bản chất là scaffolding của `figma-ui-flow`, không phải prompt builder đơn thuần.
- Module 6: không cần mode mới; dùng `Clone visual` cho hero/banner/popup và `Vẽ từ ảnh` cho cả màn paywall/sale. Nếu muốn, thêm field `Hiệu ứng` (Có/Không) để nhắc agent giữ CTA/price.
- Module 7: mode `Lottie` đã rút còn `Dựng` / `Kiểm tra`; `Dựng` có `Link section chứa asset / mẫu` + `Loại` + `Mô tả` + `Nền tảng`. Không thêm mode mới.

## 5. Menu Q&A

| Khán giả hỏi | Trả lời bằng | Ghi chú |
|---|---|---|
| “Làm giống app này” | Vẽ từ ảnh | Học pattern, không clone |
| “Cho tôi 3 phương án” | Sửa màn → 3 hướng | Cùng L3 |
| “Dựng luồng này” | Redesign app → Dựng flow | Section link |
| “Sửa onboarding” | Sửa flow onboarding | 5 frame |
| “Dựng bộ trang dự án mới” | `figma-ui-flow` template | File mới |
| “Paywall/sale cần visual đẹp” | Clone visual / Vẽ từ ảnh | Module 6 |
| “Màn đặc biệt nhiều lớp, cần hiệu ứng” | Clone visual + đọc 4 lớp visual | Module 6 |
| “Có hiệu ứng không?” | Lottie | Module 7 |

## 6. Việc cần chốt

- [ ] Giữ thứ tự gốc hay đảo bước 2 và 3?
- [ ] 3 phương án cùng L3 hay muốn 3 mức L1/L2/L3?
- [ ] Ảnh reference cho bước 1 là ảnh nào?
- [ ] Bước 5 có làm live không, hay chỉ teaser?
- [ ] Có thêm control “Số phương án” vào `figma-tool.html` không?
- [ ] Module 6 chạy live hay teaser? Ảnh visual phức tạp nào?
- [ ] Module 7 chạy live hay teaser? Hiệu ứng nào (loading/success/icon/button)?
- [x] Module 7: đã rút còn `Dựng` / `Kiểm tra`; `Dựng` bắt buộc dán link section chứa asset/mẫu.
- [ ] Chốt link section mẫu nào cho Module 7 (loading/success/icon/button)?
- [x] Đã thêm sheet `Góp ý` vào `demo-seminar.xlsx` (7 phần + 3 dòng trống).
- [x] Đã cập nhật `seminar/demo-seminar.xlsx` theo thứ tự 5 bước + 2 module; bỏ PREP.

## 7. Liên hệ file hiện tại

- `seminar/demo-seminar.xlsx` — 4 sheet: Kịch bản demo, Đánh giá, Điểm yếu, Góp ý; sheet Kịch bản demo theo 5 bước + 2 module, không có PREP.
- `seminar/demo-script.csv` — nguồn sheet Kịch bản demo.
- `seminar/demo-evaluation.csv` + `seminar/demo-weakness-log.csv` — nguồn 2 sheet Đánh giá / Điểm yếu.
- `seminar/gop-y-flow.csv` — nguồn sheet Góp ý (5 bước + 2 module).
- `figma-tool.html` — Lottie đã rút còn `Dựng` / `Kiểm tra` + `Link section chứa asset / mẫu`; còn chờ chốt "3 phương án".

## 8. Kết luận ngắn

- Flow 5 bước đúng hướng vì đi từ **ý tưởng → chọn hướng → flow → onboarding → bộ trang**, sát câu hỏi thực tế.
- Nên đảo bước 2 và 3, hoặc ghi rõ bước 2 là flow nháp.
- 3 phương án phải cùng level; so sánh level là bài riêng.
- Bước 5 tách file và dùng `figma-ui-flow`, không nhồi vào figma-tool nếu chỉ cần prompt.
- Module 6 không cần mode mới: `Clone visual` cho hero/banner/popup, `Vẽ từ ảnh` cho cả màn paywall/sale; đo bằng 4 lớp visual + CTA/price còn đọc được.
- Module 7 dùng `Lottie` đã rút còn `Dựng` / `Kiểm tra`; `Dựng` bắt buộc dán link section chứa asset/mẫu, rồi mới đo loop seam, thời lượng, dung lượng, fallback.
- Trong 45′ không nên chạy cả 2 module live; chọn 1, module còn lại để teaser hoặc Q&A.
