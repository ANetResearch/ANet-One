/** Agent connections card (specs/anet-components.md, "Agent connections"). Hindi copy; keys match en-US.ts. */
export const anetAgentConnectionsMessagesHiIN: Record<string, string> = {
  "anetComponents.agents.title": "एजेंट कनेक्शन",
  "anetComponents.agents.description":
    "इस कंप्यूटर पर Claude Code को ANet Inbox से जोड़ता है। कुछ भी स्वचालित रूप से इंस्टॉल नहीं किया जाता: प्रत्येक बदलाव पूरा दिखाया जाता है और केवल पुष्टि के बाद किया जाता है।",
  "anetComponents.agents.loading": "एजेंट कनेक्शन पढ़े जा रहे हैं",
  "anetComponents.agents.planning": "बदलाव तैयार किया जा रहा है",
  "anetComponents.agents.availability.inbox-missing":
    "ANet Inbox इंस्टॉल नहीं है। एजेंटों को जोड़ने के लिए इसे ANet घटकों में इंस्टॉल करें।",
  "anetComponents.agents.availability.inbox-too-old":
    "इंस्टॉल किया गया ANet Inbox एजेंट कनेक्शन प्रदान नहीं करता। ANet Inbox को संस्करण 0.2.0 या उसके बाद के संस्करण में अपडेट करें।",
  "anetComponents.agents.availability.failed": "एजेंट कनेक्शन पढ़े नहीं जा सके। {detail}",
  "anetComponents.agents.claude.found": "Claude Code {version}, {path} पर।",
  "anetComponents.agents.claude.foundUnversioned": "Claude Code, {path} पर।",
  "anetComponents.agents.claude.missing":
    "इस कंप्यूटर पर Claude Code नहीं मिला। इसके लिए सेटिंग्स फिर भी तैयार की जा सकती हैं।",
  "anetComponents.agents.settings.error": "सेटिंग्स फ़ाइल {path} पढ़ी नहीं जा सकी: {detail}",
  "anetComponents.agents.binaryMissing":
    "इंस्टॉल किए गए हुक एक ऐसे प्रोग्राम को कॉल करते हैं जो अब मौजूद नहीं है। उन्हें सुधारने के लिए हुक अपडेट करें।",
  "anetComponents.agents.inboxStopped":
    "ANet Inbox नहीं चल रहा है। इसके चलने तक Claude Code टर्मिनल में पूछता है।",
  "anetComponents.agents.switch.decisions": "पेयर किए गए डिवाइस पर निर्णय",
  "anetComponents.agents.switch.decisions.description":
    "Claude Code के अनुमति अनुरोध, प्रश्न और प्लान स्वीकृतियाँ पेयर किए गए डिवाइस पर भेजी जाती हैं। उत्तर न मिलने पर Claude Code टर्मिनल में पूछता है।",
  "anetComponents.agents.switch.progress": "प्रगति और संदेश",
  "anetComponents.agents.switch.progress.description":
    "Claude Code सेशन का प्रत्येक टर्न अपने मुख्य चरणों और परिणाम के साथ एक कार्य बन जाता है, और स्वामी के संदेश सेशन तक पहुँचते हैं।",
  "anetComponents.agents.switch.tools": "एजेंट के लिए टूल",
  "anetComponents.agents.switch.tools.description":
    "Claude Code के लिए ANet Inbox MCP सर्वर पंजीकृत करता है, ताकि एजेंट स्वयं सूचनाएँ भेज सके, प्रश्न पूछ सके और अपने कार्यों की जानकारी दे सके।",
  "anetComponents.agents.partial": "आंशिक रूप से इंस्टॉल",
  "anetComponents.agents.update.description":
    "इंस्टॉल किए गए कनेक्शन ANet Inbox के इस संस्करण के कनेक्शनों से भिन्न हैं।",
  "anetComponents.agents.update.hooks": "हुक अपडेट करें",
  "anetComponents.agents.update.mcp": "MCP पंजीकरण अपडेट करें",
  "anetComponents.agents.confirm.title.hooksInstall": "ANet Inbox हुक इंस्टॉल करें",
  "anetComponents.agents.confirm.title.hooksUninstall": "ANet Inbox हुक हटाएँ",
  "anetComponents.agents.confirm.title.hooksUpdate": "ANet Inbox हुक अपडेट करें",
  "anetComponents.agents.confirm.title.mcpInstall": "ANet Inbox MCP सर्वर पंजीकृत करें",
  "anetComponents.agents.confirm.title.mcpUninstall": "ANet Inbox MCP सर्वर हटाएँ",
  "anetComponents.agents.confirm.title.mcpUpdate": "ANet Inbox MCP सर्वर अपडेट करें",
  "anetComponents.agents.confirm.description":
    "ANet Inbox द्वारा बताया गया बदलाव ठीक नीचे दिया गया है। अन्य सभी प्रविष्टियाँ और सेटिंग्स यथावत रहती हैं।",
  "anetComponents.agents.confirm.replanned":
    "बदलाव तैयार होने के बाद फ़ाइलें बदल गईं, और कुछ भी लागू नहीं किया गया। नीचे नया बदलाव दिया गया है।",
  "anetComponents.agents.confirm.apply": "बदलाव लागू करें",
  "anetComponents.agents.change.file": "फ़ाइल",
  "anetComponents.agents.change.profiles": "प्रोफ़ाइल",
  "anetComponents.agents.change.scope": "दायरा",
  "anetComponents.agents.change.backup": "वर्तमान फ़ाइल की एक प्रति उसी फ़ोल्डर में रखी जाती है।",
  "anetComponents.agents.change.nothing": "कोई बदलाव नहीं होता: कॉन्फ़िगरेशन पहले से अनुरोध के अनुसार है।",
  "anetComponents.agents.change.remove": "हटाई जाने वाली प्रविष्टियाँ: {count}",
  "anetComponents.agents.change.add": "जोड़ी जाने वाली प्रविष्टियाँ: {count}",
  "anetComponents.agents.change.run": "चलाए जाने वाले कमांड: {count}",
  "anetComponents.agents.change.entry": "प्रोफ़ाइल {profile}, समय सीमा {timeout} सेकंड",
  "anetComponents.agents.change.async": "पृष्ठभूमि में चलता है",
  "anetComponents.agents.outcome.done": "बदलाव लागू कर दिया गया है।",
  "anetComponents.agents.outcome.failed": "बदलाव लागू नहीं किया गया। {detail}",
  "anetComponents.agents.outcome.unavailable": "ANet Inbox यह बदलाव नहीं कर सकता। {detail}",
  "anetComponents.agents.outcome.busy": "एक अन्य बदलाव चल रहा है। उसके पूरा होने के बाद पुनः प्रयास करें।",
};
