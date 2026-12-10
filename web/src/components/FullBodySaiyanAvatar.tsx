import { useEffect, useState } from "react";
import { CompanionGesture, PointDirection } from "../companion/types";

interface FullBodySaiyanAvatarProps {
  gesture: CompanionGesture;
  mouthLevel: number; // 0..1 amplitude from Web Audio AnalyserNode
  speaking: boolean;
  pointDirection?: PointDirection;
  flyBankAngle?: number;
  dangerLabel?: string;
  sizePx?: number;
}

export function FullBodySaiyanAvatar({
  gesture,
  mouthLevel,
  speaking,
  pointDirection = "left",
  flyBankAngle = 0,
  dangerLabel,
  sizePx = 132,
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
  const isCharging = gesture === "charge";
  const isKamehameha = gesture === "kamehameha";
  const isDanger = gesture === "brace" || gesture === "deflect";
  const isTriumph = gesture === "celebrate" || gesture === "thumbsUp";
  const isWave = gesture === "wave";
  const isPoint = gesture === "point";
  const isExplain = gesture === "explain";

  const auraStroke = isKamehameha || isCharging
    ? "#38bdf8"
    : gesture === "deflect"
      ? "#fb7185"
      : gesture === "brace"
        ? "#fbbf24"
        : isTriumph
          ? "#34d399"
          : "#facc15";

  // Articulated limb kinematics per gesture
  let leftArmPath = "M82 114 L67 130 L70 146";
  let rightArmPath = "M118 114 L133 130 L130 146";
  let pointTip: { x: number; y: number } | null = null;
  let showThumbsUp = false;

  if (isKamehameha) {
    leftArmPath = "M84 114 L126 112 L146 110";
    rightArmPath = "M116 114 L138 116 L148 114";
  } else if (isCharging) {
    // Both hands cupped back at hip charging ki sphere
    leftArmPath = "M82 114 L66 128 L76 140";
    rightArmPath = "M118 114 L92 132 L78 140";
  } else if (isFlying) {
    leftArmPath = "M82 112 L62 124 L48 136";
    rightArmPath = "M118 112 L138 124 L152 136";
  } else if (gesture === "brace") {
    leftArmPath = "M82 112 L96 126 L114 114";
    rightArmPath = "M118 112 L104 126 L86 114";
  } else if (gesture === "deflect") {
    leftArmPath = "M82 114 L64 102 L54 90";
    rightArmPath = "M118 112 L140 104 L156 96";
  } else if (gesture === "celebrate") {
    leftArmPath = "M82 112 L66 86 L60 64";
    rightArmPath = "M118 112 L134 86 L140 64";
  } else if (gesture === "thumbsUp") {
    leftArmPath = "M82 114 L70 132 L74 146";
    rightArmPath = "M118 112 L138 106 L146 92";
    showThumbsUp = true;
  } else if (isWave) {
    leftArmPath = "M82 114 L70 132 L74 146";
    rightArmPath = "M118 112 L138 88 L148 66";
  } else if (isPoint) {
    if (pointDirection === "left") {
      leftArmPath = "M82 112 L58 108 L36 104";
      rightArmPath = "M118 114 L130 130 L126 144";
      pointTip = { x: 34, y: 104 };
    } else if (pointDirection === "right") {
      leftArmPath = "M82 114 L70 130 L74 144";
      rightArmPath = "M118 112 L142 108 L164 104";
      pointTip = { x: 166, y: 104 };
    } else if (pointDirection === "up") {
      leftArmPath = "M82 114 L70 130 L74 144";
      rightArmPath = "M118 112 L130 82 L134 50";
      pointTip = { x: 134, y: 48 };
    } else {
      leftArmPath = "M82 114 L70 130 L74 144";
      rightArmPath = "M118 112 L136 138 L144 162";
      pointTip = { x: 145, y: 164 };
    }
  } else if (isExplain) {
    leftArmPath = "M82 114 L64 122 L54 110";
    rightArmPath = "M118 112 L130 92 L120 74"; // touching scouter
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

  // Lip-sync coverage over the 3D PNG's open mouth (center ~100, 94.5)
  // Full battle cry stays open for Kamehameha / charge / brace; otherwise tracks voice RMS
  const keepMouthWide = isKamehameha || isCharging;
  const mouthCoverOpacity = keepMouthWide
    ? 0
    : speaking
      ? Math.max(0, 0.85 - mouthLevel * 0.95)
      : 0.96;

  return (
    <div
      className="relative flex flex-col items-center justify-center select-none pointer-events-none"
      style={{ width: sizePx }}
    >
      <svg
        viewBox="0 0 220 225"
        style={{
          width: sizePx,
          height: sizePx,
          filter: `drop-shadow(0 0 12px ${
            gesture === "deflect"
              ? "rgba(251,113,133,0.6)"
              : isKamehameha || isCharging
                ? "rgba(56,189,248,0.8)"
                : "rgba(250,204,21,0.55)"
          })`,
        }}
        className="overflow-visible transition-transform duration-300"
        role="img"
        aria-label={`Floating Super Saiyan character (${gesture})`}
      >
        <defs>
          <radialGradient id="pngKiCore" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="pngKameBeam" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#67e8f9" />
            <stop offset="80%" stopColor="#0ea5e9" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="pngFlyTrail" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#facc15" stopOpacity="0" />
            <stop offset="100%" stopColor="#fde047" stopOpacity="0.7" />
          </linearGradient>
          <linearGradient id="giShade" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="65%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#9a3412" />
          </linearGradient>
        </defs>

        {/* Ground hover shadow or landing shockwave */}
        {isLanding ? (
          <ellipse
            cx="100"
            cy="210"
            rx="48"
            ry="11"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.8"
            className="animate-ping"
          />
        ) : !isFlying ? (
          <ellipse
            cx="100"
            cy="212"
            rx="30"
            ry="5"
            fill="#020617"
            opacity="0.6"
            className="animate-pulse"
          />
        ) : null}

        {/* Golden flight speed streaks */}
        {isFlying && (
          <g>
            <path
              d={
                flyBankAngle >= 0
                  ? "M4 96 Q48 102 78 112 L78 134 Q46 128 2 130 Z"
                  : "M196 96 Q152 102 122 112 L122 134 Q154 128 198 130 Z"
              }
              fill="url(#pngFlyTrail)"
            />
            <line
              x1={flyBankAngle >= 0 ? 12 : 188}
              y1="76"
              x2={flyBankAngle >= 0 ? 60 : 140}
              y2="82"
              stroke="#fde047"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
            <line
              x1={flyBankAngle >= 0 ? 10 : 190}
              y1="158"
              x2={flyBankAngle >= 0 ? 60 : 140}
              y2="152"
              stroke="#38bdf8"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          </g>
        )}

        <g className="animate-saiyan-float" transform={`rotate(${tiltDeg} 100 130)`}>
          {/* Super Saiyan Ki Aura */}
          <path
            className="animate-saiyan-aura"
            d="M100 4 L120 28 L146 18 L142 52 L168 68 L150 100 L168 138 L144 166 L154 198 L120 190 L100 212 L80 190 L46 198 L56 166 L32 138 L50 100 L32 68 L58 52 L54 18 L80 28 Z"
            fill={auraStroke}
            fillOpacity={isKamehameha ? 0.3 : isDanger ? 0.25 : 0.16}
            stroke={auraStroke}
            strokeWidth={isKamehameha ? "2.4" : "1.6"}
          />

          {/* Edge-case crackling lightning */}
          {isDanger && (
            <g
              stroke={gesture === "deflect" ? "#fb7185" : "#fde047"}
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            >
              <polyline points="38,70 52,82 42,92 56,106" className="animate-pulse" />
              <polyline points="162,66 148,80 158,90 144,104" className="animate-pulse" />
            </g>
          )}

          {/* Celebration stars */}
          {isTriumph && (
            <g fill="#fde047">
              <circle cx="44" cy="46" r="3.2" className="animate-ping" />
              <circle cx="158" cy="48" r="3.2" className="animate-ping" />
              <circle cx="100" cy="4" r="2.6" className="animate-pulse" />
            </g>
          )}

          {/* Energy shield when blocking */}
          {gesture === "deflect" && (
            <ellipse
              cx="170"
              cy="104"
              rx="11"
              ry="34"
              fill="#fb7185"
              fillOpacity="0.24"
              stroke="#fda4af"
              strokeWidth="2.2"
              className="animate-pulse"
            />
          )}

          {/* Legs & Boots */}
          <path
            d={isFlying ? "M90 154 L76 184 L64 200" : "M90 154 L82 186 L76 202"}
            stroke="url(#giShade)"
            strokeWidth="12.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={isFlying ? "M110 154 L102 186 L94 202" : "M110 154 L118 186 L124 202"}
            stroke="url(#giShade)"
            strokeWidth="12.5"
            strokeLinecap="round"
            fill="none"
          />
          <rect
            x={isFlying ? 54 : 66}
            y="194"
            width="18"
            height="12"
            rx="4"
            fill="#1e293b"
            stroke="#facc15"
            strokeWidth="1.6"
          />
          <rect
            x={isFlying ? 86 : 116}
            y="194"
            width="18"
            height="12"
            rx="4"
            fill="#1e293b"
            stroke="#facc15"
            strokeWidth="1.6"
          />

          {/* Flowing Blue Belt */}
          <path
            d="M84 152 Q72 168 66 180"
            stroke="#2563eb"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Muscular 3D-shaded Gi Torso */}
          <path
            d="M79 106 L121 106 L116 155 L84 155 Z"
            fill="url(#giShade)"
            stroke="#7c2d12"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M88 106 L100 124 L112 106 Z" fill="#1d4ed8" />
          <rect x="83" y="146" width="34" height="7.5" rx="2" fill="#1d4ed8" />

          {/* Left Arm */}
          <path
            d={leftArmPath}
            stroke="#dba07e"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Right Arm (animated wave) */}
          <g className={isWave ? "animate-saiyan-wave" : undefined}>
            <path
              d={rightArmPath}
              stroke="#dba07e"
              strokeWidth="9"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>

          {/* Thumbs Up Gesture */}
          {showThumbsUp && (
            <g transform="translate(142, 82)">
              <circle cx="5" cy="10" r="6" fill="#dba07e" stroke="#9a6448" strokeWidth="1" />
              <rect x="3" y="-1" width="4.5" height="9" rx="2" fill="#dba07e" stroke="#9a6448" strokeWidth="1" />
            </g>
          )}

          {/* Pointing Finger Energy Spark */}
          {pointTip && (
            <circle cx={pointTip.x} cy={pointTip.y} r="6" fill="#38bdf8" className="animate-ping" />
          )}

          {/* Ki Charge Sphere */}
          {isCharging && (
            <circle cx="77" cy="140" r="14" fill="url(#pngKiCore)" className="animate-pulse" />
          )}

          {/* 0.5s Kamehameha Energy Beam */}
          {isKamehameha && (
            <g>
              <circle cx="152" cy="112" r="18" fill="url(#pngKiCore)" />
              <path
                d="M150 100 L250 82 L250 142 L150 124 Z"
                fill="url(#pngKameBeam)"
              />
              <ellipse
                cx="154"
                cy="112"
                rx="7"
                ry="22"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* Real 3D PNG Avatar Head (with transparent background) */}
          <g
            transform={
              speaking
                ? `translate(0, ${-mouthLevel * 1.6})`
                : isWave
                  ? "rotate(-4 100 80)"
                  : undefined
            }
          >
            <image
              href="/avatar/saiyan-head.png"
              x="52"
              y="2"
              width="96"
              height="114"
              preserveAspectRatio="xMidYMid meet"
            />

            {/* Natural Blinking Eyelid Overlay matched to PNG eyes */}
            {blink && (
              <g fill="#d69b7a">
                <ellipse cx="92" cy="76" rx="8" ry="5" />
                <ellipse cx="108" cy="76" rx="8" ry="5" />
              </g>
            )}

            {/* Cyan Hologram Scouter HUD when analyzing / explaining / danger */}
            {(isExplain || isDanger || isPoint) && (
              <g>
                <rect
                  x="101"
                  y="68"
                  width="18"
                  height="13"
                  rx="3"
                  fill="#06b6d4"
                  fillOpacity="0.28"
                  stroke="#22d3ee"
                  strokeWidth="1.5"
                />
                <rect x="119" y="72" width="5" height="6" rx="1.5" fill="#0f172a" stroke="#22d3ee" strokeWidth="1" />
              </g>
            )}

            {/* Dynamic Skin-Matched Lip-Sync Overlay over Mouth (x=100, y=94.5) */}
            {mouthCoverOpacity > 0.05 && (
              <g opacity={mouthCoverOpacity}>
                <ellipse
                  cx="100"
                  cy="94.5"
                  rx="8.5"
                  ry="8"
                  fill="#d79c7b"
                />
                {speaking ? (
                  <ellipse
                    cx="100"
                    cy="94.5"
                    rx={Math.max(3, 5 - mouthLevel)}
                    ry={Math.max(1.2, mouthLevel * 5.2)}
                    fill="#7f1d1d"
                  />
                ) : (
                  <path
                    d="M94 94 Q100 98 106 94"
                    fill="none"
                    stroke="#8c4f33"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                )}
              </g>
            )}
          </g>
        </g>
      </svg>

      {/* Tiny compact status chip attached to character (no big info card flying!) */}
      {(isKamehameha || isDanger || isPoint) && (
        <span
          className={`-mt-2 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wide shadow-lg ${
            isKamehameha
              ? "border-cyan-400 bg-cyan-950/90 text-cyan-200 animate-pulse"
              : isDanger
                ? "border-amber-400/70 bg-slate-950/95 text-amber-300"
                : "border-cyan-400/60 bg-slate-950/95 text-cyan-200"
          }`}
        >
          {isKamehameha
            ? "⚡ KAMEHAMEHA!"
            : dangerLabel
              ? `⚠ ${dangerLabel}`
              : "👆 LOOK HERE"}
        </span>
      )}
    </div>
  );
}
