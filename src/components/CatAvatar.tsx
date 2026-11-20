import { useState, useEffect, useRef } from "react";

export type CatSkin = "lavender" | "calico" | "snow";

interface CatAvatarProps {
  mood: "calm" | "happy";
  isObserving?: boolean;
  skin?: CatSkin;
  onClick?: () => void;
  onPointerDown?: (e: React.PointerEvent) => void;
}

export function CatAvatar({
  mood,
  isObserving = false,
  skin = "lavender",
  onClick,
  onPointerDown,
}: CatAvatarProps) {
  // Mouse tracking for eyes
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Eye mouse tracking
  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const catCenterX = rect.left + rect.width / 2;
      const catCenterY = rect.top + rect.height * 0.45;

      const deltaX = e.clientX - catCenterX;
      const deltaY = e.clientY - catCenterY;
      const angle = Math.atan2(deltaY, deltaX);
      const distance = Math.min(Math.hypot(deltaX, deltaY) / 30, 4.5);

      setEyeOffset({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
      });
    }

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Periodic blinking
  useEffect(() => {
    let blinkTimer: any;
    function scheduleBlink() {
      const delay = Math.random() * 3500 + 2500;
      blinkTimer = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 180);
      }, delay);
    }
    scheduleBlink();
    return () => clearTimeout(blinkTimer);
  }, []);

  function handleCatClick(e: React.MouseEvent) {
    if (onClick) onClick();

    // Spawn floating heart
    const newHeart = {
      id: Date.now() + Math.random(),
      x: e.clientX,
      y: e.clientY,
    };
    setHearts((prev) => [...prev.slice(-4), newHeart]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== newHeart.id));
    }, 1200);
  }

  // Color Palettes
  const themes = {
    lavender: {
      bodyMain: "url(#grad-lavender)",
      bodyStroke: "#9c81d8",
      belly: "#ffffff",
      innerEar: "url(#grad-ear-pink)",
      eyeGrad: "url(#grad-eye-purple)",
      blush: "#ff7b9f",
      collar: "#ff4d79",
      bell: "#ffd23f",
      whiskers: "#8f76c9",
      furStops: [
        { offset: "0%", color: "#f3ebff" },
        { offset: "60%", color: "#d6c1f8" },
        { offset: "100%", color: "#b99ef0" },
      ],
      eyeStops: [
        { offset: "0%", color: "#542788" },
        { offset: "55%", color: "#7b43b8" },
        { offset: "100%", color: "#bb88f8" },
      ],
    },
    calico: {
      bodyMain: "url(#grad-calico)",
      bodyStroke: "#b58763",
      belly: "#ffffff",
      innerEar: "url(#grad-ear-pink)",
      eyeGrad: "url(#grad-eye-amber)",
      blush: "#ff8274",
      collar: "#e63946",
      bell: "#ffd23f",
      whiskers: "#a0785a",
      furStops: [
        { offset: "0%", color: "#fffaf5" },
        { offset: "60%", color: "#fce9d8" },
        { offset: "100%", color: "#eed0b5" },
      ],
      eyeStops: [
        { offset: "0%", color: "#5c330a" },
        { offset: "60%", color: "#b86b11" },
        { offset: "100%", color: "#fca311" },
      ],
    },
    snow: {
      bodyMain: "url(#grad-snow)",
      bodyStroke: "#a2c1de",
      belly: "#ffffff",
      innerEar: "url(#grad-ear-pink)",
      eyeGrad: "url(#grad-eye-blue)",
      blush: "#ff809b",
      collar: "#3a86ff",
      bell: "#ffd23f",
      whiskers: "#8ba7c2",
      furStops: [
        { offset: "0%", color: "#ffffff" },
        { offset: "65%", color: "#f0f6ff" },
        { offset: "100%", color: "#d9e8f8" },
      ],
      eyeStops: [
        { offset: "0%", color: "#0c3b6d" },
        { offset: "60%", color: "#1976d2" },
        { offset: "100%", color: "#64b5f6" },
      ],
    },
  };

  const theme = themes[skin] || themes.lavender;
  const isHappy = mood === "happy";

  return (
    <div
      ref={containerRef}
      className={`cat-avatar-wrap ${isHappy ? "cat-avatar-wrap--happy" : ""} ${
        isObserving ? "cat-avatar-wrap--observing" : ""
      }`}
      onPointerDown={onPointerDown}
      onClick={handleCatClick}
    >
      {/* Floating hearts on click */}
      {hearts.map((h) => (
        <span key={h.id} className="floating-love-heart" style={{ left: "50%", top: "35%" }}>
          💖
        </span>
      ))}

      {/* Observing badge indicator */}
      {isObserving && (
        <div className="avatar-observing-bubble" title="Nyaa đang chăm chú quan sát màn hình của bạn">
          <span className="observing-sparkle">✦</span>
          <span>Đang nhìn...</span>
        </div>
      )}

      <svg
        className="cat-svg-pro"
        viewBox="0 0 240 250"
        role="img"
        aria-label="Bé mèo anime Nyaa siêu đáng yêu"
      >
        <defs>
          {/* Fur Gradient */}
          <linearGradient id={`grad-${skin}`} x1="0.2" y1="0" x2="0.8" y2="1">
            {theme.furStops.map((s, idx) => (
              <stop key={idx} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>

          {/* Ear Pink Gradient */}
          <linearGradient id="grad-ear-pink" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffb8cc" />
            <stop offset="100%" stopColor="#ff7b9f" />
          </linearGradient>

          {/* Eye Gradient */}
          <linearGradient id={`grad-eye-${skin}`} x1="0" y1="0" x2="0" y2="1">
            {theme.eyeStops.map((s, idx) => (
              <stop key={idx} offset={s.offset} stopColor={s.color} />
            ))}
          </linearGradient>

          {/* Gold Bell Gradient */}
          <linearGradient id="grad-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff176" />
            <stop offset="40%" stopColor="#ffd54f" />
            <stop offset="100%" stopColor="#ffb300" />
          </linearGradient>

          {/* Soft Drop Shadow */}
          <filter id="cat-soft-shadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#1a0b2e" floodOpacity="0.32" />
          </filter>

          {/* Gentle Blush Blur */}
          <filter id="blush-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>

        {/* 1. Ground Shadow */}
        <ellipse cx="120" cy="236" rx="68" ry="9" fill="#1b0c30" opacity="0.28" />

        <g filter="url(#cat-soft-shadow)">
          {/* 2. Soft Fluffy Tail (Wagging behind) */}
          <g className="cat-tail">
            <path
              d="M172 188 C 218 180, 230 115, 198 94 C 182 84, 172 105, 185 116 C 205 133, 192 170, 164 176 Z"
              fill={theme.bodyMain}
              stroke={theme.bodyStroke}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* White tip of tail */}
            <path
              d="M198 94 C 182 84, 172 105, 185 116 C 195 106, 204 98, 198 94 Z"
              fill="#ffffff"
              opacity="0.85"
            />
          </g>

          {/* 3. Cat Body (Round chubby pear shape) */}
          <path
            d="M68 152 C 68 118, 92 110, 120 110 C 148 110, 172 118, 172 152 C 172 195, 160 224, 120 224 C 80 224, 68 195, 68 152 Z"
            fill={theme.bodyMain}
            stroke={theme.bodyStroke}
            strokeWidth="3"
          />

          {/* Calico Patches on Body (if calico theme) */}
          {skin === "calico" && (
            <>
              <path
                d="M142 120 C 158 125, 168 140, 165 158 C 152 155, 145 138, 142 120 Z"
                fill="#e76f51"
                opacity="0.85"
              />
              <path
                d="M72 145 C 80 142, 88 155, 82 170 C 74 165, 71 155, 72 145 Z"
                fill="#4a4e69"
                opacity="0.85"
              />
            </>
          )}

          {/* Creamy White Belly Patch */}
          <ellipse cx="120" cy="174" rx="36" ry="42" fill={theme.belly} opacity="0.95" />

          {/* 4. Left and Right Paws (Bàn chân măng cụt mũm mĩm) */}
          {/* Left Foot Base */}
          <ellipse cx="80" cy="220" rx="16" ry="10" fill={theme.bodyMain} stroke={theme.bodyStroke} strokeWidth="2.5" />
          {/* Right Foot Base */}
          <ellipse cx="160" cy="220" rx="16" ry="10" fill={theme.bodyMain} stroke={theme.bodyStroke} strokeWidth="2.5" />

          {/* Front Cute Paws */}
          <g className="cat-front-paws">
            <ellipse cx="104" cy="188" rx="12" ry="14" fill="#ffffff" stroke={theme.bodyStroke} strokeWidth="2.5" />
            <ellipse cx="136" cy="188" rx="12" ry="14" fill="#ffffff" stroke={theme.bodyStroke} strokeWidth="2.5" />
            {/* Little paw beans / pad marks */}
            <circle cx="104" cy="184" r="3.5" fill="#ffaec2" opacity="0.8" />
            <circle cx="99" cy="191" r="2" fill="#ffaec2" opacity="0.8" />
            <circle cx="104" cy="193" r="2" fill="#ffaec2" opacity="0.8" />
            <circle cx="109" cy="191" r="2" fill="#ffaec2" opacity="0.8" />

            <circle cx="136" cy="184" r="3.5" fill="#ffaec2" opacity="0.8" />
            <circle cx="131" cy="191" r="2" fill="#ffaec2" opacity="0.8" />
            <circle cx="136" cy="193" r="2" fill="#ffaec2" opacity="0.8" />
            <circle cx="141" cy="191" r="2" fill="#ffaec2" opacity="0.8" />
          </g>

          {/* 5. Cat Ears (Twitching ears) */}
          {/* Left Ear */}
          <g className="cat-ear cat-ear--left">
            <path
              d="M56 86 C 45 42, 54 18, 76 22 C 96 26, 102 54, 98 76 Z"
              fill={theme.bodyMain}
              stroke={theme.bodyStroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Inner Ear Pink */}
            <path
              d="M62 76 C 54 48, 60 32, 74 34 C 86 36, 92 56, 88 72 Z"
              fill={theme.innerEar}
            />
            {/* Fluffy ear tuft */}
            <path
              d="M72 70 C 66 60, 68 52, 74 54 C 80 56, 82 64, 78 72 Z"
              fill="#ffffff"
              opacity="0.8"
            />
          </g>

          {/* Right Ear */}
          <g className="cat-ear cat-ear--right">
            <path
              d="M184 86 C 195 42, 186 18, 164 22 C 144 26, 138 54, 142 76 Z"
              fill={theme.bodyMain}
              stroke={theme.bodyStroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Inner Ear Pink */}
            <path
              d="M178 76 C 186 48, 180 32, 166 34 C 154 36, 148 56, 152 72 Z"
              fill={theme.innerEar}
            />
            {/* Fluffy ear tuft */}
            <path
              d="M168 70 C 174 60, 172 52, 166 54 C 160 56, 158 64, 162 72 Z"
              fill="#ffffff"
              opacity="0.8"
            />
          </g>

          {/* 6. Cat Big Cute Head (Chibi round) */}
          <path
            d="M44 94 C 40 50, 80 34, 120 34 C 160 34, 200 50, 196 94 C 194 134, 162 144, 120 144 C 78 144, 46 134, 44 94 Z"
            fill={theme.bodyMain}
            stroke={theme.bodyStroke}
            strokeWidth="3.2"
          />

          {/* Calico patch on head (if calico theme) */}
          {skin === "calico" && (
            <path
              d="M50 80 C 48 56, 68 44, 92 42 C 90 62, 78 86, 50 80 Z"
              fill="#e76f51"
              opacity="0.9"
            />
          )}

          {/* Top head fluff hair */}
          <path
            d="M112 34 C 114 26, 124 24, 128 32 C 132 26, 138 27, 134 35 Z"
            fill={theme.bodyMain}
            stroke={theme.bodyStroke}
            strokeWidth="2"
          />

          {/* 7. Cute Cheeks Blush */}
          <ellipse cx="74" cy="108" rx="14" ry="8" fill={theme.blush} opacity="0.55" filter="url(#blush-blur)" />
          <ellipse cx="166" cy="108" rx="14" ry="8" fill={theme.blush} opacity="0.55" filter="url(#blush-blur)" />
          {/* Anime blush lines */}
          <g stroke="#ff5277" strokeWidth="1.5" strokeLinecap="round" opacity="0.75">
            <line x1="68" y1="108" x2="72" y2="104" />
            <line x1="73" y1="109" x2="77" y2="105" />
            <line x1="78" y1="108" x2="82" y2="104" />

            <line x1="158" y1="108" x2="162" y2="104" />
            <line x1="163" y1="109" x2="167" y2="105" />
            <line x1="168" y1="108" x2="172" y2="104" />
          </g>

          {/* 8. Whiskers (Delicate anime lines) */}
          <g stroke={theme.whiskers} strokeWidth="2.2" strokeLinecap="round" opacity="0.85">
            <path d="M56 102 C 40 100, 24 104, 12 108" />
            <path d="M54 112 C 38 114, 26 122, 14 128" />

            <path d="M184 102 C 200 100, 216 104, 228 108" />
            <path d="M186 112 C 202 114, 214 122, 226 128" />
          </g>

          {/* 9. Anime Big Sparkling Eyes */}
          {isHappy ? (
            /* Happy Closed Eyes: ^  ^ */
            <g className="cat-happy-eyes">
              <path
                d="M72 96 C 80 84, 94 84, 102 96"
                fill="none"
                stroke="#321e54"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M138 96 C 146 84, 160 84, 168 96"
                fill="none"
                stroke="#321e54"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          ) : isBlinking ? (
            /* Blinking Line: — — */
            <g className="cat-blinking-eyes">
              <line x1="72" y1="94" x2="102" y2="94" stroke="#321e54" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="138" y1="94" x2="168" y2="94" stroke="#321e54" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          ) : (
            /* Big Anime Crystal Eyes with Mouse Tracking */
            <g className="cat-open-eyes">
              {/* Left Eye */}
              <g transform="translate(86, 92)">
                {/* Eye Base */}
                <ellipse cx="0" cy="0" rx="16" ry="20" fill={`url(#grad-eye-${skin})`} />
                {/* Dark Pupil inside */}
                <ellipse
                  cx={eyeOffset.x}
                  cy={eyeOffset.y}
                  rx="9"
                  ry="12"
                  fill="#180a2b"
                />
                {/* Galaxy Bottom Glow inside eye */}
                <ellipse cx={eyeOffset.x} cy={eyeOffset.y + 6} rx="8" ry="4" fill="#ffb4e6" opacity="0.6" />
                {/* Big Top Catchlight (Ánh sáng long lanh) */}
                <ellipse cx={eyeOffset.x - 4} cy={eyeOffset.y - 6} rx="5.5" ry="7" fill="#ffffff" />
                {/* Small Bottom-Right Star Catchlight */}
                <circle cx={eyeOffset.x + 4} cy={eyeOffset.y + 4} r="2.2" fill="#ffffff" />
                <circle cx={eyeOffset.x - 3} cy={eyeOffset.y + 5} r="1.4" fill="#ffffff" opacity="0.9" />
                {/* Eyelash Top Arch */}
                <path d="M-17 -14 C -8 -23, 8 -23, 17 -14" fill="none" stroke="#25123e" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M14 -16 L 19 -20" stroke="#25123e" strokeWidth="2.4" strokeLinecap="round" />
              </g>

              {/* Right Eye */}
              <g transform="translate(154, 92)">
                {/* Eye Base */}
                <ellipse cx="0" cy="0" rx="16" ry="20" fill={`url(#grad-eye-${skin})`} />
                {/* Dark Pupil inside */}
                <ellipse
                  cx={eyeOffset.x}
                  cy={eyeOffset.y}
                  rx="9"
                  ry="12"
                  fill="#180a2b"
                />
                {/* Galaxy Bottom Glow inside eye */}
                <ellipse cx={eyeOffset.x} cy={eyeOffset.y + 6} rx="8" ry="4" fill="#ffb4e6" opacity="0.6" />
                {/* Big Top Catchlight */}
                <ellipse cx={eyeOffset.x - 4} cy={eyeOffset.y - 6} rx="5.5" ry="7" fill="#ffffff" />
                {/* Small Bottom-Right Catchlight */}
                <circle cx={eyeOffset.x + 4} cy={eyeOffset.y + 4} r="2.2" fill="#ffffff" />
                <circle cx={eyeOffset.x - 3} cy={eyeOffset.y + 5} r="1.4" fill="#ffffff" opacity="0.9" />
                {/* Eyelash Top Arch */}
                <path d="M-17 -14 C -8 -23, 8 -23, 17 -14" fill="none" stroke="#25123e" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M14 -16 L 19 -20" stroke="#25123e" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            </g>
          )}

          {/* 10. Cute Little Pink Nose & Cat Mouth :3 */}
          <g transform="translate(120, 114)">
            {/* Cute mini nose */}
            <path
              d="M-3.5 -3 L 3.5 -3 L 0 1 Z"
              fill="#ff6b8b"
            />
            {/* Cat mouth :3 */}
            {isHappy ? (
              /* Open happy smiling mouth */
              <path
                d="M-7 3 Q -3.5 11 0 3 Q 3.5 11 7 3 Z"
                fill="#ff4d79"
                stroke="#432168"
                strokeWidth="2"
              />
            ) : (
              /* Classic :3 mouth */
              <path
                d="M-7 3 Q -3.5 8 0 3 Q 3.5 8 7 3"
                fill="none"
                stroke="#432168"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
          </g>

          {/* 11. Red Ribbon Collar & Golden Bell */}
          <g className="cat-collar">
            {/* Ribbon Collar */}
            <path
              d="M84 136 C 104 146, 136 146, 156 136 C 158 141, 155 146, 152 147 C 132 156, 108 156, 88 147 Z"
              fill={theme.collar}
              stroke="#b31238"
              strokeWidth="1.5"
            />
            {/* Golden Bell */}
            <g transform="translate(120, 153)" className="cat-bell">
              {/* Bell Body */}
              <circle cx="0" cy="0" r="9" fill="url(#grad-gold)" stroke="#d49400" strokeWidth="1.5" />
              {/* Bell Center Line */}
              <line x1="-8" y1="0" x2="8" y2="0" stroke="#b27b00" strokeWidth="1.2" />
              {/* Bell Hole */}
              <circle cx="0" cy="3.5" r="2" fill="#523900" />
              <line x1="0" y1="3.5" x2="0" y2="8" stroke="#523900" strokeWidth="1.2" />
              {/* Bell Highlight shine */}
              <ellipse cx="-3" cy="-3.5" rx="2.5" ry="1.5" fill="#ffffff" opacity="0.8" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
