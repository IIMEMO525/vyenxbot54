const fs = require("fs");

const configPath = "./data/lag.json";
const restartPath = "./data/restart.json";

if (!fs.existsSync("./data")) fs.mkdirSync("./data");
if (!fs.existsSync(configPath)) fs.writeFileSync(configPath, JSON.stringify({ enabled: false }, null, 2));
if (!fs.existsSync(restartPath)) fs.writeFileSync(restartPath, JSON.stringify({ lastRestart: null }, null, 2));

let log = [];

module.exports = {
  name: "لاق",
  aliases: ["lag"],
  category: "النظام",

  execute: async ({ gintoki, reply, args, isGroup, chatId }) => {
    try {
      if (!isGroup) return reply("❌ فقط داخل الجروبات.");

      let cfg = JSON.parse(fs.readFileSync(configPath));
      let cmd = args[0];

      if (cmd === "اون") {
        cfg.enabled = true;
        fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2));
        return reply("✅ تم تشغيل نظام حماية اللّاق داخل الجروب.");
      }

      if (cmd === "اوف") {
        cfg.enabled = false;
        fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2));
        return reply("⛔ تم إيقاف نظام الحماية.");
      }

      return reply("⚙️ `.لاق اون`\n⚙️ `.لاق اوف`");

    } catch (err) {
      console.log("lag execute error ignored:", err);
      try { await gintoki.sendMessage(chatId, { text: "⚠️ خطأ بسيط تم تجاوزه." }); } catch {}
    }
  },

  onMessage: async ({ gintoki, m, isGroup }) => {
    try {
      if (!isGroup) return;

      let cfg = JSON.parse(fs.readFileSync(configPath));
      if (!cfg.enabled) return;

      const groupId = m.key.remoteJid;
      const user = m.key.participant || "unknown";
      const time = Date.now();

      // تسجيل النشاط
      log.push({ user, time });

      // فقط آخر 10 ثوان
      log = log.filter(x => time - x.time < 10000);

      // عدد الأعضاء المختلفين
      const uniqueUsers = new Set(log.map(x => x.user)).size;

      if (uniqueUsers >= 4) {
        // إرسال رسالة للجروب (مش للخاص)
        try {
          await gintoki.sendMessage(groupId, {
            text: "⚠️ تم اكتشاف ضغط كبير داخل الجروب!\n♻️ إعادة تشغيل لحماية الجلسة..."
          });
        } catch (e) {
          console.log("send msg error ignored:", e);
        }

        // حفظ وقت اخر رستارت
        fs.writeFileSync(
          restartPath,
          JSON.stringify({ lastRestart: new Date().toISOString() }, null, 2)
        );

        // إعادة التشغيل
        setTimeout(() => {
          console.log("🔄 Restart triggered by lag system...");
          process.exit(0);
        }, 1200);
      }

    } catch (err) {
      console.log("lag onMessage error ignored:", err);
    }
  }
};