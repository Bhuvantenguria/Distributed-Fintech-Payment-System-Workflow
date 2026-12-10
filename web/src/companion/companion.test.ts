import { describe, expect, it } from "vitest";
import { NARRATION_CATALOG } from "../simulation/narrationCatalog";
import { computeCompanionPlacement, RectLike } from "./placement";
import { TUTORIAL_STEPS } from "./tutorialSteps";

function overlaps(a: RectLike, b: RectLike): boolean {
  return !(
    a.right <= b.left ||
    a.left >= b.right ||
    a.bottom <= b.top ||
    a.top >= b.bottom
  );
}

describe("Companion placement and tutorial catalog", () => {
  it("never overlaps target element on desktop, tablet, or mobile", () => {
    const viewports = [
      { w: 1440, h: 900, target: { left: 100, top: 200, right: 420, bottom: 280, width: 320, height: 80 } },
      { w: 768, h: 1024, target: { left: 480, top: 300, right: 740, bottom: 380, width: 260, height: 80 } },
      { w: 375, h: 812, target: { left: 16, top: 90, right: 359, bottom: 160, width: 343, height: 70 } },
      { w: 375, h: 812, target: { left: 16, top: 620, right: 359, bottom: 700, width: 343, height: 80 } },
    ];

    for (const vp of viewports) {
      const p = computeCompanionPlacement(vp.target, vp.w, vp.h);
      const bubbleRect: RectLike = {
        left: p.bubbleX,
        top: p.bubbleY,
        right: p.bubbleX + p.bubbleWidth,
        bottom: p.bubbleY + (p.isMobile ? 168 : 185),
        width: p.bubbleWidth,
        height: p.isMobile ? 168 : 185,
      };
      expect(overlaps(vp.target, bubbleRect)).toBe(false);
      expect(p.bubbleX).toBeGreaterThanOrEqual(12);
      expect(p.bubbleX + p.bubbleWidth).toBeLessThanOrEqual(vp.w - 12);
    }
  });

  it("points left when docked to the right of a left-side target", () => {
    const p = computeCompanionPlacement(
      { left: 40, top: 240, right: 300, bottom: 320, width: 260, height: 80 },
      1280,
      800,
    );
    expect(p.pointDirection).toBe("left");
    expect(p.avatarX).toBeGreaterThan(300);
  });

  it("validates every tutorial step has EN & HI VoiceStudio audio keys", () => {
    expect(TUTORIAL_STEPS.length).toBeGreaterThanOrEqual(5);
    for (const step of TUTORIAL_STEPS) {
      expect(step.targetId.length).toBeGreaterThan(0);
      expect(step.titleEn.length).toBeGreaterThan(0);
      expect(step.titleHi.length).toBeGreaterThan(0);
      expect(NARRATION_CATALOG[step.narrationKey].en.length).toBeGreaterThan(10);
      expect(NARRATION_CATALOG[step.narrationKey].hi.length).toBeGreaterThan(10);
    }
  });
});
