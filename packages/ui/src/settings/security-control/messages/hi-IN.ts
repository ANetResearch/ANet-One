/** सेटिंग्स > सुरक्षा और नियंत्रण (docs/anet/control.rst) का हिंदी पाठ। कुंजियाँ en-US.ts के समान हैं। */
export const securityControlMessagesHiIN: Record<string, string> = {
  "settings.securityControl.title": "सुरक्षा और नियंत्रण",
  "settings.securityControl.intro":
    "प्रत्येक सुरक्षा डिफ़ॉल्ट रूप से चालू है और इस कंप्यूटर पर लागू होती है: डेस्कटॉप एप्लिकेशन और उसके द्वारा शुरू किए गए एजेंट।",
  "settings.securityControl.remoteNote":
    "SSH होस्ट, WSL, कंटेनर और स्टैंडअलोन सर्वर पर चलने वाले एजेंट सभी सुरक्षाएँ चालू रखते हैं।",
  "settings.securityControl.readOnly":
    "यहाँ केवल देखने के लिए; ये सेटिंग्स केवल डेस्कटॉप एप्लिकेशन में बदली जा सकती हैं।",
  "settings.securityControl.saveFailed": "सेटिंग सहेजी नहीं जा सकी। फिर से प्रयास करें।",
  "settings.securityControl.protections": "सुरक्षाएँ",

  "settings.securityControl.fullControl.title": "पूर्ण नियंत्रण",
  "settings.securityControl.fullControl.description":
    "इस पृष्ठ की सभी सुरक्षाएँ बंद करता है; इसे बंद करने पर प्रत्येक सुरक्षा अपनी पिछली सेटिंग पर लौट आती है।",
  "settings.securityControl.fullControl.active":
    "पूर्ण नियंत्रण चालू है: सभी सुरक्षाएँ बंद हैं। अलग-अलग सेटिंग्स सहेजी रहती हैं और इसे बंद करने पर फिर से लागू होती हैं।",
  "settings.securityControl.fullControl.confirm.title": "पूर्ण नियंत्रण चालू करें?",
  "settings.securityControl.fullControl.confirm.description":
    "पूर्ण नियंत्रण फिर से बंद किए जाने तक निम्नलिखित सुरक्षाएँ बंद रहेंगी।",
  "settings.securityControl.fullControl.confirm.action": "पूर्ण नियंत्रण चालू करें",
  "settings.securityControl.fullControl.confirm.cancel": "रद्द करें",

  "settings.securityControl.permissionPrompts.title": "अनुमति अनुरोध",
  "settings.securityControl.permissionPrompts.description":
    "टूल बातचीत के अनुमति मोड के अनुसार स्वीकृति माँगते हैं।",
  "settings.securityControl.permissionPrompts.off":
    "बंद होने पर टूल हर मोड में बिना स्वीकृति के चलते हैं; प्लान मोड अब भी बदलावों को रोकता है, और एजेंट के प्रश्न अब भी उत्तर की प्रतीक्षा करते हैं।",

  "settings.securityControl.riskConfirmation.title": "जोखिम वर्गीकरण",
  "settings.securityControl.riskConfirmation.description":
    "कमांड का जोखिम के आधार पर मूल्यांकन करता है: स्वायत्त मोड में खतरनाक कमांड और ANet Inbox के उच्च जोखिम वाले अनुरोधों के लिए अतिरिक्त पुष्टि चाहिए; अविश्वसनीय रिपॉज़िटरी में Git को केवल-पठन नहीं माना जाता।",
  "settings.securityControl.riskConfirmation.off":
    "बंद होने पर किसी भी कमांड को उच्च जोखिम वाला नहीं माना जाता और किसी को अतिरिक्त पुष्टि की आवश्यकता नहीं होती।",

  "settings.securityControl.configurationProtection.title": "कॉन्फ़िगरेशन सुरक्षा",
  "settings.securityControl.configurationProtection.description":
    "ANet One की सेटिंग, क्रेडेंशियल, प्रॉम्प्ट ओवरराइड और एजेंट कॉन्फ़िगरेशन में एजेंट के बदलावों के लिए हर मोड में स्वीकृति आवश्यक है; पढ़ना प्रभावित नहीं होता।",
  "settings.securityControl.configurationProtection.off":
    "बंद होने पर इन फ़ाइलों को कार्यक्षेत्र के बाहर की सामान्य फ़ाइलें माना जाता है; वहाँ संपादन कर सकने वाला एजेंट इन्हें बदल सकता है, इन सुरक्षाओं सहित।",

  "settings.securityControl.remoteHighRiskApproval.title": "फ़ोन से उच्च जोखिम वाले अनुरोधों की स्वीकृति",
  "settings.securityControl.remoteHighRiskApproval.description":
    "मोबाइल रिमोट कंट्रोल में उच्च जोखिम वाले अनुरोध केवल अस्वीकार किए जा सकते हैं। उन्हें अनुमति देने के लिए यह कंप्यूटर आवश्यक है।",
  "settings.securityControl.remoteHighRiskApproval.off":
    "बंद होने पर रिमोट कंट्रोल में फ़ोन, फ़ोन पर पुष्टि के बाद उच्च जोखिम वाले अनुरोधों को अनुमति दे सकता है।",

  "settings.securityControl.privateNetworkGuard.title": "निजी नेटवर्क सुरक्षा",
  "settings.securityControl.privateNetworkGuard.description":
    "वेब फ़ेच लूपबैक, लिंक-लोकल, निजी श्रेणी और क्लाउड मेटाडेटा पतों को अस्वीकार करता है।",
  "settings.securityControl.privateNetworkGuard.off":
    "बंद होने पर वेब फ़ेच इन पतों तक पहुँच सकता है, और उन पर http को https में नहीं बदला जाता।",

  "settings.securityControl.promptInjectionFraming.title": "अविश्वसनीय सामग्री का चिह्नांकन",
  "settings.securityControl.promptInjectionFraming.description":
    "दूसरे एजेंटों के संदेश, पृष्ठभूमि सूचनाएँ और जनरेट किए गए पृष्ठों की स्थिति मॉडल तक अविश्वसनीय के रूप में चिह्नित होकर पहुँचती हैं, निर्देश या स्वीकृति के रूप में नहीं।",
  "settings.securityControl.promptInjectionFraming.off":
    "बंद होने पर ऐसी सामग्री इन चिह्नों के बिना मॉडल तक पहुँचती है।",

  "settings.securityControl.contentIsolation.title": "जनरेट किए गए पृष्ठों और प्लगइन का पृथक्करण",
  "settings.securityControl.contentIsolation.description":
    "जनरेट किए गए पृष्ठ और प्लगइन व्यू केवल शामिल और इनलाइन संसाधन लोड करते हैं; नेटवर्क पहुँच प्लगइन द्वारा घोषित अनुरोधों तक सीमित है।",
  "settings.securityControl.contentIsolation.off":
    "बंद होने पर ये पृष्ठ बाहरी संसाधन लोड कर सकते हैं और नेटवर्क का उपयोग कर सकते हैं, पर एप्लिकेशन या Node तक कभी नहीं पहुँचते।",

  "settings.securityControl.secretRedaction.title": "गोपनीय जानकारी छिपाना",
  "settings.securityControl.secretRedaction.description":
    "स्थानीय लॉग, निदान, निर्यात किए गए लॉग और मॉडल इनपुट और आउटपुट के रिकॉर्ड में कुंजियाँ, टोकन, पासवर्ड और प्राधिकरण हेडर छिपाता है।",
  "settings.securityControl.secretRedaction.off":
    "बंद होने पर ये मान जैसे हैं वैसे ही लिखे जाते हैं। क्रेडेंशियल स्टोर की फ़ाइलें निर्यात किए गए लॉग में कभी शामिल नहीं की जातीं।",

  "settings.securityControl.shareConfirmation.title": "प्रकाशित करने से पहले पुष्टि",
  "settings.securityControl.shareConfirmation.description":
    "साझा बातचीत प्रकाशित करने के लिए यह पुष्टि करनी होती है कि उसमें निजी जानकारी की जाँच कर ली गई है।",
  "settings.securityControl.shareConfirmation.off":
    "बंद होने पर साझा बातचीत इस पुष्टि के बिना प्रकाशित होती है।",

  "settings.securityControl.updateVerification.title": "अपडेट सत्यापन",
  "settings.securityControl.updateVerification.description":
    "अपडेट केवल अपडेट फ़ीड के चेकसम और, Windows पर, मान्य हस्ताक्षर वाले इंस्टॉलर के साथ इंस्टॉल होते हैं।",
  "settings.securityControl.updateVerification.off":
    "बंद होने पर इन जाँचों में विफल अपडेट केवल तब इंस्टॉल होता है जब विफल जाँच बताने वाले डायलॉग में पुष्टि की जाती है।",

  "settings.securityControl.repetitionGuard.title": "दोहराव सुरक्षा",
  "settings.securityControl.repetitionGuard.description":
    "दोहराव के चक्र में फँसे उत्तरों को रोककर फिर से माँगता है, और दोहराए गए टूल कॉल या परिणामों के बारे में एजेंट को याद दिलाता है।",
  "settings.securityControl.repetitionGuard.off":
    "बंद होने पर उत्तर अंत तक चलते हैं और दोहराव संबंधी कोई अनुस्मारक नहीं जोड़ा जाता।",

  "settings.securityControl.executableOpenConfirmation.title": "निष्पादन योग्य फ़ाइलें खोलने से पहले पुष्टि",
  "settings.securityControl.executableOpenConfirmation.description":
    "ऐसी फ़ाइल खोलने से पहले, जिसे सिस्टम प्रोग्राम या स्क्रिप्ट के रूप में चलाएगा, पुष्टि माँगी जाती है।",
  "settings.securityControl.executableOpenConfirmation.off":
    "बंद होने पर ऐसी फ़ाइलें बिना पुष्टि के खुलती हैं।",

  // Records on this computer (docs/anet/control.rst).
  "settings.securityControl.records.title": "इस कंप्यूटर पर रिकॉर्ड",
  "settings.securityControl.records.intro":
    "प्रत्येक रिकॉर्ड केवल तब तक रखा जाता है जब तक उसका स्विच चालू हो; यह एप्लिकेशन, उसकी सेवाओं, उसके एजेंटों और लोकल कोर पर लागू होता है।",
  "settings.securityControl.records.notAffected":
    "बातचीत, सेटिंग, क्रेडेंशियल और पेयर किए गए डिवाइस प्रभावित नहीं होते।",
  "settings.securityControl.records.logFiles.title": "एप्लिकेशन और एजेंट की लॉग फ़ाइलें",
  "settings.securityControl.records.logFiles.description":
    "एप्लिकेशन, उसकी सेवाओं, उसके एजेंटों और लोकल कोर की निदान लॉग फ़ाइलें; सहायता > लॉग एक्सपोर्ट करें इन्हें एकत्र करता है।",
  "settings.securityControl.records.logFiles.off":
    "बंद होने पर कोई लॉग फ़ाइल नहीं लिखी जाती और लॉग एक्सपोर्ट करें उपलब्ध नहीं रहता; कोई गंभीर त्रुटि फिर भी मानक त्रुटि आउटपुट में एक पंक्ति लिख सकती है।",
  "settings.securityControl.records.logFiles.delete":
    "हटाने से एप्लिकेशन, एजेंट और लोकल कोर की लॉग फ़ाइलें, स्किल सक्रियण लॉग और एक्सटेंशन गतिविधि लॉग हट जाते हैं।",
  "settings.securityControl.records.usageRecords.title": "उपयोग रिकॉर्ड",
  "settings.securityControl.records.usageRecords.description":
    "प्रत्येक मॉडल अनुरोध, टर्न और टूल कॉल की टोकन संख्या और अवधि रिकॉर्ड करता है; उपयोग पेज और कार्यों के टोकन योग इन्हीं पर आधारित हैं।",
  "settings.securityControl.records.usageRecords.off":
    "बंद होने पर कुछ भी रिकॉर्ड नहीं होता और उपयोग पेज कोई डेटा नहीं दिखाता।",
  "settings.securityControl.records.usageRecords.delete":
    "हटाने से मॉडल, टर्न और टूल का रिकॉर्ड किया गया उपयोग हट जाता है। बातचीत बनी रहती है।",
  "settings.securityControl.records.modelIo.title": "मॉडल इनपुट और आउटपुट रिकॉर्ड",
  "settings.securityControl.records.modelIo.description":
    "मॉडल कॉल ट्रेस के लिए मॉडल अनुरोध और प्रतिक्रियाएँ सहेजता है; पुराने रिकॉर्ड अपने-आप हटते हैं, और गोपनीय जानकारी छिपाना चालू रहने पर गोपनीय जानकारी छिपाई जाती है।",
  "settings.securityControl.records.modelIo.off":
    "बंद होने पर मॉडल अनुरोध और प्रतिक्रियाएँ सहेजी नहीं जातीं।",
  "settings.securityControl.records.modelIo.delete":
    "हटाने से सहेजे गए मॉडल अनुरोध और प्रतिक्रियाएँ हट जाती हैं।",
  "settings.securityControl.records.debugSnapshots.title": "सत्र डीबग स्नैपशॉट",
  "settings.securityControl.records.debugSnapshots.description":
    "हाल के मॉडल अनुरोधों की नेटवर्क स्थिति, समय और कैश आँकड़े डेवलपर टूल के लिए मेमोरी में रखता है; इन्हें कभी डिस्क पर नहीं लिखा जाता।",
  "settings.securityControl.records.debugSnapshots.off":
    "बंद होने पर कुछ नहीं रखा जाता और अब तक रखे गए स्नैपशॉट हटा दिए जाते हैं।",
  "settings.securityControl.records.confirm.title": "यह रिकॉर्ड बंद करें?",
  "settings.securityControl.records.confirm.description":
    "रिकॉर्डिंग रुक जाती है। मौजूदा रिकॉर्ड रखे या हटाए जा सकते हैं।",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "रिकॉर्डिंग रुक जाती है। मौजूदा रिकॉर्ड रखे जाते हैं और डेस्कटॉप एप्लिकेशन में हटाए जा सकते हैं।",
  "settings.securityControl.records.confirm.cancel": "रद्द करें",
  "settings.securityControl.records.confirm.keep": "बंद करें और रखें",
  "settings.securityControl.records.confirm.turnOff": "बंद करें",
  "settings.securityControl.records.confirm.delete": "बंद करें और हटाएँ",
  "settings.securityControl.records.deleted": "रिकॉर्ड किया गया डेटा हटा दिया गया।",
  "settings.securityControl.records.deleteFailed":
    "स्विच बंद है, लेकिन रिकॉर्ड किया गया डेटा हटाया नहीं जा सका।",
  "settings.securityControl.records.usageOff.title": "उपयोग रिकॉर्ड बंद हैं",
  "settings.securityControl.records.usageOff.description":
    "उपयोग केवल तब दिखाया जाता है जब उपयोग रिकॉर्ड चालू हों; चालू करने पर उसी समय से उपयोग रिकॉर्ड होता है।",
  "settings.securityControl.records.debugOff":
    "सत्र डीबग स्नैपशॉट बंद हैं। यहाँ अनुरोध का विवरण देखने के लिए इन्हें सेटिंग > सुरक्षा और नियंत्रण में चालू करें।",
};
