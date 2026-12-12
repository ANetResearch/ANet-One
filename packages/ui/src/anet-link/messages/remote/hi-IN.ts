/** Hindi copy of the ANet page's other computers. Keys match en-US.ts. */
export const anetLinkRemoteMessagesHiIN: Record<string, string> = {
  "anetLink.section.computers": "कंप्यूटर",

  "anetLink.computers.title": "अन्य कंप्यूटर",
  "anetLink.computers.description":
    "वे कंप्यूटर जिनके ANet Inbox से यह कंप्यूटर जुड़ा है। उनके एजेंटों के कार्य कार्य अनुभाग में और उनके अनुरोध लंबित स्वीकृतियों में दिखते हैं; हर कंप्यूटर का ANet Inbox अपने अनुरोधों का निर्णय स्वयं करता है।",
  "anetLink.computers.loading": "अन्य कंप्यूटर लोड हो रहे हैं",
  "anetLink.computers.offline": "ANet Inbox उपलब्ध नहीं है। अन्य कंप्यूटर पढ़े नहीं जा सकते।",
  "anetLink.computers.unsupported":
    "अन्य कंप्यूटरों के लिए ANet Inbox 0.3.0 या बाद का संस्करण आवश्यक है। स्थापित संस्करण यह सुविधा नहीं देता।",
  "anetLink.computers.empty": "यह कंप्यूटर किसी अन्य कंप्यूटर से नहीं जुड़ा है।",
  "anetLink.computers.readOnly":
    "कंप्यूटर स्वयं उसी कंप्यूटर पर जोड़े, जाँचे और हटाए जाते हैं। सूची संदर्भ के लिए दिखाई गई है।",
  "anetLink.computers.add": "कंप्यूटर जोड़ें",
  "anetLink.computers.kind.own": "मेरा कंप्यूटर",
  "anetLink.computers.kind.peer": "किसी अन्य व्यक्ति का कंप्यूटर",
  "anetLink.computers.openTasks": "खुले कार्य: {count}",
  "anetLink.computers.waiting": "निर्णय की प्रतीक्षा में: {count}",
  "anetLink.computers.joinedAt": "जुड़ा: {time}",
  "anetLink.computers.ownAid": "इस कंप्यूटर का AID",
  "anetLink.computers.copyAid": "AID कॉपी करें",
  "anetLink.computers.aidCopied": "AID कॉपी किया गया",
  "anetLink.computers.copyCommands": "कमांड कॉपी करें",
  "anetLink.computers.commandsCopied": "कमांड कॉपी किए गए",
  "anetLink.computers.check": "जाँचें",
  "anetLink.computers.checkHint":
    "कंप्यूटर से संपर्क करता है और इस कंप्यूटर को उसके सामने अनुबंध 1.1 के कंप्यूटर के रूप में घोषित करता है।",
  "anetLink.computers.checking": "कंप्यूटर से संपर्क किया जा रहा है। इसमें 20 सेकंड तक लग सकते हैं।",
  "anetLink.computers.checked": "पहुँच योग्य: ANet Inbox {version}, अनुबंध {contract}।",
  "anetLink.computers.registered": "यह कंप्यूटर वहाँ अनुबंध {contract} के साथ पंजीकृत है।",
  "anetLink.computers.unknownValue": "उल्लेख नहीं",
  "anetLink.computers.refresh": "कार्य रीफ़्रेश करें",
  "anetLink.computers.refreshing": "कंप्यूटर के कार्य पढ़े जा रहे हैं। इसमें 20 सेकंड तक लग सकते हैं।",
  "anetLink.computers.refreshed": "पढ़े गए कार्य: {count}।",
  "anetLink.computers.remove": "हटाएँ",
  "anetLink.computers.removeConfirm.title": "{name} हटाएँ?",
  "anetLink.computers.removeConfirm.description":
    "यह कंप्यूटर {name} के डिवाइस समूह से निकल जाता है। यहाँ रखी {name} के कार्यों और बातचीत की प्रति हटा दी जाती है, और अभी तक न पहुँचे उत्तर और संदेश वापस ले लिए जाते हैं। जब तक वहाँ भी हटाया न जाए, {name} इस कंप्यूटर को अपने समूह में रखता है।",
  "anetLink.computers.removeConfirm.keep": "रखें",
  "anetLink.computers.removeConfirm.action": "कंप्यूटर हटाएँ",
  "anetLink.computers.removed": "{name} हटा दिया गया।",
  "anetLink.computers.actionFailed": "कार्रवाई पूरी नहीं हो सकी। फिर से प्रयास करें।",

  "anetLink.computers.refusal.bad_pair":
    "ANet Inbox ने पेयरिंग टेक्स्ट स्वीकार नहीं किया। इसका प्रारूप गलत है या यह इसी कंप्यूटर का है।",
  "anetLink.computers.refusal.bad_aid":
    "ANet Inbox ने AID स्वीकार नहीं किया। इसका प्रारूप गलत है या यह इसी कंप्यूटर का है।",
  "anetLink.computers.refusal.no_window":
    "पेयरिंग विंडो बंद हो चुकी है। दूसरे कंप्यूटर पर anet-inbox pair फिर से चलाएँ।",
  "anetLink.computers.refusal.node_unavailable": "इस कंप्यूटर पर anet नोड नहीं चल रहा है।",
  "anetLink.computers.refusal.node_refused": "इस कंप्यूटर के anet नोड ने दूसरे कंप्यूटर को स्वीकार नहीं किया।",
  "anetLink.computers.refusal.timeout":
    "दूसरे कंप्यूटर ने 20 सेकंड में उत्तर नहीं दिया। जाँचें कि उसका anet नोड और ANet Inbox चल रहे हैं।",
  "anetLink.computers.refusal.unreachable":
    "दूसरे कंप्यूटर तक पहुँचा नहीं जा सकता। जाँचें कि उसका anet नोड और ANet Inbox चल रहे हैं।",
  "anetLink.computers.refusal.refused":
    "दूसरे कंप्यूटर ने अस्वीकार किया। पेयरिंग टेक्स्ट केवल तभी स्वीकार होता है जब उसकी पेयरिंग विंडो खुली हो।",
  "anetLink.computers.refusal.unknown_request": "यह कंप्यूटर अब उस कंप्यूटर का हिस्सा नहीं है।",
  "anetLink.computers.refusal.unsupported": "स्थापित ANet Inbox यह सुविधा नहीं देता।",
  "anetLink.computers.refusal.remote_read_only": "इसे स्वयं उसी कंप्यूटर पर बदला जा सकता है।",
  "anetLink.computers.refusal.other": "ANet Inbox ने अनुरोध अस्वीकार किया ({reason})।",

  "anetLink.computers.addDialog.description":
    "यह कंप्यूटर दूसरे कंप्यूटर के ANet Inbox से जुड़ता है और फिर उसके एजेंटों के कार्य और अनुरोध दिखाता है।",
  "anetLink.computers.addDialog.own": "मेरा कंप्यूटर",
  "anetLink.computers.addDialog.peer": "किसी अन्य व्यक्ति का कंप्यूटर",
  "anetLink.computers.addDialog.install.title": "1. दूसरे कंप्यूटर पर ANet Inbox स्थापित करें",
  "anetLink.computers.addDialog.install.text":
    "ANet One के बिना किसी Linux कंप्यूटर पर ये कमांड स्थापना स्क्रिप्ट और रिलीज़ की चेकसम फ़ाइल डाउनलोड करते हैं, स्क्रिप्ट को चेकसम से जाँचते हैं, उसे पढ़ने के लिए दिखाते हैं और चलाते हैं। केवल तभी आगे बढ़ें जब जाँच OK बताए। स्क्रिप्ट अपने द्वारा डाउनलोड किए गए प्रोग्राम को इसी तरह सत्यापित करती है और कुछ भी स्थापित करने से पहले पुष्टि माँगती है। कंप्यूटर पर संस्करण 0.3.9 या बाद का, आरंभ किया हुआ और चालू anet नोड आवश्यक है।",
  "anetLink.computers.addDialog.install.setup":
    "फिर नोड पर ANet Inbox घोषित करें और लॉगिन पर उसे प्रारंभ करें:",
  "anetLink.computers.addDialog.install.withANetOne":
    "ANet One वाले कंप्यूटर पर ANet Inbox, ANet पृष्ठ के घटक अनुभाग से स्थापित होता है।",
  "anetLink.computers.addDialog.pair.title": "2. दूसरे कंप्यूटर पर पेयरिंग टेक्स्ट दिखाएँ",
  "anetLink.computers.addDialog.pair.text":
    "यह कमांड तीन मिनट के लिए पेयरिंग विंडो खोलता है और पेयरिंग टेक्स्ट प्रिंट करता है। --minutes 10 के साथ विंडो दस मिनट तक खुली रहती है।",
  "anetLink.computers.addDialog.paste.title": "3. पेयरिंग टेक्स्ट चिपकाएँ",
  "anetLink.computers.addDialog.paste.label": "पेयरिंग टेक्स्ट",
  "anetLink.computers.addDialog.problem.format": "यह ANet Inbox का पेयरिंग टेक्स्ट नहीं है।",
  "anetLink.computers.addDialog.problem.expired":
    "पेयरिंग विंडो बंद हो चुकी है। दूसरे कंप्यूटर पर anet-inbox pair फिर से चलाएँ।",
  "anetLink.computers.addDialog.problem.own": "यह इसी कंप्यूटर का पेयरिंग टेक्स्ट है।",
  "anetLink.computers.addDialog.confirm.title": "जुड़ने के लिए कंप्यूटर",
  "anetLink.computers.addDialog.confirm.name": "नाम",
  "anetLink.computers.addDialog.confirm.aid": "AID",
  "anetLink.computers.addDialog.confirm.unnamed": "कोई नाम नहीं दिया गया",
  "anetLink.computers.addDialog.confirm.remaining": "पेयरिंग विंडो {time} बंद होगी।",
  "anetLink.computers.addDialog.confirm.compare":
    "जुड़ने से पहले नाम और AID की तुलना दूसरे कंप्यूटर पर दिखाए गए मानों से करें।",
  "anetLink.computers.addDialog.confirm.already":
    "यह कंप्यूटर पहले से {name} का हिस्सा है। फिर से जुड़ने पर सदस्यता नवीनीकृत होती है।",
  "anetLink.computers.addDialog.join": "जुड़ें",
  "anetLink.computers.addDialog.joining": "जुड़ रहा है",
  "anetLink.computers.joined": "यह कंप्यूटर {name} से जुड़ गया।",
  "anetLink.computers.addDialog.peer.text":
    "कोई अन्य व्यक्ति सहयोगी अनुमति के माध्यम से इस कंप्यूटर को अपने कंप्यूटर पर चुने गए थ्रेड के एजेंटों के साथ काम करने दे सकता है। उस व्यक्ति को इस कंप्यूटर का AID दें। अनुमति बन जाने के बाद उसके कंप्यूटर का AID और उसके लिए एक नाम दर्ज करें।",
  "anetLink.computers.addDialog.peer.aid": "दूसरे कंप्यूटर का AID",
  "anetLink.computers.addDialog.peer.aidInvalid": "AID में 59 अक्षर होते हैं और यह bafy से शुरू होता है।",
  "anetLink.computers.addDialog.peer.aidOwn": "यह इसी कंप्यूटर का AID है।",
  "anetLink.computers.addDialog.peer.aidAlready":
    "यह कंप्यूटर इस AID के साथ {name} को पहले से सूचीबद्ध करता है।",
  "anetLink.computers.addDialog.peer.name": "नाम",
  "anetLink.computers.addDialog.peer.nameInvalid": "नाम 1 से 32 बाइट का होता है।",
  "anetLink.computers.addDialog.peer.limits":
    "किसी अन्य व्यक्ति के कंप्यूटर के अनुरोधों को यहाँ केवल कम जोखिम पर और केवल एक बार अनुमति दी जा सकती है। यह कंप्यूटर क्या देख और कर सकता है, यह उस व्यक्ति का ANet Inbox तय करता है।",
  "anetLink.computers.addDialog.peer.add": "कंप्यूटर जोड़ें",
  "anetLink.computers.addDialog.peer.added": "{name} जोड़ा गया।",
};
