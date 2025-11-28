const axios = require('axios');
const baileys = require('baileys-pro');
const { generateProfilePicture } = require('../lib/myfunc');
module.exports = {
  name: 'ملصق',
  aliases: ['stickerp', 'بينترملصق'],
  category: 'التحميل',
  execute: async (context) => {
    const { gintoki, m, chatId, gintokireply, text, settings, imageToWebp, writeExif } = context;

    if (!text) {
      return await gintokireply("⚠️ أدخل مصطلح البحث.\n\nمثال: *.ملصق جينتوكي|10*");
    }

    // تقسيم النص على "|"
    let [query, limitRaw] = text.split('|');
    query = query.trim();
    let limit = parseInt(limitRaw) || 5;
    if (limit > 50) limit = 50;

    await gintoki.sendMessage(chatId, { react: { text: "⌛", key: m.key } });
    await gintoki.sendMessage(chatId, {
      text: `_⏳ جاري البحث عن صور وتحويلها ملصقات مربعة.._`
    }, { quoted: m });

    let results = [];
    try {
      const res = await axios.get(`https://api.siputzx.my.id/api/s/pinterest?query=${encodeURIComponent(query)}`);
      if (res.data && Array.isArray(res.data.data)) {
        results = res.data.data.filter(item => item.image_url && typeof item.image_url === 'string');
      }
    } catch (e) {
      console.error(`⚠️ خطأ أثناء جلب الصور: ${e.message}`);
    }

    if (results.length === 0) {
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      return await gintoki.sendMessage(chatId, {
        text: `❌ لم يتم العثور على نتائج لـ *"${query}"*.`
      }, { quoted: m });
    }

    const getRandomItems = (arr, count) => arr.sort(() => 0.5 - Math.random()).slice(0, count);
    const selectedItems = getRandomItems(results, limit);

    for (let item of selectedItems) {
      try {
        const response = await axios.get(item.image_url, { responseType: 'arraybuffer' });
        const imgBuffer = Buffer.from(response.data, 'binary');

        // تحويل الصورة إلى WebP
        const webpBuffer = await imageToWebp(imgBuffer);

        // إضافة EXIF: اسم الحزمة = كلمة البحث، اسم الملصق = اسم البوت
        const stickerPath = await writeExif({ data: webpBuffer, mimetype: 'image/webp' }, {
          packname: query,
          author: settings.botName
        });

        // نقرأ الملصق النهائي
        const finalSticker = require('fs').readFileSync(stickerPath);

        // إرسال الملصق
        await gintoki.sendMessage(chatId, { sticker: finalSticker });

      } catch (e) {
        console.error(`⚠️ فشل تجهيز الملصق: ${e.message}`);
      }
    }

    await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
  }
};