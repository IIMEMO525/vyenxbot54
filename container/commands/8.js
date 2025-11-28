const fs = require('fs');
const { exec } = require("child_process");

const restartPath = './data/restart.json';
const MAX_RAM = 19768; // الرام الكاملة لمنصة KataBump

if (!fs.existsSync('./data')) fs.mkdirSync('./data', { recursive: true });

if (!fs.existsSync(restartPath)) {
  fs.writeFileSync(restartPath, JSON.stringify({ lastRestart: null }, null, 2));
}

let restartingNow = false;

module.exports = {
  name: '8',
  command: '8',
  aliases: ['.8', 'max', 'رام', 'فول'],
  owner: true,
  category: 'النظام',
  desc: '🚀 تشغيل البوت على أعلى RAM (19.7GB) لمنصة KataBump',

  execute: async function (ctx) {
    const { gintokireply } = ctx;

    if (restartingNow) return gintokireply("⚠️ النظام يعيد التشغيل بالفعل...");

    restartingNow = true;

    fs.writeFileSync(restartPath, JSON.stringify({ lastRestart: new Date().toISOString() }, null, 2));

    try {
      const tempPaths = [
        './data/mafia.json',
        './data/temp',
        './data/cache',
        './data/antilink.json',
        './temp',
        './session-cache',
        './sessions',
        './store'
      ];

      for (const p of tempPaths) {
        if (fs.existsSync(p)) {
          try {
            fs.rmSync(p, { recursive: true, force: true });
            console.log(`🧹 حذف: ${p}`);
          } catch {}
        }
      }

      await gintokireply(
        `⚡ *تفعيل وضع القوة القصوى FULL RAM*\n` +
        `🔋 استخدام: *${MAX_RAM}MB* (≈ 20GB)\n` +
        `🧹 تنظيف الملفات...\n` +
        `🚀 سيتم إعادة التشغيل خلال 4 ثوانٍ...\n\n` +
        `🔁 *منصة KataBump ستعيد التشغيل تلقائيًا.*`
      );

      setTimeout(() => {
        console.log(`🚀 Restarting with ${MAX_RAM}MB RAM`);
        exec(`node --max-old-space-size=${MAX_RAM} index.js`, () => {});
        process.exit(0);
      }, 4000);

    } catch (err) {
      restartingNow = false;
      console.error(err);
      gintokireply("⚠️ حدث خطأ أثناء إعادة التشغيل.");
    }
  },

  onMessage: async function (sak) {
    const { gintoki, rawText, senderId, isGroup } = sak;
    if (!rawText) return;

    const msg = rawText.trim();

    if (!isGroup && msg === '.8') {
      await gintoki.sendMessage(senderId, { text: `⚡ تفعيل FULL-RAM ${MAX_RAM}MB خلال 4 ثوانٍ...` });

      setTimeout(() => {
        exec(`node --max-old-space-size=${MAX_RAM} index.js`, () => {});
        process.exit(0);
      }, 4000);
    }
  }
};