import { CompanionPlacement, PointDirection } from "./types";

export interface RectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

const PAD = 12;
const GAP = 14;

function clamp(value: number, min: number, max: number): number {
  if (max <= min) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes collision-free coordinates for both the flying avatar and its speech bubble
 * so they never cover the highlighted UI target across desktop, tablet, and mobile.
 */
export function computeCompanionPlacement(
  targetRect: RectLike | null,
  viewportWidth: number,
  viewportHeight: number,
): CompanionPlacement {
  const isMobile = viewportWidth < 640;
  const avatarW = isMobile ? 96 : 136;
  const avatarH = isMobile ? 96 : 136;
  const bubbleW = isMobile
    ? Math.max(220, viewportWidth - PAD * 2)
    : Math.min(310, Math.max(250, viewportWidth * 0.28));
  const bubbleH = isMobile ? 168 : 185;

  if (!targetRect) {
    return {
      avatarX: clamp(viewportWidth - avatarW - PAD, PAD, viewportWidth - avatarW - PAD),
      avatarY: clamp(viewportHeight - avatarH - bubbleH - PAD * 2, PAD, viewportHeight - avatarH - PAD),
      bubbleX: clamp(viewportWidth - bubbleW - PAD, PAD, viewportWidth - bubbleW - PAD),
      bubbleY: clamp(viewportHeight - bubbleH - PAD, PAD, viewportHeight - bubbleH - PAD),
      bubbleWidth: bubbleW,
      pointDirection: "left",
      isMobile,
    };
  }

  if (isMobile) {
    const targetCenterY = targetRect.top + targetRect.height / 2;
    const targetInTopHalf = targetCenterY < viewportHeight * 0.48;
    const dockBottom = targetInTopHalf;

    const bubbleX = PAD;
    const bubbleY = dockBottom
      ? Math.max(targetRect.bottom + GAP, viewportHeight - bubbleH - PAD)
      : PAD;

    const avatarX = clamp(
      targetRect.left + targetRect.width / 2 - avatarW / 2,
      PAD,
      viewportWidth - avatarW - PAD,
    );
    const avatarY = dockBottom
      ? clamp(bubbleY - avatarH + 14, PAD, viewportHeight - avatarH - PAD)
      : clamp(bubbleY + bubbleH - 10, PAD, Math.max(PAD, targetRect.top - avatarH - 6));

    return {
      avatarX,
      avatarY,
      bubbleX,
      bubbleY: clamp(bubbleY, PAD, viewportHeight - bubbleH - PAD),
      bubbleWidth: bubbleW,
      pointDirection: dockBottom ? "up" : "down",
      isMobile: true,
    };
  }

  // Desktop & tablet: prefer right, then left, then below, then above
  const groupW = avatarW + bubbleW + 10;
  const groupH = Math.max(avatarH, bubbleH);

  let avatarX = 0;
  let avatarY = 0;
  let bubbleX = 0;
  let bubbleY = 0;
  let pointDirection: PointDirection = "left";

  const spaceRight = viewportWidth - targetRect.right - PAD;
  const spaceLeft = targetRect.left - PAD;
  const spaceBelow = viewportHeight - targetRect.bottom - PAD;
  const spaceAbove = targetRect.top - PAD;

  if (spaceRight >= groupW + GAP) {
    // Dock to the right of target: avatar closest to target, pointing left
    avatarX = targetRect.right + GAP;
    avatarY = clamp(
      targetRect.top + targetRect.height / 2 - avatarH / 2,
      PAD,
      viewportHeight - avatarH - PAD,
    );
    bubbleX = avatarX + avatarW + 8;
    bubbleY = clamp(
      targetRect.top + targetRect.height / 2 - bubbleH / 2,
      PAD,
      viewportHeight - bubbleH - PAD,
    );
    pointDirection = "left";
  } else if (spaceLeft >= groupW + GAP) {
    // Dock to the left of target: avatar closest to target, pointing right
    avatarX = targetRect.left - GAP - avatarW;
    avatarY = clamp(
      targetRect.top + targetRect.height / 2 - avatarH / 2,
      PAD,
      viewportHeight - avatarH - PAD,
    );
    bubbleX = avatarX - bubbleW - 8;
    bubbleY = clamp(
      targetRect.top + targetRect.height / 2 - bubbleH / 2,
      PAD,
      viewportHeight - bubbleH - PAD,
    );
    pointDirection = "right";
  } else if (spaceBelow >= groupH + GAP) {
    // Dock below target
    const startX = clamp(
      targetRect.left + targetRect.width / 2 - groupW / 2,
      PAD,
      viewportWidth - groupW - PAD,
    );
    avatarX = startX;
    avatarY = targetRect.bottom + GAP;
    bubbleX = startX + avatarW + 8;
    bubbleY = clamp(
      targetRect.bottom + GAP,
      PAD,
      viewportHeight - bubbleH - PAD,
    );
    pointDirection = "up";
  } else if (spaceAbove >= groupH + GAP) {
    // Dock above target
    const startX = clamp(
      targetRect.left + targetRect.width / 2 - groupW / 2,
      PAD,
      viewportWidth - groupW - PAD,
    );
    avatarX = startX;
    avatarY = targetRect.top - GAP - avatarH;
    bubbleX = startX + avatarW + 8;
    bubbleY = clamp(
      targetRect.top - GAP - bubbleH,
      PAD,
      viewportHeight - bubbleH - PAD,
    );
    pointDirection = "down";
  } else {
    // Fallback: place below or top-right corner clear of center
    const placeTop = targetRect.top > viewportHeight * 0.5;
    avatarX = clamp(viewportWidth - groupW - PAD, PAD, viewportWidth - avatarW - PAD);
    avatarY = placeTop ? PAD : clamp(viewportHeight - groupH - PAD, PAD, viewportHeight - avatarH - PAD);
    bubbleX = avatarX + avatarW + 8;
    bubbleY = avatarY;
    pointDirection = placeTop ? "down" : "up";
  }

  return {
    avatarX: Math.round(avatarX),
    avatarY: Math.round(avatarY),
    bubbleX: Math.round(clamp(bubbleX, PAD, viewportWidth - bubbleW - PAD)),
    bubbleY: Math.round(clamp(bubbleY, PAD, viewportHeight - bubbleH - PAD)),
    bubbleWidth: Math.round(bubbleW),
    pointDirection,
    isMobile: false,
  };
}
