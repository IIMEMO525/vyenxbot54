const axios = require('axios');
const fs = require('fs');
const path = require('path');

const novelsPath = path.join(__dirname, '../data/novels.json');

function loadNovels(chatId) {
  if (!fs.existsSync(novelsPath)) return null;
  const all = JSON.parse(fs.readFileSync(novelsPath));
  return all[chatId] || null;
}

module.exports = {
  name: 'اقرأ',
  aliases: ['read', 'قراءة'],
  category: 'ثقافة',
  description: '📖 قراءة رواية من آخر نتائج الأمر .روايات',

  execute: async function ({ gintoki, chatId, args }) {
    const index = parseInt(args[0]);
    if (isNaN(index)) {
      return await gintoki.sendMessage(chatId, { text: '🧩 اكتب رقم الرواية التي تريد قراءتها.\nمثلاً: `.اقرأ 2`' });
    }

    const novels = loadNovels(chatId);
    if (!novels || !novels[index - 1]) {
      return await gintoki.sendMessage(chatId, { text: '⚠️ لم أجد نتائج سابقة. استخدم أولاً `.روايات` ثم اختر رقم الرواية.' });
    }

    const novel = novels[index - 1];
    const coverUrl = novel.cover_i
      ? `https://covers.openlibrary.org/b/id/${novel.cover_i}-L.jpg`
      : "https://files.catbox.moe/nc8h4k.jpg";

    let summary = "";
    try {
      const res = await axios.get(`https://openlibrary.org${novel.key}.json`);
      if (res.data.description) {
        summary = typeof res.data.description === 'string'
          ? res.data.description
          : res.data.description.value;
      }
    } catch { summary = ""; }

    const link = `https://openlibrary.org${novel.key}`;
    const caption = `📖 *${novel.title}*\n🖋️ ${novel.author_name?.[0] || "غير معروف"}\n📅 ${novel.first_publish_year || "غير معروف"}\n\n${summary || "❔ لا توجد نبذة متوفرة."}\n\n🔗 *رابط القراءة:* ${link}`;

    await gintoki.sendMessage(chatId, { image: { url: coverUrl }, caption });
  },
};