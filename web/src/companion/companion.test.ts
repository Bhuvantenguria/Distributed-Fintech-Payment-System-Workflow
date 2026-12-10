import { describe, expect, it } from "vitest";
import { NARRATION_CATALOG } from "../simulation/narrationCatalog";
import { computeAvatarFlightPosition, RectLike } from "./placement";
import { TUTORIAL_STEPS } from "./tutorialSteps";

function overlaps(a: RectLike, b: RectLike): boolean {
  return !(
    a.right <= b.left ||
    a.left >= b.right ||
    a.bottom <= b.top ||
    a.top >= b.bottom
  );
}

describe("Flying avatar placement and tutorial catalog", () => {
  it("flies only the character without overlapping target or viewport bounds", () => {
    const viewports = [
      { w: 1440, h: 900, target: { left: 100, top: 200, right: 420, bottom: 280, width: 320, height: 80 } },
      { w: 768, h: 1024, target: { left: 480, top: 300, right: 740, bottom: 380, width: 260, height: 80 } },
      { w: 375, h: 812, target: { left: 16, top: 200, right: 359, bottom: 270, width: 343, height: 70 } },
      { w: 375, h: 812, target: { left: 16, top: 440, right: 359, bottom: 520, width: 343, height: 80 } },
    ];

    for (const vp of viewports) {
      const f = computeAvatarFlightPosition(vp.target, vp.w, vp.h);
      const avatarRect: RectLike = {
        left: f.avatarX,
        top: f.avatarY,
        right: f.avatarX + f.avatarSize,
        bottom: f.avatarY + f.avatarSize,
        width: f.avatarSize,
        height: f.avatarSize,
      };
      expect(overlaps(vp.target, avatarRect)).toBe(false);
      expect(f.avatarX).toBeGreaterThanOrEqual(12);
      expect(f.avatarX + f.avatarSize).toBeLessThanOrEqual(vp.w - 12);
      expect(f.avatarY).toBeGreaterThanOrEqual(12);
    }
  });

  it("points left when flying to the right side of a target", () => {
    const f = computeAvatarFlightPosition(
      { left: 40, top: 240, right: 300, bottom: 320, width: 260, height: 80 },
      1280,
      800,
    );
    expect(f.pointDirection).toBe("left");
    expect(f.avatarX).toBeGreaterThan(300);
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
