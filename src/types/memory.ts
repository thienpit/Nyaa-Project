export type MemoryCategory = "preference" | "work" | "personal" | "general";

export interface MemoryItem {
  id: string;
  fact: string;
  category: MemoryCategory;
  createdAt: number;
}

export interface UserProfile {
  name: string;
  callSign: string; // Cách Nyaa xưng hô với bạn (vd: "bạn", "anh", "chị", "chủ nhân")
  bio: string;
  preferences: string;
}

export interface MemoryData {
  version: number;
  profile: UserProfile;
  memories: MemoryItem[];
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: "Bạn",
  callSign: "bạn",
  bio: "Lập trình viên / Người dùng máy tính Windows",
  preferences: "Thích câu trả lời súc tích, thông minh và thân thiện",
};

export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: "mem_1",
    fact: "Đang phát triển dự án Desktop Companion 'Nyaa' bằng Tauri v2 và Rust",
    category: "work",
    createdAt: Date.now() - 3600000,
  },
  {
    id: "mem_2",
    fact: "Thích sử dụng các mô hình AI Cloud hiện đại",
    category: "preference",
    createdAt: Date.now() - 1800000,
  },
];

export const DEFAULT_MEMORY_DATA: MemoryData = {
  version: 1,
  profile: DEFAULT_USER_PROFILE,
  memories: INITIAL_MEMORIES,
};
