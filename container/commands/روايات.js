const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { prepareWAMessageMedia, generateWAMessageFromContent } = require('baileys-pro');

const novelsPath = path.join(__dirname, '../data/novels.json');

function saveNovels(chatId, novels) {
  const all = fs.existsSync(novelsPath) ? JSON.parse(fs.readFileSync(novelsPath)) : {};
  all[chatId] = novels;
  fs.writeFileSync(novelsPath, JSON.stringify(all, null, 2));
}

module.exports = {
  name: 'روايات',
  aliases: ['روايه', 'novels', 'books'],
  category: 'ثقافة',
  description: '📚 جلب روايات الكاتب مع صور الأغلفة',

  execute: async function ({ gintoki, chatId, args }) {
    try {
      const author = args.join(' ') || "غابرييل غارسيا ماركيث";

      const searchUrl = `https://openlibrary.org/search.json?author=${encodeURIComponent(author)}&limit=8`;
      const res = await axios.get(searchUrl);

      if (!res.data.docs || res.data.docs.length === 0) {
        return await gintoki.sendMessage(chatId, { text: `❌ لم أجد روايات تخص "${author}".` });
      }

      // حفظ النتائج ليستفيد منها أمر .اقرأ
      saveNovels(chatId, res.data.docs);

      let novelsText = `📚 *روايات ${author}:*\n\n`;
      res.data.docs.slice(0, 8).forEach((b, i) => {
        const title = b.title || "بدون عنوان";
        const year = b.first_publish_year || "غير معروف";
        novelsText += `📖 ${i + 1}. *${title}*\n📅 سنة النشر: ${year}\n\n`;
      });

      await gintoki.sendMessage(chatId, { text: novelsText + "✨ تم عرض بعض روايات الكاتب." });

    } catch (err) {
      console.error(err);
      await gintoki.sendMessage(chatId, { text: '⚠️ حدث خطأ أثناء جلب الروايات.' });
    }
  },
};