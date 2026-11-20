import { useState, useEffect, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { ChatSettings, CloudProvider, PROVIDER_PRESETS } from "../types/chat";
import { CatSkin } from "./CatAvatar";

interface SettingsViewProps {
  settings: ChatSettings;
  skin: CatSkin;
  onSkinChange: (skin: CatSkin) => void;
  onSave: (newSettings: ChatSettings) => void;
  onBack: () => void;
  onDragStart: () => void;
}

export function SettingsView({
  settings,
  skin,
  onSkinChange,
  onSave,
  onBack,
  onDragStart,
}: SettingsViewProps) {
  const [current, setCurrent] = useState<ChatSettings>({ ...settings });
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Auto-detect models state
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [detectStatus, setDetectStatus] = useState<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  function autoDetectProvider(key: string, currentBaseUrl: string): { provider?: CloudProvider; baseUrl?: string } {
    const trimmed = key.trim();
    if (trimmed.startsWith("sk-or-v1-")) {
      return { provider: "openrouter", baseUrl: "https://openrouter.ai/api/v1" };
    }
    if (trimmed.startsWith("gsk_")) {
      return { provider: "groq", baseUrl: "https://api.groq.com/openai/v1" };
    }
    if (trimmed.startsWith("sk-proj-") && currentBaseUrl.includes("example.com")) {
      return { provider: "openai", baseUrl: "https://api.openai.com/v1" };
    }
    return {};
  }

  const handleFetchModels = useCallback(async (baseUrl: string, apiKey: string) => {
    if (!apiKey.trim() || !baseUrl.trim()) return;

    setIsFetchingModels(true);
    setDetectStatus("Đang quét danh sách model từ server...");

    try {
      const cleanUrl = baseUrl.replace(/\/+$/, "");
      const res = await fetch(`${cleanUrl}/models`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
        },
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText.slice(0, 100)}`);
      }

      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        interface ModelItem {
          id: string;
        }
        const modelIds: string[] = json.data
          .map((item: ModelItem) => item.id)
          .filter(Boolean)
          .sort();

        setAvailableModels(modelIds);
        setDetectStatus(`✓ Đã tự động tìm thấy ${modelIds.length} model khả dụng!`);

        // Auto-select best model if current is invalid, empty, or default-model
        setCurrent((prev) => {
          let best = prev.model;
          if (!best || best === "default-model" || !modelIds.includes(best)) {
            // Priority picks
            const preferred = [
              "gpt-4o-mini",
              "gpt-4o",
              "deepseek-chat",
              "deepseek/deepseek-chat",
              "llama-3.3-70b-versatile",
              "claude-3-5-sonnet",
              "google/gemini-2.0-flash-exp:free",
            ];
            const found = preferred.find((p) => modelIds.includes(p));
            best = found || modelIds[0];
          }
          return { ...prev, model: best };
        });
      } else {
        setDetectStatus("⚠️ Không tìm thấy danh sách model từ server này.");
      }
    } catch (err: unknown) {
      setDetectStatus(`❌ Không thể quét model: ${(err as Error).message}`);
    } finally {
      setIsFetchingModels(false);
    }
  }, []);

  function handleApiKeyChange(newKey: string) {
    const detected = autoDetectProvider(newKey, current.baseUrl);
    const updated = {
      ...current,
      apiKey: newKey,
      ...(detected.provider ? { provider: detected.provider } : {}),
      ...(detected.baseUrl ? { baseUrl: detected.baseUrl } : {}),
    };

    setCurrent(updated);

    // Debounce auto-fetch models
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = window.setTimeout(() => {
      void handleFetchModels(updated.baseUrl, newKey);
    }, 700);
  }

  // Initial fetch if key exists
  useEffect(() => {
    if (current.apiKey.trim()) {
      void handleFetchModels(current.baseUrl, current.apiKey);
    }
  }, [handleFetchModels, current.baseUrl, current.apiKey]);

  function handleProviderChange(provider: CloudProvider) {
    const preset = PROVIDER_PRESETS[provider];
    const updated = {
      ...current,
      provider,
      baseUrl: preset.baseUrl,
      model: preset.defaultModel,
    };
    setCurrent(updated);
    if (current.apiKey.trim()) {
      void handleFetchModels(preset.baseUrl, current.apiKey);
    }
  }

  function handleBack() {
    onSave(current);
    onBack();
  }

  function handleSave() {
    onSave(current);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  }

  const activePreset = PROVIDER_PRESETS[current.provider];

  return (
    <div className="view-panel settings-view">
      <header className="view-header">
        <button
          className="icon-btn"
          type="button"
          onClick={handleBack}
          onPointerDown={(e) => e.stopPropagation()}
          title="Lưu & Quay lại"
        >
          ←
        </button>
        <span
          className="view-title"
          onPointerDown={onDragStart}
          style={{ cursor: "move", flex: 1, padding: "0 6px" }}
        >
          ⚙️ Cài đặt Cloud Model
        </span>
        <button
          className="save-btn"
          type="button"
          onClick={handleSave}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {savedNotice ? "✓ Đã lưu" : "Lưu"}
        </button>
      </header>

      <div className="settings-body">
        {/* Provider selector */}
        <label className="field-group">
          <span className="field-label">Nhà cung cấp (Provider):</span>
          <select
            className="field-input field-select"
            value={current.provider}
            onChange={(e) => handleProviderChange(e.target.value as CloudProvider)}
          >
            <option value="openrouter">OpenRouter (Đa dạng model)</option>
            <option value="openai">OpenAI (Chính thức)</option>
            <option value="groq">Groq (Llama 3.3 siêu tốc)</option>
            <option value="custom">Custom (Cổng API / Relay / Gateway)</option>
          </select>
        </label>

        {/* API Base URL */}
        <label className="field-group">
          <span className="field-label">API Base URL:</span>
          <input
            className="field-input"
            type="text"
            value={current.baseUrl}
            onChange={(e) => setCurrent({ ...current, baseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1"
          />
        </label>

        {/* API Key */}
        <label className="field-group">
          <div className="field-label-row">
            <span className="field-label">API Key:</span>
            <button
              className="link-btn"
              type="button"
              onClick={() => setShowKey(!showKey)}
            >
              {showKey ? "Ẩn" : "Hiện"}
            </button>
          </div>
          <input
            className="field-input"
            type={showKey ? "text" : "password"}
            value={current.apiKey}
            onChange={(e) => handleApiKeyChange(e.target.value)}
            placeholder="Dán API Key vào đây (tự động nhận diện & quét model)..."
          />
        </label>

        {/* Model Selection with Auto-detect */}
        <label className="field-group">
          <div className="field-label-row">
            <span className="field-label">Mô hình (Model):</span>
            <button
              className="link-btn"
              type="button"
              onClick={() => void handleFetchModels(current.baseUrl, current.apiKey)}
              disabled={isFetchingModels || !current.apiKey.trim()}
            >
              {isFetchingModels ? "Đang quét..." : "🔄 Quét lại"}
            </button>
          </div>

          {/* If models were fetched, show a clean dropdown */}
          {availableModels.length > 0 ? (
            <select
              className="field-input field-select"
              value={current.model}
              onChange={(e) => setCurrent({ ...current, model: e.target.value })}
            >
              {availableModels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          ) : (
            <input
              className="field-input"
              type="text"
              value={current.model}
              onChange={(e) => setCurrent({ ...current, model: e.target.value })}
              placeholder="gpt-4o-mini, gpt-4o, deepseek-chat..."
            />
          )}

          {/* Quick preset tags */}
          {availableModels.length === 0 && activePreset.models.length > 0 && (
            <div className="model-tags">
              {activePreset.models.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`model-tag ${current.model === m ? "model-tag--active" : ""}`}
                  onClick={() => setCurrent({ ...current, model: m })}
                >
                  {m.split("/").pop()}
                </button>
              ))}
            </div>
          )}

          {/* Detection Status message */}
          {detectStatus && (
            <div className={`detect-notice ${detectStatus.startsWith("✓") ? "detect-notice--success" : ""}`}>
              {detectStatus}
            </div>
          )}
        </label>

        {/* Personality Prompt */}
        <label className="field-group">
          <span className="field-label">Tính cách Nyaa (System Prompt):</span>
          <textarea
            className="field-input field-textarea"
            rows={2}
            value={current.systemPrompt}
            onChange={(e) => setCurrent({ ...current, systemPrompt: e.target.value })}
          />
        </label>

        {/* Proactive Observation (Capri / AIRI style) */}
        <div className="proactive-settings-box">
          <div className="proactive-header">
            <span className="proactive-title">👀 Tự động quan sát màn hình (AI Vision)</span>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={current.proactiveEnabled}
                onChange={(e) => setCurrent({ ...current, proactiveEnabled: e.target.checked })}
              />
              <span className="slider round" />
            </label>
          </div>
          <p className="proactive-desc">
            Nyaa sẽ định kỳ liếc nhìn màn hình, phát hiện việc bạn đang làm (code, xem phim, nghe nhạc, đọc báo...) và chủ động bắt chuyện với bạn!
          </p>
          {current.proactiveEnabled && (
            <label className="field-group" style={{ marginTop: 8 }}>
              <span className="field-label">Chu kỳ tự động bắt chuyện:</span>
              <select
                className="field-input field-select"
                value={current.proactiveIntervalMinutes}
                onChange={(e) => setCurrent({ ...current, proactiveIntervalMinutes: Number(e.target.value) })}
              >
                <option value={1}>Mỗi 1 phút (Nhiệt tình)</option>
                <option value={2}>Mỗi 2 phút (Khuyên dùng)</option>
                <option value={5}>Mỗi 5 phút (Vừa phải)</option>
                <option value={10}>Mỗi 10 phút (Thư thả)</option>
              </select>
            </label>
          )}
        </div>

        {/* Cat Avatar Skin Customization */}
        <div className="proactive-settings-box" style={{ marginTop: 12 }}>
          <div className="proactive-header">
            <span className="proactive-title">🎨 Ngoại hình & Bộ lông Nyaa</span>
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
            <button
              type="button"
              className={`tab-btn ${skin === "lavender" ? "tab-btn--active" : ""}`}
              style={{ flex: 1, padding: "8px 4px", fontSize: "11px", textAlign: "center" }}
              onClick={() => onSkinChange("lavender")}
            >
              💜 Tím Pastel
            </button>
            <button
              type="button"
              className={`tab-btn ${skin === "calico" ? "tab-btn--active" : ""}`}
              style={{ flex: 1, padding: "8px 4px", fontSize: "11px", textAlign: "center" }}
              onClick={() => onSkinChange("calico")}
            >
              🧡 Tam Thể
            </button>
            <button
              type="button"
              className={`tab-btn ${skin === "snow" ? "tab-btn--active" : ""}`}
              style={{ flex: 1, padding: "8px 4px", fontSize: "11px", textAlign: "center" }}
              onClick={() => onSkinChange("snow")}
            >
              🤍 Trắng Tuyết
            </button>
          </div>
        </div>

        {/* Milestone 6: System Tray & Global Hotkeys */}
        <div className="proactive-settings-box" style={{ marginTop: 12 }}>
          <div className="proactive-header">
            <span className="proactive-title">⌨️ Phím tắt & Khay hệ thống (System Tray)</span>
          </div>
          <div style={{ fontSize: "12px", color: "#ddd", lineHeight: "1.6", marginTop: 4 }}>
            <p style={{ margin: "4px 0" }}>
              ⚡ <strong>Phím tắt toàn cục:</strong> <code style={{ background: "#412a6d", padding: "2px 6px", borderRadius: 4, color: "#f8eaff" }}>Alt + N</code> để Hiện / Ẩn Nyaa tức thì từ bất kỳ ứng dụng nào.
            </p>
            <p style={{ margin: "4px 0" }}>
              🐾 <strong>Khay hệ thống (Tray):</strong> Click chuột trái vào icon mèo dưới góc phải để Hiện / Ẩn; click chuột phải để chọn tính năng nhanh hoặc Thoát.
            </p>
            <p style={{ margin: "4px 0" }}>
              🔒 <strong>Chạy nền nhẹ nhàng:</strong> Khi bấm nút [—] hoặc đóng cửa sổ, Nyaa sẽ tự động ẩn về khay hệ thống để không làm phiền nhưng vẫn sẵn sàng tương tác khi bạn cần.
            </p>
          </div>
        </div>

        {/* Exit App button */}
        <div style={{ marginTop: 16, marginBottom: 8, display: "flex", justifyContent: "center" }}>
          <button
            type="button"
            className="action-btn"
            style={{
              background: "#6e1d2c",
              color: "#ffebee",
              border: "1px solid #a33246",
              borderRadius: "8px",
              padding: "8px 16px",
              width: "100%",
              fontWeight: 600,
              cursor: "pointer",
              fontSize: "13px"
            }}
            onClick={async () => {
              try {
                await invoke("exit_app");
              } catch {
                // ignore
              }
            }}
            title="Thoát hoàn toàn ứng dụng Nyaa"
          >
            ❌ Thoát hoàn toàn Nyaa (Exit App)
          </button>
        </div>
      </div>
    </div>
  );
}
