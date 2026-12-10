import { PointDirection } from "./types";

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface AvatarFlightPosition {
  avatarX: number;
  avatarY: number;
  avatarSize: number;
  pointDirection: PointDirection;
  isMobile: boolean;
}

const PAD = 12;
const GAP = 12;

function clamp(value: number, min: number, max: number): number {
  if (max <= min) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes collision-free coordinates ONLY for the floating character itself
 * so it flies close to the active UI target without overlapping the target
 * or the fixed bottom-right info/voice dock.
 */
export function computeAvatarFlightPosition(
  targetRect: RectLike | null,
  viewportWidth: number,
  viewportHeight: number,
  dockReservedHeight = 230,
): AvatarFlightPosition {
  const isMobile = viewportWidth < 640;
  const avatarSize = isMobile ? 96 : 132;
  const safeBottom = Math.max(
    avatarSize + PAD * 2,
    viewportHeight - (isMobile ? dockReservedHeight : 96),
  );

  if (!targetRect) {
    return {
      avatarX: Math.round(
        clamp(viewportWidth - avatarSize - PAD, PAD, viewportWidth - avatarSize - PAD),
      ),
      avatarY: Math.round(clamp(84, PAD, safeBottom - avatarSize)),
      avatarSize,
      pointDirection: "left",
      isMobile,
    };
  }

  const spaceRight = viewportWidth - targetRect.right - PAD;
  const spaceLeft = targetRect.left - PAD;
  const spaceBelow = safeBottom - targetRect.bottom - PAD;
  const spaceAbove = targetRect.top - PAD;

  let avatarX = PAD;
  let avatarY = PAD;
  let pointDirection: PointDirection = "left";

  if (!isMobile && spaceRight >= avatarSize + GAP) {
    avatarX = targetRect.right + GAP;
    avatarY = clamp(
      targetRect.top + targetRect.height / 2 - avatarSize / 2,
      PAD,
      safeBottom - avatarSize,
    );
    pointDirection = "left";
  } else if (!isMobile && spaceLeft >= avatarSize + GAP) {
    avatarX = targetRect.left - GAP - avatarSize;
    avatarY = clamp(
      targetRect.top + targetRect.height / 2 - avatarSize / 2,
      PAD,
      safeBottom - avatarSize,
    );
    pointDirection = "right";
  } else if (spaceAbove >= avatarSize + GAP) {
    avatarX = clamp(
      targetRect.left + targetRect.width / 2 - avatarSize / 2,
      PAD,
      viewportWidth - avatarSize - PAD,
    );
    avatarY = targetRect.top - GAP - avatarSize;
    pointDirection = "down";
  } else if (spaceBelow >= avatarSize + GAP) {
    avatarX = clamp(
      targetRect.left + targetRect.width / 2 - avatarSize / 2,
      PAD,
      viewportWidth - avatarSize - PAD,
    );
    avatarY = targetRect.bottom + GAP;
    pointDirection = "up";
  } else {
    const placeLeft = targetRect.left > viewportWidth * 0.45;
    avatarX = placeLeft ? PAD : viewportWidth - avatarSize - PAD;
    avatarY = PAD;
    pointDirection = placeLeft ? "right" : "left";
  }

  return {
    avatarX: Math.round(clamp(avatarX, PAD, viewportWidth - avatarSize - PAD)),
    avatarY: Math.round(clamp(avatarY, PAD, safeBottom - avatarSize)),
    avatarSize,
    pointDirection,
    isMobile,
  };
}
