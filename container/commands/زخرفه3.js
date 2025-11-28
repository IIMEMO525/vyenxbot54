const axios = require('axios');

module.exports = {
  name: 'زخرفه3',
  aliases: ['زخرفه3', 'زغرفه3'],
  category: 'fun',
  description: 'يزخرف النص باستخدام موقع خارجي أنماط كثيرة',

  async execute({ gintoki, m, args, chatId, gintokireply }) {
    const text = args.join(' ').trim();
    if (!text) return gintokireply('✨ اكتب الاسم أو الجملة ليتم زخرفتها');

    try {
      // مثال افتراضي: موقع يوفر API لنمط “styles” من JSON — هذا مجرد تخيل، تحتاج تعديل حسب الموقع الحقيقي
      const res = await axios.get('https://textfancy.com/api/font-converter', {
        params: { text }
      });
      const styles = res.data.styles;  // نفترض إنه يعطينا قائمة زي ["style1", "style2", ...]
      if (!styles) return gintokireply('⚠️ الموقع ما رجع أنماط');

      // نقتصر على أول 30 نمط أو عدد المتاح
      const list = styles.slice(0, 30).map((st, i) => `${(i+1).toString().padStart(2, '0')}. ${st}`).join('\n');

      const header = `╭═━━═•═━━═╮\n✨ *أنماط مزخرفة من الموقع* ✨\n「 ${text} 」\n╰═━━═•═━━═╯\n\n`;
      const footer = `\n🔁 استخدم: .زخرفه3 <النص>\n`;

      await gintoki.sendMessage(chatId, { text: header + list + footer }, { quoted: m });
    } catch (err) {
      console.error('Error in external font API:', err.message);
      return gintokireply('❌ حدث خطأ أثناء الاتصال بالموقع للخطوط المزخرفة.');
    }
  }
};