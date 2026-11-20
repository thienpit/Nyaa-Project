# Big Plan: AI Desktop Companion cho Windows

## 1. Mục tiêu

Xây dựng một desktop pet chạy trên Windows, dùng Tauri 2 + Rust, có thể trò chuyện với model local hoặc cloud, nhớ thông tin do người dùng kiểm soát, nhìn màn hình theo yêu cầu và thực hiện một số thao tác máy tính thông qua công cụ có giới hạn quyền.

### Mục tiêu phiên bản đầu

- Pet nổi trên desktop, trong suốt, không viền, kéo thả được.
- Chat streaming với API tương thích OpenAI; hỗ trợ cấu hình Ollama, LM Studio và endpoint cloud.
- Cho người dùng kiểm soát provider, model, endpoint, API key và dữ liệu memory.
- Chụp màn hình chỉ khi người dùng yêu cầu và xác nhận gửi ảnh.
- Thực hiện một tập công cụ giới hạn; hành động nhạy cảm cần xác nhận, có thể dừng ngay.
- Có system tray, global hotkeys, chế độ click-through và bộ cài Windows.

### Ngoài phạm vi MVP

- Tự vận hành máy không cần người dùng giám sát.
- Chạy shell tùy ý hoặc tự cấp quyền admin.
- Tự chụp/stream màn hình nền.
- Đồng bộ memory hoặc API key lên dịch vụ bên ngoài.
- Nhiều agent phối hợp hoặc tự cài plugin từ nguồn không tin cậy.

## 2. Nguyên tắc thiết kế

1. **Local-first, provider-neutral:** dữ liệu cấu hình và memory nằm trên máy; LLM tích hợp qua một interface chung.
2. **Explicit consent:** chụp màn hình, gửi dữ liệu nhạy cảm và các hành động có tác động đều có bước xác nhận phù hợp.
3. **Tool allowlist:** model chỉ yêu cầu công cụ đã đăng ký; Rust kiểm tra tham số và quyền trước khi thực thi.
4. **Observable and stoppable:** luôn hiển thị trạng thái đang nghe, đang chụp hoặc đang thao tác; có nút hủy và phím dừng.
5. **Incremental delivery:** mỗi milestone tạo ra bản chạy được, có tiêu chí nghiệm thu cụ thể.
6. **No assumptions about API compatibility:** capabilities được phát hiện/cấu hình theo provider; lỗi và khác biệt giao thức được hiển thị rõ.

## 3. Kiến trúc đề xuất

```text
┌──────────────────────── Tauri Webview ─────────────────────────┐
│ Pet/avatar │ Chat panel │ Settings │ Permission/Action status  │
└────────────────────────────┬───────────────────────────────────┘
                             │ Tauri commands + events
┌────────────────────────────▼───────────────────────────────────┐
│ Rust application shell                                         │
│ Window/tray/hotkeys │ App state │ Persistence │ Permissions     │
├────────────────────────────────────────────────────────────────┤
│ Agent runtime                                                   │
│ Conversation loop │ Context assembly │ Tool registry │ Cancel   │
├─────────────┬───────────────┬──────────────┬───────────────────┤
│ LLM client  │ Memory store  │ Screen eyes  │ Computer tools    │
│ SSE/JSON    │ local files   │ capture flow │ allowlisted APIs  │
└─────────────┴───────────────┴──────────────┴───────────────────┘
                             │
              Ollama / LM Studio / compatible cloud API
```

### Ranh giới trách nhiệm

- **Webview:** giao diện, animation, trạng thái hiển thị, tương tác người dùng. Không chứa API key hoặc logic thực thi công cụ.
- **Rust shell:** cửa sổ, tray, hotkeys, lưu trữ, xác thực input, quyền và gọi OS.
- **Agent runtime:** quyết định vòng lặp hội thoại và tool call; không được trực tiếp truy cập OS ngoài tool registry.
- **LLM provider:** chuyển request/response giữa định dạng nội bộ và API của provider; che giấu khác biệt endpoint và capabilities.
- **Computer tools:** mỗi công cụ có schema input, phân loại rủi ro, timeout, kết quả có cấu trúc và chính sách xác nhận.

### Module Rust gợi ý

```text
src-tauri/src/
  main.rs
  app.rs
  commands/
  agent/       # orchestration, messages, cancellation
  providers/   # OpenAI-compatible client, provider settings
  memory/      # profile, notes, retrieval, consent
  vision/      # capture, resize/encode, preview/send flow
  tools/       # registry, schemas, policies, executor
  desktop/     # window, tray, hotkeys, Windows integration
  persistence/ # config, migrations, secret storage
```

