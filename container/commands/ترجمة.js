/**
 * translate.js
 * بلوقن: ترجمة
 *
 * المنطق:
 * - يترجم النص المكتوب بعد الأمر أو نص الرسالة المقتبسة.
 * - يدعم جميع اللغات المدعومة + نطق صوتي.
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'ترجمة',
  aliases: ['.ترجم'],
  category: 'الخدمات',
  owner: false,
  hidden: false,
  desc: '🔤 يترجم النص إلى الإنجليزية، الفرنسية، الروسية، الهندية، الإيطالية، الصينية، الألمانية، اليابانية، والعربية مع نطق صوتي.',

  execute: async function(ctx) {
    try {
      const { gintoki, chatId, gintokireply, isGroup, msg } = ctx;

      if (!isGroup) return gintokireply('⚠️ هذا الأمر يعمل فقط داخل المجموعات.');

      // استخراج النص
      let text = '';
      let lang = '';

      // نص الرد إذا موجود
      if (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage) {
        const quoted = msg.message.extendedTextMessage.contextInfo.quotedMessage;
        text =
          quoted.conversation ||
          quoted.extendedTextMessage?.text ||
          quoted.imageMessage?.caption ||
          quoted.videoMessage?.caption ||
          '';
      }

      // نص بعد الأمر
      const args = ctx.args || [];
      if (args.length) {
        // افترض أول كلمة لغة إذا مطابقة
        const langCodes = ['en','fr','ru','hi','it','zh-CN','de','ja','ar'];
        if (langCodes.includes(args[0].toLowerCase())) {
          lang = args[0].toLowerCase();
          text = args.slice(1).join(' ') || text;
        } else {
          text = args.join(' ') || text;
        }
      }

      if (!text) return gintokireply('❌ يرجى كتابة نص للترجمة أو الرد على رسالة تحتوي على نص.');

      // اللغات المدعومة
      const targets = [
        { code: 'en', flag: '🇬🇧', label: 'الانجليزية' },
        { code: 'fr', flag: '🇫🇷', label: 'الفرنسية' },
        { code: 'ru', flag: '🇷🇺', label: 'الروسية' },
        { code: 'hi', flag: '🇮🇳', label: 'الهندية' },
        { code: 'it', flag: '🇮🇹', label: 'الإيطالية' },
        { code: 'zh-CN', flag: '🇨🇳', label: 'الصينية' },
        { code: 'de', flag: '🇩🇪', label: 'الألمانية' },
        { code: 'ja', flag: '🇯🇵', label: 'اليابانية' },
        { code: 'ar', flag: '🇸🇦', label: 'العربية' },
      ];

      let selectedTargets = targets;
      if (lang) {
        const langMatch = targets.find(t => t.code === lang || normalizeText(t.label) === normalizeText(lang));
        if (!langMatch) return gintokireply('❌ اللغة غير مدعومة. اللغات المتاحة: الإنجليزية، الفرنسية، الروسية، الهندية، الإيطالية، الصينية، الألمانية، اليابانية، العربية.');
        selectedTargets = [langMatch];
      }

      const tipsData = {
        en: { benefits: 'لغة عالمية، ضرورية للسفر والدراسة والعمل، غنية بالموارد.', youtube: 'https://www.youtube.com/c/EnglishwithLucy' },
        fr: { benefits: 'لغة ثقافية وأدبية، مفيدة في السفر والدبلوماسية، منتشرة في إفريقيا وأوروبا.', youtube: 'https://www.youtube.com/user/learnfrenchwithalexa' },
        ru: { benefits: 'لغة قوية في السياسة والعلم، مفيدة للعمل في روسيا والدول السوفيتية السابقة.', youtube: 'https://www.youtube.com/@RealRussianClub' },
        hi: { benefits: 'منتشرة في الهند، مفيدة لفهم الثقافة الهندية والأفلام (بوليوود).', youtube: 'https://www.youtube.com/user/HindiPod101dotcom' },
        it: { benefits: 'لغة رومانسية، مفيدة لمحبي الفن والموسيقى والطبخ والسفر.', youtube: 'https://www.youtube.com/user/ItalianPod101' },
        'zh-CN': { benefits: 'أكثر لغة نُطقًا في العالم، مفيدة للتجارة والسفر والتكنولوجيا.', youtube: 'https://www.youtube.com/user/ChineseClass101' },
        de: { benefits: 'لغة اقتصادية وعلمية قوية، مفيدة للعمل والدراسة في ألمانيا.', youtube: 'https://www.youtube.com/channel/EasyGerman' },
        ja: { benefits: 'لغة تكنولوجية وثقافية، مفيدة لعشاق الأنمي والتكنولوجيا والسفر لليابان.', youtube: 'https://www.youtube.com/user/JapanesePod101' },
        ar: { benefits: 'لغة القرآن والعالم العربي، غنية بالمفردات والأدب.', youtube: 'https://www.youtube.com/channel/UC8milMuf2zdy1_G3ZIM2ovg' },
      };

      // الترجمة
      const results = [];
      for (const t of selectedTargets) {
        const translated = await translateText(text, t.code);
        results.push({ ...t, translated });
      }

      // رسالة الترجمة
      const message = results.map(r => {
        const tips = tipsData[r.code] || { benefits: '❓ غير متوفر', youtube: '' };
        return `${r.flag} *${r.label}*:\n${r.translated}\n\n🟢 *مميزات تعلم ${r.label}:*\n${tips.benefits}\n\n🎥 *قناة لتعليم اللغة:* ${tips.youtube}`;
      }).join('\n\n');

      await gintoki.sendMessage(chatId, { text: `🌐 *نتائج الترجمة:*\n\n${message}` });

      // توليد TTS
      for (const lang of results) {
        await sendTTS(gintoki, chatId, lang.translated, lang.code, `${lang.flag} نطق ${lang.label}`);
      }

      await gintokireply('✅ تم تنفيذ طلبك بنجاح 🕊️');

    } catch (e) {
      console.error('[ترجمة] خطأ:', e);
      gintokireply('❌ حصل خطأ أثناء تنفيذ أمر الترجمة.');
    }
  }
};

// === دوال مساعدة ===
function normalizeText(text) {
  return text.toLowerCase().replace(/[ةه]/g,'ه').replace(/[ىي]/g,'ي').replace(/[اأإآ]/g,'ا');
}

async function translateText(text, targetLanguage) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(text)}`;
  const resp = await axios.get(url);
  return resp.data[0][0][0];
}

async function sendTTS(sock, jid, text, lang, caption) {
  try {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(text)}&tl=${lang}&client=tw-ob`;
    const resp = await axios.get(url, { responseType: 'arraybuffer' });
    const tmp = path.join(__dirname, `${lang}_tts.mp3`);
    fs.writeFileSync(tmp, resp.data);
    const buf = fs.readFileSync(tmp);
    await sock.sendMessage(jid, { audio: buf, mimetype: 'audio/mp4', ptt: true, caption });
    fs.unlinkSync(tmp);
  } catch (err) {
    console.error(`❌ فشل التوليد الصوتي (${lang}):`, err.message);
  }
}