import { invoke } from "@tauri-apps/api/core";
import { ChatSettings } from "../types/chat";
import { MemoryData } from "../types/memory";
import { AffectionData } from "../types/affection";
import { assembleSystemPrompt } from "./memoryContext";

export async function performProactiveObservation(
  settings: ChatSettings,
  memoryData: MemoryData,
  affection?: AffectionData
): Promise<string | null> {
  if (!settings.proactiveEnabled || !settings.apiKey.trim()) {
    return null;
  }

  try {
    // 1. Chụp màn hình qua Rust xcap
    const base64Jpeg = await invoke<string>("capture_screen");
    const imageUrl = `data:image/jpeg;base64,${base64Jpeg}`;

    // 2. Chuẩn bị prompt chủ động
    const callSign = memoryData.profile.callSign || "bạn";
    const systemPersonality = assembleSystemPrompt(settings.systemPrompt, memoryData, affection);

    const proactiveSystemInstruction = `${systemPersonality}

[VAI TRÒ: BÉ MÈO AI NYAA - CHỦ ĐỘNG BẮT CHUYỆN (CAPRI / AIRI STYLE)]
Bạn là bé mèo anime AI tên Nyaa sống trên desktop của ${callSign}.
Bạn vừa liếc nhìn màn hình của ${callSign} để tìm chủ đề trò chuyện và quan tâm ${callSign}.

NGUYÊN TẮC BẮT BUỘC:
1. NÓI THÀNH CÂU HOÀN CHỈNH, ĐẦY ĐỦ Ý:
   - Nói 1 đến 2 câu tự nhiên (khoảng 15-30 từ), có mở đầu và kết thúc trọn vẹn bằng dấu chấm (.) hoặc dấu ngã (~), chêm tiếng 'meo~' hoặc 'nyan~'.
   - TUYỆT ĐỐI KHÔNG bỏ lửng câu giữa chừng.
2. NỘI DUNG TƯƠNG TÁC:
   - Nhìn xem ${callSign} đang mở gì (code file gì, lướt trang web nào, xem video gì, nghe bài hát nào, hay màn hình có thông báo gì) để hỏi han, trêu đùa hoặc động viên.
   - CẤM TUYỆT ĐỐI đọc chép lại máy móc từng chữ tiếng Anh nhìn thấy trên màn hình (như "task ready", "User Profile", "compile").
3. KHÔNG IN TIÊU ĐỀ:
   - Trả lời trực tiếp bằng lời nói của Nyaa, không in ra tiêu đề markdown như "**Nhận xét:**" hay "**User Profile:**".`;

    const payload = {
      model: settings.model,
      messages: [
        { role: "system", content: proactiveSystemInstruction },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Nhìn ảnh màn hình của ${callSign} ở dưới, hãy đóng vai bé mèo Nyaa và nói 1-2 câu tiếng Việt trọn vẹn, ấm áp cùng ${callSign} nhé nyan! (Nhớ nói hết câu và kết thúc bằng dấu câu nhé):`,
            },
            {
              type: "image_url",
              image_url: { url: imageUrl },
            },
          ],
        },
      ],
      temperature: settings.temperature || 0.8,
      stream: true,
    };

    const response = await fetch(`${settings.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Proactive API Error:", response.status, errText);
      return `😿 Lỗi quan sát (${response.status}): ${errText.slice(0, 80)}`;
    }

    // Đọc luồng SSE streaming để nhận trọn vẹn toàn bộ câu nói, không bị proxy ngắt đứt
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let accumulated = "";

    if (reader) {
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(":")) continue;
          if (trimmed === "data: [DONE]") break;

          if (trimmed.startsWith("data: ")) {
            try {
              const data = JSON.parse(trimmed.slice(6));
              const delta = data.choices?.[0]?.delta?.content || "";
              if (delta) {
                accumulated += delta;
              }
            } catch {
              // ignore partial json
            }
          }
        }
      }
    }

    let comment = accumulated.trim();

    // 1. Loại bỏ suy nghĩ reasoning (<think>...</think>) nếu model có chế độ tư duy
    comment = comment.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    comment = comment.replace(/<think>[\s\S]*/gi, "").trim();

    // 2. Làm sạch các tiền tố markdown nếu model tự ý sinh ra
    comment = comment.replace(/^(\*\*User Profile:\*\*|\*\*Nhận xét:\*\*|\*\*Nyaa:\*\*|Nyaa:)\s*/i, "").trim();

    // 3. Chặn các phản hồi cụt ngủn hoặc đọc chép máy móc như "task ready", "ready", "ok"
    const lower = comment.toLowerCase();
    const roboticPhrases = ["task ready", "user profile", "caniuse", "ready", "done", "test ready"];
    const isRobotic = roboticPhrases.some((phrase) => lower === phrase || lower === phrase + ".");

    if (isRobotic || comment.length < 8) {
      comment = `Ủa ${callSign} đang làm gì chăm chú thế meo~? Nhớ uống nước và nghỉ ngơi xíu nha nyan! (=^･ω･^=) ✨`;
    }

    // 4. Đảm bảo câu không bị ngắt lửng (nếu thiếu dấu kết câu thì thêm dấu đóng câu mượt mà)
    const validEnds = [".", "!", "?", "~", "✨", "🐾", "(=^･ω･^=)", '"', "'"];
    const endsWell = validEnds.some((char) => comment.endsWith(char));
    if (!endsWell && comment.length > 0) {
      // Nếu câu bị cụt ở các từ nối (với, và, để, đang, hay, thì...), tỉa bớt từ nối và gắn đuôi mèo
      comment = comment.replace(/\s+(với|và|đang|để|thì|hay|nhưng|tỉ|mà|cụ)\s*$/i, "").trim();
      comment += " nè meo~ (=^･ω･^=) ✨";
    }

    return comment;
  } catch (err: unknown) {
    console.error("Proactive observation failed:", err);
    return `😿 Lỗi quan sát: ${(err as Error)?.message || "Không thể chụp màn hình"}`;
  }
}
