const settings = require("../settings");

module.exports = {
  name: 'بوتات',
  aliases: ['bots', 'الاجهزة', 'multi'],
  category: 'الحماية',
  desc: 'يشوف الأعضاء اللي عندهم أكثر من جهاز مربوط (بدون الجهاز الرئيسي)',
  execute: async function({ gintoki, chatId, m }) {
    try {
      const data = gintoki.ws.config.userDevicesCache.data || {};
      const groupMetadata = await gintoki.groupMetadata(chatId);
      const participants = groupMetadata.participants.map(p => p.id.replace(/@s\.whatsapp\.net$/, ''));

      const devicesMap = {};
      for (const number of Object.keys(data)) {
        if (participants.includes(number)) {
          const count = ((data[number].v || []).length) - 1; // نطرح الجهاز الرئيسي
          devicesMap[number] = count;
        }
      }

      const multiDevices = Object.entries(devicesMap).filter(([_, count]) => count > 0);

      const deviceList = multiDevices.map(
        ([num, count], i) => `│┊ ۬.͜ـ📡˖ ⟨@${num} ⌯ الأجهزة: ${count}☇`
      ).join('\n');

      const message = multiDevices.length === 0
        ? `✅ مافي أي عضو عنده أجهزة مرتبطة 👌`
        : `
╮••─๋︩︪──๋︩︪─═⊐‹📡›⊏═─๋︩︪──๋︩︪─┈☇
╿↵ الأعضــاء اللـي عندهـم أجـهـزة مـُرتـَبـِطـَة
── • ◈ • ──
${deviceList}
╯─ׅ─๋︩︪─┈─๋︩︪─═⊐‹⚠️›⊏═┈ ─๋︩︪─┈⥶`;

      await gintoki.sendMessage(chatId, {
        text: message,
        mentions: multiDevices.map(([num]) => num + "@s.whatsapp.net")
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر بوتات:', error);
      await gintoki.sendMessage(chatId, { text: '❌ صار خطأ أثناء التحقق من الأجهزة.' }, { quoted: m });
    }
  }
};