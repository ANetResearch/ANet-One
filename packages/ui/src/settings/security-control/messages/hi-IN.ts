/** सेटिंग्स > सुरक्षा और नियंत्रण (docs/anet/control.rst) का हिंदी पाठ। कुंजियाँ en-US.ts के समान हैं। */
export const securityControlMessagesHiIN: Record<string, string> = {
  "settings.securityControl.title": "सुरक्षा और नियंत्रण",
  "settings.securityControl.intro":
    "नीचे दी गई प्रत्येक सुरक्षा डिफ़ॉल्ट रूप से चालू है और इसे बंद किया जा सकता है। सेटिंग्स इस कंप्यूटर पर लागू होती हैं: डेस्कटॉप एप्लिकेशन और उसके द्वारा शुरू किए गए एजेंट।",
  "settings.securityControl.remoteNote":
    "SSH होस्ट, WSL, कंटेनर और स्टैंडअलोन सर्वर पर चलने वाले एजेंट सभी सुरक्षाएँ चालू रखते हैं।",
  "settings.securityControl.readOnly":
    "ये सेटिंग्स यहाँ देखी जा सकती हैं और केवल डेस्कटॉप एप्लिकेशन में बदली जा सकती हैं।",
  "settings.securityControl.saveFailed": "सेटिंग सहेजी नहीं जा सकी। फिर से प्रयास करें।",
  "settings.securityControl.protections": "सुरक्षाएँ",

  "settings.securityControl.fullControl.title": "पूर्ण नियंत्रण",
  "settings.securityControl.fullControl.description":
    "इस पृष्ठ की सभी सुरक्षाओं को एक साथ बंद करता है। पूर्ण नियंत्रण बंद करने पर प्रत्येक सुरक्षा अपनी पिछली सेटिंग पर लौट आती है।",
  "settings.securityControl.fullControl.active":
    "पूर्ण नियंत्रण चालू है। सभी सुरक्षाएँ बंद हैं। अलग-अलग सेटिंग्स सहेजी रहती हैं और पूर्ण नियंत्रण बंद करने पर फिर से लागू होती हैं।",
  "settings.securityControl.fullControl.confirm.title": "पूर्ण नियंत्रण चालू करें?",
  "settings.securityControl.fullControl.confirm.description":
    "पूर्ण नियंत्रण फिर से बंद किए जाने तक निम्नलिखित सुरक्षाएँ बंद रहेंगी।",
  "settings.securityControl.fullControl.confirm.action": "पूर्ण नियंत्रण चालू करें",
  "settings.securityControl.fullControl.confirm.cancel": "रद्द करें",

  "settings.securityControl.permissionPrompts.title": "अनुमति अनुरोध",
  "settings.securityControl.permissionPrompts.description":
    "टूल बातचीत के अनुमति मोड के अनुसार स्वीकृति माँगते हैं: बदलाव से पहले पूछें, अपने आप संपादित करें, स्वायत्त मोड या पूरा ऐक्सेस।",
  "settings.securityControl.permissionPrompts.off":
    "बंद होने पर किसी भी मोड में कोई टूल स्वीकृति नहीं माँगता और टूल तुरंत चलते हैं। प्लान मोड अब भी बदलावों को रोकता है, और एजेंट के प्रश्न अब भी उत्तर की प्रतीक्षा करते हैं।",

  "settings.securityControl.riskConfirmation.title": "जोखिम वर्गीकरण",
  "settings.securityControl.riskConfirmation.description":
    "कमांड का जोखिम के आधार पर मूल्यांकन होता है। स्वायत्त मोड में खतरनाक कमांड के लिए अलग स्वीकृति चाहिए, अविश्वसनीय रिपॉज़िटरी फ़ोल्डर में Git कमांड को केवल-पठन नहीं माना जाता, और ANet Inbox के माध्यम से भेजे गए उच्च जोखिम वाले अनुरोधों के लिए दूसरी पुष्टि चाहिए।",
  "settings.securityControl.riskConfirmation.off":
    "बंद होने पर किसी भी कमांड को उच्च जोखिम वाला नहीं माना जाता और किसी को अतिरिक्त पुष्टि की आवश्यकता नहीं होती।",

  "settings.securityControl.configurationProtection.title": "कॉन्फ़िगरेशन सुरक्षा",
  "settings.securityControl.configurationProtection.description":
    "ANet One की सेटिंग, क्रेडेंशियल, प्रॉम्प्ट ओवरराइड और एजेंट कॉन्फ़िगरेशन में एजेंट द्वारा किए गए बदलावों के लिए हर अनुमति मोड में स्वीकृति आवश्यक है। इन फ़ाइलों को पढ़ना प्रभावित नहीं होता।",
  "settings.securityControl.configurationProtection.off":
    "बंद होने पर इन फ़ाइलों को कार्यक्षेत्र के बाहर की किसी भी अन्य फ़ाइल की तरह माना जाता है, और वहाँ फ़ाइलें बदल सकने वाला एजेंट इन सेटिंग को भी बदल सकता है, जिनमें इस पृष्ठ की सुरक्षाएँ शामिल हैं।",

  "settings.securityControl.remoteHighRiskApproval.title": "फ़ोन से उच्च जोखिम वाले अनुरोधों की स्वीकृति",
  "settings.securityControl.remoteHighRiskApproval.description":
    "मोबाइल रिमोट कंट्रोल में उच्च जोखिम वाले अनुरोध केवल अस्वीकार किए जा सकते हैं। उन्हें अनुमति देने के लिए यह कंप्यूटर आवश्यक है।",
  "settings.securityControl.remoteHighRiskApproval.off":
    "बंद होने पर रिमोट कंट्रोल में फ़ोन, फ़ोन पर पुष्टि के बाद उच्च जोखिम वाले अनुरोधों को अनुमति दे सकता है।",

  "settings.securityControl.privateNetworkGuard.title": "निजी नेटवर्क सुरक्षा",
  "settings.securityControl.privateNetworkGuard.description":
    "वेब फ़ेच इस कंप्यूटर और स्थानीय नेटवर्क के पतों को अस्वीकार करता है: लूपबैक, लिंक-लोकल, निजी श्रेणियाँ और क्लाउड मेटाडेटा पते।",
  "settings.securityControl.privateNetworkGuard.off":
    "बंद होने पर वेब फ़ेच इन पतों तक पहुँच सकता है, और उन पर http पतों का अनुरोध जैसा दिया गया है वैसा ही किया जाता है।",

  "settings.securityControl.promptInjectionFraming.title": "अविश्वसनीय सामग्री का चिह्नांकन",
  "settings.securityControl.promptInjectionFraming.description":
    "दूसरे एजेंटों के संदेश, पृष्ठभूमि सूचनाएँ और जनरेट किए गए पृष्ठों की स्थिति मॉडल तक अविश्वसनीय के रूप में चिह्नित होकर पहुँचती हैं, इस निर्देश के साथ कि उन्हें निर्देश या स्वीकृति न माना जाए।",
  "settings.securityControl.promptInjectionFraming.off":
    "बंद होने पर ऐसी सामग्री इन चिह्नों के बिना मॉडल तक पहुँचती है।",

  "settings.securityControl.contentIsolation.title": "जनरेट किए गए पृष्ठों और प्लगइन का पृथक्करण",
  "settings.securityControl.contentIsolation.description":
    "जनरेट किए गए पृष्ठ और प्लगइन व्यू केवल शामिल और इनलाइन संसाधन लोड करते हैं, और प्लगइन द्वारा घोषित अनुरोधों के अलावा कोई नेटवर्क अनुरोध नहीं करते।",
  "settings.securityControl.contentIsolation.off":
    "बंद होने पर ये पृष्ठ बाहरी संसाधन लोड कर सकते हैं और नेटवर्क का उपयोग कर सकते हैं। इन्हें एप्लिकेशन या Node तक पहुँच कभी नहीं मिलती।",

  "settings.securityControl.secretRedaction.title": "गोपनीय जानकारी छिपाना",
  "settings.securityControl.secretRedaction.description":
    "स्थानीय लॉग, निदान, मॉडल इनपुट और आउटपुट के रिकॉर्ड और निर्यात किए गए लॉग में कुंजियाँ, टोकन, पासवर्ड और प्राधिकरण हेडर बदल दिए जाते हैं।",
  "settings.securityControl.secretRedaction.off":
    "बंद होने पर ये मान जैसे हैं वैसे ही लिखे जाते हैं। क्रेडेंशियल स्टोर की फ़ाइलें निर्यात किए गए लॉग में कभी शामिल नहीं की जातीं।",

  "settings.securityControl.shareConfirmation.title": "प्रकाशित करने से पहले पुष्टि",
  "settings.securityControl.shareConfirmation.description":
    "साझा बातचीत प्रकाशित करने के लिए यह पुष्टि करनी होती है कि उसमें निजी जानकारी की जाँच कर ली गई है।",
  "settings.securityControl.shareConfirmation.off":
    "बंद होने पर साझा बातचीत इस पुष्टि के बिना प्रकाशित होती है।",

  "settings.securityControl.updateVerification.title": "अपडेट सत्यापन",
  "settings.securityControl.updateVerification.description":
    "अपडेट तभी इंस्टॉल होता है जब अपडेट फ़ीड उसका चेकसम देती है और Windows पर उसके इंस्टॉलर का हस्ताक्षर मान्य होता है।",
  "settings.securityControl.updateVerification.off":
    "बंद होने पर इन जाँचों में विफल अपडेट केवल तब इंस्टॉल होता है जब विफल जाँच बताने वाले डायलॉग में पुष्टि की जाती है।",

  "settings.securityControl.repetitionGuard.title": "दोहराव सुरक्षा",
  "settings.securityControl.repetitionGuard.description":
    "दोहराव के चक्र में फँसा उत्तर रोका जाता है और फिर से माँगा जाता है, और जब एजेंट वही टूल कॉल दोहराता है या वही परिणाम पाता है तो उसे याद दिलाया जाता है।",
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
    "नीचे दिया गया प्रत्येक रिकॉर्ड केवल तब तक रखा जाता है जब तक उसका स्विच चालू हो। ये स्विच डेस्कटॉप एप्लिकेशन, उसकी सेवाओं, उसके द्वारा शुरू किए गए एजेंट और लोकल कोर पर लागू होते हैं।",
  "settings.securityControl.records.notAffected":
    "ये स्विच बातचीत, सेटिंग, क्रेडेंशियल या पेयर किए गए डिवाइस को प्रभावित नहीं करते।",
  "settings.securityControl.records.logFiles.title": "एप्लिकेशन और एजेंट की लॉग फ़ाइलें",
  "settings.securityControl.records.logFiles.description":
    "डेस्कटॉप एप्लिकेशन, उसकी सेवाएँ, उसके द्वारा शुरू किए गए एजेंट और लोकल कोर इस कंप्यूटर पर निदान लॉग फ़ाइलें लिखते हैं। सहायता > लॉग एक्सपोर्ट करें इन्हें समस्या रिपोर्ट के लिए एकत्र करता है।",
  "settings.securityControl.records.logFiles.off":
    "बंद होने पर लॉग फ़ाइलों में कुछ नहीं लिखा जाता और लॉग एक्सपोर्ट करें उपलब्ध नहीं रहता। कोई गंभीर त्रुटि फिर भी मानक त्रुटि आउटपुट में एक छोटी पंक्ति लिख सकती है।",
  "settings.securityControl.records.logFiles.delete":
    "हटाने से एप्लिकेशन, एजेंट और लोकल कोर की लॉग फ़ाइलें, स्किल सक्रियण लॉग और एक्सटेंशन गतिविधि लॉग हट जाते हैं।",
  "settings.securityControl.records.usageRecords.title": "उपयोग रिकॉर्ड",
  "settings.securityControl.records.usageRecords.description":
    "प्रत्येक मॉडल अनुरोध, टर्न और टूल कॉल को उसकी टोकन संख्या और अवधि के साथ रिकॉर्ड किया जाता है। उपयोग पेज और किसी कार्य के टोकन योग इन्हीं रिकॉर्ड पर आधारित होते हैं।",
  "settings.securityControl.records.usageRecords.off":
    "बंद होने पर कुछ भी रिकॉर्ड नहीं होता और उपयोग पेज कोई डेटा नहीं दिखाता।",
  "settings.securityControl.records.usageRecords.delete":
    "हटाने से मॉडल, टर्न और टूल का रिकॉर्ड किया गया उपयोग हट जाता है। बातचीत बनी रहती है।",
  "settings.securityControl.records.modelIo.title": "मॉडल इनपुट और आउटपुट रिकॉर्ड",
  "settings.securityControl.records.modelIo.description":
    "मॉडल कॉल ट्रेस देखने के लिए मॉडल अनुरोध और प्रतिक्रियाएँ इस कंप्यूटर पर सहेजी जाती हैं। पुराने रिकॉर्ड अपने-आप हटा दिए जाते हैं, और गोपनीय जानकारी छिपाना चालू रहने पर गोपनीय जानकारी छिपाई जाती है।",
  "settings.securityControl.records.modelIo.off":
    "बंद होने पर मॉडल अनुरोध और प्रतिक्रियाएँ सहेजी नहीं जातीं।",
  "settings.securityControl.records.modelIo.delete":
    "हटाने से सहेजे गए मॉडल अनुरोध और प्रतिक्रियाएँ हट जाती हैं।",
  "settings.securityControl.records.debugSnapshots.title": "सत्र डीबग स्नैपशॉट",
  "settings.securityControl.records.debugSnapshots.description":
    "हाल के मॉडल अनुरोधों की नेटवर्क स्थिति, समय और कैश आँकड़े किसी बातचीत के डेवलपर टूल के लिए मेमोरी में रखे जाते हैं। इन्हें कभी डिस्क पर नहीं लिखा जाता।",
  "settings.securityControl.records.debugSnapshots.off":
    "बंद होने पर कुछ नहीं रखा जाता और अब तक रखे गए स्नैपशॉट हटा दिए जाते हैं।",
  "settings.securityControl.records.confirm.title": "यह रिकॉर्ड बंद करें?",
  "settings.securityControl.records.confirm.description":
    "स्विच बंद होने के बाद आगे कुछ रिकॉर्ड नहीं होता। अब तक रिकॉर्ड की गई जानकारी रखी या हटाई जा सकती है।",
  "settings.securityControl.records.confirm.descriptionKeepOnly":
    "स्विच बंद होने के बाद आगे कुछ रिकॉर्ड नहीं होता। अब तक रिकॉर्ड की गई जानकारी रखी जाती है और डेस्कटॉप एप्लिकेशन में हटाई जा सकती है।",
  "settings.securityControl.records.confirm.cancel": "रद्द करें",
  "settings.securityControl.records.confirm.keep": "बंद करें और रखें",
  "settings.securityControl.records.confirm.turnOff": "बंद करें",
  "settings.securityControl.records.confirm.delete": "बंद करें और हटाएँ",
  "settings.securityControl.records.deleted": "रिकॉर्ड किया गया डेटा हटा दिया गया।",
  "settings.securityControl.records.deleteFailed":
    "स्विच बंद है, लेकिन रिकॉर्ड किया गया डेटा हटाया नहीं जा सका।",
  "settings.securityControl.records.usageOff.title": "उपयोग रिकॉर्ड बंद हैं",
  "settings.securityControl.records.usageOff.description":
    "यह पेज केवल तब का उपयोग दिखाता है जब उपयोग रिकॉर्ड चालू हों। चालू करने पर अभी से उपयोग रिकॉर्ड होने लगता है।",
  "settings.securityControl.records.debugOff":
    "सत्र डीबग स्नैपशॉट बंद हैं। यहाँ अनुरोध का विवरण देखने के लिए इन्हें सेटिंग > सुरक्षा और नियंत्रण में चालू करें।",
};
