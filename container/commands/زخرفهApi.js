const axios = require('axios');

module.exports = {
  name: 'زخرفهApi',
  aliases: ['زخرفهApi', 'زغرفهApi'],
  category: 'fun',
  description: 'يزخرف النص باستخدام API خارجي',

  async execute({ gintoki, m, args, chatId, gintokireply }) {
    const text = args.join(' ').trim();
    if (!text) return gintokireply('🔸 اكتب النص اللي تبي تزخرفه');

    try {
      // استدعاء API الزخرفي — هذا مثال من RapidAPI
      const res = await axios.get('https://ajith-fancy-text.p.rapidapi.com/fancy', {
        params: { text },
        headers: {
          'X-RapidAPI-Key': 'YOUR_RAPIDAPI_KEY',
          'X-RapidAPI-Host': 'ajith-fancy-text.p.rapidapi.com'
        }
      });

      const list = res.data.result || [];  // حسب شكل الرد
      if (!list.length) {
        return gintokireply('⚠️ ما رجع الموقع أنماط');
      }

      const header = `╭══•ೋ•✦•ೋ•══╮\n✨ أنماط زخرفة عبر API ✨\n「 ${text} 」\n╰══•ೋ•✦•ೋ•══╯\n\n`;
      const body = list.slice(0, 30).map((z, i) => `${(i + 1).toString().padStart(2, '0')}. ${z}`).join('\n');
      const footer = `\n🔁 استخدم: .زخرفهApi <النص>\n`;

      await gintoki.sendMessage(chatId, { text: header + body + footer }, { quoted: m });
    } catch (err) {
      console.error('Error calling fancy API:', err.message);
      return gintokireply('❌ فشل الاتصال بموقع الزخرفة.');
    }
  }
};