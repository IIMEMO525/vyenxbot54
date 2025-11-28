/**
 * raiseAll.js
 * بلوقن: ارفعهم
 *
 * المنطق:
 * - يرفع جميع أعضاء الجروب كمشرفين.
 * - فقط للبوت الأدمن.
 */

module.exports = {
  name: 'ارفعهم',
  aliases: ['رفع-الكل', 'promoteAll'],
  category: 'الإدارة',
  owner: true,
  desc: 'يرفع جميع أعضاء الجروب كمشرفين',

  execute: async function (ctx) {
    try {
      const { gintoki, chatId, gintokireply, isGroup, isBotAdmin, settings } = ctx;

      if (!isGroup) return;
      if (!isBotAdmin) return gintokireply(settings.mess.botAdmin);

      // جلب كل المشاركين
      const group = await gintoki.groupMetadata(chatId);
      const participants = group.participants
        .filter(p => !p.admin) // تجاهل المشرفين الحاليين
        .map(p => p.id);

      if (participants.length === 0) return gintokireply('⚠️ جميع الأعضاء بالفعل مشرفين.');

      // رفع الكل
      await gintoki.groupParticipantsUpdate(chatId, participants, "promote");

      // رسالة نجاح
      const namesLine = participants.map(u => `@${u.split('@')[0]}`).join(', ');
      await gintoki.sendMessage(chatId, { text: `✅ تم رفع جميع الأعضاء كمشرفين:\n${namesLine}`, mentions: participants });

    } catch (e) {
      console.error('[ارفعهم] خطأ:', e);
      gintokireply('❌ حصل خطأ أثناء رفع الأعضاء.');
    }
  }
};