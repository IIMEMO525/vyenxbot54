const fs = require('fs');
const axios = require('axios');

const dataDir = './data';
const translatePath = `${dataDir}/autotranslate.json`;

// ✅ إنشاء الملف إذا غير موجود
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(translatePath)) fs.writeFileSync(translatePath, JSON.stringify({}, null, 2));

module.exports = {
  name: 'ترجم',
  aliases: ['.ترجم'],
  category: 'الخدمات',
  desc: 'تفعيل أو تعطيل الترجمة التلقائية في القروب.',
  owner: false,

  // === عند تنفيذ الأمر ===
  execute: async function (ctx) {
    const { gintoki, chatId, gintokireply, isGroup, args, settings, usedPrefix: prefix, commandName: command } = ctx;

    if (!isGroup) return gintokireply('⚠️ هذا الأمر يعمل فقط داخل المجموعات.');

    const translateConfig = JSON.parse(fs.readFileSync(translatePath));
    const isOn = translateConfig[chatId] === true;

    if (args[0] === 'اون') {
      if (isOn) return gintokireply('✅ الترجمة التلقائية مفعلة بالفعل في هذا القروب.');
      translateConfig[chatId] = true;
      fs.writeFileSync(translatePath, JSON.stringify(translateConfig, null, 2));
      return gintokireply('🌐 تم تفعيل الترجمة التلقائية في هذا القروب بنجاح.');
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

      // إذا النص يحتوي فقط على حروف عربية نتركه
      if (!/[a-zA-Z]/.test(text)) return;

      // 🔹 الترجمة التلقائية من الإنجليزية إلى العربية
      const translated = await translateText(text, 'ar');
      if (translated) {
        await gintoki.sendMessage(chatId, { text: `🌍 *ترجمة تلقائية:*\n${translated}` });
      }
    } catch (err) {
      console.error('❌ خطأ في الترجمة التلقائية:', err.message);
    }
  }
};

// === دالة المترجم (Google API المجاني) ===
async function translateText(text, targetLang = 'ar') {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await axios.get(url);
    return res.data[0][0][0];
  } catch (e) {
    console.error('خطأ في ترجمة النص:', e.message);
    return null;
  }
}