const fs = require("fs");

module.exports = {
  name: "طرد",
  aliases: ["kick", "ban"],
  category: "المجموعة",
  desc: "🚫 طرد عضو من المجموعة",
  
  execute: async function ({ gintoki, m, chatId, args, isGroup, isAdmin, isBotAdmin, participants, gintokireply, isOwner }) {

    // 🧠 فحص وضع التطوير
    const devData = JSON.parse(fs.readFileSync("./data/devmode.json"));
    if (devData.active && !isOwner) {
      return gintokireply("⚙️ البوت حالياً في *وضع التطوير*، الأوامر متاحة فقط للمالك 👑");
    }

    // ✅ تحقق أن الأمر داخل مجموعة
    if (!isGroup) return gintokireply("❌ هذا الأمر يعمل فقط داخل المجموعات.");

    // ✅ تحقق أن البوت أدمن
    if (!isBotAdmin) return gintokireply("⚠️ يجب أن أكون أدمن لطرد أحد.");

    // ✅ تحقق أن المستخدم أدمن
    if (!isAdmin) return gintokireply("🚫 فقط الأدمن يمكنه استخدام هذا الأمر.");

    // 📌 تحديد الشخص المنشن
    const mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    if (!mention) {
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      return gintokireply("👤 منشن الشخص الذي تريد طرده.\nمثال:\n`.طرد @الرقم`");
    }

    // 🚫 تأكد أنه ليس نفسه أو البوت
    if (mention === m.sender) return gintokireply("😅 لا يمكنك طرد نفسك!");
    if (mention === gintoki.user.id.split(":")[0] + "@s.whatsapp.net") return gintokireply("😎 لا يمكنك طرد البوت.");

    try {
      // ✅ تنفيذ الطرد
      await gintoki.groupParticipantsUpdate(chatId, [mention], "remove");
      await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
      return gintokireply(`🚫 تم طرد @${mention.split('@')[0]} من المجموعة.`, { mentions: [mention] });
    } catch (err) {
      console.error("خطأ في أمر الطرد:", err);
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      return gintokireply("❌ حصل خطأ أثناء محاولة الطرد. تأكد أن البوت أدمن.");
    }
  }
};