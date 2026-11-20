# Bộ điều phối agent cho AI Desktop Companion

Tài liệu này là kế hoạch dispatch công việc cho Antigravity CLI sau khi mở đúng thư mục project Tauri và đăng nhập CLI. Dùng cùng với [ai-companion-big-plan.md](ai-companion-big-plan.md).

## Trạng thái hiện tại

- Big Plan đã được chuẩn bị và đặt trong thư mục `docs/` cạnh tài liệu này.
- Đã tạo scaffold Tauri 2 + React/TypeScript tại root project; Milestone 1 prototype đang được triển khai.
- `agy` CLI có trên máy nhưng lệnh kiểm tra agent báo chưa đăng nhập Antigravity. Chưa thể gửi agent code từ phiên hiện tại.
- Bun và Rust chưa có trong môi trường hiện tại, nên chưa cài dependency hoặc build được. Khi toolchain sẵn sàng, chạy Gate 0 trên scaffold hiện tại rồi giao tiếp các gói theo thứ tự bên dưới.

## Quy tắc điều phối

1. Không cho nhiều agent cùng sửa một nhóm file.
2. Agent nhận việc phải đọc `ai-companion-big-plan.md`, xem cấu trúc repo và báo kế hoạch ngắn trước khi sửa.
3. Làm tuần tự qua các phần nền tảng; chỉ chạy song song các việc không phụ thuộc nhau và có ownership file riêng.
4. Mỗi agent chỉ sửa phạm vi được giao, ghi rõ file đã đổi, lệnh kiểm tra đã chạy và vấn đề còn lại.
5. Orchestrator tích hợp thay đổi, rà soát xung đột và chạy build/verification phù hợp trước khi chuyển milestone.
6. Không cấp quyền tự động bỏ qua xác nhận. Không dùng shell tùy ý hoặc thao tác OS thật ở các milestone đầu.
7. Nếu repo khác với giả định trong Big Plan, agent phải dừng trước thay đổi kiến trúc lớn và báo lại.

## Luồng công việc

### Gate 0 — Khảo sát repo (một agent, không song song)

**Mục tiêu:** xác nhận project, stack, trạng thái build và điểm bắt đầu.

**Prompt giao việc:**

> Đọc `outputs/ai-companion-big-plan.md` và rà soát repo hiện tại. Chỉ khảo sát, không sửa file. Xác nhận framework frontend, Tauri version, cấu trúc Rust, lệnh chạy/build, các lỗi hiện có, git status và những gì đã triển khai. Đề xuất phạm vi nhỏ nhất để hoàn tất Milestone 0/1. Báo lại bằng danh sách file liên quan, lệnh đã thử và rủi ro. Không giả định project mới nếu đã có code.

**Gate:** orchestrator kiểm tra báo cáo và chốt repo sạch/dirty, baseline build và phạm vi trước khi cho code.

### Gate 1 — Milestone 0 (một agent)

**Ownership:** skeleton Rust/app state, README kiến trúc và command/event mẫu. Không sửa UI/window behavior ngoài mức cần để app chạy.

**Prompt giao việc:**

> Hoàn tất Milestone 0 theo Big Plan trong repo hiện tại. Trước khi sửa, báo ngắn file sẽ đổi và cách giữ nguyên conventions đang có. Tạo/điều chỉnh skeleton module tối thiểu, một command Tauri và một event mẫu nếu còn thiếu; cập nhật README chạy app, vị trí dữ liệu và quyết định kiến trúc. Không thêm AI, capture, automation hoặc dependency không cần thiết. Không xóa/sửa user changes. Sau khi làm, báo danh sách file, kiểm tra đã chạy và hạn chế còn lại.

**Gate:** build/development launch thành công; cấu trúc module không khóa lựa chọn provider.

### Gate 2 — Milestone 1 prototype cửa sổ (một agent)

**Ownership:** Tauri config, window setup, pet drag interaction và CSS nền trong suốt. Không sửa tray/hotkeys hoặc agent runtime.

**Prompt giao việc:**

> Thực hiện Milestone 1 theo Big Plan: prototype cửa sổ pet transparent, frameless, always-on-top và kéo thả. Trước hết kiểm tra cấu hình Tauri hiện tại và chọn thay đổi tối thiểu. Hỗ trợ phục hồi nếu transparent/click behavior không phù hợp. Chưa làm system tray, global hotkeys, click-through mặc định, animation lớn hay các tool điều khiển máy. Kiểm tra build và ghi rõ phần nào cần chạy trực tiếp trên Windows để nghiệm thu.

**Gate:** xác nhận trên Windows/WebView2: alpha trong suốt, không viền, luôn nổi, kéo thả; app vẫn lấy lại focus và đóng được.

### Gate 3 — Milestone 2 tách thành hai gói ownership riêng

Chỉ chạy song song nếu Gate 1 đã xong và interface được chốt trước.

**Agent A — Rust provider/client**

> Xây module Rust provider cho chat completion tương thích OpenAI, SSE streaming, cancellation, timeout và lỗi có cấu trúc theo Big Plan. Chỉ sở hữu `src-tauri/src/providers/**` và các dependency/config Rust được orchestrator chấp thuận. Định nghĩa interface nội bộ trước, không sửa UI hoặc agent orchestration. Không ghi API key vào log hoặc config plain text. Báo các khác biệt Ollama/LM Studio/cloud mà implementation chưa bao phủ.

