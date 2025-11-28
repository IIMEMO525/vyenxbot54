module.exports = {
  name: 'اختبار',
  aliases: ['testmsg'],
  category: 'نظام',
  execute: async function({ gintoki, chatId, m }) {
    try {
      console.log('==== محتوى الرسالة ====');
      console.log(JSON.stringify(m, null, 2));
      await gintoki.sendMessage(chatId, { text: '✅ تم طباعة محتوى الرسالة في الكونسول' }, { quoted: m });
    } catch (e) {
      console.log('خطأ:', e);
      await gintoki.sendMessage(chatId, { text: '❌ خطأ أثناء الاختبار: ' + e.message }, { quoted: m });
    }
  }
};