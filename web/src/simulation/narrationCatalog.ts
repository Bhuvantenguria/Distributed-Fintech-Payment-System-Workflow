export type NarrationKey =
  | "client-submit"
  | "gateway-jwt"
  | "security-blocked"
  | "redis-outage-503"
  | "redis-permit"
  | "payment-outbox-tx"
  | "kafka-offline-outbox"
  | "kafka-recover-publish"
  | "outbox-publish"
  | "ledger-lock"
  | "ledger-reject"
  | "payment-failed"
  | "notify-failed"
  | "ledger-double-entry"
  | "payment-completed"
  | "notify-completed"
  | "idempotent-replay"
  | "idempotent-conflict"
  | "race-arrive"
  | "race-lock"
  | "race-commit"
  | "race-reject"
  | "redis-down-split"
  | "ledger-db-fallback"
  | "stuck-detected"
  | "stuck-query-ledger"
  | "stuck-recovered"
  | "tour-welcome"
  | "tour-pick-scenario"
  | "tour-click-next"
  | "tour-watch-pipeline"
  | "tour-check-ledger"
  | "tour-custom-builder"
  | "tour-complete";

export interface BilingualNarration {
  en: string;
  hi: string;
  purposeHi: string;
  exampleHi: string;
}

export const NARRATION_CATALOG: Record<NarrationKey, BilingualNarration> = {
  "client-submit": {
    en: "The client starts the payment with a JWT token and a unique idempotency key so retries never double-charge.",
    hi: "क्लाइंट जेडब्ल्यूटी टोकन और एक यूनिक आइडेंपोटेंसी की के साथ पेमेंट शुरू करता है, ताकि रीट्राई पर दो बार पैसे न कटें।",
    purposeHi: "पेमेंट को सुरक्षित तरीके से शुरू करने के लिए लॉगिन टोकन और एक यूनिक रसीद नंबर भेजा जाता है।",
    exampleHi: "लिफ्ट में कमजोर नेटवर्क होने पर ऑर्डर आईडी साथ जाती है, ताकि दो बार बटन दबने पर भी चार्ज एक ही बार लगे।",
  },
  "gateway-jwt": {
    en: "API Gateway strips any fake user headers, verifies the JWT signature, and injects the trusted user identity.",
    hi: "एपीआई गेटवे नकली यूज़र हेडर हटाकर जेडब्ल्यूटी सिग्नेचर जांचता है और भरोसेमंद यूज़र आईडी आगे भेजता है।",
    purposeHi: "दरवाजे पर ही असली पहचान की पुष्टि करना और क्लाइंट के भेजे नकली हेडर हटाना।",
    exampleHi: "बैंक गार्ड आपकी जैकेट पर चिपका नकली नाम-टैग उतारकर असली पासपोर्ट जांचता है।",
  },
  "security-blocked": {
    en: "Danger blocked! Payment Controller detected that the sender ID does not match the JWT user and returned 403 Forbidden.",
    hi: "खतरा रोका गया! पेमेंट कंट्रोलर ने पकड़ लिया कि सेंडर आईडी टोकन से मेल नहीं खाती और रिक्वेस्ट ब्लॉक कर दी।",
    purposeHi: "यह सुनिश्चित करना कि कोई यूज़र किसी दूसरे के खाते से पैसे न भेज सके।",
    exampleHi: "अपना आईडी दिखाने के बाद भी अगर पर्ची पर किसी और का खाता लिखा हो, तो कैशियर तुरंत मना कर देता है।",
  },
  "redis-outage-503": {
    en: "Alert! Redis is unreachable, so the Gateway fails closed with HTTP 503 instead of letting unthrottled payments through.",
    hi: "अलर्ट! रेडिस बंद है, इसलिए गेटवे बिना रेट लिमिट के पेमेंट जाने देने के बजाय 503 एरर से सुरक्षा लॉक लगा देता है।",
    purposeHi: "रेडिस डाउन होने पर पेमेंट क्रिएशन API को बाढ़ जैसे ट्रैफिक से सुरक्षित रखना।",
    exampleHi: "बैंक के एंट्री गेट का टर्नस्टाइल खराब हो जाए तो सुरक्षा के लिए ट्रांसफर काउंटर अस्थायी रूप से बंद कर दिया जाता है।",
  },
  "redis-permit": {
    en: "Redis responded to ping and consumed one token from the user's rate-limit bucket, allowing the request through.",
    hi: "रेडिस ने पिंग का जवाब दिया और यूज़र के टोकन बकेट से एक टोकन काटकर रिक्वेस्ट को आगे बढ़ने दिया।",
    purposeHi: "प्रत्येक यूज़र की रिक्वेस्ट स्पीड को नियंत्रित कर डाउनस्ट्रीम डेटाबेस को बचाना।",
    exampleHi: "जैसे 5-पंच वाले एक्सप्रेस पास में से एक पंच काटना, ताकि एक साथ बहुत सारी रिक्वेस्ट सिस्टम को जाम न करें।",
  },
  "payment-outbox-tx": {
    en: "Payment and Outbox event are committed inside the exact same PostgreSQL transaction, eliminating dual-write bugs.",
    hi: "पेमेंट और आउटबॉक्स इवेंट एक ही पोस्टग्रेस ट्रांज़ैक्शन में सेव होते हैं, जिससे डेटा खोने का खतरा खत्म हो जाता है।",
    purposeHi: "पेमेंट रिकॉर्ड और काफ्का इवेंट को एक साथ सेव करना ताकि कोई भी आधी-अधूरी स्थिति न बने।",
    exampleHi: "चेक लिखकर उसी समय डिलीवरी स्लिप को लॉक्ड आउटबॉक्स ट्रे में रखना, भले ही कूरियर वैन अभी न आई हो।",
  },
  "kafka-offline-outbox": {
    en: "Kafka is offline! Watch how the Outbox keeps the event safely parked in PostgreSQL with attempt tracking until recovery.",
    hi: "काफ्का अभी ऑफलाइन है! लेकिन आउटबॉक्स टेबल में इवेंट सुरक्षित रखा रहता है और रीट्राई काउंट रिकॉर्ड होता है।",
    purposeHi: "मैसेज ब्रोकर बंद होने पर भी कन्फर्म पेमेंट को खोने से बचाना।",
    exampleHi: "कूरियर वैन खराब होने पर क्लर्क स्लिप फेंकता नहीं, बल्कि ट्रे में संभालकर रख लेता है।",
  },
  "kafka-recover-publish": {
    en: "Kamehameha! Kafka is back online, Outbox Publisher flushes the waiting event, and marks it published after broker acknowledgment.",
    hi: "कामेहामेहा! काफ्का वापस आ गया है, आउटबॉक्स पब्लिशर रुका हुआ इवेंट भेजता है और रसीद मिलने पर पब्लिश मार्क करता है।",
    purposeHi: "काफ्का के ठीक होते ही रुके हुए इवेंट्स को सुरक्षित रूप से डिलीवर करना।",
    exampleHi: "वैन ठीक होते ही क्लर्क रुकी हुई स्लिप भेजता है और साइन की हुई रसीद मिलने पर फाइल बंद करता है।",
  },
  "outbox-publish": {
    en: "Outbox Publisher polls pending rows and sends payments dot created to Kafka, marking published only after acknowledgment.",
    hi: "आउटबॉक्स पब्लिशर पेंडिंग रो पढ़कर काफ्का को इवेंट भेजता है और पक्की रसीद मिलने पर ही उसे पब्लिश मानता है।",
    purposeHi: "सिंक्रोनस HTTP जवाब को असिंक्रोनस काफ्का प्रोसेसिंग से अलग रखना।",
    exampleHi: "ग्राहक को तुरंत प्रोसेसिंग रसीद देकर अंदरूनी बेल्ट के जरिए ट्रांसफर स्लिप आगे भेजना।",
  },
  "ledger-lock": {
    en: "Ledger locks sender and receiver accounts in deterministic UUID order to serialize updates and prevent deadlocks.",
    hi: "लेज़र डेडलॉक से बचने के लिए दोनों खातों को तय यूयूआईडी क्रम में लॉक करता है ताकि बैलेंस सुरक्षित रहे।",
    purposeHi: "एक ही समय होने वाले ट्रांसफर को क्रमबद्ध कर डेटा करप्शन और डेडलॉक रोकना।",
    exampleHi: "दोनों कैशियर नियम बनाते हैं कि हमेशा छोटे नंबर वाली तिजोरी पहले लॉक होगी, ताकि कोई एक-दूसरे का रास्ता न रोके।",
  },
  "ledger-reject": {
    en: "Validation failed! Ledger rejects the transfer with zero balance mutation and zero ledger entries written.",
    hi: "जांच असफल रही! लेज़र बिना किसी बैलेंस बदलाव और बिना किसी एंट्री के ट्रांसफर को सुरक्षित रूप से रद्द कर देता है।",
    purposeHi: "कम बैलेंस या बंद खाते जैसी गलती पर अकाउंटिंग को पूरी तरह साफ रखना।",
    exampleHi: "एटीएम में पैसे कम हों तो मशीन केवल एरर दिखाती है और खाते से एक रुपया भी नहीं काटती।",
  },
  "payment-failed": {
    en: "Payment Saga transitions from processing to failed, storing the failure reason and notifying downstream consumers.",
    hi: "पेमेंट सागा प्रोसेसिंग से फेल्ड स्टेट में जाता है और कारण रिकॉर्ड करके आगे इवेंट भेजता है।",
    purposeHi: "पेमेंट की अंतिम फेल्ड स्थिति को लॉक करना ताकि पुराने मैसेज इसे बदल न सकें।",
    exampleHi: "ऑर्डर ट्रैकर पर 'असफल' लिखकर फाइल बंद करना ताकि पुराना संदेश स्थिति को वापस न पलटे।",
  },
  "notify-failed": {
    en: "Notification Service saves a deduplicated failure alert so the user knows why the payment stopped.",
    hi: "नोटिफिकेशन सर्विस बिना डुप्लीकेट किए यूज़र के लिए असफल पेमेंट का अलर्ट सेव करती है।",
    purposeHi: "ग्राहक को साफ कारण बताना और बार-बार एक ही अलर्ट भेजने से रोकना।",
    exampleHi: "यूज़र को एक बार 'कम बैलेंस के कारण पेमेंट रुका' मैसेज भेजना और दोबारा न भेजना।",
  },
  "ledger-double-entry": {
    en: "Kamehameha! Ledger debits the sender, credits the receiver, writes a balanced debit and credit pair, and evicts the cache.",
    hi: "कामेहामेहा! लेज़र सेंडर से पैसे घटाता है, रिसीवर में जोड़ता है, डेबिट-क्रेडिट जोड़ा लिखता है और कैश साफ करता है।",
    purposeHi: "डबल-एंट्री नियम से पैसे का सटीक और परमाणु हस्तांतरण करना।",
    exampleHi: "एक जार से पैसे निकालकर दूसरे में डालना और साथ ही रजिस्टर में माइनस व प्लस दोनों लिखना।",
  },
  "payment-completed": {
    en: "Payment Service receives ledger confirmation and transitions the saga from processing to completed.",
    hi: "पेमेंट सर्विस लेज़र की पुष्टि पाकर सागा को प्रोसेसिंग से कम्प्लीटेड स्टेट में बदलती है।",
    purposeHi: "लेज़र से पक्की पुष्टि मिलने के बाद ही पेमेंट को सफल घोषित करना।",
    exampleHi: "अकाउंटिंग विभाग से मुहर लगने के बाद ही काउंटर पर बिल को 'पेड' मार्क करना।",
  },
  "notify-completed": {
    en: "Notification is saved and Ledger Reconciliation confirms that opening balance plus credits minus debits equals actual balance!",
    hi: "नोटिफिकेशन सेव हो गया और लेज़र रिकंसिलिएशन साबित करता है कि हर खाते का हिसाब सौ प्रतिशत सही है!",
    purposeHi: "ग्राहक को सूचना देना और गणित से हर खाते के बैलेंस की शुद्धता साबित करना।",
    exampleHi: "सफलता का एसएमएस भेजना और दिन के अंत में रजिस्टर और तिजोरी का मिलान करना।",
  },
  "idempotent-replay": {
    en: "Kamehameha! Identical retry detected with the same idempotency key—returning the existing payment with zero extra charge.",
    hi: "कामेहामेहा! वही आइडेंपोटेंसी की और वही डेटा मिलने पर पुराना पेमेंट वापस किया गया, दोबारा पैसे नहीं कटे।",
    purposeHi: "नेटवर्क रीट्राई होने पर ग्राहक को दो बार चार्ज होने से बचाना।",
    exampleHi: "वाई-फाई झपकने से दो बार सबमिट दब जाए तो सर्वर पुरानी रसीद ही वापस दिखा देता है।",
  },
  "idempotent-conflict": {
    en: "Conflict blocked! Reusing an old idempotency key with a modified amount triggers HTTP 409 Conflict.",
    hi: "गड़बड़ी पकड़ी गई! पुरानी आइडेंपोटेंसी की पर बदली हुई रकम भेजने से सिस्टम 409 कॉन्फ्लिक्ट देकर रोक देता है।",
    purposeHi: "एक ही की का इस्तेमाल कर डेटा से छेड़छाड़ या गलती से अलग पेमेंट होने से रोकना।",
    exampleHi: "कॉफी की पुरानी रसीद नंबर से महंगी मशीन खरीदने की कोशिश करने पर कैशियर तुरंत रोक देता है।",
  },
  "race-arrive": {
    en: "Double-spend threat! Two concurrent eight-hundred-rupee payments arrive simultaneously for a one-thousand-rupee balance.",
    hi: "डबल-स्पेंड खतरा! एक हज़ार के बैलेंस पर एक ही मिलीसेकंड में आठ-आठ सौ रुपये के दो पेमेंट एक साथ आ गए हैं।",
    purposeHi: "दिखाना कि समानांतर रिक्वेस्ट आने पर रेस कंडीशन कैसे पैदा होती है।",
    exampleHi: "संयुक्त खाते में एक हज़ार रुपये होने पर दो लोग एक साथ आठ-आठ सौ का कार्ड स्वाइप करें।",
  },
  "race-lock": {
    en: "PostgreSQL row lock engaged! Thread one holds the account lock while thread two waits safely at the database.",
    hi: "पोस्टग्रेस रो लॉक लग गया! पहला थ्रेड लॉक पकड़कर काम करता है जबकि दूसरा डेटाबेस पर सुरक्षित इंतजार करता है।",
    purposeHi: "डेटाबेस लॉकिंग से दोनों थ्रेड्स को एक साथ पुराना बैलेंस पढ़ने से रोकना।",
    exampleHi: "तिजोरी की एक ही चाबी होने से दूसरा कैशियर बाहर इंतजार करता है जब तक पहला काम पूरा न करे।",
  },
  "race-commit": {
    en: "Kamehameha! Payment A commits, lowering the balance to two hundred rupees and releasing the lock for payment B.",
    hi: "कामेहामेहा! पेमेंट ए सफलतापूर्वक सेव हुआ, बैलेंस दो सौ रुपये बचा और दूसरे थ्रेड के लिए लॉक खुल गया।",
    purposeHi: "पहले ट्रांसफर को पक्का कर नया बैलेंस अपडेट करना ताकि अगला थ्रेड ताजा रकम देखे।",
    exampleHi: "पहला कैशियर आठ सौ निकालकर बोर्ड पर दो सौ लिखता है और चाबी दूसरे को देता है।",
  },
  "race-reject": {
    en: "Payment B reads the updated two-hundred-rupee balance and fails cleanly—zero negative balance, zero double-spend!",
    hi: "पेमेंट बी ने नया दो सौ रुपये बैलेंस पढ़ा और सुरक्षित रूप से फेल हो गया—न माइनस बैलेंस, न डबल खर्च!",
    purposeHi: "एक साथ आने वाले ट्रैफिक में भी बैलेंस को माइनस में जाने से बचाना।",
    exampleHi: "दूसरा कैशियर बोर्ड पर दो सौ देखकर आठ सौ निकालने से साफ मना कर देता है।",
  },
  "redis-down-split": {
    en: "Redis just went down! Watch how write traffic fails closed for safety while read queries stay available.",
    hi: "रेडिस अभी बंद हो गया! देखिए कैसे पेमेंट लिखने का रास्ता सुरक्षा के लिए रुकता है जबकि पढ़ना चालू रहता है।",
    purposeHi: "राइट सुरक्षा और रीड उपलब्धता के लिए अलग-अलग फॉल्ट नीतियां दिखाना।",
    exampleHi: "बिल्डिंग का कार्ड स्कैनर खराब होने पर तिजोरी लॉक कर दी जाती है, पर प्रिंटेड रिपोर्ट देखी जा सकती है।",
  },
  "ledger-db-fallback": {
    en: "Kamehameha! Ledger read gracefully falls back to PostgreSQL and returns 200 OK even though Redis is offline.",
    hi: "कामेहामेहा! रेडिस बंद होने पर भी लेज़र रीड सीधे पोस्टग्रेस से डेटा लाकर 200 ओके जवाब देता है।",
    purposeHi: "कैश फेल होने पर भी यूज़र्स को उनका बैलेंस और इतिहास देखने देना।",
    exampleHi: "शॉर्टकट व्हाइटबोर्ड न होने पर क्लर्क मुख्य फाइल कैबिनेट खोलकर सही जानकारी दे देता है।",
  },
  "stuck-detected": {
    en: "Alert! A completion event was dropped, leaving the payment stuck in processing beyond the timeout threshold.",
    hi: "अलर्ट! कम्प्लीशन इवेंट खो जाने से पेमेंट तय समय के बाद भी प्रोसेसिंग स्थिति में अटका हुआ है।",
    purposeHi: "अटके हुए पेमेंट को पहचानना बिना गलत तरीके से फेल घोषित किए।",
    exampleHi: "कूरियर की रसीद रास्ते में खो जाए तो डेस्क बिना पूछे ग्राहक को 'फेल' नहीं बताती।",
  },
  "stuck-query-ledger": {
    en: "Recovery job calls Ledger Service's internal endpoint to learn the ground truth—and discovers the transfer already succeeded!",
    hi: "रिकवरी जॉब सीधे लेज़र के इंटरनल API से सच पूछता है और पता चलता है कि पैसे पहले ही ट्रांसफर हो चुके हैं!",
    purposeHi: "असली मनी रिकॉर्ड यानी लेज़र से पूछकर सही स्थिति का पता लगाना।",
    exampleHi: "मैनेजर सीधे तिजोरी कमरे में फोन कर पूछता है कि क्या पेमेंट सच में पूरा हुआ था।",
  },
  "stuck-recovered": {
    en: "Kamehameha! Recovery syncs the payment to completed and delivers the notification without ever double-debiting!",
    hi: "कामेहामेहा! रिकवरी ने बिना दोबारा पैसे काटे पेमेंट को कम्प्लीटेड किया और नोटिफिकेशन भी भेज दिया!",
    purposeHi: "अटके सागा को सुरक्षित तरीके से पूरा करना ताकि हिसाब और स्थिति दोनों मेल खाएं।",
    exampleHi: "मैनेजर रसीद को 'कम्प्लीट' करके एसएमएस भेजता है और खाते से दोबारा पैसे नहीं काटता।",
  },
  "tour-welcome": {
    en: "Hey! I am your Saiyan Architect companion! Let me fly across the interface and guide you through how this payment system works.",
    hi: "नमस्ते! मैं आपका सैयान आर्किटेक्ट गाइड हूँ! आइए मेरे साथ उड़कर देखें कि यह पेमेंट सिस्टम अंदर से कैसे काम करता है।",
    purposeHi: "इंटरैक्टिव वॉकथ्रू शुरू करना।",
    exampleHi: "एक गेम गाइड की तरह हर बटन और डेटाबेस को लाइव दिखाना।",
  },
  "tour-pick-scenario": {
    en: "First, pick any scenario pill here—try Happy Path or Double-Spend to load a real distributed transaction trace!",
    hi: "सबसे पहले यहाँ से कोई भी सिनेरियो चुनें—जैसे हैप्पी पाथ या डबल-स्पेंड, ताकि असली ट्रांज़ैक्शन ट्रेस लोड हो सके!",
    purposeHi: "एक वास्तविक पेमेंट परिदृश्य चुनना।",
    exampleHi: "जैसे किसी बैंक लेनदेन का टेस्ट केस चुनना।",
  },
  "tour-click-next": {
    en: "Awesome! Now click Next or Auto-Play here to send the payment flying through the microservices pipeline.",
    hi: "शानदार! अब पेमेंट को माइक्रोसर्विसेज़ पाइपलाइन में आगे बढ़ाने के लिए नेक्स्ट या ऑटो-प्ले पर क्लिक करें।",
    purposeHi: "पेमेंट को एक-एक स्टेप आगे चलाना।",
    exampleHi: "हर पड़ाव पर डेटा का सफर देखना।",
  },
  "tour-watch-pipeline": {
    en: "Look right here! I am hovering over the active microservice—watch how the glowing highlight follows every HTTP and Kafka hop.",
    hi: "यहाँ देखें! मैं अभी सक्रिय माइक्रोसर्विस के ऊपर हूँ—देखिए कैसे चमकती रोशनी हर काफ्का और HTTP कॉल का पीछा करती है।",
    purposeHi: "सक्रिय सर्विस और नेटवर्क कॉल को लाइव ट्रैक करना।",
    exampleHi: "जैसे नक्शे पर कूरियर की लाइव लोकेशन देखना।",
  },
  "tour-check-ledger": {
    en: "Now click the Double-Entry Ledger tab below to verify that every debit matches an equal credit in PostgreSQL!",
    hi: "अब नीचे डबल-एंट्री लेज़र टैब पर क्लिक करें और देखें कि हर डेबिट के बराबर क्रेडिट दर्ज हुआ है!",
    purposeHi: "पोस्टग्रेस में डबल-एंट्री बहीखाता सत्यापित करना।",
    exampleHi: "डेबिट और क्रेडिट का तराजू हमेशा बराबर देखना।",
  },
  "tour-custom-builder": {
    en: "Want to break things safely? Click Custom Builder to simulate Redis outages, Kafka crashes, or spoofed security headers!",
    hi: "सिस्टम की ताकत परखनी है? कस्टम बिल्डर खोलकर रेडिस आउटेज, काफ्का क्रैश या फेक हेडर अटैक टेस्ट करें!",
    purposeHi: "खुद के कस्टम नियम और फेलियर टेस्ट करना।",
    exampleHi: "खुद कमान संभालकर सिस्टम को अलग-अलग खतरों में परखना।",
  },
  "tour-complete": {
    en: "Kamehameha! You have mastered the architecture! Keep stepping through any scenario and I will fly along to explain every step.",
    hi: "कामेहामेहा! आपने पूरा आर्किटेक्चर समझ लिया है! अब कोई भी सिनेरियो चलाएं, मैं हर स्टेप पर आपके साथ उड़कर समझाऊंगा।",
    purposeHi: "गाइडेड टूर पूरा करना और फ्री-एक्सप्लोर मोड शुरू करना।",
    exampleHi: "अब आप खुद किसी भी स्टेप पर क्लिक करके पूरी जानकारी सुन सकते हैं।",
  },
};
