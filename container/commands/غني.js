const axios = require('axios');
const { generateWAMessageFromContent, prepareWAMessageMedia } = require('baileys-pro');

const IMAGE_URL = "https://files.catbox.moe/cuqc9o.jpg";
const musicTypes = [
  "pop","rock","jazz","classical","hiphop","rap","rnb","electronic","house","techno",
  "trance","chill","ambient","folk","country","blues","metal","punk","reggae","latin",
  "salsa","tango","afrobeat","kpop","soundtrack","instrumental","lofi","trap","gospel",
  "opera","world","disco","funk"
];

// 🔤 كشف اللغة (عربي / إنجليزي)
function detectLanguage(text) {
  return /[\u0600-\u06FF]/.test(text) ? "arabic" : "english";
}

module.exports = {
  name: 'غنيلي',
  aliases: ['plugin-music', 'موسيقى', 'ai-music'],
  category: 'موسيقى',
  desc: '🎧 توليد أغنية باستخدام PLUGIN AI من وصف نصي',

  execute: async function ({ gintoki, chatId, m, senderId, pushname, args, usedPrefix }) {
    try {
      const text = args.join(" ");
      if (!text)
        return gintoki.sendMessage(chatId, { text: `🎵 أرسل وصف الأغنية بعد الأمر.\nمثال:\n${usedPrefix}غنيلي عن الأمل` });

      const lang = detectLanguage(text);
      const media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
      const caption = `🎶 اختر نوع الموسيقى المناسب لوصفك:\n\n"${text}"`;

      const rows = musicTypes.map(type => ({
        title: type.toUpperCase(),
        id: `${usedPrefix}غنيلي-اختيار ${encodeURIComponent(text)}|${type}|${lang}`
      }));

      const msg = generateWAMessageFromContent(chatId, {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
              body: { text: caption },
              footer: { text: "🎧 PLUGIN | AI MUSIC BOT" },
              nativeFlowMessage: {
                buttons: [{
                  name: "single_select",
                  buttonParamsJson: JSON.stringify({
                    title: "اختر نوع الموسيقى 🎵",
                    sections: [{ title: "الأنواع المتاحة", rows }]
                  })
                }]
              }
            }
          }
        }
      }, { userJid: senderId, quoted: m });

      await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });

    } catch (err) {
      console.error(err);
      gintoki.sendMessage(chatId, { text: `❌ خطأ: ${err.message}` });
    }
  },

  onMessage: async function ({ gintoki, m, rawText, chatId, senderId, usedPrefix }) {
    try {
      const text = rawText.trim();

      if (new RegExp(`^\\${usedPrefix}غنيلي-اختيار`, 'i').test(text)) {
        const [encodedDesc, genre, lang] = text.replace(/^.*غنيلي-اختيار\s*/i, "").split("|");
        if (!encodedDesc || !genre)
          return gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ في البيانات." });

        const desc = decodeURIComponent(encodedDesc);
        const media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
        const caption = `🎤 اختر نوع الصوت:\n\n🎶 الوصف: ${desc}\n🎧 النوع: ${genre}`;

        const rows = [
          { title: "🎙️ صوت ذكر", id: `${usedPrefix}غنيلي-توليد ${encodeURIComponent(desc)}|${genre}|male|${lang}` },
          { title: "🎧 صوت أنثى", id: `${usedPrefix}غنيلي-توليد ${encodeURIComponent(desc)}|${genre}|female|${lang}` },
          { title: "🤖 صوت روبوتي", id: `${usedPrefix}غنيلي-توليد ${encodeURIComponent(desc)}|${genre}|robotic|${lang}` }
        ];

        const msg = generateWAMessageFromContent(chatId, {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                body: { text: caption },
                footer: { text: "🎧 PLUGIN | AI MUSIC BOT" },
                nativeFlowMessage: {
                  buttons: [{
                    name: "single_select",
                    buttonParamsJson: JSON.stringify({
                      title: "اختر نوع الصوت 🎤",
                      sections: [{ title: "خيارات الصوت", rows }]
                    })
                  }]
                }
              }
            }
          }
        }, { userJid: senderId, quoted: m });
        return await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
      }

      if (new RegExp(`^\\${usedPrefix}غنيلي-توليد`, 'i').test(text)) {
        const [encodedDesc, genre, gender, lang = "english"] = text.replace(/^.*غنيلي-توليد\s*/i, "").split("|");
        if (!encodedDesc || !genre || !gender)
          return gintoki.sendMessage(chatId, { text: "⚠️ البيانات غير مكتملة." });

        const desc = decodeURIComponent(encodedDesc);
        await gintoki.sendMessage(chatId, { text: "🎧 جارٍ توليد الأغنية، انتظر لحظات..." });

        const prompt = `${desc}. النوع: ${genre}. الصوت: ${gender}. اللغة: ${lang}`;
        const url = `https://dark-api-x.vercel.app/api/v1/ai/suno-ai?prompt=${encodeURIComponent(prompt)}`;
        const { data } = await axios.get(url).catch(() => ({ data: null }));

        if (!data?.status)
          return gintoki.sendMessage(chatId, { text: "❌ فشل توليد الأغنية، حاول لاحقًا." });

        const { info, urls, lyrics } = data;
        const title = info?.title || "أغنية مجهولة";

        const media = await prepareWAMessageMedia({ image: { url: urls?.image || IMAGE_URL } }, { upload: gintoki.waUploadToServer });

        // إرسال الصورة + تفاصيل الأغنية
        const msg = generateWAMessageFromContent(chatId, {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                body: {
                  text: `🎶 *${title}*\n🎧 النوع: ${info?.genre || genre}\n🗣️ الصوت: ${info?.voice || gender}\n📜 الوصف: ${info?.prompt || desc}`
                },
                footer: { text: "⚡ PLUGIN | AI MUSIC BOT" },
                nativeFlowMessage: {
                  buttons: [
                    { name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: "🎧 استمع الآن", url: urls?.audio || "" }) },
                    { name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: "🖼️ عرض الصورة", url: urls?.image || "" }) }
                  ]
                }
              }
            }
          }
        }, { userJid: senderId, quoted: m });

        await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });

        // إرسال الصوت كملف MP3 تحته مباشرة
        if (urls?.audio)
          await gintoki.sendMessage(chatId, { audio: { url: urls.audio }, mimetype: "audio/mpeg", ptt: false, fileName: `${title}.mp3` }, { quoted: m });

        if (lyrics)
          await gintoki.sendMessage(chatId, { text: `📝 كلمات الأغنية:\n\n${lyrics}` }, { quoted: m });
      }

    } catch (err) {
      console.error(err);
      gintoki.sendMessage(chatId, { text: `❌ حدث خطأ: ${err.message}` });
    }
  }
};