import { StepOutcome } from "../simulation/types";

interface SaiyanAvatarProps {
  outcome: StepOutcome;
  speaking: boolean;
  size?: number;
}

export function SaiyanAvatar({
  outcome,
  speaking,
  size = 64,
}: SaiyanAvatarProps) {
  const auraColor =
    outcome === "error"
      ? "#fb7185"
      : outcome === "warning"
        ? "#fbbf24"
        : outcome === "success"
          ? "#34d399"
          : "#facc15";

  const auraGlow =
    outcome === "error"
      ? "drop-shadow(0 0 10px rgba(251,113,133,0.65))"
      : "drop-shadow(0 0 10px rgba(250,204,21,0.65))";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="shrink-0 overflow-visible animate-saiyan-float"
      style={{ filter: auraGlow }}
      aria-hidden="true"
    >
      {/* Outer Super Saiyan Ki Aura */}
      <path
        className="animate-saiyan-aura"
        d="M50 4 L62 20 L79 12 L75 30 L94 34 L81 50 L92 67 L75 73 L79 90 L61 84 L50 96 L39 84 L21 90 L25 73 L8 67 L19 50 L6 34 L25 30 L21 12 L38 20 Z"
        fill={auraColor}
        fillOpacity="0.22"
        stroke={auraColor}
        strokeWidth="1.5"
      />

      {/* Ki Energy Sparks */}
      <circle cx="16" cy="24" r="2.2" fill="#fde047" className="animate-ping" />
      <circle cx="85" cy="22" r="2" fill="#38bdf8" className="animate-pulse" />
      <circle cx="84" cy="78" r="2.2" fill="#fde047" className="animate-pulse" />

      {/* Saiyan Armor Shoulders */}
      <path
        d="M24 88 C26 73, 36 68, 50 68 C64 68, 74 73, 76 88 Z"
        fill="#1e293b"
        stroke="#38bdf8"
        strokeWidth="2"
      />
      <path d="M36 69 L50 84 L64 69" fill="#facc15" opacity="0.9" />

      {/* Face */}
      <circle cx="50" cy="52" r="19" fill="#fed7aa" stroke="#0f172a" strokeWidth="1.5" />

      {/* Super Saiyan Spiky Golden Hair */}
      <path
        d="M28 48 L19 32 L32 34 L26 14 L42 26 L50 7 L58 26 L74 14 L68 34 L81 32 L72 48 L65 39 L57 44 L50 35 L43 44 L35 39 Z"
        fill="#facc15"
        stroke="#ca8a04"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Determined Eyebrows */}
      <path
        d={outcome === "error" ? "M38 44 L47 47" : "M38 46 L47 44"}
        stroke="#713f12"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d={outcome === "error" ? "M62 44 L53 47" : "M62 46 L53 44"}
        stroke="#713f12"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Eyes (Teal Super Saiyan Eyes) */}
      <circle cx="42" cy="51" r="2.6" fill="#0d9488" />
      <circle cx="58" cy="51" r="2.6" fill="#0d9488" />
      <circle cx="42.8" cy="50.2" r="0.9" fill="#ffffff" />
      <circle cx="58.8" cy="50.2" r="0.9" fill="#ffffff" />

      {/* Futuristic Scouter Visor over Right Eye */}
      <rect
        x="52"
        y="45"
        width="16"
        height="11"
        rx="3"
        fill="#06b6d4"
        fillOpacity="0.35"
        stroke="#22d3ee"
        strokeWidth="1.6"
      />
      <rect x="68" y="48" width="5" height="6" rx="1.5" fill="#0f172a" stroke="#22d3ee" strokeWidth="1" />

      {/* Mouth (animates when speaking) */}
      {speaking ? (
        <ellipse
          cx="50"
          cy="61"
          rx="4.5"
          ry="3.5"
          fill="#991b1b"
          className="animate-saiyan-talk"
        />
      ) : outcome === "error" ? (
        <path
          d="M44 63 Q50 58 56 63"
          fill="none"
          stroke="#7c2d12"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M44 60 Q50 65 56 60"
          fill="none"
          stroke="#7c2d12"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