UI có thể tách theo `components/`, `features/chat`, `features/settings`, `features/pet`, `features/permissions` tùy framework được tạo bởi `bun create tauri-app`.

## 4. Milestones

## Milestone 0 — Xác nhận nền project và quyết định kiến trúc

**Mục tiêu:** biến giả định thành cấu hình cụ thể trước khi xây tính năng.

**Công việc**

- Xác nhận project Tauri 2 đã khởi tạo, framework frontend, phiên bản Rust/Bun và target Windows.
- Tạo README kiến trúc, quy ước cấu hình, luồng dữ liệu và threat model ngắn.
- Chốt app identifier, tên app, cách lưu config và secret.
- Chốt avatar tạm thời để kiểm thử; kiểm tra quyền sử dụng asset trước khi phát hành.
- Tạo skeleton module Rust và một command/event mẫu giữa UI với backend.

**Nghiệm thu**

- Ứng dụng mặc định chạy được trên Windows.
- UI gọi được một Tauri command và nhận event backend.
- README mô tả cách chạy, vị trí dữ liệu local và các quyết định đã chốt.

**Không làm ở bước này:** thêm chức năng AI hoặc computer control.

## Milestone 1 — Desktop pet và cửa sổ Windows

**Mục tiêu:** có pet cơ bản sống trên desktop, di chuyển được và không gây cản trở.

**Công việc**

- Cửa sổ transparent, frameless, always-on-top, kích thước phù hợp avatar.
- Kéo pet bằng chuột; giới hạn vị trí trong vùng desktop hợp lệ và lưu vị trí.
- Hỗ trợ nhiều màn hình, scale/DPI và khôi phục vị trí nếu màn hình bị tháo.
- Tách vùng pet và vùng tương tác để không click nhầm.
- Thử nghiệm click-through bật/tắt; có hotkey hoặc menu để thoát chế độ này.
- Thêm cửa sổ chat/settings tách biệt nếu cần để tránh nhồi UI vào pet window.

**Nghiệm thu**

- Pet hiển thị đúng trên desktop Windows với alpha trong suốt, không viền.
- Có thể kéo qua các màn hình và vị trí được khôi phục sau khi mở lại.
- Click-through bật/tắt có phản hồi nhìn thấy được, vẫn có cách lấy lại quyền điều khiển.
- Không chặn thao tác bình thường trên desktop khi pet ở trạng thái idle.

**Rủi ro cần kiểm chứng sớm:** hành vi transparent window, shadow, focus và click-through có thể khác theo Windows/WebView2; làm prototype trước khi hoàn thiện animation.

## Milestone 2 — Chat và LLM streaming

**Mục tiêu:** chat ổn định với endpoint tương thích OpenAI.

**Công việc**

- Định nghĩa model nội bộ cho message, role, tool call, usage và lỗi.
- Gửi request `POST /v1/chat/completions`, đọc SSE theo từng chunk, ghép content và tool-call fragments.
- Hỗ trợ Ollama, LM Studio và endpoint cloud cấu hình được: base URL, model, API key, headers tùy chọn.
- Cấu hình timeout, retry có giới hạn, hủy request, xử lý stream lỗi/mất kết nối.
- Không ghi API key vào log; lưu secret bằng cơ chế an toàn của hệ điều hành nếu khả dụng.
- Làm Settings UI với nút kiểm tra kết nối và hiển thị lỗi dễ hiểu.
- Chỉ gửi nội dung hội thoại cần thiết; cho phép xóa lịch sử.

**Nghiệm thu**

- Người dùng cấu hình endpoint local và endpoint cloud mà không sửa code.
- Token hiển thị dần trong UI; Stop dừng request đang chạy.
- Lỗi endpoint/model/auth được giải thích; UI không treo khi server không phản hồi.
- API key không xuất hiện trong file cấu hình thường hoặc log.

**Lưu ý:** OpenAI-compatible chỉ là một mức tương thích; streaming, tool calling, vision và model names khác nhau. Mỗi capability cần được cấu hình hoặc thử nghiệm độc lập.

## Milestone 3 — Tính cách và memory local

**Mục tiêu:** cá nhân hóa phản hồi nhưng để người dùng kiểm soát dữ liệu.

**Công việc**

- Tách cấu hình tính cách khỏi memory người dùng.
- Dùng các file hoặc cấu trúc tương đương:
  - `personality.md`: hướng dẫn phong cách của companion.
  - `profile.md` / `me.md`: thông tin người dùng đã chủ động lưu.
  - `memories.md` hoặc database local: facts/notes được người dùng duyệt.
