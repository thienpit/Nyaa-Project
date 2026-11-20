import { useState, useEffect, useRef, useCallback } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { ChatSettings, DEFAULT_SETTINGS } from "../types/chat";
import { MemoryData, DEFAULT_MEMORY_DATA } from "../types/memory";
import { AffectionData, DEFAULT_AFFECTION_DATA } from "../types/affection";
import { ChatView } from "../components/ChatView";
import { SettingsView } from "../components/SettingsView";
import { MemoryView } from "../components/MemoryView";
import { CatAvatar, CatSkin } from "../components/CatAvatar";
import { performProactiveObservation } from "../utils/proactiveService";
import {
  getRandomTimeGreeting,
  getRandomPetDialogue,
  getClickThroughDialogue,
  addAffectionExp,
} from "../utils/personalityDialogues";

export function App() {
  const [mood, setMood] = useState<"calm" | "happy">("calm");
  const [view, setView] = useState<"pet" | "chat" | "settings" | "memory">("pet");
  const [autoCapture, setAutoCapture] = useState(false);
  const [isObserving, setIsObserving] = useState(false);
  const [isClickThrough, setIsClickThrough] = useState(false);
  const [floatingExps, setFloatingExps] = useState<{ id: number; text: string; x: number; y: number }[]>([]);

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

  // Local Memory Data with Versioning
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

  // Affection & Intimacy System
  const [affection, setAffection] = useState<AffectionData>(() => {
    const saved = localStorage.getItem("nyaa_affection_v1");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return DEFAULT_AFFECTION_DATA;
  });

  const [catSkin, setCatSkin] = useState<CatSkin>(() => {
    return (localStorage.getItem("nyaa_cat_skin") as CatSkin) || "lavender";
  });

  // Initial time-based greeting
  const [speech, setSpeech] = useState(() => {
    return getRandomTimeGreeting(memoryData.profile.callSign || "bạn");
  });

  useEffect(() => {
    localStorage.setItem("nyaa_cat_skin", catSkin);
  }, [catSkin]);

  useEffect(() => {
    localStorage.setItem("nyaa_cloud_settings", JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem("nyaa_local_memory_v1", JSON.stringify(memoryData));
  }, [memoryData]);

  useEffect(() => {
    localStorage.setItem("nyaa_affection_v1", JSON.stringify(affection));
  }, [affection]);

  // Track time together: 1 minute = +2 EXP
  useEffect(() => {
    const timer = setInterval(() => {
      setAffection((prev) => {
        const { updated } = addAffectionExp(prev, 2, "time");
        return updated;
      });
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  // Listen to Tray & Click-Through events
  useEffect(() => {
    let isMounted = true;
    let unlistenNav: (() => void) | null = null;
    let unlistenCt: (() => void) | null = null;

    listen<string>("nyaa-navigate", (event) => {
      if (!isMounted) return;
      if (event.payload === "chat") {
        setView("chat");
      } else if (event.payload === "settings") {
        setView("settings");
      } else if (event.payload === "pet") {
        setView("pet");
      }
    }).then((fn) => {
      if (isMounted) unlistenNav = fn;
      else fn();
    });

    listen<boolean>("nyaa-clickthrough-changed", (event) => {
      if (!isMounted) return;
      setIsClickThrough(event.payload);
      setSpeech(getClickThroughDialogue(event.payload));
      setMood(event.payload ? "calm" : "happy");
    }).then((fn) => {
      if (isMounted) unlistenCt = fn;
      else fn();
    });

    return () => {
      isMounted = false;
      if (unlistenNav) unlistenNav();
      if (unlistenCt) unlistenCt();
    };
  }, []);

  // Toggle Click-Through Mode
  async function handleToggleClickThrough() {
    const nextVal = !isClickThrough;
    setIsClickThrough(nextVal);
    setSpeech(getClickThroughDialogue(nextVal));
    setMood(nextVal ? "calm" : "happy");
    try {
      await invoke("set_click_through", { ignore: nextVal });
    } catch (e) {
      console.error("Lỗi đổi chế độ xuyên chuột:", e);
    }
  }

  // Handle Petting Cat
  function handlePetCat(e: React.MouseEvent) {
    const callSign = memoryData.profile.callSign || "bạn";
    const dialogue = getRandomPetDialogue(affection.level, callSign);
    setMood("happy");
    setSpeech(dialogue);

    // Gain +5 EXP
    setAffection((prev) => {
      const { updated, leveledUp, levelTitle } = addAffectionExp(prev, 5, "pet");
      if (leveledUp) {
        setTimeout(() => {
          setSpeech(`🎉 Tuyệt vời! Tình bạn giữa chúng mình đã lên Cấp ${updated.level} (${levelTitle}) rồi nyan! 💖✨`);
        }, 1500);
      }
      return updated;
    });

    // Spawn floating +5 EXP
    const newExp = {
      id: Date.now() + Math.random(),
      text: "+5 EXP 💖",
      x: e.clientX,
      y: e.clientY,
    };
    setFloatingExps((prev) => [...prev.slice(-3), newExp]);
    setTimeout(() => {
      setFloatingExps((prev) => prev.filter((item) => item.id !== newExp.id));
    }, 1100);
  }

  // Handle Chat message EXP gain (+15 EXP)
  function handleGainChatExp() {
    setAffection((prev) => {
      const { updated, leveledUp, levelTitle } = addAffectionExp(prev, 15, "chat");
      if (leveledUp) {
        setTimeout(() => {
          setSpeech(`🎉 Trò chuyện vui quá! Cấp thân mật đã đạt Cấp ${updated.level} (${levelTitle}) nyan! 💖`);
        }, 1200);
      }
      return updated;
    });
  }

  // Proactive Screen Observation Loop
  const isObservingRef = useRef(false);
  const memoryDataRef = useRef(memoryData);
  const affectionRef = useRef(affection);
  memoryDataRef.current = memoryData;
  affectionRef.current = affection;

  const runObservationNow = useCallback(async () => {
    if (!settings.proactiveEnabled || !settings.apiKey.trim()) return;
    if (isObservingRef.current) return;

    isObservingRef.current = true;
    setIsObserving(true);
    try {
      const comment = await performProactiveObservation(
        settings,
        memoryDataRef.current,
        affectionRef.current
      );
      if (comment) {
        setSpeech(comment);
        setMood("happy");

        // Append to chat history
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

    const initialTimer = setTimeout(() => {
      void runObservationNow();
    }, 4000);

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
    if (isClickThrough) return;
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
    <main
      className={`desktop-pet ${isClickThrough ? "desktop-pet--clickthrough" : ""}`}
      aria-label="Nyaa desktop companion"
    >
      {/* View 1: Main Desktop Pet */}
      {view === "pet" && (
        <>
          <div className="topbar">
            <div className="topbar__drag-handle" onPointerDown={startDragging} aria-hidden="true">
              <span className="topbar__sparkle">✦</span>
              <span className="topbar__name">NYAA</span>

              {/* Affection Level Badge */}
              <button
                type="button"
                className="affection-badge"
                onClick={(e) => {
                  e.stopPropagation();
                  setSpeech(
                    `💖 Cấp ${affection.level}: ${affection.title} (${affection.exp}/${affection.maxExp} EXP) • Đã nựng: ${affection.petCount} lần • Đã ở bên nhau: ${affection.minutesTogether} phút nyan~`
                  );
                }}
                onPointerDown={(e) => e.stopPropagation()}
                title={`Độ thân mật: Cấp ${affection.level} - ${affection.title} (${affection.exp}/${affection.maxExp} EXP)`}
              >
                <span>💖 Lv.{affection.level}</span>
              </button>

              {settings.proactiveEnabled && settings.apiKey.trim() && (
                <button
                  type="button"
                  className={`proactive-live-badge ${isObserving ? "proactive-live-badge--active" : ""}`}
                  onClick={() => void runObservationNow()}
                  onPointerDown={(e) => e.stopPropagation()}
                  title="Bấm để Nyaa quan sát màn hình ngay bây giờ"
                >
                  {isObserving ? "👀 Đang nhìn..." : `👀 ${settings.proactiveIntervalMinutes}p`}
                </button>
              )}
            </div>

            <div className="topbar__right" onPointerDown={(e) => e.stopPropagation()}>
              {/* Click-Through Toggle Button */}
              <button
                className={`topbar-settings-btn ${isClickThrough ? "topbar-ghost-btn--active" : ""}`}
                type="button"
                onClick={handleToggleClickThrough}
                title={
                  isClickThrough
                    ? "Đang bật Xuyên chuột (Alt+X để tắt)"
                    : "Bật chế độ Xuyên chuột (Bấm xuyên qua mèo - Phím tắt Alt+X)"
                }
              >
                👻
              </button>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={() => setView("memory")}
                title="Quản lý bộ nhớ (Memory)"
              >
                🧠
              </button>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={() => setView("settings")}
                title="Cài đặt Cloud Model"
              >
                ⚙️
              </button>
              <button
                className="topbar-settings-btn"
                type="button"
                onClick={async () => {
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
                className="topbar-settings-btn topbar-close-btn"
                type="button"
                onClick={async () => {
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
            style={{ position: "relative" }}
          >
            <div className="aura aura--one" />
            <div className="aura aura--two" />

            {/* Floating EXP Indicators */}
            {floatingExps.map((item) => (
              <span
                key={item.id}
                className="floating-exp-text"
                style={{ left: "50%", top: "25%" }}
              >
                {item.text}
              </span>
            ))}

            <CatAvatar
              mood={mood}
              isObserving={isObserving}
              skin={catSkin}
              onClick={() => {}}
              onPointerDown={(e) => {
                if (!isClickThrough) {
                  handlePetCat(e as unknown as React.MouseEvent);
                }
              }}
            />
            <span className="pet-stage__hint">
              {isClickThrough
                ? "đang bật xuyên chuột (Alt+X để tắt)"
                : "giữ và kéo để di chuyển • bấm để nựng Nyaa (+5 EXP)"}
            </span>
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
              <span aria-hidden="true">✉</span> Trò chuyện (+15 EXP)
            </button>
          </div>
        </>
      )}

      {/* View 2: Chat View */}
      {view === "chat" && (
        <ChatView
          settings={settings}
          memoryData={memoryData}
          affection={affection}
          autoCapture={autoCapture}
          onResetAutoCapture={() => setAutoCapture(false)}
          onBack={() => setView("pet")}
          onOpenSettings={() => setView("settings")}
          onOpenMemory={() => setView("memory")}
          onDragStart={startDragging}
          onAddMemory={handleAddMemoryFact}
          onNyaaSpeak={(text) => setSpeech(text)}
          onUserMessage={handleGainChatExp}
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
