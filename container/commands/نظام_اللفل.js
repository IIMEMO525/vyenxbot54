const fs = require("fs");
const path = require("path");
const levelSettingsPath = path.join(__dirname, "../data/levelsettings.json");

// تأكد من وجود الملف
if (!fs.existsSync(levelSettingsPath)) {
  fs.mkdirSync(path.dirname(levelSettingsPath), { recursive: true });
  fs.writeFileSync(levelSettingsPath, JSON.stringify({}, null, 2));
}

module.exports = {
  name: "نظام_اللفل",
  aliases: ["levelsystem"],
  category: "مستويات",
  desc: "تشغيل أو إيقاف نظام المستويات في المجموعة",

  execute: async function (ctx) {
    const { gintoki, chatId, args, gintokireply, isGroup, isSenderAdmin, usedPrefix: prefix, commandName: command, isOwner } = ctx;

    // ✅ تحقق من وضع المطور (devmode)
    const devData = JSON.parse(fs.readFileSync("./data/devmode.json", "utf8"));
    if (devData.active && !isOwner) {
      return; // 🚫 إذا الوضع نشط والمستخدم ليس أونر → تجاهله
    }

    if (!isGroup) return gintokireply("❌ هذا الأمر يشتغل فقط داخل الجروبات");
    if (!isSenderAdmin) return gintokireply("⚠️ هذا الأمر للمشرفين فقط");

    const settingsData = JSON.parse(fs.readFileSync(levelSettingsPath));
    const isLevelingActive = settingsData[chatId] === true;

    if (args[0] === "اون") {
      if (isLevelingActive) return gintokireply("✅ نظام المستويات شغال بالفعل!");
      settingsData[chatId] = true;
      fs.writeFileSync(levelSettingsPath, JSON.stringify(settingsData, null, 2));
      return gintokireply("✅ تم تفعيل نظام المستويات بنجاح.");
    }

    if (args[0] === "اوف") {
      if (!isLevelingActive) return gintokireply("⚠️ النظام مبند فعلاً.");
      delete settingsData[chatId];
      fs.writeFileSync(levelSettingsPath, JSON.stringify(settingsData, null, 2));
      return gintokireply("✅ تم تعطيل نظام المستويات.");
    }

    return gintokireply(
      `⚙️ *حالة النظام:* ${isLevelingActive ? "✅ شغال" : "❌ معطل"}\n\n${prefix + command} اون\n${prefix + command} اوف`
    );
  },
};