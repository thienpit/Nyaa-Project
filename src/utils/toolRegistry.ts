import { invoke } from "@tauri-apps/api/core";
import { SystemStats } from "../types/agent";

export const NYAA_TOOLS = [
  {
    type: "function",
    function: {
      name: "open_url",
      description: "Mở một đường link trang web trên trình duyệt mặc định của người dùng.",
      parameters: {
        type: "object",
        properties: {
          url: {
            type: "string",
            description: "Đường link URL bắt đầu bằng http:// hoặc https:// (ví dụ: https://youtube.com, https://github.com)",
          },
        },
        required: ["url"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_web",
      description: "Mở trình duyệt và tìm kiếm từ khóa hoặc câu hỏi trên Google.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Từ khóa hoặc câu hỏi cần tìm kiếm trên Google",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_system_stats",
      description: "Kiểm tra tình trạng tài nguyên máy tính của người dùng (tỉ lệ CPU %, RAM đã dùng MB, RAM còn trống MB, hệ điều hành).",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "open_app",
      description: "Khởi chạy một ứng dụng máy tính trong danh sách an toàn: notepad (Ghi chú), calc (Máy tính), explorer (Thư mục), taskmgr (Task Manager), code (VS Code), mspaint (Vẽ Paint).",
      parameters: {
        type: "object",
        properties: {
          app_name: {
            type: "string",
            description: "Tên ứng dụng: notepad, calc, explorer, taskmgr, code, mspaint",
            enum: ["notepad", "calc", "explorer", "taskmgr", "code", "mspaint"],
          },
        },
        required: ["app_name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "write_to_clipboard",
      description: "Sao chép một đoạn văn bản hoặc mã code vào Clipboard để người dùng có thể Dán (Ctrl+V).",
      parameters: {
        type: "object",
        properties: {
          text: {
            type: "string",
            description: "Đoạn văn bản cần copy vào clipboard",
          },
        },
        required: ["text"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "read_from_clipboard",
      description: "Đọc nội dung văn bản hiện tại đang có trong Clipboard của người dùng.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
];

/**
 * Kiểm tra xem công cụ này có yêu cầu người dùng xác nhận thủ công trước khi chạy không.
 * Các thao tác thay đổi trạng thái (mở URL, mở app, sửa clipboard) luôn cần xác nhận để bảo vệ an toàn.
 */
export function requiresUserConfirmation(toolName: string): boolean {
  switch (toolName) {
    case "open_url":
    case "search_web":
    case "open_app":
    case "write_to_clipboard":
      return true;
    case "get_system_stats":
    case "read_from_clipboard":
      return false;
    default:
      return true;
  }
}

/**
 * Tạo mô tả tiếng Việt dễ hiểu hiển thị trên thẻ phê duyệt (Consent Card)
 */
export function describeToolAction(toolName: string, args: Record<string, any>): string {
  switch (toolName) {
    case "open_url":
      return `Mở trang web trên trình duyệt: ${args.url}`;
    case "search_web":
      return `Tìm kiếm trên Google: "${args.query}"`;
    case "open_app":
      return `Mở ứng dụng trên máy: ${args.app_name}`;
    case "write_to_clipboard":
      return `Sao chép vào Clipboard: "${args.text?.slice(0, 40)}${args.text?.length > 40 ? "..." : ""}"`;
    case "get_system_stats":
      return "Kiểm tra mức sử dụng CPU & RAM máy tính";
    case "read_from_clipboard":
      return "Đọc văn bản trong Clipboard";
    default:
      return `Thực thi công cụ: ${toolName}`;
  }
}

/**
 * Gọi lệnh thực thi tương ứng trong Rust backend
 */
export async function executeTool(toolName: string, args: Record<string, any>): Promise<string> {
  try {
    switch (toolName) {
      case "open_url": {
        const res = await invoke<string>("open_url", { url: args.url });
        return res;
      }
      case "search_web": {
        const query = encodeURIComponent(args.query || "");
        const googleUrl = `https://www.google.com/search?q=${query}`;
        await invoke<string>("open_url", { url: googleUrl });
        return `Đã mở trang tìm kiếm Google với từ khóa: "${args.query}"`;
      }
      case "open_app": {
        const res = await invoke<string>("open_app", { appName: args.app_name });
        return res;
      }
      case "get_system_stats": {
        const stats = await invoke<SystemStats>("get_system_stats");
        return `Tình trạng máy tính:
- CPU: ${stats.cpu_usage}%
- RAM đang dùng: ${stats.used_memory_mb} MB / ${stats.total_memory_mb} MB (${stats.memory_usage_percent}%)
- RAM còn trống: ${stats.free_memory_mb} MB
- Hệ điều hành: ${stats.os_name}`;
      }
      case "write_to_clipboard": {
        const res = await invoke<string>("write_to_clipboard", { text: args.text });
        return res;
      }
      case "read_from_clipboard": {
        const text = await invoke<string>("read_from_clipboard");
        return `Nội dung trong clipboard: "${text}"`;
      }
      default:
        throw new Error(`Công cụ không được hỗ trợ: ${toolName}`);
    }
  } catch (err: unknown) {
    const message = (err as Error)?.message || String(err);
    return `Lỗi khi thực thi công cụ [${toolName}]: ${message}`;
  }
}
