import { MemoryData } from "../types/memory";

/**
 * Assembles the enriched system prompt containing personality + user profile + memories.
 */
export function assembleSystemPrompt(basePersonality: string, memoryData: MemoryData): string {
  const parts: string[] = [basePersonality.trim()];

  const { profile, memories } = memoryData;

  // 1. User Profile
  const profileParts: string[] = [];
  if (profile.name) profileParts.push(`- Tên người dùng: ${profile.name}`);
  if (profile.callSign) profileParts.push(`- Hãy xưng hô với người dùng là: "${profile.callSign}"`);
  if (profile.bio) profileParts.push(`- Thông tin: ${profile.bio}`);
  if (profile.preferences) profileParts.push(`- Sở thích/Phong cách: ${profile.preferences}`);

  if (profileParts.length > 0) {
    parts.push("\n[HỒ SƠ NGƯỜI DÙNG]\n" + profileParts.join("\n"));
  }

  // 2. Verified Memories
  if (memories.length > 0) {
    const memoryLines = memories.map((m) => `- ${m.fact}`).join("\n");
    parts.push(
      "\n[BỘ NHỚ DÀI HẠN VỀ NGƯỜI DÙNG]\n" +
        memoryLines +
        "\n(Hãy tự nhiên vận dụng những điều đã nhớ ở trên vào cuộc trò chuyện, xưng hô đúng cách mà không cần phải nhắc lại kiểu máy móc)."
    );
  }

  return parts.join("\n\n");
}

/**
 * Detects potential memory facts from user statements to request explicit consent.
 */
export function detectPotentialFact(userText: string): string | null {
  const lower = userText.trim().toLowerCase();

  const patterns = [
    /^(tôi|mình|anh|em|chị)\s+tên\s+là\s+(.+)$/i,
    /^(tôi|mình|anh|em|chị)\s+thích\s+(.+)$/i,
    /^(tôi|mình|anh|em|chị)\s+là\s+(.+)$/i,
    /^hãy\s+gọi\s+(tôi|mình|anh|em)\s+là\s+(.+)$/i,
    /^(tôi|mình)\s+đang\s+làm\s+(.+)$/i,
    /^(tôi|mình)\s+ghét\s+(.+)$/i,
  ];

  for (const p of patterns) {
    if (p.test(userText.trim())) {
      return userText.trim();
    }
  }

  if (lower.startsWith("nhớ là ") || lower.startsWith("hãy nhớ ")) {
    return userText.replace(/^(nhớ là|hãy nhớ)\s+/i, "").trim();
  }

  return null;
}
