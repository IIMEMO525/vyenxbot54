module.exports = {
  name: "تحميل",
  aliases: ["apk","app"],
  execute: async ({ gintoki, m, text, gintokireply }) => {
    
    if (!text) return gintokireply("❗ اكتب اسم التطبيق\nمثال: تحميل Free Fire");

    const appName = text.trim();

    // الخطوة 1: إرسال اختيار الموقع
    const buttons = [
      { buttonId: `.dlsite ${appName} uptodown`, buttonText: { displayText: "⬇️ Uptodown" }, type: 1 },
      { buttonId: `.dlsite ${appName} aptoide`, buttonText: { displayText: "🌐 Aptoide" }, type: 1 },
      { buttonId: `.dlsite ${appName} apkpure`, buttonText: { displayText: "📦 APKPure" }, type: 1 },
      { buttonId: `.dlsite ${appName} apkcombo`, buttonText: { displayText: "📁 ApkCombo" }, type: 1 },
      { buttonId: `.dlsite ${appName} apkmirror`, buttonText: { displayText: "🔵 APKMirror" }, type: 1 },
    ];

    await gintoki.sendMessage(m.chat, {
      text: `اختر الموقع لتحميل التطبيق:\n📱 الاسم: *${appName}*\n`,
      buttons
    }, { quoted: m });

  }
};