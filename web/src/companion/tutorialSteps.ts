import { TutorialStep } from "./types";

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: "tour-welcome",
    targetId: "header-brand",
    titleEn: "Welcome to the Fintech Saga!",
    titleHi: "फिनटेक सागा में स्वागत है!",
    promptEn:
      "Hey! I'm your Saiyan Architect guide. I'll fly across the app and show you how 5 microservices keep money safe.",
    promptHi:
      "नमस्ते! मैं आपका सैयान आर्किटेक्ट गाइड हूँ। मैं पूरे ऐप में उड़कर दिखाऊंगा कि 5 माइक्रोसर्विसेज़ पैसे को कैसे सुरक्षित रखती हैं।",
    gesture: "wave",
    narrationKey: "tour-welcome",
  },
  {
    id: "tour-pick-scenario",
    targetId: "scenario-picker",
    titleEn: "1. Choose a Payment Scenario",
    titleHi: "1. एक पेमेंट सिनेरियो चुनें",
    promptEn:
      "Click any scenario pill here (try Happy Path or Double-Spend) to load a distributed workflow.",
    promptHi:
      "किसी भी सिनेरियो बटन पर क्लिक करें (जैसे Happy Path या Double-Spend) ताकि रियल फ्लो लोड हो।",
    actionHintEn: "Click any scenario pill above to continue",
    actionHintHi: "आगे बढ़ने के लिए ऊपर किसी सिनेरियो पर क्लिक करें",
    gesture: "point",
    narrationKey: "tour-pick-scenario",
    waitForAction: "scenario-selected",
  },
  {
    id: "tour-click-next",
    targetId: "playback-next",
    titleEn: "2. Trigger the Next Step",
    titleHi: "2. अगला स्टेप चलाएं",
    promptEn:
      "Now click Next (or Auto-Play) to watch the request pass JWT validation, Redis rate limiting, and Postgres Outbox!",
    promptHi:
      "अब Next (या Auto-Play) दबाएं और देखें कि रिक्वेस्ट JWT, Redis और Outbox से कैसे गुजरती है!",
    actionHintEn: "Click Next or Auto-Play to advance",
    actionHintHi: "आगे बढ़ने के लिए Next या Auto-Play दबाएं",
    gesture: "point",
    narrationKey: "tour-click-next",
    waitForAction: "step-advanced",
  },
  {
    id: "tour-watch-pipeline",
    targetId: "active-service-node",
    titleEn: "3. Watch the Active Microservice",
    titleHi: "3. सक्रिय माइक्रोसर्विस देखें",
    promptEn:
      "I automatically lock onto whichever microservice is currently executing HTTP calls, row locks, or Kafka events.",
    promptHi:
      "जो भी माइक्रोसर्विस अभी HTTP कॉल, लॉक या काफ्का इवेंट चला रही है, मैं सीधे उसके पास उड़कर उसे समझाता हूँ।",
    gesture: "explain",
    narrationKey: "tour-watch-pipeline",
  },
  {
    id: "tour-check-ledger",
    targetId: "db-ledger-tab",
    titleEn: "4. Verify Double-Entry Bookkeeping",
    titleHi: "4. डबल-एंट्री लेज़र जांचें",
    promptEn:
      "Click the Double-Entry Ledger tab here to inspect balanced DEBIT and CREDIT rows in ledger_db.",
    promptHi:
      "ledger_db में बराबर DEBIT और CREDIT एंट्री देखने के लिए Double-Entry Ledger टैब पर क्लिक करें।",
    actionHintEn: "Click Double-Entry Ledger tab to continue",
    actionHintHi: "आगे बढ़ने के लिए Double-Entry Ledger टैब दबाएं",
    gesture: "point",
    narrationKey: "tour-check-ledger",
    waitForAction: "ledger-tab-opened",
  },
  {
    id: "tour-custom-builder",
    targetId: "custom-builder-btn",
    titleEn: "5. Try Chaos & Edge Cases",
    titleHi: "5. एज केस और चाओस टेस्ट करें",
    promptEn:
      "Open Custom Builder anytime to simulate Redis outages, Kafka downtime, or spoofed X-USER-ID attacks!",
    promptHi:
      "Redis आउटेज, Kafka क्रैश या नकली X-USER-ID अटैक टेस्ट करने के लिए Custom Builder खोलें!",
    actionHintEn: "Click Custom Builder (or Skip) to finish",
    actionHintHi: "पूरा करने के लिए Custom Builder दबाएं (या Skip करें)",
    gesture: "point",
    narrationKey: "tour-custom-builder",
    waitForAction: "custom-builder-opened",
  },
  {
    id: "tour-complete",
    targetId: "header-brand",
    titleEn: "Power Level 9001 — Ready!",
    titleHi: "पावर लेवल 9001 — तैयार!",
    promptEn:
      "Tour complete! Keep stepping through any scenario—I will fly along with each service and narrate every step.",
    promptHi:
      "टूर पूरा हुआ! अब आप किसी भी सिनेरियो को चलाएं—मैं हर सर्विस के साथ उड़कर हर स्टेप समझाऊंगा।",
    gesture: "kamehameha",
    narrationKey: "tour-complete",
  },
];
