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

  "anetLink.approvals.peerLowRiskOnly":
    "यह अनुरोध किसी अन्य व्यक्ति के कंप्यूटर से आया है। उससे केवल कम जोखिम वाले अनुरोधों की अनुमति दी जा सकती है, और केवल एक बार।",
  "anetLink.remoteTasks.filter.label": "कंप्यूटर",
  "anetLink.remoteTasks.filter.all": "सभी कंप्यूटर",
  "anetLink.remoteTasks.filter.this": "यह कंप्यूटर",
  "anetLink.remoteTasks.unsupported":
    "अन्य कंप्यूटरों के कार्यों के लिए ANet Inbox 0.3.0 या बाद का संस्करण आवश्यक है। इंस्टॉल किया गया संस्करण इन्हें उपलब्ध नहीं कराता।",
  "anetLink.remoteTasks.newTask": "नया कार्य",
  "anetLink.remoteTasks.newTask.title": "दूसरे कंप्यूटर पर नया कार्य",
  "anetLink.remoteTasks.newTask.description":
    "ANet Inbox कार्य को चुने गए कंप्यूटर तक पहुँचाता है, जहाँ उस थ्रेड के एजेंट उसे लेते हैं। उस कंप्यूटर के रिपोर्ट करने पर कार्य इस सूची में दिखाई देता है।",
  "anetLink.remoteTasks.newTask.computer": "कंप्यूटर",
  "anetLink.remoteTasks.newTask.peerNote":
    "किसी अन्य व्यक्ति का कंप्यूटर नए कार्य केवल उन थ्रेड में स्वीकार करता है जिनमें उसके स्वामी ने इस कंप्यूटर को कार्य भेजने की अनुमति दी है।",
  "anetLink.remoteTasks.newTask.thread": "थ्रेड",
  "anetLink.remoteTasks.newTask.threadHint": "उस कंप्यूटर का डिफ़ॉल्ट थ्रेड उपयोग करने के लिए खाली छोड़ें।",
  "anetLink.remoteTasks.newTask.threadInvalid": "थ्रेड नाम में 1 से 32 वर्ण होते हैं: अक्षर, अंक और . _ : -",
  "anetLink.remoteTasks.newTask.text": "कार्य",
  "anetLink.remoteTasks.newTask.submit": "कार्य भेजें",
  "anetLink.remoteTasks.newTask.sending": "भेजा जा रहा है",
  "anetLink.remoteTasks.newTask.sent": "कार्य {computer} के लिए कतार में रखा गया है।",
  "anetLink.remoteTasks.detail.reading": "{computer} से कार्य पढ़ा जा रहा है। इसमें 20 सेकंड तक लग सकते हैं।",
  "anetLink.remoteTasks.detail.readAgain": "{computer} से फिर से पढ़ें",
  "anetLink.remoteTasks.detail.copyShown": "दिखाई गई प्रति अंतिम प्राप्त प्रति है।",
  "anetLink.remoteTasks.detail.noCopy": "इस कंप्यूटर के पास कार्य की कोई प्रति नहीं है।",
  "anetLink.remoteTasks.detail.missing":
    "इस कंप्यूटर के पास कार्य की कोई प्रति नहीं है, और दूसरा कंप्यूटर इसे सूचीबद्ध नहीं करता।",
  "anetLink.remoteTasks.ask.answering": "उत्तर भेजा गया। {computer} की पुष्टि की प्रतीक्षा है।",
  "anetLink.remoteTasks.ask.answered": "{computer} ने उत्तर स्वीकार किया।",
  "anetLink.remoteTasks.ask.expired": "अनुरोध की समय-सीमा समाप्त हो गई है।",
  "anetLink.remoteTasks.ask.refused": "{computer} अब इस कंप्यूटर से उत्तर स्वीकार नहीं करता।",
  "anetLink.remoteTasks.ask.closed": "कहीं और तय किया गया या वापस लिया गया।",
  "anetLink.remoteTasks.ask.closedBy": "{device} पर तय किया गया।",
  "anetLink.remoteTasks.ownerElsewhere": "स्वामी के दूसरे डिवाइस से भेजा गया",
  "anetLink.remoteTasks.sent.sent": "{computer} के लिए कतार में",
  "anetLink.remoteTasks.sent.delivered": "{computer} तक पहुँचाया गया",
  "anetLink.remoteTasks.sent.refused": "{computer} द्वारा अस्वीकार किया गया",
  "anetLink.remoteTasks.sent.failed": "{computer} तक नहीं पहुँचाया जा सका",
  "anetLink.remoteTasks.sent.cancel": "रद्द करने का अनुरोध किया गया",
  "anetLink.remoteTasks.message.queued": "संदेश {computer} के लिए कतार में रखा गया है।",
  "anetLink.remoteTasks.cancel.queued": "रद्द करने का अनुरोध {computer} के लिए कतार में रखा गया है।",
  "anetLink.remoteTasks.cancelConfirm.description":
    "ANet Inbox {computer} से कार्य रद्द करने का अनुरोध करता है। उस कंप्यूटर के अनुरोध स्वीकार करने पर वहाँ का एजेंट रुक जाता है।",
  "anetLink.remoteTasks.refusal.unknown_request": "ANet Inbox इस कार्य या कंप्यूटर को नहीं जानता।",
  "anetLink.remoteTasks.refusal.not_owner": "दूसरा कंप्यूटर इस कंप्यूटर से यह कार्रवाई स्वीकार नहीं करता।",
  "anetLink.remoteTasks.refusal.task_ended":
    "कार्य समाप्त हो चुका है, और दूसरा कंप्यूटर अनुवर्ती कार्य शुरू नहीं करता।",
  "anetLink.remoteTasks.refusal.timeout": "दूसरे कंप्यूटर ने 20 सेकंड के भीतर उत्तर नहीं दिया।",
  "anetLink.remoteTasks.refusal.unreachable": "दूसरे कंप्यूटर तक नहीं पहुँचा जा सकता।",
  "anetLink.remoteTasks.refusal.refused": "दूसरे कंप्यूटर ने अनुरोध अस्वीकार कर दिया।",
  "anetLink.remoteTasks.refusal.node_unavailable": "इस कंप्यूटर का anet नोड नहीं चल रहा है।",
  "anetLink.remoteTasks.refusal.bad_text": "टेक्स्ट खाली है।",
  "anetLink.remoteTasks.refusal.unsupported": "इंस्टॉल किया गया ANet Inbox यह सुविधा उपलब्ध नहीं कराता।",
  "anetLink.remoteTasks.refusal.other": "ANet Inbox ने अनुरोध अस्वीकार कर दिया ({reason})।",

  "anetLink.section.collaborators": "सहयोगी",
  "anetLink.collaborators.title": "सहयोगी",
  "anetLink.collaborators.description":
    "सहयोगी अनुमति किसी अन्य व्यक्ति के कंप्यूटर को इस कंप्यूटर पर निर्दिष्ट थ्रेड के एजेंटों के साथ काम करने देती है: उनके कार्य देखना, उनके कम जोखिम वाले अनुरोधों का एक बार उत्तर देना, उनके कार्यों को संदेश भेजना या उन्हें नए कार्य देना। अनुमति अधिकतम 30 दिनों के बाद समाप्त हो जाती है और कभी भी वापस ली जा सकती है।",
  "anetLink.collaborators.unsupported":
    "सहयोगियों के लिए ANet Inbox 0.3.0 या बाद का संस्करण आवश्यक है। इंस्टॉल किया गया संस्करण इन्हें उपलब्ध नहीं कराता।",
  "anetLink.collaborators.offline": "ANet Inbox उपलब्ध नहीं है। सहयोगियों को पढ़ा नहीं जा सकता।",
  "anetLink.collaborators.loading": "सहयोगी लोड हो रहे हैं",
  "anetLink.collaborators.readOnly":
    "अनुमतियाँ कंप्यूटर पर ही बनाई और वापस ली जाती हैं। सूची संदर्भ के लिए दिखाई गई है।",
  "anetLink.collaborators.theirSide.title": "सहयोगी के कंप्यूटर पर",
  "anetLink.collaborators.theirSide.text":
    "सहयोगी इस कंप्यूटर को किसी अन्य व्यक्ति के कंप्यूटर के रूप में जोड़ता है: ANet One में ANet > कंप्यूटर > कंप्यूटर जोड़ें में इस कंप्यूटर के AID के साथ, या केवल ANet Inbox होने पर यह कमांड चलाकर।",
  "anetLink.collaborators.add": "सहयोगी जोड़ें",
  "anetLink.collaborators.showAll": "सभी दिखाएँ",
  "anetLink.collaborators.empty": "कोई सहयोगी अनुमति लागू नहीं है।",
  "anetLink.collaborators.emptyAll": "इस कंप्यूटर ने कोई सहयोगी अनुमति नहीं बनाई है।",
  "anetLink.collaborators.threads": "थ्रेड",
  "anetLink.collaborators.mayList": "अनुमत: {may}",
  "anetLink.collaborators.may.view": "कार्य देखना",
  "anetLink.collaborators.may.answer": "अनुरोधों का उत्तर देना",
  "anetLink.collaborators.may.message": "संदेश भेजना",
  "anetLink.collaborators.may.submit": "नए कार्य देना",
  "anetLink.collaborators.may.other": "अन्य",
  "anetLink.collaborators.mayHint.view": "इन थ्रेड के कार्य, लंबित अनुरोध और संदेश।",
  "anetLink.collaborators.mayHint.answer": "केवल कम जोखिम वाले अनुरोध, प्रत्येक एक बार।",
  "anetLink.collaborators.mayHint.message":
    "उनके कार्यों को संदेश; एजेंट उन्हें सहयोगी के शब्दों के रूप में चिह्नित प्राप्त करता है।",
  "anetLink.collaborators.mayHint.submit": "इन थ्रेड में नए कार्य, जिन्हें सहयोगी रद्द भी कर सकता है।",
  "anetLink.collaborators.state.active": "{time} तक लागू",
  "anetLink.collaborators.state.expired": "{time} को समाप्त",
  "anetLink.collaborators.state.revoked": "{time} को वापस ली गई",
  "anetLink.collaborators.revoke": "वापस लें",
  "anetLink.collaborators.revokeConfirm.title": "{name} की अनुमति वापस लें?",
  "anetLink.collaborators.revokeConfirm.description":
    "{name} अब इन थ्रेड को देख या उन पर कार्य नहीं कर सकेगा। {name} के लिए प्रतीक्षारत वितरण वापस ले लिए जाते हैं, और यदि किसी अन्य अनुमति को आवश्यकता नहीं है तो {name} का कंप्यूटर anet नोड की अनुमति सूची से हट जाता है।",
  "anetLink.collaborators.revokeConfirm.keep": "रखें",
  "anetLink.collaborators.revokeConfirm.action": "अनुमति वापस लें",
  "anetLink.collaborators.revoked": "{name} की अनुमति वापस ले ली गई है।",
  "anetLink.collaborators.created": "{name} की अनुमति लागू है।",
  "anetLink.collaborators.actionFailed": "कार्रवाई पूरी नहीं हो सकी। फिर से प्रयास करें।",
  "anetLink.collaborators.form.title": "सहयोगी जोड़ें",
  "anetLink.collaborators.form.description":
    "अनुमति केवल निर्दिष्ट थ्रेड पर लागू होती है। अनुमति लागू रहने तक सहयोगी का कंप्यूटर इस कंप्यूटर के anet नोड की अनुमति सूची में रहता है।",
  "anetLink.collaborators.form.aid": "सहयोगी के कंप्यूटर का AID",
  "anetLink.collaborators.form.label": "सहयोगी का नाम",
  "anetLink.collaborators.form.threads": "थ्रेड",
  "anetLink.collaborators.form.threadsHint":
    "अल्पविराम या रिक्त स्थान से अलग 1 से 16 थ्रेड नाम, जैसे claude:anet-card। प्रत्येक नाम में 1 से 32 वर्ण होते हैं: अक्षर, अंक और . _ : -",
  "anetLink.collaborators.form.may": "अनुमतियाँ",
  "anetLink.collaborators.form.days": "अवधि",
  "anetLink.collaborators.form.duration.1": "1 दिन",
  "anetLink.collaborators.form.duration.7": "7 दिन",
  "anetLink.collaborators.form.duration.14": "14 दिन",
  "anetLink.collaborators.form.duration.30": "30 दिन",
  "anetLink.collaborators.form.limits":
    "सहयोगी केवल कम जोखिम वाले अनुरोधों की अनुमति दे सकता है, और केवल एक बार। अधिक जोखिम वाले अनुरोधों का निर्णय स्वामी ही करता है।",
  "anetLink.collaborators.form.create": "अनुमति बनाएँ",
  "anetLink.collaborators.form.creating": "बनाई जा रही है",
  "anetLink.collaborators.problem.aid": "AID में 59 वर्ण होते हैं और यह bafy से शुरू होता है।",
  "anetLink.collaborators.problem.aid_own": "यह इस कंप्यूटर का AID है।",
  "anetLink.collaborators.problem.aid_device":
    "यह AID स्वामी के डिवाइस समूह के किसी डिवाइस का है, जिसे अनुमति की आवश्यकता नहीं है।",
  "anetLink.collaborators.problem.label": "नाम आवश्यक है।",
  "anetLink.collaborators.problem.thread":
    "{thread} थ्रेड नाम नहीं है। थ्रेड नाम में 1 से 32 वर्ण होते हैं: अक्षर, अंक और . _ : -",
  "anetLink.collaborators.problem.threads": "एक अनुमति 1 से 16 थ्रेड निर्दिष्ट करती है।",
  "anetLink.collaborators.problem.may": "कम से कम एक अनुमति आवश्यक है।",
  "anetLink.collaborators.problem.duration": "एक अनुमति 1 से 30 दिनों तक चलती है।",
  "anetLink.collaborators.refusal.bad_grant": "ANet Inbox ने अनुमति स्वीकार नहीं की।",
  "anetLink.collaborators.refusal.node_unavailable": "इस कंप्यूटर का anet नोड नहीं चल रहा है।",
  "anetLink.collaborators.refusal.node_refused":
    "इस कंप्यूटर के anet नोड ने सहयोगी के कंप्यूटर को स्वीकार नहीं किया।",
  "anetLink.collaborators.refusal.unknown_request": "अनुमति अब लागू नहीं है।",
  "anetLink.collaborators.refusal.unsupported":
    "इंस्टॉल किया गया ANet Inbox सहयोगी सुविधा उपलब्ध नहीं कराता।",
  "anetLink.collaborators.refusal.remote_read_only": "अनुमतियाँ कंप्यूटर पर ही बनाई और वापस ली जाती हैं।",
  "anetLink.collaborators.refusal.other": "ANet Inbox ने अनुरोध अस्वीकार कर दिया ({reason})।",
};
