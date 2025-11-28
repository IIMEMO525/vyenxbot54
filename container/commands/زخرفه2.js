// plugins/zakhrafa-api.js
// يتصل بموقع زخرفة خارجي لجلب خطوط احترافية
const axios = require('axios');

module.exports = {
  name: 'زخرفه2',
  aliases: ['زغرفه2', 'زخرفة2'],
  category: 'fun',
  description: 'زخرفة متصلة بموقع زخرفة عبر الإنترنت.',

  async execute({ gintoki, m, args, chatId, gintokireply }) {
    const text = (args || []).join(' ').trim();
    if (!text) return gintokireply('✨ اكتب الجملة أو الاسم اللي تبي تزخرفه\nمثال: .زخرفه2 Aizen');

    try {
      const { data } = await axios.get(`https://api.popcat.xyz/fancytext?text=${encodeURIComponent(text)}`);
      if (!data || !data.result) return gintokireply('⚠️ لم يتمكن الموقع من توليد زخارف حالياً.');

      const header = `╭══•ೋ•✦•ೋ•══╮\n✨ *زخارف احترافية من الموقع* ✨\n「 ${text} 」\n╰══•ೋ•✦•ೋ•══╯\n\n`;
      const body = data.result.map((z, i) => `${(i + 1).toString().padStart(2, '0')}. ${z}`).join('\n');
      const footer = `\n🌐 زخرفة عبر الإنترنت\n🔁 استخدم: .زخرفه2 <النص>`;

      await gintoki.sendMessage(chatId, { text: header + body + footer }, { quoted: m });
    } catch (err) {
      console.error(err);
      return gintokireply('❌ حدث خطأ أثناء الاتصال بالموقع.');
    }
  }
};