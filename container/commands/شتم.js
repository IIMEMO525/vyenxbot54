const fs = require('fs');

const antiswearPath = './data/antiswear.json';
const badWordsPath = './data/badwords.json';
const detectedOffenders = {};

// يتأكد من وجود ملفات الإعدادات
if (!fs.existsSync('./data')) fs.mkdirSync('./data');
if (!fs.existsSync(antiswearPath)) fs.writeFileSync(antiswearPath, JSON.stringify({}, null, 2));
if (!fs.existsSync(badWordsPath)) {
  const defaultBadWords = [
    'كس', 'كسمك', 'ك.س.م', 'ك س م', 'نيك', 'انيك', 'زب', 'زبر', 'طيز',
    'فرج', 'بظر', 'قحبه', 'شرموطه', 'عاهره', 'عاهرة',
    'fuck', 'shit', 'bitch', 'whore', 'porn', 'sex', 'nude', 'nudes', 'dick', 'cock', 'pussy'
  ];
  fs.writeFileSync(badWordsPath, JSON.stringify(defaultBadWords, null, 2));
}

module.exports = {
  name: 'شتم',
  aliases: ['antiswear', 'مسبات'],
  category: 'الحماية',
  desc: 'نظام طرد من يرسل كلمات نابية أو جنسية (مع تحكم يدوي).',
  owner: false,

  execute: async function (ctx) {
    const { gintoki, chatId, gintokireply, isBotAdmin, isGroup, args, usedPrefix: prefix, commandName: command } = ctx;

    const data = JSON.parse(fs.readFileSync(antiswearPath));
    const badWords = JSON.parse(fs.readFileSync(badWordsPath));
    const isAntiSwear = isGroup ? data[chatId] === true : false;

    if (!isGroup) return gintokireply('❌ هذا الأمر يعمل فقط داخل الجروبات');
    if (!isBotAdmin) return gintokireply('⚠️ يجب أن أكون مشرفًا حتى أستطيع الطرد');

    const sub = args[0]?.toLowerCase();
    const word = args.slice(1).join(' ').trim();

    // تشغيل النظام
    if (sub === 'اون') {
      if (isAntiSwear) return gintokireply('✅ نظام منع الشتم مفعّل بالفعل');
      data[chatId] = true;
      fs.writeFileSync(antiswearPath, JSON.stringify(data, null, 2));
      return gintokireply('✅ تم تفعيل نظام منع الشتم والطرد التلقائي.');
    }

    // إيقاف النظام
    if (sub === 'اوف') {
      if (!isAntiSwear) return gintokireply('⚠️ النظام معطل بالفعل');
      delete data[chatId];
      fs.writeFileSync(antiswearPath, JSON.stringify(data, null, 2));
      return gintokireply('✅ تم تعطيل نظام منع الشتم.');
    }

    // عرض الكلمات
    if (sub === 'عرض') {
      return gintokireply(`📜 *الكلمات المحظورة حاليًا:*\n${badWords.map(w => `- ${w}`).join('\n')}`);
    }

    // إضافة كلمة
    if (sub === 'تعديل') {
      if (!word) return gintokireply('✍️ اكتب الكلمة بعد الأمر مثل:\n.شتم تعديل كلمة');
      if (badWords.includes(word)) return gintokireply('⚠️ هذه الكلمة مضافة مسبقًا');
      badWords.push(word);
      fs.writeFileSync(badWordsPath, JSON.stringify(badWords, null, 2));
      return gintokireply(`✅ تمت إضافة الكلمة "${word}" إلى قائمة الطرد.`);
    }

    // حذف كلمة
    if (sub === 'حذف') {
      if (!word) return gintokireply('✍️ اكتب الكلمة بعد الأمر مثل:\n.شتم حذف كلمة');
      const index = badWords.indexOf(word);
      if (index === -1) return gintokireply('⚠️ هذه الكلمة غير موجودة في القائمة.');
      badWords.splice(index, 1);
      fs.writeFileSync(badWordsPath, JSON.stringify(badWords, null, 2));
      return gintokireply(`🗑️ تم حذف الكلمة "${word}" من قائمة الطرد.`);
    }

    // شرح
    return gintokireply(`⚙️ *خيارات الأمر:*

${prefix + command} اون  ➜ تشغيل النظام
${prefix + command} اوف  ➜ تعطيله
${prefix + command} عرض ➜ عرض الكلمات المحظورة
${prefix + command} تعديل [كلمة] ➜ إضافة كلمة
${prefix + command} حذف [كلمة] ➜ حذف كلمة
`);
  },

  onMessage: async (sak) => {
    const { gintoki, m, chatId, senderId, isBotAdmin, isSenderAdmin, isGroup } = sak;
    if (!isGroup) return;

    const data = JSON.parse(fs.readFileSync(antiswearPath));
    const badWords = JSON.parse(fs.readFileSync(badWordsPath));

    const isAntiSwear = data[chatId] === true;
    if (!isAntiSwear) return;
    if (!isBotAdmin) return;

    const textMsg = m.message?.conversation ||
      m.message?.extendedTextMessage?.text ||
      m.message?.imageMessage?.caption ||
      m.message?.videoMessage?.caption || '';

    if (!textMsg) return;

    // توليد تعبير للكلمات
    const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const toPattern = w => w.split('').map(ch => escapeRegex(ch) + '\\W*').join('');
    const patterns = badWords.map(w => toPattern(w));
    const combined = patterns.join('|');
    const swearRegex = new RegExp(`(?:${combined})`, 'iu');

    if (swearRegex.test(textMsg)) {
      if (isSenderAdmin) return;

      if (!detectedOffenders[chatId]) detectedOffenders[chatId] = [];
      if (detectedOffenders[chatId].includes(senderId)) return;
      detectedOffenders[chatId].push(senderId);

      try {
        await gintoki.sendMessage(chatId, { text: '🚫 تم اكتشاف كلمة نابية، تم طرد المستخدم.' });
        await gintoki.groupParticipantsUpdate(chatId, [senderId], "remove");
      } catch (err) {
        console.error('خطأ أثناء الطرد:', err);
      }

      setTimeout(() => {
        const i = detectedOffenders[chatId].indexOf(senderId);
        if (i > -1) detectedOffenders[chatId].splice(i, 1);
      }, 10000);
    }
  }
};