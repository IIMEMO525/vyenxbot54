/**
 * chatControl.js
 * 
 * بلوقن: شات
 * 
 * المنطق:
 * .شات قفل → يمنع الأعضاء من إرسال الرسائل
 * .شات فتح → يسمح للأعضاء بإرسال الرسائل
 * 
 * فقط للمطور (مخفي).
 */

module.exports = {
  name: 'شات',
  aliases: ['chat', 'قفل-الشات', 'فتح-الشات'],
  category: 'المطور', // 👈 نقلناها لقسم المطور
  owner: true, // 👈 عشان المطور فقط
  hidden: true, // 👈 عشان متظهرش في أوامر البوت
  description: '🔒 أمر خاص بالمطور لقفل أو فتح الشات في الجروب',

  execute: async function (ctx) {
    try {
      const { gintoki, chatId, args, gintokireply, isGroup, isBotAdmin, settings } = ctx;

      if (!isGroup) return gintokireply('❌ هذا الأمر يشتغل فقط داخل الجروبات.');
      if (!isBotAdmin) return gintokireply(settings.mess.botAdmin);

      if (!args[0]) {
        return gintokireply('⚠️ استخدم:\n\n`.شات قفل`\n`.شات فتح`');
      }

      const action = args[0].toLowerCase();

      if (action === 'قفل') {
        await gintoki.groupSettingUpdate(chatId, 'announcement');
        await gintokireply('🔒 تم *قفل الشات* — فقط المشرفين يقدروا يرسلوا 👑');
      } 
      else if (action === 'فتح') {
        await gintoki.groupSettingUpdate(chatId, 'not_announcement');
        await gintokireply('🔓 تم *فتح الشات* — الكل يقدر يرسل 💬');
      } 
      else {
        await gintokireply('⚠️ خيار غير معروف.\nاستخدم:\n`.شات قفل`\n`.شات فتح`');
      }

    } catch (e) {
      console.error('[شات] خطأ:', e);
      gintokireply('❌ حصل خطأ أثناء تنفيذ الأمر.\n' + e.message);
    }
  }
};