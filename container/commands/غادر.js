const fs = require("fs");
const path = require("path");

const settingsFile = path.join(__dirname, "../data/leavemsg.json");

// إنشاء ملف الإعدادات إذا غير موجود
if (!fs.existsSync(settingsFile)) {
  fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
  fs.writeFileSync(settingsFile, JSON.stringify({ enabled: false }, null, 2));
}

module.exports = {
  name: "غادر",
  aliases: ["leave", "المغادر"],
  category: "جروبات",
  desc: "تشغيل أو إيقاف رسائل المغادرة",

  execute: async ({ gintoki, chatId, args, gintokireply, isGroup }) => {
    if (!isGroup) return gintokireply("❌ هذا الأمر يعمل داخل الجروبات فقط.");

    let settings = JSON.parse(fs.readFileSync(settingsFile));

    let option = args[0];

    if (!option) {
      return gintokireply("⚙️ استخدم:\n\n.غادر اون — تشغيل\n.غادر اوف — إيقاف");
    }

    if (option === "اون") {
      settings.enabled = true;
      fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
      return gintokireply("✅ تم *تشغيل* نظام المغادرة.");
    }

    if (option === "اوف") {
      settings.enabled = false;
      fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
      return gintokireply("🚫 تم *إيقاف* نظام المغادرة.");
    }

    return gintokireply("⚠️ استخدم: اون / اوف");
  }
};