- Thêm UI xem, sửa, xóa từng memory; xóa toàn bộ dữ liệu dễ tìm.
- Đặt giới hạn kích thước context; chọn memory liên quan thay vì gửi toàn bộ dữ liệu mọi lượt.
- Chỉ lưu memory khi người dùng yêu cầu hoặc xác nhận đề xuất lưu.
- Dùng schema/version để có thể migration khi cấu trúc thay đổi.

**Nghiệm thu**

- Restart app vẫn giữ các memory đã duyệt.
- Người dùng biết memory nào được gửi vào request và xóa được ngay.
- Model không thể tự ghi file tùy ý; thao tác lưu đi qua API backend có kiểm soát.

## Milestone 4 — Eyes: nhìn màn hình theo yêu cầu

**Mục tiêu:** cho phép gửi ảnh màn hình đến model vision trong một luồng rõ ràng.

**Công việc**

- Bắt đầu bằng thao tác tường minh: “Chụp màn hình và hỏi”.
- Cho chọn monitor/window hoặc vùng chụp; hiển thị preview trước khi gửi.
- Nén/resize ảnh theo cấu hình; Base64 chỉ nằm trong payload request và không lưu mặc định.
- Kiểm tra provider/model có hỗ trợ vision trước khi gửi.
- Cảnh báo khi ảnh có thể chứa thông tin nhạy cảm; luôn cho hủy.
- Chỉ thêm chụp tự động định kỳ nếu sau này có thiết kế quyền riêng tư riêng và cài đặt opt-in rõ ràng.

**Nghiệm thu**

- Không chụp hoặc gửi ảnh khi người dùng chưa kích hoạt thao tác.
- Preview phản ánh đúng ảnh sẽ gửi; hủy không tạo request.
- Model không vision nhận thông báo khả năng không hỗ trợ thay vì lỗi mơ hồ.
- Không lưu ảnh chụp lâu dài nếu người dùng chưa bật tùy chọn đó.

## Milestone 5 — Agent runtime và Computer Use có kiểm soát

**Mục tiêu:** model đề xuất công cụ, backend kiểm tra quyền rồi mới thực hiện.

**Công việc**

- Xây tool registry: tên, mô tả, JSON schema, mức rủi ro, timeout, policy và executor.
- Bắt đầu với công cụ ít rủi ro: lấy giờ, mở URL sau xác nhận, điều khiển media nếu khả thi.
- Thêm thao tác bàn phím/chuột qua abstraction; xác nhận tọa độ nằm trong màn hình và có trạng thái thao tác nổi.
- Tách quyền theo công cụ; mặc định tắt; cho bật/tắt riêng trong Settings.
- Hành động gây thay đổi (gửi biểu mẫu, xóa, mua hàng, gửi tin nhắn, chạy chương trình) luôn yêu cầu xác nhận trước khi thực thi.
- Có nút Stop và phím Escape để dừng chuỗi thao tác; giới hạn số bước, thời gian và retry.
- Ghi audit log tối thiểu (tool, thời gian, kết quả), không ghi secret hoặc nội dung nhạy cảm mặc định.
- Cấm shell tùy ý ở MVP. Nếu có công cụ shell về sau, cần sandbox/allowlist và review riêng.

**Nghiệm thu**

- Tool call không thể bỏ qua Rust policy hoặc gọi API OS trực tiếp từ UI.
- Tool không được cấp quyền sẽ bị từ chối kèm lý do.
- Xác nhận hiển thị nội dung hành động cụ thể trước khi chạy.
- Stop/Escape chấm dứt hành động đang chờ hoặc chuỗi công cụ trong giới hạn thời gian quy định.
- Kết quả tool được trả lại cho model dưới dạng dữ liệu có cấu trúc, có giới hạn kích thước.

## Milestone 6 — Tray, hotkeys và hoàn thiện Windows

**Mục tiêu:** chạy thuận tiện như companion thường trú nhưng người dùng vẫn kiểm soát được.

**Công việc**

- System tray: mở/ẩn pet, chat, settings, click-through, pause agent, thoát app.
- Global hotkeys cấu hình được, có xử lý xung đột đăng ký.
- Khởi động cùng Windows là opt-in.
- Kiểm tra multi-monitor, DPI, sleep/resume, lock/unlock và restart app.
- Thiết lập logging có thể chẩn đoán, mức log và nút mở thư mục log.
- Đóng gói installer, icon, metadata, cập nhật và ký số nếu phát hành công khai.
- Viết hướng dẫn cài đặt, quyền riêng tư, cấu hình provider và gỡ cài đặt/xóa dữ liệu.

