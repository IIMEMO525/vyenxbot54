const { downloadContentFromMessage } = require('baileys-pro');
const webp = require('node-webpmux');

module.exports = {
  name: 'exif',
  aliases: ['stickerexif', 'بينترexif'],
  category: 'المطور',
  execute: async (context) => {
    const { gintoki, m, chatId, gintokireply } = context;

    // لازم يكون الرد على استيكر
    if (!m.quoted || m.quoted.mtype !== 'stickerMessage') {
      return await gintokireply("⚠️ استخدم الأمر بالرد على ملصق.");
    }

    try {
      // دالة تحميل يدوية
      async function downloadSticker(quoted) {
        const stream = await downloadContentFromMessage(quoted, 'sticker');
        let buffer = Buffer.from([]);
        for await (const chunk of stream) {
          buffer = Buffer.concat([buffer, chunk]);
        }
        return buffer;
      }

      // ننزل الاستيكر كبافر
      const buffer = await downloadSticker(m.quoted);

      // نقرأ EXIF
      const img = new webp.Image();
      await img.load(buffer);

      let exifData = img.exif ? img.exif.toString() : null;

      if (!exifData) {
        return await gintoki.sendMessage(chatId, {
          text: `ℹ️ الاستيكر ما يحتوي EXIF.`
        }, { quoted: m });
      }

      // محاولة تحويله JSON
      let parsed;
      try {
        parsed = JSON.parse(exifData);
      } catch {
        parsed = { raw: exifData };
      }

      await gintoki.sendMessage(chatId, {
        text: `📌 بيانات EXIF:\n\`\`\`${JSON.stringify(parsed, null, 2)}\`\`\``
      }, { quoted: m });

    } catch (err) {
      console.error("خطأ:", err);
      await gintoki.sendMessage(chatId, {
        text: `❌ فشل استخراج EXIF:\n${err.message}`
      }, { quoted: m });
    }
  }
};