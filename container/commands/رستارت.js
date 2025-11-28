const fs = require('fs');

const path = require('path');

const restartPath = './data/restart.json';

// إنشاء مجلد data إذا غير موجود

if (!fs.existsSync('./data')) fs.mkdirSync('./data', { recursive: true });

// إنشاء ملف تخزين وقت آخر إعادة

if (!fs.existsSync(restartPath)) {

  fs.writeFileSync(restartPath, JSON.stringify({ lastRestart: null }, null, 2));

}

module.exports = {

  name: 'ريستارت',

  aliases: ['restart', 'اعادة', 'تحديث'],

  category: 'النظام',

  desc: '♻️ يعيد تشغيل البوت بدون حذف الملفات الأساسية (يحذف فقط بقايا الألعاب والبيانات المؤقتة)',

  owner: true,

  execute: async function (ctx) {

    const { gintoki, gintokireply } = ctx;

    const data = { lastRestart: new Date().toISOString() };

    fs.writeFileSync(restartPath, JSON.stringify(data, null, 2));

    try {

      // 🔹 المجلدات أو الملفات المؤقتة فقط (ما فيها أكواد)

      const tempPaths = [

        './data/mafia.json',

        './data/temp',

        './data/cache',

        './data/antilink.json'

      ];

      for (const p of tempPaths) {

        if (fs.existsSync(p)) {

          try {

            const stat = fs.statSync(p);

            if (stat.isDirectory()) {

              fs.rmSync(p, { recursive: true, force: true });

            } else {

              fs.unlinkSync(p);

            }

            console.log(`🧹 تم تنظيف: ${p}`);

          } catch (e) {

            console.error(`⚠️ خطأ أثناء حذف ${p}:`, e);

          }

        }

      }

      await gintokireply(`♻️ *جاري إعادة تشغيل النظام بالكامل...*\n🧹 تم تنظيف البيانات المؤقتة والملفات القديمة.\n⏳ سيتم إعادة التشغيل بعد 5 ثوانٍ.`);

      // بعد 5 ثوانٍ يعيد التشغيل

      setTimeout(() => {

        console.log('🚀 إعادة تشغيل البوت...');

        process.exit(0);

      }, 5000);

    } catch (err) {

      console.error('❌ خطأ أثناء إعادة التشغيل:', err);

      gintokireply('⚠️ حدث خطأ أثناء عملية إعادة التشغيل.');

    }

  },

  // للرد من الخاص أيضًا

  onMessage: async function (sak) {

    const { gintoki, rawText, senderId, isGroup } = sak;

    if (!rawText) return;

    const msg = rawText.trim();

    if (!isGroup && msg === '.ريستارت') {

      await gintoki.sendMessage(senderId, { text: '♻️ جاري إعادة تشغيل النظام بعد 5 ثوانٍ...' });

      setTimeout(() => process.exit(0), 5000);

    }

  }

};