**Agent B — Chat UI**

> Xây UI chat/settings theo framework hiện có: chọn endpoint/model, nhập API key, gửi prompt, hiển thị stream, lỗi và nút Stop. Chỉ sở hữu feature chat/settings ở frontend. Gọi interface Tauri/provider đã được orchestrator chốt; nếu interface chưa tồn tại thì tạo mock adapter cục bộ và đề xuất contract, không tự sửa Rust provider. Không lưu secret trong localStorage.

**Gate:** orchestrator nối interface; thử local endpoint và lỗi endpoint; xác nhận Stop hủy stream.

### Gate 4 — Milestone 3 memory (một agent)

**Ownership:** module memory/persistence và UI quản lý memory, theo interface đã thống nhất.

**Prompt giao việc:**

> Thực hiện Milestone 3 theo Big Plan. Tách personality khỏi memory người dùng; memory chỉ được lưu khi người dùng chủ động lưu/xác nhận. Tạo xem/sửa/xóa từng mục và xóa toàn bộ. Dùng cấu trúc có version/migration; không để model ghi file tùy ý. Chỉ sửa module memory/persistence và UI memory được giao; không thay provider hay tool runtime. Báo vị trí dữ liệu local và kiểm tra migration.

**Gate:** memory còn sau khi restart, xóa được và có thể kiểm tra chính xác dữ liệu được gửi vào context.

### Gate 5 — Milestone 4 vision (một agent)

**Ownership:** screen capture flow, preview UI và gửi ảnh qua provider capability.

**Prompt giao việc:**

> Thực hiện Milestone 4 theo Big Plan: capture chỉ sau thao tác người dùng, preview trước khi gửi, resize/encode theo giới hạn và không lưu ảnh mặc định. Kiểm tra capability vision của provider/model trước khi gửi. Tách capture implementation sau interface để thay crate được. Không thêm chụp nền, theo dõi liên tục hoặc gửi tự động. Báo quyền OS cần thiết và các giới hạn Windows cần nghiệm thu.

**Gate:** hủy preview không gửi request; request vision chỉ chứa ảnh sau xác nhận; không có screenshot lưu lại mặc định.

### Gate 6 — Milestone 5 tools/computer use (tách tuần tự)

**6A: Tool framework — một agent**

> Tạo tool registry với schema, validation, risk class, timeout, structured result và permission policy. Dùng mock tools trước; không gọi chuột/bàn phím/Win32 thật. Tool chỉ chạy qua backend registry; từ chối tool không được đăng ký. Không thêm shell tùy ý.

**Gate 6A:** kiểm chứng từ chối schema sai, tool không được cấp và vượt timeout.

**6B: Một tool ít rủi ro — một agent**

> Thêm đúng một tool có tác động thấp đã được orchestrator chỉ định, qua registry và UI xác nhận nếu cần. Không thêm tool khác, không mở rộng quyền, không dùng lệnh shell. Hiển thị hành động đang chạy và hỗ trợ dừng. Báo hành vi không thể dừng ngay nếu có.

**Gate 6B:** review thủ công trước khi thêm input automation/Win32; yêu cầu confirmation cho hành động thay đổi trạng thái.

### Gate 7 — Milestone 6 tray/hotkeys/packaging

Có thể tách tray UI và tài liệu packaging nếu mỗi agent sở hữu file riêng; hotkeys phải tích hợp sau khi window lifecycle ổn định.

## Mẫu yêu cầu review sau mỗi agent

> Review diff của gói vừa hoàn thành so với tiêu chí nghiệm thu trong Big Plan. Tìm bug, quyền vượt phạm vi, secret trong log, dependency thừa, API không tương thích và thay đổi file ngoài ownership. Không sửa code. Trả về findings theo mức độ, kèm file/dòng và điều kiện để chuyển gate.

## Quy tắc merge và kiểm tra

- Chụp lại git status trước mỗi gói; không reset hoặc ghi đè thay đổi có sẵn.
- Chỉ một agent sửa một ownership area tại một thời điểm.
- Sau mỗi gói, xem diff và chạy lệnh build/check phù hợp với thay đổi đó.
- UI hoặc hành vi Windows cần kiểm tra trực tiếp trên Windows; build pass không thay cho nghiệm thu cửa sổ.
- Ghi quyết định mới vào Big Plan hoặc README kiến trúc để agent sau không tự đoán.
- Nếu thất bại ở gate, sửa gate hiện tại trước khi dispatch gate tiếp theo.

## Việc cần làm để bắt đầu dispatch

1. Mở hoặc đưa source project Tauri vào workspace mà Antigravity CLI sẽ sử dụng.
2. Đăng nhập Antigravity CLI trong terminal/máy đang chạy `agy`.
3. Đặt Big Plan ở vị trí dễ đọc trong repo (ví dụ `docs/ai-companion-big-plan.md`) và đặt file điều phối này cạnh plan.
4. Chạy Gate 0 bằng một agent; chưa dispatch nhiều agent code song song cho đến khi baseline và ownership rõ ràng.
