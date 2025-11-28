const fs = require('fs');

const detectedLinks = {};
const antilinkPath = './data/antilink.json';

// يتأكد من وجود ملف الإعدادات، ولو مش موجود يسويه
if (!fs.existsSync(antilinkPath)) {
  fs.mkdirSync('./data', { recursive: true });
  fs.writeFileSync(antilinkPath, JSON.stringify({}, null, 2));
}

module.exports = {
  name: 'روابط',
  aliases: ['antilink', 'نولنك'],
  category: 'الحماية',
  desc: 'نظام طرد من يرسل روابط 🔗',
  owner: false,

  execute: async function (ctx) {
    const { gintoki, m, chatId, gintokireply, isBotAdmin, isGroup, args, usedPrefix: prefix, commandName: command } = ctx;
    const linksData = JSON.parse(fs.readFileSync(antilinkPath));
    const isAntiLink = isGroup ? linksData[chatId] === true : false;

    if (!isGroup) return gintokireply('❌ هذا الأمر يشتغل فقط داخل الجروبات');
    if (!isBotAdmin) return gintokireply('⚠️ لازم أكون مشرف حتى أقدر أطرد اللي يرسل روابط');

    if (args[0] === "اون") {
      if (isAntiLink) return gintokireply('✅ نظام منع الروابط شغال بالفعل!');
      linksData[chatId] = true;
      fs.writeFileSync(antilinkPath, JSON.stringify(linksData, null, 2));
      gintokireply('✅ تم تفعيل نظام منع الروابط بنجاح.');
      gintokireply(`📢 *تنبيه للأعضاء:*
إرسال أي رابط سيؤدي إلى الطرد التلقائي، باستثناء المشرفين.`);
    }

    else if (args[0] === "اوف") {
      if (!isAntiLink) return gintokireply('⚠️ النظام مبند فعلاً.');
      delete linksData[chatId];
      fs.writeFileSync(antilinkPath, JSON.stringify(linksData, null, 2));
      gintokireply('✅ تم تعطيل نظام منع الروابط.');
    }

    else {
      await gintokireply(`⚙️ *خيارات الأمر:*

${prefix + command} اون
${prefix + command} اوف

✅ اون = تشغيل النظام
❌ اوف = تعطيله`);
    }
  },

  onMessage: async (sak) => {
    const { gintoki, m, chatId, senderId, isBotAdmin, isSenderAdmin, isGroup } = sak;
    if (!isGroup) return;

    const linksData = JSON.parse(fs.readFileSync(antilinkPath));
    const isAntiLink = linksData[chatId] === true;

    if (!isAntiLink) return;
    if (!isBotAdmin) return;

    // المحتوى المرسل
    const textMsg = m.message?.conversation ||
                    m.message?.extendedTextMessage?.text ||
                    '';

    if (!textMsg) return;

    // تحقق من وجود رابط
    const linkRegex = /(https?:\/\/[^\s]+|wa\.me\/\d+|chat\.whatsapp\.com\/[A-Za-z0-9]+)/gi;
    if (linkRegex.test(textMsg)) {
      // تجاهل المشرفين
      if (isSenderAdmin) return;

      if (!detectedLinks[chatId]) detectedLinks[chatId] = [];
      if (detectedLinks[chatId].includes(senderId)) return;
      detectedLinks[chatId].push(senderId);

      try {
        await gintoki.sendMessage(chatId, {
          text: `🚫 *تم اكتشاف رابط!*\n\n@${senderId.split('@')[0]} أرسل رابط وتم طرده 👋`,
          mentions: [senderId]
        });

        await gintoki.groupParticipantsUpdate(chatId, [senderId], "remove");
      } catch (err) {
        console.error('خطأ أثناء الطرد:', err);
      }

      setTimeout(() => {
        const index = detectedLinks[chatId].indexOf(senderId);
        if (index > -1) detectedLinks[chatId].splice(index, 1);
      }, 10000);
    }
  }
};