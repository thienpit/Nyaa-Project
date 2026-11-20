import { useState, useRef, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { ChatMessage, ChatSettings } from "../types/chat";
import { MemoryData } from "../types/memory";
import { AffectionData } from "../types/affection";
import { PendingToolAction } from "../types/agent";
import { assembleSystemPrompt, detectPotentialFact } from "../utils/memoryContext";
import {
  NYAA_TOOLS,
  requiresUserConfirmation,
  describeToolAction,
  executeTool,
} from "../utils/toolRegistry";
import { VisionPreviewModal } from "./VisionPreviewModal";

interface ChatViewProps {
  settings: ChatSettings;
  memoryData: MemoryData;
  affection?: AffectionData;
  autoCapture?: boolean;
  onResetAutoCapture?: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenMemory: () => void;
  onDragStart: () => void;
  onAddMemory: (fact: string) => void;
  onNyaaSpeak?: (text: string) => void;
  onUserMessage?: () => void;
}

export function ChatView({
  settings,
  memoryData,
  affection,
  autoCapture,
  onResetAutoCapture,
  onBack,
  onOpenSettings,
  onOpenMemory,
  onDragStart,
  onAddMemory,
  onNyaaSpeak,
  onUserMessage,
}: ChatViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("nyaa_chat_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return [
      {
        id: "welcome",
        role: "assistant",
        content: `Chào ${memoryData.profile.callSign || "bạn"}! Mình là Nyaa nyan~ Hôm nay ${memoryData.profile.callSign || "bạn"} có gì cần mình giúp không nè?`,
        timestamp: Date.now(),
      },
    ];
  });

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [suggestedFact, setSuggestedFact] = useState<string | null>(null);

  // Milestone 4: Screen Capture & Vision state
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  // Milestone 5: Pending Tool Action (Guardrail Approval)
  const [pendingToolAction, setPendingToolAction] = useState<PendingToolAction | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoCapture) {
      if (onResetAutoCapture) onResetAutoCapture();
      void handleCaptureScreen();
    }
  }, [autoCapture]);

  useEffect(() => {
    localStorage.setItem("nyaa_chat_history", JSON.stringify(messages));
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function stopStreaming() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }

  function handleSaveSuggestedFact() {
    if (suggestedFact) {
      onAddMemory(suggestedFact);
      setSuggestedFact(null);
    }
  }

  async function handleCaptureScreen() {
    if (isCapturing || isStreaming) return;
    setIsCapturing(true);
    setCaptureError(null);
    try {
      const base64Jpeg = await invoke<string>("capture_screen");
      const dataUrl = `data:image/jpeg;base64,${base64Jpeg}`;
      setCapturedImage(dataUrl);
    } catch (err: unknown) {
      console.error("Lỗi khi chụp màn hình:", err);
      setCaptureError(typeof err === "string" ? err : (err as Error)?.message || "Không thể chụp màn hình");
    } finally {
      setIsCapturing(false);
    }
  }

  function handleVisionSend(prompt: string) {
    if (!capturedImage) return;
    const imgToSend = capturedImage;
    setCapturedImage(null);
    void handleSend(prompt, imgToSend);
  }

  async function handleConfirmToolAction() {
    if (!pendingToolAction) return;
    const action = pendingToolAction;
    setPendingToolAction(null);

    const result = await executeTool(action.toolName, action.parameters);
    await handleFollowUpToolCompletion(action.id, action.toolName, action.parameters, result);
  }

  async function handleRejectToolAction() {
    if (!pendingToolAction) return;
    const action = pendingToolAction;
    setPendingToolAction(null);

    await handleFollowUpToolCompletion(
      action.id,
      action.toolName,
      action.parameters,
      "Người dùng đã từ chối cấp quyền thực hiện hành động này."
    );
  }

  async function handleFollowUpToolCompletion(
    toolCallId: string,
    toolName: string,
    args: Record<string, any>,
    toolOutput: string
  ) {
    const followUpId = "a_" + Date.now();
    setMessages((prev) => [
      ...prev,
      {
        id: "tool_" + Date.now(),
        role: "assistant",
        content: `⚡ [${toolName}]: ${toolOutput}`,
        timestamp: Date.now(),
      },
      {
        id: followUpId,
        role: "assistant",
        content: "",
        timestamp: Date.now(),
        isStreaming: true,
      },
    ]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const enrichedSystemPrompt = assembleSystemPrompt(settings.systemPrompt, memoryData);
      const historyPayload = messages.map((m) => ({ role: m.role, content: m.content }));

      const payload = {
        model: settings.model,
        messages: [
          { role: "system", content: enrichedSystemPrompt },
          ...historyPayload,
          {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: toolCallId,
                type: "function",
                function: {
                  name: toolName,
                  arguments: JSON.stringify(args),
                },
              },
            ],
          },
          {
            role: "tool",
            tool_call_id: toolCallId,
            content: toolOutput,
          },
        ],
        temperature: settings.temperature,
        stream: true,
      };

      const response = await fetch(`${settings.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.apiKey.trim()}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API Error (${response.status}): ${errText}`);
      }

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
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === followUpId ? { ...msg, content: accumulated } : msg
                    )
                  );
                }
              } catch {
                // ignore
              }
            }
          }
        }
      }

      if (onNyaaSpeak && accumulated) {
        onNyaaSpeak(accumulated.slice(0, 60));
      }
    } catch (err: unknown) {
      if ((err as Error).name !== "AbortError") {
        const errMsg = (err as Error)?.message || "Lỗi khi phản hồi sau công cụ";
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === followUpId ? { ...msg, content: `😿 Lỗi: ${errMsg}` } : msg
          )
        );
      }
    } finally {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === followUpId ? { ...msg, isStreaming: false } : msg))
      );
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }

  async function handleSend(textToSend?: string, imageToSend?: string) {
    const query = (textToSend || input).trim();
    if ((!query && !imageToSend) || isStreaming) return;

    setInput("");

    // Check if user's input has a fact to learn
    const detected = detectPotentialFact(query);
    if (detected) {
      setSuggestedFact(detected);
    }

    const userMsg: ChatMessage = {
      id: "u_" + Date.now(),
      role: "user",
      content: query,
      imageUrl: imageToSend,
      timestamp: Date.now(),
    };

    const assistantMsgId = "a_" + Date.now();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      timestamp: Date.now(),
      isStreaming: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);
    if (onUserMessage) onUserMessage();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Build enriched prompt with personality + user profile + memories + affection level
    const enrichedSystemPrompt = assembleSystemPrompt(settings.systemPrompt, memoryData, affection);

    if (settings.apiKey.trim()) {
      try {
        const historyPayload = messages.map((m) => {
          if (m.imageUrl && m.role === "user") {
            return {
              role: m.role,
              content: [
                { type: "text", text: m.content },
                { type: "image_url", image_url: { url: m.imageUrl } },
              ],
            };
          }
          return { role: m.role, content: m.content };
        });

        const currentContent = imageToSend
          ? [
              { type: "text", text: query },
              { type: "image_url", image_url: { url: imageToSend } },
            ]
          : query;

        const payload: Record<string, any> = {
          model: settings.model,
          messages: [
            { role: "system", content: enrichedSystemPrompt },
            ...historyPayload,
            { role: "user", content: currentContent },
          ],
          tools: NYAA_TOOLS,
          temperature: settings.temperature,
          stream: true,
        };

        const response = await fetch(`${settings.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${settings.apiKey.trim()}`,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`API Error (${response.status}): ${errText}`);
        }

        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";
        const toolCallsMap: Record<number, { id: string; name: string; arguments: string }> = {};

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
                  const delta = data.choices?.[0]?.delta;

                  if (delta?.content) {
                    accumulated += delta.content;
                    setMessages((prev) =>
                      prev.map((msg) =>
                        msg.id === assistantMsgId ? { ...msg, content: accumulated } : msg
                      )
                    );
                  }

                  if (delta?.tool_calls) {
                    for (const tc of delta.tool_calls) {
                      const idx = tc.index ?? 0;
                      if (!toolCallsMap[idx]) {
                        toolCallsMap[idx] = {
                          id: tc.id || "",
                          name: tc.function?.name || "",
                          arguments: "",
                        };
                      }
                      if (tc.id) toolCallsMap[idx].id = tc.id;
                      if (tc.function?.name) toolCallsMap[idx].name = tc.function.name;
                      if (tc.function?.arguments) {
                        toolCallsMap[idx].arguments += tc.function.arguments;
                      }
                    }
                  }
                } catch {
                  // ignore
                }
              }
            }
          }
        }

        if (onNyaaSpeak && accumulated) {
          onNyaaSpeak(accumulated.slice(0, 60));
        }

        // Process any tool calls requested by the model
        const toolCallsList = Object.values(toolCallsMap);
        if (toolCallsList.length > 0) {
          const tc = toolCallsList[0];
          let parsedArgs: Record<string, any> = {};
          try {
            parsedArgs = JSON.parse(tc.arguments || "{}");
          } catch {
            parsedArgs = {};
          }

          if (requiresUserConfirmation(tc.name)) {
            setPendingToolAction({
              id: tc.id,
              toolName: tc.name,
              parameters: parsedArgs,
              description: describeToolAction(tc.name, parsedArgs),
              dangerLevel: "medium",
              requiresConfirmation: true,
            });

            if (!accumulated) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantMsgId
                    ? {
                        ...msg,
                        content: "🐾 Nyaa muốn thực hiện một hành động, bạn xác nhận giúp mình bên dưới nhé:",
                      }
                    : msg
                )
              );
            }
          } else {
            // Read-only tool (e.g. get_system_stats) runs automatically
            const result = await executeTool(tc.name, parsedArgs);
            await handleFollowUpToolCompletion(tc.id, tc.name, parsedArgs, result);
          }
        }
      } catch (err: unknown) {
        if ((err as Error).name === "AbortError") {
          console.log("Chat stream stopped by user");
        } else {
          const errMsg = (err as Error).message || "Lỗi không xác định khi gọi Cloud API";
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMsgId
                ? {
                    ...msg,
                    content: `😿 Lỗi: ${errMsg}\n\n(Kiểm tra lại API Key hoặc Endpoint trong Cài đặt ⚙️ nhé)`,
                  }
                : msg
            )
          );
        }
      } finally {
        setMessages((prev) =>
          prev.map((msg) => (msg.id === assistantMsgId ? { ...msg, isStreaming: false } : msg))
        );
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    } else {
      // Mock streaming mode when API key is not yet configured
      simulateMockStreaming(query, assistantMsgId, controller.signal, !!imageToSend);
    }
  }

  function simulateMockStreaming(userQuery: string, assistantMsgId: string, signal: AbortSignal, hasImage: boolean) {
    const callSign = memoryData.profile.callSign || "bạn";
    const responses = hasImage
      ? [
          `Meo meo~ Nyaa đã nhìn thấy ảnh màn hình của ${callSign} rồi nè! Vào Cài đặt ⚙️ nhập API Key để Nyaa phân tích sâu nhé nyan! ✨`,
        ]
      : [
          `Meo meo~ Nyaa nhớ ${callSign} là "${memoryData.profile.name}". ${callSign} vừa nói là "${userQuery}". Vào Cài đặt ⚙️ để nhập API Key và trò chuyện cùng Nyaa nhé nyan!`,
          `Nyaa nghe rõ lời ${callSign} rồi nè! Bộ nhớ của Nyaa đang lưu ${memoryData.memories.length} điều về ${callSign} đó meo~ ✨`,
        ];

    const chosen = responses[Math.floor(Math.random() * responses.length)];
    let index = 0;
    let accumulated = "";

    const timer = setInterval(() => {
      if (signal.aborted) {
        clearInterval(timer);
        setIsStreaming(false);
        return;
      }

      if (index < chosen.length) {
        accumulated += chosen[index];
        index++;
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId ? { ...msg, content: accumulated } : msg
          )
        );
      } else {
        clearInterval(timer);
        setMessages((prev) =>
          prev.map((msg) => (msg.id === assistantMsgId ? { ...msg, isStreaming: false } : msg))
        );
        setIsStreaming(false);
        if (onNyaaSpeak) onNyaaSpeak(accumulated.slice(0, 60));
      }
    }, 28);
  }

  function clearHistory() {
    setMessages([
      {
        id: "cleared_" + Date.now(),
        role: "assistant",
        content: "Lịch sử trò chuyện đã được xóa sạch sẽ rồi nè nyan~",
        timestamp: Date.now(),
      },
    ]);
  }

  return (
    <div className="view-panel chat-view">
      <header className="view-header">
        <button
          className="icon-btn"
          type="button"
          onClick={onBack}
          onPointerDown={(e) => e.stopPropagation()}
          title="Về màn hình Pet"
        >
          ← Pet
        </button>
        <div
          className="view-header__title"
          onPointerDown={onDragStart}
          style={{ cursor: "move", flex: 1, padding: "0 6px" }}
        >
          <span className="dot-live" />
          <span>Nyaa Chat</span>
          <span className="model-badge" title={`Model: ${settings.model}`}>
            {settings.model.split("/").pop()}
          </span>
        </div>
        <div className="header-actions" onPointerDown={(e) => e.stopPropagation()}>
          <button
            className="icon-btn icon-btn--vision"
            type="button"
            onClick={() => void handleCaptureScreen()}
            onPointerDown={(e) => e.stopPropagation()}
            title="Chụp màn hình (Vision on demand)"
          >
            📷
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={onOpenMemory}
            onPointerDown={(e) => e.stopPropagation()}
            title="Quản lý Bộ nhớ (Memory)"
          >
            🧠
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={clearHistory}
            onPointerDown={(e) => e.stopPropagation()}
            title="Xóa lịch sử chat"
          >
            🗑️
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={onOpenSettings}
            onPointerDown={(e) => e.stopPropagation()}
            title="Cài đặt Model Cloud"
          >
            ⚙️
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={async () => {
              try {
                await invoke("hide_window");
              } catch {
                // ignore
              }
            }}
            onPointerDown={(e) => e.stopPropagation()}
            title="Ẩn xuống khay hệ thống (Tray) - Phím tắt Alt+N"
          >
            —
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={async () => {
              try {
                await invoke("exit_app");
              } catch {
                // ignore
              }
            }}
            onPointerDown={(e) => e.stopPropagation()}
            title="Thoát hoàn toàn ứng dụng Nyaa (Exit)"
            style={{ color: "#ff8da1" }}
          >
            ✕
          </button>
        </div>
      </header>

      <div className="chat-messages">
        {messages.map((m) => (
          <div key={m.id} className={`chat-bubble chat-bubble--${m.role}`}>
            {m.role === "assistant" && <span className="cat-avatar-mini" aria-hidden="true">🐾</span>}
            <div className="chat-bubble__content">
              {m.imageUrl && (
                <div className="chat-bubble-image-wrapper">
                  <img src={m.imageUrl} alt="Ảnh đính kèm" className="chat-bubble-image" />
                </div>
              )}
              {m.content && <div>{m.content}</div>}
              {m.isStreaming && <span className="streaming-cursor">▋</span>}
            </div>
          </div>
        ))}

        {messages.length <= 1 && (
          <div className="chat-welcome-chips" onPointerDown={(e) => e.stopPropagation()}>
            <button
              className="preset-chip chip-action"
              type="button"
              onClick={() => void handleCaptureScreen()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              📷 Chụp màn hình
            </button>
            <button
              className="preset-chip chip-action"
              type="button"
              onClick={() => void handleSend("Kiểm tra tình trạng CPU và RAM máy tính giúp mình với Nyaa")}
              onPointerDown={(e) => e.stopPropagation()}
            >
              📊 Kiểm tra CPU/RAM
            </button>
            <button
              className="preset-chip chip-action"
              type="button"
              onClick={() => void handleSend("Mở trang web youtube giúp mình với")}
              onPointerDown={(e) => e.stopPropagation()}
            >
              🌐 Mở YouTube
            </button>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Milestone 5: Explicit Tool Approval Card (Guardrail) */}
      {pendingToolAction && (
        <div className="tool-approval-card" onPointerDown={(e) => e.stopPropagation()}>
          <div className="tool-approval-header">
            <span className="tool-badge">🛡️ YÊU CẦU PHÊ DUYỆT HÀNH ĐỘNG</span>
            <span className="tool-name">{pendingToolAction.toolName}</span>
          </div>
          <div className="tool-approval-body">
            <p className="tool-desc">
              Nyaa muốn: <strong>{pendingToolAction.description}</strong>
            </p>
          </div>
          <div className="tool-approval-actions">
            <button
              className="tool-btn tool-btn--approve"
              type="button"
              onClick={() => void handleConfirmToolAction()}
            >
              ✓ Cho phép
            </button>
            <button
              className="tool-btn tool-btn--reject"
              type="button"
              onClick={() => void handleRejectToolAction()}
            >
              ✕ Từ chối
            </button>
          </div>
        </div>
      )}

      {/* Capture Screen Error Notification */}
      {captureError && (
        <div className="consent-banner capture-error-banner" onPointerDown={(e) => e.stopPropagation()}>
          <div className="consent-banner__content">
            <span className="consent-icon">⚠️</span>
            <span>{captureError}</span>
          </div>
          <div className="consent-banner__actions">
            <button className="consent-btn consent-btn--dismiss" type="button" onClick={() => setCaptureError(null)}>
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Explicit Consent: Suggested Fact to Remember */}
      {suggestedFact && (
        <div className="consent-banner" onPointerDown={(e) => e.stopPropagation()}>
          <div className="consent-banner__content">
            <span className="consent-icon">💡</span>
            <span>
              Lưu vào bộ nhớ: <em>"{suggestedFact}"</em>?
            </span>
          </div>
          <div className="consent-banner__actions">
            <button className="consent-btn consent-btn--confirm" type="button" onClick={handleSaveSuggestedFact}>
              Lưu
            </button>
            <button className="consent-btn consent-btn--dismiss" type="button" onClick={() => setSuggestedFact(null)}>
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      <div className="chat-footer" onPointerDown={(e) => e.stopPropagation()}>
        {isStreaming ? (
          <div className="streaming-bar">
            <span className="streaming-bar__text">Nyaa đang suy nghĩ...</span>
            <button className="stop-btn" type="button" onClick={stopStreaming} onPointerDown={(e) => e.stopPropagation()}>
              ⏹ Dừng lại
            </button>
          </div>
        ) : (
          <form
            className="chat-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
          >
            <button
              className="camera-btn"
              type="button"
              onClick={() => void handleCaptureScreen()}
              onPointerDown={(e) => e.stopPropagation()}
              disabled={isCapturing}
              title="Chụp màn hình và hỏi Nyaa (Vision on demand)"
            >
              {isCapturing ? "⏳" : "📷"}
            </button>
            <input
              className="chat-input"
              type="text"
              placeholder={settings.apiKey ? "Nhắn gì cho Nyaa hoặc yêu cầu mở web, app..." : "Nhập tin nhắn..."}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoFocus
            />
            <button className="send-btn" type="submit" disabled={!input.trim()} onPointerDown={(e) => e.stopPropagation()}>
              ➤
            </button>
          </form>
        )}
      </div>

      {/* Milestone 4: Screen Vision Preview & Confirmation Modal */}
      {capturedImage && (
        <VisionPreviewModal
          imageSrc={capturedImage}
          onClose={() => setCapturedImage(null)}
          onSend={handleVisionSend}
        />
      )}
    </div>
  );
}
