import { useEffect, useState } from "react";

export type AvatarPose =
  | "calm"
  | "analyze"
  | "brace"
  | "deflect"
  | "kamehameha"
  | "triumph";

interface FullBodySaiyanAvatarProps {
  pose: AvatarPose;
  mouthLevel: number; // 0..1 amplitude from Web Audio AnalyserNode
  speaking: boolean;
  dangerLabel?: string;
}

export function FullBodySaiyanAvatar({
  pose,
  mouthLevel,
  speaking,
  dangerLabel,
}: FullBodySaiyanAvatarProps) {
  const [blink, setBlink] = useState(false);

  // Natural eye blinking
  useEffect(() => {
    const id = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 130);
    }, 3400);
    return () => window.clearInterval(id);
  }, []);

  const isKamehameha = pose === "kamehameha";
  const isDanger = pose === "brace" || pose === "deflect";
  const isTriumph = pose === "triumph";

  const auraStroke = isKamehameha
    ? "#38bdf8"
    : pose === "deflect"
      ? "#fb7185"
      : pose === "brace"
        ? "#fbbf24"
        : isTriumph
          ? "#34d399"
          : "#facc15";

  const mouthRy = speaking ? Math.max(1.2, Math.min(5.8, 1.2 + mouthLevel * 5.2)) : 0.8;
  const mouthRx = speaking ? Math.max(3.2, 4.8 - mouthLevel * 1.1) : 4.2;

  // Arm coordinates based on full-body gesture
  const leftArmPath = isKamehameha
    ? "M86 98 L124 94 L144 92" // both arms thrust forward for Kamehameha
    : pose === "brace"
      ? "M84 96 L96 108 L112 96" // braced across chest
      : pose === "deflect"
        ? "M84 98 L66 86 L56 76" // back counter-balance
        : isTriumph
          ? "M84 96 L70 76 L64 56" // fist raised in triumph
          : pose === "analyze"
            ? "M84 98 L72 114 L76 128"
            : "M84 98 L70 112 L72 126";

  const rightArmPath = isKamehameha
    ? "M114 98 L136 98 L146 96" // thrust forward together
    : pose === "brace"
      ? "M116 96 L104 108 L88 96" // crossed guard
      : pose === "deflect"
        ? "M116 96 L136 88 L152 82" // projecting shield forward
        : pose === "analyze"
          ? "M116 96 L126 78 L118 60" // hand up touching cyan scouter
          : isTriumph
            ? "M116 96 L130 76 L136 56" // victory pose
            : "M116 98 L130 112 L128 126";

  const bodyTilt =
    pose === "brace"
      ? "rotate(-4 100 130)"
      : isKamehameha
        ? "rotate(6 100 130)"
        : pose === "deflect"
          ? "rotate(-3 100 130)"
          : "rotate(0 100 130)";

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        viewBox="0 0 240 220"
        className="h-44 w-48 sm:h-52 sm:w-56 overflow-visible"
        role="img"
        aria-label={`Animated Super Saiyan buddy in ${pose} pose`}
      >
        <defs>
          <radialGradient id="kiCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="kameBeam" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#67e8f9" />
            <stop offset="80%" stopColor="#0ea5e9" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Ground levitation shadow */}
        <ellipse
          cx="100"
          cy="206"
          rx="34"
          ry="6"
          fill="#020617"
          opacity="0.7"
          className="animate-pulse"
        />

        {/* Floating character root */}
        <g className="animate-saiyan-float" transform={bodyTilt}>
          {/* Outer full-body Super Saiyan Ki Aura */}
          <path
            className="animate-saiyan-aura"
            d="M100 10 L118 32 L142 22 L138 52 L162 66 L146 94 L164 128 L142 152 L152 184 L120 176 L100 198 L80 176 L48 184 L58 152 L36 128 L54 94 L38 66 L62 52 L58 22 L82 32 Z"
            fill={auraStroke}
            fillOpacity={isKamehameha ? 0.28 : isDanger ? 0.24 : 0.16}
            stroke={auraStroke}
            strokeWidth={isKamehameha ? "2.4" : "1.6"}
          />

          {/* Danger / Edge-case crackling lightning bolts */}
          {isDanger && (
            <g stroke={pose === "deflect" ? "#fb7185" : "#fde047"} strokeWidth="2.2" fill="none" strokeLinecap="round">
              <polyline points="42,58 56,70 46,80 60,94" className="animate-pulse" />
              <polyline points="158,54 144,68 154,78 140,92" className="animate-pulse" />
              <polyline points="38,136 52,144 44,156" className="animate-ping" />
            </g>
          )}

          {/* Deflection Energy Shield when blocking errors */}
          {pose === "deflect" && (
            <g>
              <ellipse
                cx="166"
                cy="90"
                rx="11"
                ry="34"
                fill="#fb7185"
                fillOpacity="0.22"
                stroke="#fda4af"
                strokeWidth="2.2"
                className="animate-pulse"
              />
              <line x1="176" y1="74" x2="194" y2="66" stroke="#fb7185" strokeWidth="2" strokeDasharray="3 3" />
              <line x1="178" y1="90" x2="200" y2="90" stroke="#fb7185" strokeWidth="2" strokeDasharray="3 3" />
              <line x1="176" y1="106" x2="194" y2="114" stroke="#fb7185" strokeWidth="2" strokeDasharray="3 3" />
            </g>
          )}

          {/* Legs & Boots */}
          <path
            d="M90 140 L82 174 L76 190"
            stroke="#ea580c"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M110 140 L118 174 L124 190"
            stroke="#ea580c"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          {/* Saiyan Boots */}
          <rect x="66" y="182" width="18" height="12" rx="4" fill="#1e293b" stroke="#facc15" strokeWidth="1.5" />
          <rect x="116" y="182" width="18" height="12" rx="4" fill="#1e293b" stroke="#facc15" strokeWidth="1.5" />

          {/* Flowing Belt / Sash */}
          <path d="M84 138 Q74 152 68 164" stroke="#2563eb" strokeWidth="4.5" strokeLinecap="round" fill="none" />

          {/* Torso (Orange/Navy Saiyan Gi + Armor Trim) */}
          <path
            d="M82 90 L118 90 L115 140 L85 140 Z"
            fill="#f97316"
            stroke="#9a3412"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Blue undershirt & belt */}
          <path d="M90 90 L100 105 L110 90 Z" fill="#1d4ed8" />
          <rect x="84" y="131" width="32" height="7" rx="2" fill="#1d4ed8" />

          {/* Arms (dynamic per pose) */}
          <path
            d={leftArmPath}
            stroke="#fed7aa"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d={rightArmPath}
            stroke="#fed7aa"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Blue Wristbands */}
          {isKamehameha ? (
            <>
              <circle cx="146" cy="94" r="6" fill="#2563eb" />
              {/* 0.5s KAMEHAMEHA ENERGY BLAST */}
              <g>
                <circle cx="152" cy="94" r="18" fill="url(#kiCore)" />
                <path
                  d="M150 82 L248 64 L248 124 L150 106 Z"
                  fill="url(#kameBeam)"
                />
                <ellipse
                  cx="154"
                  cy="94"
                  rx="7"
                  ry="22"
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth="2.5"
                />
              </g>
            </>
          ) : null}

          {/* Head */}
          <circle cx="100" cy="63" r="19" fill="#fed7aa" stroke="#0f172a" strokeWidth="1.5" />

          {/* Spiky Golden Super Saiyan Hair */}
          <path
            d="M78 59 L67 40 L82 43 L74 21 L91 34 L100 13 L109 34 L126 21 L118 43 L133 40 L122 59 L115 49 L107 54 L100 45 L93 54 L85 49 Z"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Eyebrows (expression synced) */}
          <path
            d={isDanger || isKamehameha ? "M88 54 L97 58" : "M88 56 L97 54"}
            stroke="#713f12"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d={isDanger || isKamehameha ? "M112 54 L103 58" : "M112 56 L103 54"}
            stroke="#713f12"
            strokeWidth="2.3"
            strokeLinecap="round"
          />

          {/* Eyes (blink + teal SSJ glow) */}
          {blink ? (
            <>
              <line x1="89" y1="62" x2="95" y2="62" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
              <line x1="105" y1="62" x2="111" y2="62" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="92" cy="62" r="2.7" fill="#0d9488" />
              <circle cx="108" cy="62" r="2.7" fill="#0d9488" />
              <circle cx="92.8" cy="61.2" r="0.9" fill="#ffffff" />
              <circle cx="108.8" cy="61.2" r="0.9" fill="#ffffff" />
            </>
          )}

          {/* Futuristic Cyan Scouter Visor */}
          <rect
            x="102"
            y="56"
            width="16"
            height="11"
            rx="3"
            fill="#06b6d4"
            fillOpacity="0.35"
            stroke="#22d3ee"
            strokeWidth="1.6"
          />
          <rect x="118" y="59" width="5" height="6" rx="1.5" fill="#0f172a" stroke="#22d3ee" strokeWidth="1" />

          {/* Lip-synced Mouth */}
          {speaking || isKamehameha ? (
            <ellipse
              cx="100"
              cy="73"
              rx={isKamehameha ? 5 : mouthRx}
              ry={isKamehameha ? 4.8 : mouthRy}
              fill="#991b1b"
              stroke="#7c2d12"
              strokeWidth="1"
            />
          ) : pose === "deflect" || pose === "brace" ? (
            <path d="M94 74 Q100 70 106 74" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M94 71 Q100 76 106 71" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          )}
        </g>
      </svg>

      {/* Pose & Effect Status Pill */}
      <div className="mt-1 flex items-center gap-1.5">
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
            isKamehameha
              ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 animate-pulse"
              : pose === "deflect"
                ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                : pose === "brace"
                  ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                  : isTriumph
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-900 text-slate-300"
          }`}
        >
          {isKamehameha
            ? "⚡ KAMEHAMEHA RESOLVED!"
            : pose === "brace"
              ? `⚠ HANDLING EDGE CASE${dangerLabel ? `: ${dangerLabel}` : ""}`
              : pose === "deflect"
                ? "🛡 DANGER BLOCKED"
                : isTriumph
                  ? "✓ INVARIANT SECURED"
                  : pose === "analyze"
                    ? "🔍 SCANNING REQUEST"
                    : "⚡ STANDBY"}
        </span>
      </div>
    </div>
  );
}
