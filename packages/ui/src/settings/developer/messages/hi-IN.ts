/** डेवलपर मोड और सेटिंग्स > डेवलपर > प्रॉम्प्ट (docs/anet/developer-mode.rst)। कुंजियाँ en-US.ts के समान हैं। */
export const developerMessagesHiIN: Record<string, string> = {
  "settings.sidebar.group.developer": "डेवलपर",
  "settings.developer.indicator": "डेवलपर मोड",

  "settings.developer.mode.heading": "डेवलपर मोड",
  "settings.developer.mode.title": "डेवलपर मोड",
  "settings.developer.mode.description":
    "सेटिंग्स > डेवलपर > प्रॉम्प्ट दिखाता है, जहाँ ANet One द्वारा किसी मॉडल को भेजे जाने वाले प्रत्येक प्रॉम्प्ट को देखा और बदला जा सकता है। सहेजा गया परिवर्तन अगले अनुरोध से लागू होता है।",
  "settings.developer.mode.off":
    "बंद होने पर प्रॉम्प्ट पृष्ठ छिपा रहता है। सहेजे गए प्रॉम्प्ट ओवरराइड तब तक प्रभावी रहते हैं जब तक उनके डिफ़ॉल्ट पुनर्स्थापित नहीं किए जाते।",
  "settings.developer.mode.openPrompts": "प्रॉम्प्ट खोलें",
  "settings.developer.mode.saveFailed": "डेवलपर मोड नहीं बदला जा सका। फिर से प्रयास करें।",

  "settings.developer.enable.title": "डेवलपर मोड चालू करें?",
  "settings.developer.enable.intro":
    "डेवलपर मोड एजेंटों को निर्देशित करने वाले प्रॉम्प्ट बदलने की अनुमति देता है। आगे बढ़ने से पहले निम्नलिखित प्रभावों पर विचार करें।",
  "settings.developer.enable.risk.safeguards":
    "संपादित प्रॉम्प्ट एजेंटों के कार्य बदलते हैं और उनके सुरक्षा उपाय हटा सकते हैं, जिनमें अनुमति संबंधी भाषा और अविश्वसनीय सामग्री को चिह्नित करना शामिल है।",
  "settings.developer.enable.risk.files":
    "प्रॉम्प्ट ओवरराइड इस उपयोगकर्ता खाते की प्रोफ़ाइल में सादे पाठ की फ़ाइलों के रूप में संग्रहीत होते हैं। इस उपयोगकर्ता के रूप में चलने वाला कोई भी प्रोग्राम उन्हें बदल सकता है, और एजेंट उनका पालन करते हैं।",
  "settings.developer.enable.risk.providers":
    "प्रत्येक अनुरोध के साथ प्रॉम्प्ट कॉन्फ़िगर किए गए मॉडल प्रदाताओं को भेजे जाते हैं।",
  "settings.developer.enable.risk.audience": "डेवलपर मोड उन लोगों के लिए है जो इन प्रभावों को समझते हैं।",
  "settings.developer.enable.confirm": "मैं इन प्रभावों को समझता/समझती हूँ।",
  "settings.developer.enable.action": "डेवलपर मोड चालू करें",
  "settings.developer.enable.cancel": "रद्द करें",

  "settings.developer.disable.title": "डेवलपर मोड बंद करें?",
  "settings.developer.disable.description":
    "प्रॉम्प्ट पृष्ठ छिप जाएगा। जब तक सभी डिफ़ॉल्ट पुनर्स्थापित नहीं किए जाते, सहेजे गए प्रॉम्प्ट ओवरराइड प्रभावी रहते हैं।",
  "settings.developer.disable.count":
    "{count, plural, one {# प्रॉम्प्ट ओवरराइड सहेजा गया है।} other {# प्रॉम्प्ट ओवरराइड सहेजे गए हैं।}}",
  "settings.developer.disable.restoreAll": "सभी डिफ़ॉल्ट पुनर्स्थापित करें",
  "settings.developer.disable.restoreAllHint":
    "सभी सहेजे गए प्रॉम्प्ट ओवरराइड हटाता है। एजेंट अगले अनुरोध से डिफ़ॉल्ट प्रॉम्प्ट का उपयोग करते हैं।",
  "settings.developer.disable.action": "डेवलपर मोड बंद करें",
  "settings.developer.disable.cancel": "रद्द करें",
  "settings.developer.disable.restoreFailed":
    "डेवलपर मोड बंद कर दिया गया, लेकिन डिफ़ॉल्ट पुनर्स्थापित नहीं किए जा सके। ओवरराइड सहेजे हुए हैं।",

  "settings.developer.prompts.title": "प्रॉम्प्ट",
  "settings.developer.prompts.intro":
    "ANet One द्वारा किसी मॉडल को भेजा गया या मॉडल के संदर्भ में लिखा गया प्रत्येक प्रॉम्प्ट यहाँ सूचीबद्ध है। सहेजा गया परिवर्तन ओवरराइड फ़ाइल के रूप में संग्रहीत होता है और अगले अनुरोध से लागू होता है। ओवरराइड का समूह बदलने पर सत्र अपना संग्रहीत सिस्टम प्रॉम्प्ट फिर से बनाते हैं।",
  "settings.developer.prompts.directory": "ओवरराइड फ़ाइलें {path} में संग्रहीत हैं।",
  "settings.developer.prompts.search": "प्रॉम्प्ट खोजें",
  "settings.developer.prompts.empty": "कोई प्रॉम्प्ट खोज से मेल नहीं खाता।",
  "settings.developer.prompts.loading": "प्रॉम्प्ट लोड हो रहे हैं।",
  "settings.developer.prompts.loadFailed": "प्रॉम्प्ट पढ़े नहीं जा सके।",
  "settings.developer.prompts.retry": "फिर से प्रयास करें",
  "settings.developer.prompts.select": "देखने के लिए कोई प्रॉम्प्ट चुनें।",
  "settings.developer.prompts.summary":
    "{count, plural, one {# प्रॉम्प्ट} other {# प्रॉम्प्ट}}, {overrides, plural, one {# ओवरराइड} other {# ओवरराइड}}",

  "settings.developer.prompts.component.system": "सिस्टम प्रॉम्प्ट",
  "settings.developer.prompts.component.context": "संदर्भ सूचनाएँ",
  "settings.developer.prompts.component.reminders": "अनुस्मारक और सूचनाएँ",
  "settings.developer.prompts.component.subagents": "सबएजेंट",
  "settings.developer.prompts.component.workflows": "वर्कफ़्लो",
  "settings.developer.prompts.component.tools": "टूल विवरण",
  "settings.developer.prompts.component.compaction": "संक्षेपण और सारांश",
  "settings.developer.prompts.component.memory": "मेमोरी",
  "settings.developer.prompts.component.utility": "शीर्षक और जनित पाठ",
  "settings.developer.prompts.component.desktop": "डेस्कटॉप और सेवाएँ",
  "settings.developer.prompts.component.skills": "बंडल किए गए कौशल",

  "settings.developer.prompts.state.default": "डिफ़ॉल्ट",
  "settings.developer.prompts.state.overridden": "ओवरराइड किया गया",
  "settings.developer.prompts.state.earlier": "पिछले डिफ़ॉल्ट पर आधारित",
  "settings.developer.prompts.state.unknownBase": "ओवरराइड किया गया, आधार दर्ज नहीं",
  "settings.developer.prompts.state.notApplied": "लागू नहीं",
  "settings.developer.prompts.state.unsaved": "बिना सहेजे परिवर्तन",
  "settings.developer.prompts.state.readOnly": "केवल पढ़ने योग्य",

  "settings.developer.prompts.id": "आईडी",
  "settings.developer.prompts.usedIn": "जहाँ उपयोग होता है",
  "settings.developer.prompts.placeholders": "प्लेसहोल्डर",
  "settings.developer.prompts.placeholdersNone": "इस प्रॉम्प्ट में कोई प्लेसहोल्डर नहीं है।",
  "settings.developer.prompts.placeholdersHint":
    "प्लेसहोल्डर {example} के रूप में लिखा जाता है और प्रॉम्प्ट बनाते समय उसके मान से बदल दिया जाता है। ओवरराइड में प्रॉम्प्ट के सभी प्लेसहोल्डर होने चाहिए और कोई अन्य नहीं।",

  "settings.developer.prompts.notice.earlier":
    "यह ओवरराइड पिछले डिफ़ॉल्ट के आधार पर सहेजा गया था, और तब से डिफ़ॉल्ट बदल गया है। ओवरराइड रखने से पहले संस्करणों की तुलना करें।",
  "settings.developer.prompts.notice.unknownBase":
    "इस ओवरराइड फ़ाइल में हेडर नहीं है, इसलिए यह जिस डिफ़ॉल्ट पर आधारित था वह ज्ञात नहीं है।",
  "settings.developer.prompts.notice.notApplied":
    "यह ओवरराइड लागू नहीं है क्योंकि इसके प्लेसहोल्डर प्रॉम्प्ट से मेल नहीं खाते। सुधार होने तक डिफ़ॉल्ट पाठ का उपयोग होता है।",

  "settings.developer.prompts.view.edit": "संपादित करें",
  "settings.developer.prompts.view.diff": "डिफ़ॉल्ट से परिवर्तन",
  "settings.developer.prompts.view.default": "डिफ़ॉल्ट पाठ",
  "settings.developer.prompts.view.threeWay": "त्रि-पक्षीय तुलना",
  "settings.developer.prompts.threeWay.defaultChanges": "संपादन के समय का डिफ़ॉल्ट बनाम वर्तमान डिफ़ॉल्ट",
  "settings.developer.prompts.threeWay.overrideChanges": "संपादन के समय का डिफ़ॉल्ट बनाम ओवरराइड",
  "settings.developer.prompts.threeWay.current": "वर्तमान डिफ़ॉल्ट बनाम ओवरराइड",
  "settings.developer.prompts.threeWay.unavailable":
    "संपादन के समय का डिफ़ॉल्ट संग्रहीत नहीं किया गया, इसलिए केवल वर्तमान डिफ़ॉल्ट और ओवरराइड की तुलना की जा सकती है।",
  "settings.developer.prompts.noChanges": "पाठ डिफ़ॉल्ट के समान है।",
  "settings.developer.prompts.editor": "प्रॉम्प्ट पाठ",

  "settings.developer.prompts.missing": "अनुपस्थित प्लेसहोल्डर: {names}।",
  "settings.developer.prompts.unknown": "अज्ञात प्लेसहोल्डर: {names}।",
  "settings.developer.prompts.invalid":
    "ओवरराइड सहेजा नहीं गया क्योंकि इसके प्लेसहोल्डर प्रॉम्प्ट से मेल नहीं खाते।",

  "settings.developer.prompts.save": "सहेजें",
  "settings.developer.prompts.discard": "परिवर्तन त्यागें",
  "settings.developer.prompts.restore": "डिफ़ॉल्ट पुनर्स्थापित करें",
  "settings.developer.prompts.saved": "सहेजा गया। परिवर्तन अगले अनुरोध से लागू होता है।",
  "settings.developer.prompts.savedDefault":
    "सहेजा गया। पाठ डिफ़ॉल्ट के समान है, इसलिए कोई ओवरराइड नहीं रखा गया।",
  "settings.developer.prompts.restored": "डिफ़ॉल्ट पुनर्स्थापित किया गया। यह अगले अनुरोध से लागू होता है।",
  "settings.developer.prompts.saveFailed": "ओवरराइड सहेजा नहीं जा सका।",
  "settings.developer.prompts.restoreFailed": "डिफ़ॉल्ट पुनर्स्थापित नहीं किया जा सका।",
  "settings.developer.prompts.restoreConfirm.title": "डिफ़ॉल्ट पाठ पुनर्स्थापित करें?",
  "settings.developer.prompts.restoreConfirm.description":
    "इस प्रॉम्प्ट का सहेजा गया ओवरराइड हटा दिया जाएगा। डिफ़ॉल्ट पाठ अगले अनुरोध से लागू होता है।",
  "settings.developer.prompts.restoreConfirm.action": "डिफ़ॉल्ट पुनर्स्थापित करें",
  "settings.developer.prompts.restoreConfirm.cancel": "रद्द करें",

  "settings.developer.prompts.skills.intro":
    "बंडल किए गए कौशल ऐसे निर्देश हैं जिन्हें एजेंट किसी कार्य की आवश्यकता होने पर लोड करते हैं। वे यहाँ केवल पढ़ने के लिए दिखाए जाते हैं और प्रॉम्प्ट ओवरराइड से नहीं बदलते।",
  "settings.developer.prompts.skills.overrideNote":
    "{path} में रखा गया समान नाम वाला कौशल, एजेंट द्वारा नाम से अनुरोध किए जाने पर बंडल किए गए कौशल से पहले मिलता है। बंडल किया गया कौशल अपने पूर्ण नाम से उपलब्ध रहता है।",
  "settings.developer.prompts.skills.openFolder": "फ़ोल्डर में खोलें",
  "settings.developer.prompts.skills.openFailed": "फ़ोल्डर खोला नहीं जा सका।",
  "settings.developer.prompts.skills.noWorkspace":
    "बंडल किए गए कौशल वर्तमान वर्कस्पेस के लिए सूचीबद्ध होते हैं। उन्हें सूचीबद्ध करने के लिए कोई वर्कस्पेस खोलें।",
  "settings.developer.prompts.skills.empty": "कोई बंडल किया गया कौशल नहीं मिला।",
  "settings.developer.prompts.skills.plugin": "प्लगइन",
  "settings.developer.prompts.skills.path": "फ़ाइल",
  "settings.developer.prompts.skills.text": "कौशल पाठ",
};
