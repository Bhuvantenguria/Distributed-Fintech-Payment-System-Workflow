import { useEffect, useState } from "react";
import { CompanionGesture, PointDirection } from "../companion/types";

interface FullBodySaiyanAvatarProps {
  gesture: CompanionGesture;
  mouthLevel: number; // 0..1 amplitude from Web Audio AnalyserNode
  speaking: boolean;
  pointDirection?: PointDirection;
  flyBankAngle?: number; // -14..14 degrees while flying across screen
  dangerLabel?: string;
  compact?: boolean;
}

export function FullBodySaiyanAvatar({
  gesture,
  mouthLevel,
  speaking,
  pointDirection = "left",
  flyBankAngle = 0,
  dangerLabel,
  compact = false,
}: FullBodySaiyanAvatarProps) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 120);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const isFlying = gesture === "fly";
  const isLanding = gesture === "land";
  const isKamehameha = gesture === "kamehameha";
  const isDanger = gesture === "brace" || gesture === "deflect";
  const isTriumph = gesture === "celebrate";
  const isWave = gesture === "wave";
  const isPoint = gesture === "point";

  const auraStroke = isKamehameha
    ? "#38bdf8"
    : gesture === "deflect"
      ? "#fb7185"
      : gesture === "brace"
        ? "#fbbf24"
        : isTriumph
          ? "#34d399"
          : "#facc15";

  const mouthRy = speaking
    ? Math.max(1.3, Math.min(5.8, 1.3 + mouthLevel * 5.2))
    : 0.9;
  const mouthRx = speaking ? Math.max(3.2, 4.8 - mouthLevel * 1.1) : 4.2;

  // Dynamic arm paths by full-body gesture & target pointing direction
  let leftArmPath = "M84 98 L70 112 L72 126";
  let rightArmPath = "M116 98 L130 112 L128 126";
  let pointTip: { x: number; y: number } | null = null;

  if (isKamehameha) {
    leftArmPath = "M86 98 L124 94 L144 92";
    rightArmPath = "M114 98 L136 98 L146 96";
  } else if (isFlying) {
    leftArmPath = "M84 96 L64 108 L52 118";
    rightArmPath = "M116 96 L136 108 L148 118";
  } else if (gesture === "brace") {
    leftArmPath = "M84 96 L96 108 L112 96";
    rightArmPath = "M116 96 L104 108 L88 96";
  } else if (gesture === "deflect") {
    leftArmPath = "M84 98 L66 86 L56 76";
    rightArmPath = "M116 96 L136 88 L152 82";
  } else if (isTriumph) {
    leftArmPath = "M84 96 L68 72 L62 50";
    rightArmPath = "M116 96 L132 72 L138 50";
  } else if (isWave) {
    leftArmPath = "M84 98 L72 114 L75 128";
    rightArmPath = "M116 96 L136 74 L144 54";
  } else if (isPoint) {
    if (pointDirection === "left") {
      leftArmPath = "M84 96 L60 92 L40 88";
      rightArmPath = "M116 98 L128 112 L124 126";
      pointTip = { x: 38, y: 88 };
    } else if (pointDirection === "right") {
      leftArmPath = "M84 98 L72 112 L76 126";
      rightArmPath = "M116 96 L140 92 L160 88";
      pointTip = { x: 162, y: 88 };
    } else if (pointDirection === "up") {
      leftArmPath = "M84 98 L72 112 L76 126";
      rightArmPath = "M116 96 L128 66 L132 36";
      pointTip = { x: 132, y: 34 };
    } else {
      leftArmPath = "M84 98 L72 112 L76 126";
      rightArmPath = "M116 96 L136 122 L144 146";
      pointTip = { x: 145, y: 148 };
    }
  } else if (gesture === "explain") {
    leftArmPath = "M84 98 L70 108 L64 96";
    rightArmPath = "M116 96 L126 78 L118 60";
  }

  const tiltDeg = isFlying
    ? flyBankAngle
    : gesture === "brace"
      ? -5
      : isKamehameha
        ? 7
        : gesture === "deflect"
          ? -4
          : 0;

  return (
    <div className="relative flex flex-col items-center justify-center select-none pointer-events-none">
      <svg
        viewBox="0 0 220 210"
        className={`${
          compact ? "h-24 w-24" : "h-32 w-32 sm:h-36 sm:w-36"
        } overflow-visible transition-transform duration-300`}
        style={{
          filter: `drop-shadow(0 0 12px ${
            gesture === "deflect"
              ? "rgba(251,113,133,0.55)"
              : isKamehameha
                ? "rgba(56,189,248,0.75)"
                : "rgba(250,204,21,0.55)"
          })`,
        }}
        role="img"
        aria-label={`Floating Super Saiyan companion (${gesture})`}
      >
        <defs>
          <radialGradient id="compKiCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="compKameBeam" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#67e8f9" />
            <stop offset="80%" stopColor="#0ea5e9" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="flyTrail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#facc15" stopOpacity="0" />
            <stop offset="100%" stopColor="#fde047" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {isLanding ? (
          <ellipse
            cx="100"
            cy="196"
            rx="46"
            ry="10"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.5"
            className="animate-ping"
          />
        ) : !isFlying ? (
          <ellipse
            cx="100"
            cy="198"
            rx="30"
            ry="5"
            fill="#020617"
            opacity="0.6"
            className="animate-pulse"
          />
        ) : null}

        {isFlying && (
          <g>
            <path
              d={
                flyBankAngle >= 0
                  ? "M10 80 Q50 86 78 96 L78 118 Q48 112 8 114 Z"
                  : "M190 80 Q150 86 122 96 L122 118 Q152 112 192 114 Z"
              }
              fill="url(#flyTrail)"
            />
            <line
              x1={flyBankAngle >= 0 ? 18 : 182}
              y1="62"
              x2={flyBankAngle >= 0 ? 64 : 136}
              y2="68"
              stroke="#fde047"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <line
              x1={flyBankAngle >= 0 ? 14 : 186}
              y1="142"
              x2={flyBankAngle >= 0 ? 64 : 136}
              y2="136"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          </g>
        )}

        <g className="animate-saiyan-float" transform={`rotate(${tiltDeg} 100 120)`}>
          <path
            className="animate-saiyan-aura"
            d="M100 10 L118 32 L142 22 L138 52 L162 66 L146 94 L164 128 L142 152 L152 184 L120 176 L100 198 L80 176 L48 184 L58 152 L36 128 L54 94 L38 66 L62 52 L58 22 L82 32 Z"
            fill={auraStroke}
            fillOpacity={isKamehameha ? 0.3 : isDanger ? 0.25 : 0.18}
            stroke={auraStroke}
            strokeWidth={isKamehameha ? "2.4" : "1.6"}
          />

          {isDanger && (
            <g
              stroke={gesture === "deflect" ? "#fb7185" : "#fde047"}
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            >
              <polyline points="42,58 56,70 46,80 60,94" className="animate-pulse" />
              <polyline points="158,54 144,68 154,78 140,92" className="animate-pulse" />
            </g>
          )}

          {isTriumph && (
            <g fill="#fde047">
              <circle cx="48" cy="40" r="3" className="animate-ping" />
              <circle cx="154" cy="42" r="3" className="animate-ping" />
              <circle cx="100" cy="6" r="2.5" className="animate-pulse" />
            </g>
          )}

          {gesture === "deflect" && (
            <ellipse
              cx="166"
              cy="90"
              rx="10"
              ry="32"
              fill="#fb7185"
              fillOpacity="0.24"
              stroke="#fda4af"
              strokeWidth="2.2"
              className="animate-pulse"
            />
          )}

          <path
            d={
              isFlying
                ? "M90 140 L76 168 L64 184"
                : "M90 140 L82 172 L76 188"
            }
            stroke="#ea580c"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={
              isFlying
                ? "M110 140 L102 170 L94 186"
                : "M110 140 L118 172 L124 188"
            }
            stroke="#ea580c"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <rect
            x={isFlying ? 54 : 66}
            y="180"
            width="18"
            height="12"
            rx="4"
            fill="#1e293b"
            stroke="#facc15"
            strokeWidth="1.5"
          />
          <rect
            x={isFlying ? 86 : 116}
            y="180"
            width="18"
            height="12"
            rx="4"
            fill="#1e293b"
            stroke="#facc15"
            strokeWidth="1.5"
          />

          <path
            d="M84 138 Q74 152 68 164"
            stroke="#2563eb"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />

          <path
            d="M82 90 L118 90 L115 140 L85 140 Z"
            fill="#f97316"
            stroke="#9a3412"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M90 90 L100 105 L110 90 Z" fill="#1d4ed8" />
          <rect x="84" y="131" width="32" height="7" rx="2" fill="#1d4ed8" />

          <path
            d={leftArmPath}
            stroke="#fed7aa"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <g className={isWave ? "animate-saiyan-wave" : undefined}>
            <path
              d={rightArmPath}
              stroke="#fed7aa"
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>

          {pointTip && (
            <circle
              cx={pointTip.x}
              cy={pointTip.y}
              r="5.5"
              fill="#38bdf8"
              className="animate-ping"
            />
          )}

          {isKamehameha && (
            <g>
              <circle cx="152" cy="94" r="18" fill="url(#compKiCore)" />
              <path
                d="M150 82 L248 64 L248 124 L150 106 Z"
                fill="url(#compKameBeam)"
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
          )}

          <circle
            cx="100"
            cy="63"
            r="19"
            fill="#fed7aa"
            stroke="#0f172a"
            strokeWidth="1.5"
          />

          <path
            d="M78 59 L67 40 L82 43 L74 21 L91 34 L100 13 L109 34 L126 21 L118 43 L133 40 L122 59 L115 49 L107 54 L100 45 L93 54 L85 49 Z"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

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
          ) : gesture === "deflect" || gesture === "brace" ? (
            <path d="M94 74 Q100 70 106 74" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M94 71 Q100 76 106 71" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
          )}
        </g>
      </svg>

      {dangerLabel && isDanger && (
        <span className="-mt-1 rounded-full border border-amber-400/50 bg-slate-950/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300 shadow">
          {dangerLabel}
        </span>
      )}
    </div>
  );
}
