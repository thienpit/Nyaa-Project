import { useState } from "react";

interface VisionPreviewModalProps {
  imageSrc: string;
  onClose: () => void;
  onSend: (prompt: string) => void;
}

const PRESET_PROMPTS = [
  "🔍 Xem màn hình này có gì và mô tả giúp mình nhé!",
  "🐛 Xem lỗi code / thông báo trên màn hình này và chỉ cách sửa",
  "🌐 Dịch nội dung tiếng Anh trên màn hình sang tiếng Việt",
  "📝 Tóm tắt nhanh các nội dung quan trọng trên màn hình",
];

export function VisionPreviewModal({ imageSrc, onClose, onSend }: VisionPreviewModalProps) {
  const [prompt, setPrompt] = useState("Xem và giải thích nội dung trên màn hình này giúp mình nhé nyan~");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    onSend(prompt.trim());
  }

  return (
    <div className="vision-modal-overlay" onClick={onClose}>
      <div className="vision-modal" onClick={(e) => e.stopPropagation()}>
        <header className="vision-modal__header">
          <div className="vision-modal__title">
            <span>📷</span>
            <span>Mắt Mèo Nyaa (Screen Vision)</span>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} title="Đóng">
            ✕
          </button>
        </header>

        <div className="vision-modal__body">
          <div className="vision-privacy-alert">
            <span className="alert-icon">🔒</span>
            <div className="alert-text">
              <strong>Bảo vệ quyền riêng tư:</strong> Vui lòng xem trước ảnh chụp. Đảm bảo không lộ thông tin nhạy cảm (mật khẩu, tin nhắn riêng, tài khoản ngân hàng) trước khi gửi cho AI.
            </div>
          </div>

          <div className="vision-thumbnail-wrapper">
            <img src={imageSrc} alt="Ảnh chụp màn hình vừa chụp" className="vision-thumbnail" />
            <div className="vision-thumbnail__badge">
              <span>Độ phân giải tối ưu (Max 1280px)</span>
            </div>
          </div>

          <div className="vision-presets">
            <span className="vision-presets__label">Gợi ý câu hỏi:</span>
            <div className="vision-presets__chips">
              {PRESET_PROMPTS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="preset-chip"
                  onClick={() => setPrompt(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <form className="vision-prompt-form" onSubmit={handleSubmit}>
            <label className="vision-prompt-label" htmlFor="vision-prompt-input">
              Yêu cầu Nyaa làm gì với ảnh này:
            </label>
            <input
              id="vision-prompt-input"
              className="chat-input vision-prompt-input"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Nhập câu hỏi hoặc yêu cầu..."
              autoFocus
            />

            <div className="vision-modal__actions">
              <button className="btn-secondary" type="button" onClick={onClose}>
                ✕ Hủy bỏ
              </button>
              <button className="btn-primary" type="submit" disabled={!prompt.trim()}>
                🚀 Gửi Nyaa phân tích
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
