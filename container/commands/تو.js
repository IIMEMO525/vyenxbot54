const fs = require('fs');
const axios = require('axios');

const dataDir = './data';
const translatePath = `${dataDir}/autotranslate.json`;

// ✅ إنشاء المجلد والملف إذا غير موجود
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(translatePath)) fs.writeFileSync(translatePath, JSON.stringify({}, null, 2));

module.exports = {
  name: 'تو',
  aliases: ['.تو'],
  category: 'الخدمات',
  desc: 'تفعيل أو تعطيل الترجمة التلقائية في القروب لجميع اللغات إلى العربية.',
  owner: false,

  // === عند تنفيذ الأمر ===
  execute: async function (ctx) {
    const { gintoki, chatId, gintokireply, isGroup, args, usedPrefix: prefix, commandName: command } = ctx;

    if (!isGroup) return gintokireply('⚠️ هذا الأمر يعمل فقط داخل المجموعات.');

    const translateConfig = JSON.parse(fs.readFileSync(translatePath));
    const isOn = translateConfig[chatId] === true;

    if (args[0] === 'اون') {
      if (isOn) return gintokireply('✅ الترجمة التلقائية مفعّلة بالفعل في هذا القروب.');
      translateConfig[chatId] = true;
      fs.writeFileSync(translatePath, JSON.stringify(translateConfig, null, 2));
      return gintokireply('🌐 تم تفعيل الترجمة التلقائية لجميع اللغات إلى العربية في هذا القروب.');
    } 
    else if (args[0] === 'اوف') {
      if (!isOn) return gintokireply('❌ الترجمة التلقائية متوقفة بالفعل في هذا القروب.');
      delete translateConfig[chatId];
      fs.writeFileSync(translatePath, JSON.stringify(translateConfig, null, 2));
      return gintokireply('🛑 تم تعطيل الترجمة التلقائية في هذا القروب.');
    } 
    else {
      return gintokireply(`📘 أوامر الترجمة التلقائية:
${prefix + command} اون ➜ تشغيل الترجمة التلقائية  
${prefix + command} اوف ➜ إيقاف الترجمة التلقائية`);
    }
  },

  // === عند استلام أي رسالة في القروب ===
  onMessage: async function (sak) {
    try {
      const { gintoki, chatId, isGroup, m } = sak;
      if (!isGroup) return;

      const translateConfig = JSON.parse(fs.readFileSync(translatePath));
      const isOn = translateConfig[chatId] === true;
      if (!isOn) return;

      const text = m?.body?.trim();
      if (!text) return;

      // 🔸 تجاهل الرسائل التي هي فقط إيموجي أو رموز
      if (/^[\p{Emoji}\p{Extended_Pictographic}\s]+$/u.test(text)) return;

      // 🔸 تجاهل أي رسالة تحتوي على أحرف عربية (حتى لو فيها رموز أو إيموجي)
      if (/[\u0600-\u06FF]/.test(text)) return;

      // 🔹 الترجمة التلقائية من أي لغة إلى العربية
      const translated = await translateText(text, 'ar');
      if (translated) {
        await gintoki.sendMessage(chatId, { text: `🌍 *ترجمة تلقائية:*\n${translated}` });
      }
    } catch (err) {
      console.error('❌ خطأ في الترجمة التلقائية:', err.message);
    }
  }
};

// === دالة المترجم (Google Translate API المجاني) ===
async function translateText(text, targetLang = 'ar') {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await axios.get(url);
    return res.data[0].map(part => part[0]).join('');
  } catch (e) {
    console.error('⚠️ خطأ في ترجمة النص:', e.message);
    return null;
  }
}