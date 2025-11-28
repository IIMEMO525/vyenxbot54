const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'نخبة',
  category: 'المطور',
  owner: true,
  description: '👑 إدارة النخبة (إضافة / إزالة / قائمة)',

  execute: async function ({ gintoki, m, chatId, args, gintokireply, isOwner }) {
    // 🧩 فحص وضع التطوير أولاً
    const devPath = "./data/devmode.json";
    if (!fs.existsSync(devPath)) {
      fs.mkdirSync("./data", { recursive: true });
      fs.writeFileSync(devPath, JSON.stringify({ active: false }, null, 2));
    }

    const devData = JSON.parse(fs.readFileSync(devPath));
    if (devData.active && !isOwner) {
      return; // 🚫 يطنش بدون رد
    }

    const action = args[0]?.toLowerCase();
    const elitePath = path.join(__dirname, '../data/elite.json');

    // ✅ تأكد من وجود ملف النخبة
    if (!fs.existsSync(elitePath)) {
      fs.mkdirSync(path.dirname(elitePath), { recursive: true });
      fs.writeFileSync(elitePath, JSON.stringify([]));
    }

    let eliteList = JSON.parse(fs.readFileSync(elitePath));

    try {
      // ====== عرض القائمة ======
      if (action === 'لست') {
        const listText = eliteList.length
          ? eliteList.map((num, i) => `${i + 1}. @${num.split('@')[0]}`).join('\n')
          : '🚫 لا يوجد أعضاء نخبة حالياً.';
        await gintoki.sendMessage(chatId, { react: { text: "👑", key: m.key } });
        return gintoki.sendMessage(
          chatId,
          { text: `👑 قائمة النخبة:\n\n${listText}`, mentions: eliteList },
          { quoted: m }
        );
      }

      // ====== إضافة نخبة ======
      if (action === 'اضف') {
        const mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        if (!mention) {
          await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
          return gintokireply('👤 منشن الشخص الذي تريد إضافته للنخبة.');
        }

        if (eliteList.includes(mention)) {
          await gintoki.sendMessage(chatId, { react: { text: "⚠️", key: m.key } });
          return gintokireply('⚠️ هذا الشخص موجود بالفعل في قائمة النخبة.');
        }

        eliteList.push(mention);
        fs.writeFileSync(elitePath, JSON.stringify(eliteList, null, 2));

        await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
        return gintokireply(`✅ تم إضافة @${mention.split('@')[0]} إلى النخبة بنجاح 🔥`, { mentions: [mention] });
      }

      // ====== إزالة نخبة ======
      if (action === 'ازل') {
        const mention = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
        if (!mention) {
          await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
          return gintokireply('👤 منشن الشخص الذي تريد إزالته من النخبة.');
        }

        if (!eliteList.includes(mention)) {
          await gintoki.sendMessage(chatId, { react: { text: "⚠️", key: m.key } });
          return gintokireply('⚠️ هذا الشخص غير موجود في قائمة النخبة.');
        }

        eliteList = eliteList.filter(num => num !== mention);
        fs.writeFileSync(elitePath, JSON.stringify(eliteList, null, 2));

        await gintoki.sendMessage(chatId, { react: { text: "🗑️", key: m.key } });
        return gintokireply(`🗑️ تم إزالة @${mention.split('@')[0]} من النخبة بنجاح 💀`, { mentions: [mention] });
      }

      // ====== رد افتراضي ======
      await gintoki.sendMessage(chatId, { react: { text: "❓", key: m.key } });
      return gintokireply(
        `👑 استخدم الأوامر التالية:\n\n` +
        `• \`.نخبة اضف <منشن>\` ➜ لإضافة نخبة\n` +
        `• \`.نخبة ازل <منشن>\` ➜ لإزالة نخبة\n` +
        `• \`.نخبة لست\` ➜ لعرض القائمة ✨`
      );

    } catch (err) {
      console.error("❌ خطأ في أمر نخبة:", err);
      await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      return gintokireply(`❌ حصل خطأ أثناء تنفيذ الأمر: ${err.message}`);
    }
  }
};