**Nghiệm thu**

- Tray hoạt động khi cửa sổ pet ẩn; người dùng có thể mở lại hoặc thoát app.
- Hotkeys có thể đổi và lỗi xung đột được báo rõ.
- Cài đặt/gỡ cài đặt sạch; không mất dữ liệu nếu người dùng không chọn xóa.
- Bản phát hành chạy trên máy Windows sạch theo ma trận môi trường đã chọn.

## 5. Thứ tự ưu tiên phát hành

### Vertical slice A — Pet có chat

Milestone 0 → 1 → phần cốt lõi Milestone 2. Mục tiêu là có sản phẩm dùng được sớm: pet, chat streaming và settings provider.

### Vertical slice B — Cá nhân hóa

Milestone 3, với UI quản lý memory và chính sách lưu rõ ràng.

### Vertical slice C — Nhìn và hành động

Milestone 4 trước; sau đó Milestone 5 với công cụ ít rủi ro, giới hạn và yêu cầu xác nhận.

### Release hardening

Milestone 6, kiểm thử tương thích Windows, đóng gói và tài liệu quyền riêng tư.

## 6. Quyết định kỹ thuật cần giữ mở

- **Persistence:** bắt đầu bằng file cấu hình/versioned JSON hoặc SQLite nếu cần truy vấn memory; tránh thiết kế phức tạp trước khi có yêu cầu.
- **Secrets:** ưu tiên Windows Credential Manager/keyring qua thư viện phù hợp; không commit key hoặc lưu plain text mặc định.
- **Capture/input:** chọn crate Windows phù hợp sau prototype; giữ sau interface để thay implementation.
- **Avatar:** sprite/2D animation trước; cân nhắc Live2D/3D sau khi xác nhận licensing và chi phí runtime.
- **Model capabilities:** lưu capability theo provider/model; vision/tool calling không được coi là mặc định.
- **Tauri permissions/capabilities:** chỉ cấp quyền plugin/command cần dùng; backend kiểm tra tham số trước thao tác OS.

## 7. Rủi ro và cách giảm thiểu

| Rủi ro | Giảm thiểu |
|---|---|
| Transparent/click-through không ổn định trên mọi cấu hình Windows | Prototype sớm trên Windows/WebView2; giữ chế độ cửa sổ thường để phục hồi |
| API tương thích không đồng nhất | Client có capability flags, lỗi rõ ràng, thử với từng backend thực tế |
| Prompt injection trong nội dung màn hình | Coi nội dung màn hình là dữ liệu không tin cậy; không biến nội dung đó thành quyền gọi tool |
| Agent thao tác sai hoặc quá nhiều bước | Allowlist, xác nhận, giới hạn bước/thời gian, trạng thái nổi và Escape |
| Memory lưu nhầm thông tin nhạy cảm | Chỉ lưu khi xác nhận; UI xem/sửa/xóa; không tự động ghi |
| Rò rỉ screenshot/API key qua logs | Redaction; không lưu ảnh mặc định; kiểm tra log trước phát hành |
| Khác biệt DPI/multi-monitor | Lưu tọa độ theo monitor hợp lệ; test nhiều scaling và thay đổi màn hình |
| Asset hoặc mã nguồn tham khảo không rõ quyền | Kiểm tra license của từng repo và asset; ưu tiên implementation/asset tự tạo |

## 8. Checklist trước khi bắt đầu Milestone 1

- [ ] Project Tauri 2 đã có trong workspace và chạy được.
- [ ] Đã xác nhận frontend framework và cấu trúc file hiện tại.
- [ ] Chọn avatar placeholder có quyền sử dụng.
- [ ] Chốt vị trí lưu cấu hình và lựa chọn bảo vệ secret.
- [ ] Có prototype cửa sổ transparent/frameless/always-on-top trên Windows.
- [ ] Đã định nghĩa cách thoát click-through để không khóa người dùng khỏi pet.

## 9. Tham khảo

- [Tauri v2 Window Customization](https://v2.tauri.app/learn/window-customization/)
- [Tauri v2 Window API](https://v2.tauri.app/reference/javascript/api/namespacewindow/)
- [AIRI](https://github.com/moeru-ai/airi)
- [Capri Desktop](https://github.com/notme71/Capri-Desktop)
- [Capri AI](https://github.com/Capri-cmd/capri-ai)

Các repo tham khảo nên được dùng để nghiên cứu tính năng và UX. Trước khi tái sử dụng code hoặc artwork, cần kiểm tra license của đúng repository và từng asset.
