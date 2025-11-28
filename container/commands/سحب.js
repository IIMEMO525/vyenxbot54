const DEFAULT_IMAGE = "https://files.catbox.moe/r9hjna.jpg"; // صورة احتياطية لو ما وجد بروفايل

module.exports = {
  name: 'سحب',
  aliases: ['سحب_صورة', 'pull', 'profile'],
  category: 'المجموعة',
  desc: '📸 يجلب صورة بروفايل الشخص المردود عليه ويذكره',

  execute: async function({ gintoki, chatId, m }) {
    try {
      // معلومات المقتبس (الرسالة التي تم الرد عليها)
      const quoted = m.message?.extendedTextMessage?.contextInfo;
      const target = quoted?.participant;
      const author = m.sender; // الذي كتب .سحب

      if (!quoted || !target) {
        return await gintoki.sendMessage(chatId, { text: '⚠️ الرجاء الرد على رسالة الشخص الذي تريد سحب صورته ثم اكتب `.سحب`.' }, { quoted: m });
      }

      // حاول الحصول على رابط صورة البروفايل للمستهدف
      let ppUrl = DEFAULT_IMAGE;
      try {
        ppUrl = await gintoki.profilePictureUrl(target, 'image');
      } catch (e) {
        // لو فشل نستخدم الصورة الافتراضية
        ppUrl = DEFAULT_IMAGE;
      }

      // نص المزخرف المراد إرساله
      const caption = `
╭─⟡ ✦ سحب صورة الحساب ✦ ⟡─╮
📷 الحساب: @${target.split('@')[0]}
📝 تم سحب الصورة من قبل: @${author.split('@')[0]}
╰─⟡ ✦ انتهى ✦ ⟡─╯
`;

      // أرسل صورة البروفايل مع الكابتشن والمنشنات
      await gintoki.sendMessage(chatId, {
        image: { url: ppUrl },
        caption: caption,
        mentions: [target, author]
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر سحب:', error);
      await gintoki.sendMessage(chatId, { text: '❌ حدث خطأ أثناء تنفيذ أمر السحب.' }, { quoted: m });
    }
  }
};