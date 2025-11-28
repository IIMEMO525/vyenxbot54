// plugins/autoRestart.js
const fs = require("fs");
const path = require("path");

let AUTO_RESTART = true; // التشغيل الافتراضي ON
const INTERVAL = 6 * 60 * 1000; // كل 6 دقائق

module.exports = {
  name: "اوتو",
  command: "اوتو",
  aliases: ["autorestart", ".اوتو", "restart-auto"],
  category: "النظام",
  desc: "تشغيل أو إيقاف إعادة التشغيل التلقائي + تنظيف الملفات",

  execute: async function (ctx) {
    const { args, gintokireply } = ctx;

    if (!args[0]) {
      return gintokireply(
        `⚙️ *إدارة أوتو-ريستارت*\n\n` +
        `🔘 الحالة الحالية: *${AUTO_RESTART ? "🟢 ON" : "🔴 OFF"}*\n\n` +
        `الاوامر:\n` +
        `• .اوتو on – تشغيل\n` +
        `• .اوتو off – إيقاف`
      );
    }

    if (args[0].toLowerCase() === "on") {
      AUTO_RESTART = true;
      return gintokireply("🟢 تم تشغيل نظام إعادة التشغيل التلقائي كل 6 دقائق.");
    }

    if (args[0].toLowerCase() === "off") {
      AUTO_RESTART = false;
      return gintokireply("🔴 تم إيقاف نظام إعادة التشغيل التلقائي.");
    }
  }
};

// 🔥 مؤقت كل 6 دقائق
setInterval(() => {
  if (!AUTO_RESTART) return;

  console.log("♻️ تنظيف الملفات المؤقتة...");
  cleanTempFolders(["./temp", "./cache", "./session/tmp"]);

  console.log("🔄 إعادة تشغيل البوت...");
  process.exit(1); // KataBump يعمل Restart تلقائي
}, INTERVAL);


// 🧹 دالة تنظيف الملفات
function cleanTempFolders(folders) {
  folders.forEach((folder) => {
    if (!fs.existsSync(folder)) return;
    try {
      fs.readdirSync(folder).forEach((file) => {
        const fullPath = path.join(folder, file);
        fs.rmSync(fullPath, { recursive: true, force: true });
      });
    } catch (err) {
      console.log("خطأ أثناء التنظيف:", err);
    }
  });
}