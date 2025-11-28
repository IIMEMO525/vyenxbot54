const fs = require('fs');

const detectedBots = {};
const antibotPath = './data/antibot.json';

// يتأكد من وجود ملف الإعدادات، ولو مش موجود يسويه
if (!fs.existsSync(antibotPath)) {
  fs.mkdirSync('./data', { recursive: true });
  fs.writeFileSync(antibotPath, JSON.stringify({}, null, 2));
}

module.exports = {
  name: 'لاللبوتات',
  aliases: ['نوبوت'],
  category: 'الحماية',
  desc: '',
  owner: true,
  execute: async function(ctx) {
    const { gintoki, m, chatId, senderId, gintokireply, isBotAdmin, isSenderAdmin, isGroup, settings, args, usedPrefix: prefix, commandName: command } = ctx;
    const antibott = JSON.parse(fs.readFileSync(antibotPath));
    const antibot = isGroup ? antibott[chatId] === true : false;

    if (!isGroup) return;
    if (!isBotAdmin) return gintokireply(settings.mess.botAdmin);

    if (args[0] === "اون") {
      if (antibot) return gintokireply('تم تشغيل مضاد البوتات بنجاح ✅');
      antibott[chatId] = true;
      fs.writeFileSync(antibotPath, JSON.stringify(antibott, null, 2));
      gintokireply('تم تفعيل مضاد البوتات لهذا القروب بنجاح :)');
      gintokireply(`\`\`\`「 ⚠️تنبيه⚠️ 」\`\`\`\n\nللتحذير: إذا كان هناك بوت هنا يُرجى جعله في وضع خاص أو كتمه، لأنه إذا وُجد بوت فإن مضاد البوت سيقوم بطرده تلقائيا في حالة كنت ادمن.`);
    }
    else if (args[0] === "اوف") {
      if (!antibot) return gintokireply('مضاد البوتات طافي فعلا في القروب ذا ✅');
      delete antibott[chatId];
      fs.writeFileSync(antibotPath, JSON.stringify(antibott, null, 2));
      gintokireply('تم إيقاف مضاد البوتات لهذا القروب بنجاح');
    }
    else {
      await gintokireply(`الرجاء كتابة الخيار

مثال: ${prefix + command} اون
مثال: ${prefix + command} اوف

اون = تفعيل
اوف = تعطيل`);
    }
  },
  onMessage: async (sak) => {
    const { gintoki, gintokireply, m, chatId, senderId, isBotAdmin, isSenderAdmin, isGroup, isPremium } = sak;
    const antibott = JSON.parse(fs.readFileSync(antibotPath));
    const antibot = isGroup ? antibott[chatId] === true : false;

    if (!antibot) return;

    const isShortIdBot = /^3EB0/.test(m.key.id) && m.key.id.length < 25;

    if (isShortIdBot && !m.key.fromMe && !isPremium) {
      if (!detectedBots[chatId]) detectedBots[chatId] = [];
      if (detectedBots[chatId].includes(senderId)) return;
      detectedBots[chatId].push(senderId);

      gintokireply(`_*تم اكتشاف بوت آخر*_

*آسف أختي/أخي، يجب أن أُخرجَه، لأن الأدمن قام بتفعيل خاصية مضاد البوت* :)`);
      await gintoki.groupParticipantsUpdate(chatId, [senderId], "remove");

      setTimeout(() => {
        const index = detectedBots[chatId].indexOf(senderId);
        if (index > -1) detectedBots[chatId].splice(index, 1);
      }, 10000);
    }
  }
};