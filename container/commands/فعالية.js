'use strict';
const fs = require('fs');
const path = require('path');

// مسارات ملفات الجيسون
const activeFile = path.resolve('./data/flags_active.json');
const flagsFile = path.resolve('./data/flags.json');

// تأكد من وجود مجلد/ملفات الجيسون عند التشغيل
try {
  if (!fs.existsSync(path.dirname(activeFile))) fs.mkdirSync(path.dirname(activeFile), { recursive: true });
  if (!fs.existsSync(activeFile)) fs.writeFileSync(activeFile, JSON.stringify([]));
  if (!fs.existsSync(flagsFile)) fs.writeFileSync(flagsFile, JSON.stringify({
    "🇸🇦": "السعودية",
    "🇪🇬": "مصر",
    "🇾🇪": "اليمن",
    "🇸🇩": "السودان",
    "🇯🇵": "اليابان",
    "🇰🇷": "كوريا الجنوبية",
    "🇺🇸": "أمريكا",
    "🇬🇧": "بريطانيا"
  }, null, 2));
} catch (err) {
  console.error('خطأ أثناء التأكد من وجود ملفات الجيسون:', err);
}

module.exports = {
  name: 'فعالية',
  aliases: ['flags', 'اعلام'],
  category: 'الألعاب',
  desc: 'تفعيل أو تعطيل فعالية الأعلام + تعديل الجيسون أو استبداله بالكامل',
  execute: async function (ctx) {
    const { gintokireply, chatId, args, usedPrefix: prefix, commandName: command, messageText } = ctx;

    // اقرا الملفات عند كل تنفيذ لتجنب التعارض لو تم تعديلها يدوياً
    let active;
    let flags;
    try {
      active = JSON.parse(fs.readFileSync(activeFile, 'utf8'));
    } catch (e) {
      active = [];
    }
    try {
      flags = JSON.parse(fs.readFileSync(flagsFile, 'utf8'));
    } catch (e) {
      flags = {};
    }

    if (!args[0]) {
      return gintokireply(`استخدم الأمر بالطريقة التالية:

${prefix + command} تشغيل
${prefix + command} ايقاف
${prefix + command} عدل (رد على رسالة تحتوي على اسم الدولة مع العلم)
${prefix + command} جيسون (يستخرج JSON من رسالة الاقتباس ويستبدل الملف)`);
    }

    // تشغيل
    if (args[0] === 'تشغيل') {
      if (active.includes(chatId)) return gintokireply('الفعالية شغالة هنا أصلاً ✅');
      active.push(chatId);
      fs.writeFileSync(activeFile, JSON.stringify(active, null, 2));
      return gintokireply('✅ تم تفعيل فعالية الأعلام في هذا القروب!');
    }

    // ايقاف
    if (args[0] === 'ايقاف') {
      if (!active.includes(chatId)) return gintokireply('الفعالية طافية هنا أصلاً ✅');
      const idx = active.indexOf(chatId);
      active.splice(idx, 1);
      fs.writeFileSync(activeFile, JSON.stringify(active, null, 2));
      return gintokireply('❌ تم إيقاف فعالية الأعلام في هذا القروب.');
    }

    // تعديل علم واحد (رد على رسالة تحتوي اسم الدولة)
    if (args[0] === 'عدل') {
      const quotedText = ctx.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation
        || ctx.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text;

      if (!quotedText) return gintokireply('↩️ رد على رسالة تحتوي على اسم الدولة لإضافة/تعديل العلم.');
      const text = quotedText.trim();
      const flag = args[1];
      if (!flag) return gintokireply('✳️ أرسل العلم بعد الأمر مثل: .فعالية عدل 🇮🇶');

      flags[flag] = text;
      fs.writeFileSync(flagsFile, JSON.stringify(flags, null, 2));
      return gintokireply(`✅ تم إضافة/تعديل العلم ${flag} باسم "${text}"`);
    }

    // استبدال الملف بالكامل من رسالة اقتباس
    if (args[0] === 'جيسون') {
      let quotedText;

      // اكتشاف رسالة الاقتباس تلقائيًا
      try {
        quotedText = ctx.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation
          || ctx.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text;
      } catch (err) {
        quotedText = null;
      }

      if (!quotedText) return gintokireply('❌ لا توجد رسالة اقتباس تحتوي JSON لاستخراجها.');

      try {
        // استخراج JSON من النص المقتبس
        const jsonMatch = quotedText.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
        if (!jsonMatch) return gintokireply('❌ لم أتمكن من العثور على JSON صالح في الرسالة المقتبسة.');
        
        const parsed = JSON.parse(jsonMatch[0]);

        // تحقق بسيط: يجب أن يكون كائن أو مصفوفة
        if (typeof parsed !== 'object' || parsed === null) {
          return gintokireply('❌ الجيسون يجب أن يكون كائنًا أو مصفوفة صالحة.');
        }

        fs.writeFileSync(flagsFile, JSON.stringify(parsed, null, 2));
        return gintokireply('✅ تم استبدال ملف الأعلام بالكامل من رسالة الاقتباس!');
      } catch (err) {
        console.error('خطأ أثناء معالجة JSON من الاقتباس:', err);
        return gintokireply('❌ حدث خطأ أثناء معالجة JSON من الاقتباس.');
      }
    }

    // خيار غير معروف
    return gintokireply(`الخيار غير صحيح، جرب:
${prefix + command} تشغيل
${prefix + command} ايقاف
${prefix + command} عدل
${prefix + command} جيسون`);
  },

  // رصد الرسائل أثناء الفعالية
  onMessage: async (sak) => {
    try {
      const { gintoki, chatId, rawText: body } = sak;
      if (!body) return;

      let active = [];
      let flags = {};
      try {
        active = JSON.parse(fs.readFileSync(activeFile, 'utf8'));
      } catch (e) {
        active = [];
      }
      try {
        flags = JSON.parse(fs.readFileSync(flagsFile, 'utf8'));
      } catch (e) {
        flags = {};
      }

      if (!active.includes(chatId)) return;

      // ابحث عن العلم في النص
      for (let flag in flags) {
        if (!Object.prototype.hasOwnProperty.call(flags, flag)) continue;
        if (body.includes(flag)) {
          return await gintoki.sendMessage(chatId, { text: flags[flag] });
        }
      }
    } catch (err) {
      console.error('خطأ في onMessage لفعالية الأعلام:', err);
    }
  }
};