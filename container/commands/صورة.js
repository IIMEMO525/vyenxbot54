const { exec } = require("child_process");
const fs = require("fs");
const { downloadContentFromMessage } = require("baileys-pro");

module.exports = {
  name: "صورة",
  aliases: ["toimg", "ملصق_لصورة"],
  category: "تحويلات",

  execute: async ({ gintoki, m, gintokireply, usedPrefix: prefix }) => {

    // إيجاد الرسالة المقتبسة
    let quoted =
      m.quoted?.message ||
      m.message?.extendedTextMessage?.contextInfo?.quotedMessage;

    if (!quoted) {
      return gintokireply("❌ يجب الرد على *ملصق*.");
    }

    // استخراج الملصق مهما كان مكانه
    const sticker =
      quoted.stickerMessage ||
      quoted?.ephemeralMessage?.message?.stickerMessage ||
      quoted?.viewOnceMessage?.message?.stickerMessage;

    if (!sticker) {
      return gintokireply(
        "❌ الرسالة المردود عليها ليست *ملصقاً*! (يجب أن يكون هذا ملصقًا)."
      );
    }

    // منع الملصق المتحرك webp
    if (sticker.isAnimated) {
      return gintokireply(
        `⚠️ هذا الملصق *متحرك*. استخدم أمر ${prefix}فيديو لتحويله.`
      );
    }

    try {
      await gintoki.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });

      // تحميل الملصق
      const stream = await downloadContentFromMessage(sticker, "sticker");
      let buffer = Buffer.from([]);

      for await (const chunk of stream) {
        buffer = Buffer.concat([buffer, chunk]);
      }

      if (!buffer.length) {
        return gintokireply("❌ فشل تنزيل الملصق.");
      }

      const inPath = `./st_${Date.now()}.webp`;
      const outPath = `./img_${Date.now()}.jpg`;

      fs.writeFileSync(inPath, buffer);

      exec(`ffmpeg -i "${inPath}" "${outPath}"`, async (err) => {
        if (err) {
          return gintokireply("❌ فشل التحويل. تأكد من تثبيت FFmpeg.");
        }

        const img = fs.readFileSync(outPath);
        await gintoki.sendMessage(m.chat, { image: img }, { quoted: m });

        fs.unlinkSync(inPath);
        fs.unlinkSync(outPath);

        await gintoki.sendMessage(m.chat, {
          react: { text: "✔️", key: m.key },
        });
      });
    } catch (e) {
      console.error(e);
      gintokireply("🚨 حدث خطأ أثناء المعالجة.");
    }
  },
};