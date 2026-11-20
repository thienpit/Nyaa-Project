import { useState, useEffect, useRef, useCallback } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { ChatSettings, DEFAULT_SETTINGS } from "../types/chat";
import { MemoryData, DEFAULT_MEMORY_DATA } from "../types/memory";
import { ChatView } from "../components/ChatView";
import { SettingsView } from "../components/SettingsView";
import { MemoryView } from "../components/MemoryView";
import { CatAvatar, CatSkin } from "../components/CatAvatar";
import { performProactiveObservation } from "../utils/proactiveService";

export function App() {
  const [mood, setMood] = useState<"calm" | "happy">("calm");
  const [view, setView] = useState<"pet" | "chat" | "settings" | "memory">("pet");
  const [autoCapture, setAutoCapture] = useState(false);
  const [isObserving, setIsObserving] = useState(false);

  // Settings
  const [settings, setSettings] = useState<ChatSettings>(() => {
    const saved = localStorage.getItem("nyaa_cloud_settings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.model === "default-model") {
          parsed.model = "gpt-4o-mini";
        }
        if (parsed.proactiveEnabled === undefined) {
          parsed.proactiveEnabled = true;
        }
        if (!parsed.proactiveIntervalMinutes) {
          parsed.proactiveIntervalMinutes = 2;
        }
        return parsed;
      } catch {
        // fallback
      }
    }
    return DEFAULT_SETTINGS;
  });

  // Milestone 3: Local Memory Data with Versioning
  const [memoryData, setMemoryData] = useState<MemoryData>(() => {
    const saved = localStorage.getItem("nyaa_local_memory_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.version === 1) {
          return parsed;
        }
      } catch {
        // fallback
      }
    }
    return DEFAULT_MEMORY_DATA;
  });

  const [catSkin, setCatSkin] = useState<CatSkin>(() => {
    return (localStorage.getItem("nyaa_cat_skin") as CatSkin) || "lavender";
  });

  const [speech, setSpeech] = useState(
    `Chào ${memoryData.profile.callSign || "bạn"}, mình là Nyaa nè nyan~`,
  );

  useEffect(() => {
    localStorage.setItem("nyaa_cat_skin", catSkin);
  }, [catSkin]);

  useEffect(() => {
    localStorage.setItem("nyaa_cloud_settings", JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem("nyaa_local_memory_v1", JSON.stringify(memoryData));
  }, [memoryData]);

  // Milestone 6: Listen to Tray navigation events
  useEffect(() => {
    let isMounted = true;
    let unlistenFn: (() => void) | null = null;

    listen<string>("nyaa-navigate", (event) => {
      if (!isMounted) return;
      if (event.payload === "chat") {
        setView("chat");
      } else if (event.payload === "settings") {
        setView("settings");
      } else if (event.payload === "pet") {
        setView("pet");
      }
    }).then((unlisten) => {
      if (isMounted) {
        unlistenFn = unlisten;
      } else {
        unlisten();
      }
    });

    return () => {
      isMounted = false;
      if (unlistenFn) unlistenFn();
    };
  }, []);

  // Milestone 4+: Proactive Screen Observation Loop (Capri / AIRI style)
  const isObservingRef = useRef(false);
  const memoryDataRef = useRef(memoryData);
  memoryDataRef.current = memoryData;

  const runObservationNow = useCallback(async () => {
    if (!settings.proactiveEnabled || !settings.apiKey.trim()) return;
    if (isObservingRef.current) return;

    isObservingRef.current = true;
    setIsObserving(true);
    try {
      const comment = await performProactiveObservation(settings, memoryDataRef.current);
      if (comment) {
        setSpeech(comment);
        setMood("happy");

        // Also append to chat history
        try {
          const savedHistory = localStorage.getItem("nyaa_chat_history");
          const historyList = savedHistory ? JSON.parse(savedHistory) : [];
          const proactiveMsg = {
            id: "proactive_" + Date.now(),
            role: "assistant",
            content: `👀 (Chủ động): ${comment}`,
            timestamp: Date.now(),
          };
          localStorage.setItem("nyaa_chat_history", JSON.stringify([...historyList, proactiveMsg]));
        } catch {
          // ignore
        }
      }
    } finally {
      isObservingRef.current = false;
      setIsObserving(false);
    }
  }, [settings]);

  useEffect(() => {
    if (!settings.proactiveEnabled || !settings.apiKey.trim()) return;

    const intervalMs = Math.max(1, settings.proactiveIntervalMinutes) * 60 * 1000;

    // Chạy lần quan sát đầu tiên sau 4 giây để người dùng thấy ngay Nyaa hoạt động!
    const initialTimer = setTimeout(() => {
      void runObservationNow();
    }, 4000);

    // Sau đó chạy định kỳ theo chu kỳ đã cài đặt
    const recurringTimer = setInterval(() => {
      void runObservationNow();
    }, intervalMs);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(recurringTimer);
    };
  }, [
    settings.proactiveEnabled,
    settings.proactiveIntervalMinutes,
    settings.apiKey,
    settings.baseUrl,
    settings.model,
    runObservationNow,
  ]);

  function startDragging() {
    void getCurrentWindow().startDragging().catch((error: unknown) => {
      console.error("Could not start dragging the pet window:", error);
    });
  }

  function handleSaveSettings(newSettings: ChatSettings) {
    setSettings(newSettings);
    setView("chat");
  }

  function handleAddMemoryFact(fact: string) {
    const newItem = {
      id: "mem_" + Date.now(),
      fact,
      category: "general" as const,
      createdAt: Date.now(),
    };
    setMemoryData((prev) => ({
      ...prev,
      memories: [newItem, ...prev.memories],
    }));
  }

  return (
    <main className="desktop-pet" aria-label="Nyaa desktop companion">
      {/* View 1: Main Desktop Pet */}
      {view === "pet" && (
        <>
          <div className="topbar">
            <div className="topbar__drag-handle" onPointerDown={startDragging} aria-hidden="true">
              <span className="topbar__sparkle">✦</span>
              <span className="topbar__name">NYAA</span>
              {settings.proactiveEnabled && settings.apiKey.trim() && (
                <button
                  type="button"
                  className={`proactive-live-badge ${isObserving ? "proactive-live-badge--active" : ""}`}
                  onClick={() => void runObservationNow()}
                  onPointerDown={(e) => e.stopPropagation()}
                  title="Bấm để Nyaa quan sát màn hình ngay bây giờ"
                >
                  {isObserving ? "👀 Đang nhìn..." : `👀 ${settings.proactiveIntervalMinutes}p (Bấm thử)`}
                </button>
              )}
            </div>
            <div className="topbar__right" onPointerDown={(e) => e.stopPropagation()}>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setView("memory");
                }}
                title="Quản lý bộ nhớ (Memory)"
              >
                🧠
              </button>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setView("settings");
                }}
                title="Cài đặt Cloud Model"
              >
                ⚙️
              </button>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    await invoke("hide_window");
                  } catch {
                    // ignore
                  }
                }}
                title="Ẩn xuống khay hệ thống (Tray) - Phím tắt Alt+N"
              >
                —
              </button>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    await invoke("exit_app");
                  } catch {
                    // ignore
                  }
                }}
                title="Thoát hoàn toàn ứng dụng Nyaa"
                style={{ color: "#ff8da1" }}
              >
                ✕
              </button>
            </div>
          </div>

          <div
            className={`pet-stage pet-stage--${mood}`}
            onPointerDown={startDragging}
          >
            <div className="aura aura--one" />
            <div className="aura aura--two" />
            
            <CatAvatar
              mood={mood}
              isObserving={isObserving}
              skin={catSkin}
              onClick={() => {
                setMood((current) => (current === "calm" ? "happy" : "calm"));
                setSpeech(
                  mood === "calm"
                    ? "Nyaa~ Bạn vừa nựng mình kìa, thích quá đi nyan! 💖"
                    : "Nyaa ngoan mà, mình luôn ở đây ngắm bạn làm việc nhen~ ✨"
                );
              }}
            />
            <span className="pet-stage__hint">giữ và kéo để di chuyển • bấm để nựng Nyaa</span>
          </div>

          <div className="speech" aria-live="polite">
            <span className="speech__icon">✧</span>
            <span>{speech}</span>
          </div>

          <div className="bottom-row" onPointerDown={(e) => e.stopPropagation()}>
            <button
              className="quick-vision-btn"
              type="button"
              onClick={() => {
                setAutoCapture(true);
                setView("chat");
              }}
              title="Chụp màn hình và hỏi Nyaa (Vision)"
            >
              📷 Chụp màn hình
            </button>
            <button
              className="chat-button"
              type="button"
              onClick={() => {
                setAutoCapture(false);
                setView("chat");
              }}
              title="Mở khung trò chuyện cùng Nyaa"
            >
              <span aria-hidden="true">✉</span> Trò chuyện
            </button>
          </div>
        </>
      )}

      {/* View 2: Chat View */}
      {view === "chat" && (
        <ChatView
          settings={settings}
          memoryData={memoryData}
          autoCapture={autoCapture}
          onResetAutoCapture={() => setAutoCapture(false)}
          onBack={() => setView("pet")}
          onOpenSettings={() => setView("settings")}
          onOpenMemory={() => setView("memory")}
          onDragStart={startDragging}
          onAddMemory={handleAddMemoryFact}
          onNyaaSpeak={(text) => setSpeech(text)}
        />
      )}

      {/* View 3: Settings View */}
      {view === "settings" && (
        <SettingsView
          settings={settings}
          skin={catSkin}
          onSkinChange={(newSkin) => setCatSkin(newSkin)}
          onSave={handleSaveSettings}
          onBack={() => setView(settings.apiKey ? "chat" : "pet")}
          onDragStart={startDragging}
        />
      )}

      {/* View 4: Milestone 3 - Local Memory View */}
      {view === "memory" && (
        <MemoryView
          memoryData={memoryData}
          onUpdate={(updated) => setMemoryData(updated)}
          onBack={() => setView("chat")}
          onDragStart={startDragging}
        />
      )}
    </main>
  );
}
