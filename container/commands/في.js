const fs = require("fs");
const { downloadContentFromMessage } = require("baileys-pro");

function extractSticker(msg) {
    return (
        msg?.stickerMessage ||
        msg?.ephemeralMessage?.message?.stickerMessage ||
        msg?.viewOnceMessage?.message?.stickerMessage ||
        null
    );
}

module.exports = {
  name: "في",
  aliases: ["video", "tovideo", "gif"],
  category: "تحويلات",

  execute: async ({ gintoki, m, gintokireply }) => {
    let quoted =
      m.quoted?.message ||
      m.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    if (!quoted) {
      return gintokireply("❌ يجب الرد على *ملصق متحرك*.");
    }

    const sticker = extractSticker(quoted);
    if (!sticker) return gintokireply("❌ الرسالة المردود عليها ليست ملصقاً.");
    if (!sticker.isAnimated) return gintokireply("⚠️ هذا الملصق غير متحرك!");

    try {
      await gintoki.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });

      // تحميل البفر مباشرة
      const stream = await downloadContentFromMessage(sticker, "sticker");
      let buffer = Buffer.from([]);

      for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk]);
      }

      if (!buffer.length) return gintokireply("❌ فشل تنزيل الملصق.");

      // هنا نرسل نفس البفر كـ فيديو بدون تحويل
      await gintoki.sendMessage(
        m.chat,
        {
          video: buffer,   // أهم شيء
          mimetype: "video/mp4",  // نخدع الواتساب يعرضه كفيديو
          fileName: "video.mp4",
        },
        { quoted: m }
      );

      await gintoki.sendMessage(m.chat, {
        react: { text: "✔️", key: m.key },
      });
    } catch (e) {
      console.error(e);
      gintokireply("🚨 حدث خطأ أثناء المعالجة.");
    }
  },
};