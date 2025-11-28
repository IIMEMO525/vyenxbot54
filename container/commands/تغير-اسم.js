/**
 * changeGroupName.js
 * بلوقن: تغير-اسم
 * 
 * المنطق:
 * - يغير اسم الجروب إلى النص الذي يكتبه المستخدم بعد الأمر.
 * - لازم البوت يكون أدمن في الجروب.
 */

module.exports = {
  name: 'تغير-اسم',
  aliases: ['تغيير-الاسم', 'rename', 'setname'],
  description: 'تغيير اسم المجموعة إلى الاسم الجديد المحدد.',
  category: 'الإدارة',

  execute: async function ({ gintoki, chatId, m }) {
    try {
      // استخراج النص بعد الأمر
      const body = m.message?.conversation || m.message?.extendedTextMessage?.text || '';
      const args = body.trim().split(' ').slice(1);
      const newName = args.join(' ');

      if (!newName) {
        await gintoki.sendMessage(chatId, {
          text: '❌ يرجى كتابة الاسم الجديد بعد الأمر.\nمثال:\n`.تغير-اسم سانجي`'
        }, { quoted: m });
        return;
      }

      // التحقق أن الرسالة في جروب
      if (!chatId.endsWith('@g.us')) {
        await gintoki.sendMessage(chatId, { text: '❌ هذا الأمر يعمل فقط داخل المجموعات.' }, { quoted: m });
        return;
      }

      // محاولة تغيير الاسم
      await gintoki.groupUpdateSubject(chatId, newName);

      await gintoki.sendMessage(chatId, {
        text: `✅ تم تغيير اسم المجموعة إلى: *${newName}*`
      }, { quoted: m });

    } catch (err) {
      console.error('❌ خطأ في تغيير الاسم:', err.message);
      await gintoki.sendMessage(chatId, {
        text: '⚠️ فشل في تغيير اسم المجموعة. تأكد أن البوت أدمن في الجروب.'
      }, { quoted: m });
    }
  }
};