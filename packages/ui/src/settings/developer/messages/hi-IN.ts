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

  "settings.developer.prompts.exchange.export": "निर्यात करें",
  "settings.developer.prompts.exchange.import": "आयात करें",
  "settings.developer.prompts.exchange.exportNone":
    "निर्यात तभी उपलब्ध है जब कम से कम एक प्रॉम्प्ट अपने डिफ़ॉल्ट से भिन्न हो।",
  "settings.developer.prompts.exchange.selected": "{total} में से {selected} चयनित",
  "settings.developer.prompts.exchange.selectAll": "सभी चुनें",
  "settings.developer.prompts.exchange.selectNone": "चयन हटाएँ",
  "settings.developer.prompts.exchange.cancel": "रद्द करें",
  "settings.developer.prompts.exchange.close": "बंद करें",
  "settings.developer.prompts.exchange.developerModeOff":
    "निर्यात और आयात केवल तभी उपलब्ध हैं जब डेवलपर मोड चालू हो।",
  "settings.developer.prompts.exchange.notDesktop":
    "निर्यात और आयात केवल ANet One की डेस्कटॉप विंडो में उपलब्ध हैं।",
  "settings.developer.prompts.exchange.invalidRequest":
    "अनुरोध संसाधित नहीं किया जा सका। प्रॉम्प्ट पेज फिर से खोलें और पुनः प्रयास करें।",
  "settings.developer.prompts.export.title": "प्रॉम्प्ट ओवरराइड निर्यात करें",
  "settings.developer.prompts.export.description":
    "केवल वे प्रॉम्प्ट सूचीबद्ध हैं जिनका सहेजा गया टेक्स्ट डिफ़ॉल्ट से भिन्न है। फ़ाइल में प्रत्येक चयनित ओवरराइड का टेक्स्ट और उस डिफ़ॉल्ट की पहचान होती है जिसके आधार पर वह लिखा गया था। इसके अलावा कुछ नहीं लिखा जाता।",
  "settings.developer.prompts.export.notApplied":
    "{count, plural, one {# ओवरराइड सूचीबद्ध नहीं है क्योंकि इसके प्लेसहोल्डर प्रॉम्प्ट से मेल नहीं खाते।} other {# ओवरराइड सूचीबद्ध नहीं हैं क्योंकि उनके प्लेसहोल्डर प्रॉम्प्ट से मेल नहीं खाते।}}",
  "settings.developer.prompts.export.action": "निर्यात करें",
  "settings.developer.prompts.export.done":
    "{path} में निर्यात पूरा हुआ: {count, plural, one {# प्रॉम्प्ट ओवरराइड} other {# प्रॉम्प्ट ओवरराइड}}।",
  "settings.developer.prompts.export.nothing":
    "चयनित प्रॉम्प्ट में से कोई भी अब अपने डिफ़ॉल्ट से भिन्न नहीं है। कुछ भी निर्यात नहीं किया गया।",
  "settings.developer.prompts.export.failed": "प्रॉम्प्ट ओवरराइड निर्यात नहीं किए जा सके।",
  "settings.developer.prompts.import.title": "प्रॉम्प्ट ओवरराइड आयात करें",
  "settings.developer.prompts.import.description":
    "फ़ाइल की प्रत्येक प्रविष्टि उसके प्रभाव के साथ सूचीबद्ध है। चयनित प्रविष्टियाँ अपने प्रॉम्प्ट के सहेजे गए टेक्स्ट को बदलती हैं और अगले अनुरोध से लागू होती हैं। जो प्रविष्टियाँ लागू नहीं की जा सकतीं, उन्हें चुना नहीं जा सकता।",
  "settings.developer.prompts.import.risk":
    "आयातित प्रॉम्प्ट एजेंटों को दिए जाने वाले निर्देश बदलते हैं और उनके सुरक्षा उपाय हटा सकते हैं। केवल विश्वसनीय स्रोत की फ़ाइलें लागू करें।",
  "settings.developer.prompts.import.file": "फ़ाइल: {name}",
  "settings.developer.prompts.import.application": "ANet One {version} द्वारा निर्यात किया गया।",
  "settings.developer.prompts.import.exported": "निर्यात का समय: {date}।",
  "settings.developer.prompts.import.none": "इस फ़ाइल की कोई भी प्रविष्टि लागू नहीं की जा सकती।",
  "settings.developer.prompts.import.state.change": "वर्तमान प्रॉम्प्ट बदलता है",
  "settings.developer.prompts.import.state.default": "डिफ़ॉल्ट के समान",
  "settings.developer.prompts.import.state.earlierDefault": "किसी भिन्न डिफ़ॉल्ट के लिए लिखा गया",
  "settings.developer.prompts.import.state.same": "वर्तमान टेक्स्ट के समान",
  "settings.developer.prompts.import.state.unknownId": "अज्ञात आईडी",
  "settings.developer.prompts.import.state.duplicate": "दोहराई गई आईडी",
  "settings.developer.prompts.import.state.placeholders": "प्लेसहोल्डर अमान्य",
  "settings.developer.prompts.import.detail.default":
    "यह प्रविष्टि लागू करने से सहेजा गया ओवरराइड हट जाता है और डिफ़ॉल्ट टेक्स्ट लागू होता है।",
  "settings.developer.prompts.import.detail.earlierDefault":
    "यह टेक्स्ट लिखे जाने के बाद इस प्रॉम्प्ट का डिफ़ॉल्ट बदल गया है। लागू करने से पहले संस्करणों की तुलना करें।",
  "settings.developer.prompts.import.detail.same":
    "सहेजा गया टेक्स्ट पहले से इस प्रविष्टि के समान है। लागू करने के लिए कुछ नहीं है।",
  "settings.developer.prompts.import.detail.unknownId":
    "इस संस्करण में इस आईडी वाला कोई प्रॉम्प्ट नहीं है। यह प्रविष्टि लागू नहीं की जा सकती।",
  "settings.developer.prompts.import.detail.duplicate":
    "फ़ाइल में इस आईडी वाली एक से अधिक प्रविष्टियाँ हैं। उनमें से कोई भी लागू नहीं की जा सकती।",
  "settings.developer.prompts.import.compare": "तुलना करें",
  "settings.developer.prompts.import.compareHide": "तुलना छिपाएँ",
  "settings.developer.prompts.import.compare.current": "वर्तमान टेक्स्ट बनाम आयातित टेक्स्ट",
  "settings.developer.prompts.import.action": "चयनित लागू करें",
  "settings.developer.prompts.import.failed": "चयनित प्रविष्टियाँ लागू नहीं की जा सकीं।",
  "settings.developer.prompts.import.summary.title": "आयात का परिणाम",
  "settings.developer.prompts.import.summary.written":
    "{count, plural, one {# प्रॉम्प्ट ओवरराइड सहेजा गया।} other {# प्रॉम्प्ट ओवरराइड सहेजे गए।}}",
  "settings.developer.prompts.import.summary.removed":
    "{count, plural, one {# ओवरराइड हटाया गया क्योंकि आयातित टेक्स्ट डिफ़ॉल्ट के समान है।} other {# ओवरराइड हटाए गए क्योंकि आयातित टेक्स्ट डिफ़ॉल्ट के समान है।}}",
  "settings.developer.prompts.import.summary.failed":
    "{count, plural, one {# प्रविष्टि लागू नहीं की जा सकी। उसका प्रॉम्प्ट नहीं बदला गया।} other {# प्रविष्टियाँ लागू नहीं की जा सकीं। उनके प्रॉम्प्ट नहीं बदले गए।}}",
  "settings.developer.prompts.import.summary.next":
    "परिवर्तन अगले अनुरोध से लागू होते हैं। जो प्रॉम्प्ट चुने नहीं गए थे, वे नहीं बदले गए।",
  "settings.developer.prompts.import.failure.unknown-prompt": "इस आईडी वाला कोई प्रॉम्प्ट नहीं है।",
  "settings.developer.prompts.import.failure.duplicate": "अनुरोध में यह आईडी एक से अधिक बार है।",
  "settings.developer.prompts.import.failure.placeholders": "प्लेसहोल्डर प्रॉम्प्ट से मेल नहीं खाते।",
  "settings.developer.prompts.import.failure.too-large": "टेक्स्ट ओवरराइड फ़ाइल की आकार सीमा से अधिक है।",
  "settings.developer.prompts.import.failure.write-failed": "ओवरराइड फ़ाइल लिखी नहीं जा सकी।",
  "settings.developer.prompts.import.error.title": "फ़ाइल आयात नहीं की जा सकती",
  "settings.developer.prompts.import.error.not-a-file": "चयनित आइटम सामान्य फ़ाइल नहीं है।",
  "settings.developer.prompts.import.error.read-failed": "फ़ाइल पढ़ी नहीं जा सकी।",
  "settings.developer.prompts.import.error.too-large": "फ़ाइल {limit} से बड़ी है।",
  "settings.developer.prompts.import.error.encoding": "फ़ाइल UTF-8 टेक्स्ट नहीं है।",
  "settings.developer.prompts.import.error.not-json": "फ़ाइल मान्य JSON नहीं है।",
  "settings.developer.prompts.import.error.not-an-export":
    "यह फ़ाइल ANet One प्रॉम्प्ट ओवरराइड का निर्यात नहीं है।",
  "settings.developer.prompts.import.error.unsupported-version":
    "फ़ाइल प्रारूप संस्करण {version} का उपयोग करती है, जिसे ANet One का यह संस्करण नहीं पढ़ता।",
  "settings.developer.prompts.import.error.empty": "फ़ाइल में कोई प्रॉम्प्ट नहीं है।",
  "settings.developer.prompts.import.error.too-many-entries": "फ़ाइल में {limit} से अधिक प्रविष्टियाँ हैं।",
  "settings.developer.prompts.import.error.malformed": "सदस्य {member} अनुपस्थित है या मान्य नहीं है।",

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
