const axios = require("axios");

module.exports = {
  name: "ج",
  aliases: ["صورةجروب", "جلب_الصورة", "جروب_صورة", "جلب_صوره"],
  category: "جروبات",
  desc: "📸 جلب صورة الجروب الحالية",

  execute: async function ({ gintoki, chatId, m, gintokireply, isGroup }) {
    try {
      if (!isGroup)
        return gintokireply("❌ هذا الأمر يعمل داخل الجروبات فقط.");

      // الحصول على صورة الجروب
      const ppUrl = await gintoki.profilePictureUrl(chatId, "image")
        .catch(() => null);

      if (!ppUrl)
        return gintokireply("⚠️ لا توجد صورة جروب حالياً.");

      // إرسال الصورة
      await gintoki.sendMessage(chatId, {
        image: { url: ppUrl },
        caption: "📸 *هذه صورة الجروب الحالية*"
      }, { quoted: m });

    } catch (err) {
      console.error("❌ Error in ج:", err);
      return gintokireply("⚠️ حدث خطأ أثناء جلب صورة الجروب.");
    }
  },
};