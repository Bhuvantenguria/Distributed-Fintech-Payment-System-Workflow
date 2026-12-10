import { NarrationKey } from "../simulation/narrationCatalog";

export type CompanionGesture =
  | "idle"
  | "hover"
  | "fly"
  | "land"
  | "wave"
  | "point"
  | "explain"
  | "brace"
  | "deflect"
  | "charge"
  | "kamehameha"
  | "celebrate"
  | "thumbsUp";

export type CompanionActionEvent =
  | "scenario-selected"
  | "step-advanced"
  | "ledger-tab-opened"
  | "custom-builder-opened";

export type CompanionStatus = "idle" | "running" | "paused" | "completed";
export type CompanionMode = "tour" | "follow";

export interface TutorialStep {
  id: string;
  targetId: string;
  titleEn: string;
  titleHi: string;
  promptEn: string;
  promptHi: string;
  actionHintEn?: string;
  actionHintHi?: string;
  gesture: CompanionGesture;
  narrationKey: NarrationKey;
  waitForAction?: CompanionActionEvent;
}

export type PointDirection = "left" | "right" | "up" | "down";

export interface CompanionPlacement {
  avatarX: number;
  avatarY: number;
  bubbleX: number;
  bubbleY: number;
  bubbleWidth: number;
  pointDirection: PointDirection;
  isMobile: boolean;
}
