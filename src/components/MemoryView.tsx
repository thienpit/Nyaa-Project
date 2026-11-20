import React, { useState } from "react";
import { MemoryData, MemoryItem, MemoryCategory } from "../types/memory";

interface MemoryViewProps {
  memoryData: MemoryData;
  onUpdate: (data: MemoryData) => void;
  onBack: () => void;
  onDragStart: () => void;
}

export function MemoryView({ memoryData, onUpdate, onBack, onDragStart }: MemoryViewProps) {
  const [data, setData] = useState<MemoryData>({ ...memoryData });
  const [activeTab, setActiveTab] = useState<"profile" | "memories">("memories");
  const [newFact, setNewFact] = useState("");
  const [newCategory, setNewCategory] = useState<MemoryCategory>("general");
  const [notice, setNotice] = useState<string | null>(null);

  function showNotice(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(null), 2000);
  }

  function handleProfileChange(field: keyof typeof data.profile, value: string) {
    const updated = {
      ...data,
      profile: {
        ...data.profile,
        [field]: value,
      },
    };
    setData(updated);
    onUpdate(updated);
  }

  function handleAddMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!newFact.trim()) return;

    const newItem: MemoryItem = {
      id: "mem_" + Date.now(),
      fact: newFact.trim(),
      category: newCategory,
      createdAt: Date.now(),
    };

    const updated = {
      ...data,
      memories: [newItem, ...data.memories],
    };

    setData(updated);
    onUpdate(updated);
    setNewFact("");
    showNotice("✓ Đã thêm ghi nhớ mới!");
  }

  function handleDeleteMemory(id: string) {
    const updated = {
      ...data,
      memories: data.memories.filter((m) => m.id !== id),
    };
    setData(updated);
    onUpdate(updated);
    showNotice("✓ Đã xóa ghi nhớ!");
  }

  function handleClearAll() {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ các ghi nhớ của Nyaa không?")) {
      const updated = {
        ...data,
        memories: [],
      };
      setData(updated);
      onUpdate(updated);
      showNotice("✓ Đã làm trống toàn bộ bộ nhớ!");
    }
  }

  const categoryLabels: Record<MemoryCategory, string> = {
    preference: "Sở thích",
    work: "Công việc",
    personal: "Cá nhân",
    general: "Chung",
  };

  return (
    <div className="view-panel memory-view">
      <header className="view-header">
        <button
          className="icon-btn"
          type="button"
          onClick={onBack}
          onPointerDown={(e) => e.stopPropagation()}
          title="Quay lại"
        >
          ←
        </button>
        <span
          className="view-title"
          onPointerDown={onDragStart}
          style={{ cursor: "move", flex: 1, padding: "0 6px" }}
        >
          🧠 Bộ nhớ dài hạn
        </span>
        <div className="view-tabs-header" onPointerDown={(e) => e.stopPropagation()}>
          <button
            className={`tab-btn ${activeTab === "memories" ? "tab-btn--active" : ""}`}
            type="button"
            onClick={() => setActiveTab("memories")}
          >
            Ghi nhớ ({data.memories.length})
          </button>
          <button
            className={`tab-btn ${activeTab === "profile" ? "tab-btn--active" : ""}`}
            type="button"
            onClick={() => setActiveTab("profile")}
          >
            Hồ sơ
          </button>
        </div>
      </header>

      {notice && <div className="notice-banner">{notice}</div>}

      <div className="memory-body">
        {/* Tab 1: Danh sách ghi nhớ */}
        {activeTab === "memories" && (
          <>
            <form className="add-memory-form" onSubmit={handleAddMemory}>
              <div className="add-memory-row">
                <input
                  className="field-input add-memory-input"
                  type="text"
                  placeholder="Dạy Nyaa ghi nhớ điều gì đó về bạn..."
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                />
                <select
                  className="field-input field-select category-select"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                >
                  <option value="preference">Sở thích</option>
                  <option value="work">Công việc</option>
                  <option value="personal">Cá nhân</option>
                  <option value="general">Khác</option>
                </select>
                <button className="add-btn" type="submit" disabled={!newFact.trim()}>
                  + Thêm
                </button>
              </div>
            </form>

            <div className="memories-list">
              {data.memories.length === 0 ? (
                <div className="empty-memories">
                  <span>🐾</span>
                  <p>Nyaa chưa có ghi nhớ nào. Bạn có thể tự thêm ở trên hoặc Nyaa sẽ hỏi lưu khi trò chuyện nhé!</p>
                </div>
              ) : (
                data.memories.map((m) => (
                  <div key={m.id} className="memory-card">
                    <div className="memory-card__header">
                      <span className={`category-tag category-tag--${m.category}`}>
                        {categoryLabels[m.category]}
                      </span>
                      <button
                        className="delete-mem-btn"
                        type="button"
                        onClick={() => handleDeleteMemory(m.id)}
                        title="Xóa ghi nhớ này"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="memory-card__fact">{m.fact}</div>
                  </div>
                ))
              )}
            </div>

            {data.memories.length > 0 && (
              <div className="memory-actions-footer">
                <button className="clear-all-btn" type="button" onClick={handleClearAll}>
                  🗑️ Xóa toàn bộ ghi nhớ
                </button>
              </div>
            )}
          </>
        )}

        {/* Tab 2: Hồ sơ người dùng */}
        {activeTab === "profile" && (
          <div className="profile-form">
            <label className="field-group">
              <span className="field-label">Tên của bạn:</span>
              <input
                className="field-input"
                type="text"
                value={data.profile.name}
                onChange={(e) => handleProfileChange("name", e.target.value)}
                placeholder="Ví dụ: Thiện, Duy, Alice..."
              />
            </label>

            <label className="field-group">
              <span className="field-label">Cách Nyaa xưng hô với bạn:</span>
              <input
                className="field-input"
                type="text"
                value={data.profile.callSign}
                onChange={(e) => handleProfileChange("callSign", e.target.value)}
                placeholder="Ví dụ: bạn, anh, chị, chủ nhân..."
              />
            </label>

            <label className="field-group">
              <span className="field-label">Thông tin / Nghề nghiệp của bạn:</span>
              <input
                className="field-input"
                type="text"
                value={data.profile.bio}
                onChange={(e) => handleProfileChange("bio", e.target.value)}
                placeholder="Ví dụ: Lập trình viên Rust & Web..."
              />
            </label>

            <label className="field-group">
              <span className="field-label">Gu trả lời / Phong cách bạn thích:</span>
              <textarea
                className="field-input field-textarea"
                rows={3}
                value={data.profile.preferences}
                onChange={(e) => handleProfileChange("preferences", e.target.value)}
                placeholder="Ví dụ: Thích trả lời ngắn gọn, hài hước, kèm giải thích code..."
              />
            </label>

            <div className="settings-tip">
              <span>💡 </span>
              <span>
                Nyaa sẽ tự động dùng tên và cách xưng hô này trong mọi câu trả lời để tạo cảm giác thân thiết nhất!
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
