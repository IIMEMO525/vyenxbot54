// commands/moshref.js
const fs = require("fs");
const path = require("path");
const {
  isMainOwner,
  addOwner,
  addPremium,
  isOwner,
  isPremium,
} = require("../lib/isOwner");

module.exports = {
  name: "مشرف",
  aliases: ["owner", "اداره", "مشرفين"],
  category: "النظام",
  desc: "🔧 إدارة المشرفين والبريميوم (إضافة / حذف / عرض)",

  execute: async function ({ m, args, sender, reply }) {
    try {
      if (!isMainOwner(sender))
        return reply("❌ هذا الأمر خاص بالمالك الأساسي فقط.");

      const sub = args[0]?.toLowerCase();
      const act = args[1]?.toLowerCase();
      const target =
        m.mentionedJid?.[0] ||
        (args[2] && args[2].replace(/[^0-9]/g, "") + "@s.whatsapp.net");

      if (!sub)
        return reply(
          `⚙️ أوامر إدارة المشرفين:\n\n` +
            `• .مشرف اضافة @شخص\n` +
            `• .مشرف حذف @شخص\n` +
            `• .مشرف بريميوم اضافة @شخص\n` +
            `• .مشرف بريميوم حذف @شخص\n` +
            `• .مشرف لسته`
        );

      if (sub === "اضافة") {
        if (!target) return reply("📎 منشن أو اكتب رقم لإضافته.");
        addOwner(target);
        return reply(`✅ تمت إضافة ${target.split("@")[0]} إلى المشرفين.`);
      }

      if (sub === "بريميوم" && act === "اضافة") {
        if (!target) return reply("📎 منشن أو اكتب رقم لإضافته.");
        addPremium(target);
        return reply(`💎 تمت إضافة ${target.split("@")[0]} إلى البريميوم.`);
      }

      if (sub === "لسته") {
        const ownerFile = path.join(__dirname, "../data/owner.json");
        const premiumFile = path.join(__dirname, "../data/premium.json");

        const owners = fs.existsSync(ownerFile)
          ? JSON.parse(fs.readFileSync(ownerFile))
          : [];
        const prems = fs.existsSync(premiumFile)
          ? JSON.parse(fs.readFileSync(premiumFile))
          : [];

        return reply(
          `👑 المشرفين:\n${owners.map((o) => "• " + o).join("\n") || "لا يوجد"}\n\n` +
            `💎 البريميوم:\n${prems.map((p) => "• " + p).join("\n") || "لا يوجد"}`
        );
      }

      return reply("❌ استخدم `.مشرف` لمعرفة الأوامر.");
    } catch (e) {
      console.log("❌ خطأ في أمر مشرف:", e);
      reply("⚠️ حدث خطأ داخلي، تمت متابعته.");
    }
  },
};