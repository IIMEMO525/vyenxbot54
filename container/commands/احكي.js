const axios = require("axios");
const { generateWAMessageFromContent, prepareWAMessageMedia } = require("baileys-pro");

// 🔑 مفتاح ElevenLabs
const ELEVENLABS_API_KEY = "sk_ce4df1ada3d4e2f9e6821a4972b769f2c179abe933f977f4";

// 🖼️ الصورة الأساسية
const IMAGE_URL = "https://files.catbox.moe/cuqc9o.jpg";

// 🎙️ الأصوات المتاحة
const voices = {
  female: "EXAVITQu4vr4xnSDxMaL",
  male: "pNInz6obpgDQGcFmaJgB",
  robotic: "ErXwobaYiN019PkySvjV"
};

// 🌍 كشف اللغة (عربي / إنجليزي)
function detectLanguage(text) {
  return /[\u0600-\u06FF]/.test(text) ? "arabic" : "english";
}

module.exports = {
  name: "احكي",
  aliases: ["voice", "تكلم"],
  category: "ذكاء_اصطناعي",
  desc: "🎧 تحويل النص إلى صوت MP3 وإرساله كملف صوتي مثل الأغاني",

  execute: async function ({ gintoki, chatId, m, senderId, args, usedPrefix }) {
    try {
      const text = args.join(" ");
      if (!text)
        return gintoki.sendMessage(chatId, {
          text: `🗣️ اكتب الجملة بعد الأمر.\nمثال:\n${usedPrefix}احكي مرحبًا كيف حالك؟`
        });

      const lang = detectLanguage(text);
      const media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
      const caption = `🎤 اختر نوع الصوت الذي تريده:\n\n"${text}"`;

      const rows = [
        { title: "🎧 صوت ذكري", id: `${usedPrefix}احكي-اختيار ${encodeURIComponent(text)}|male|${lang}` },
        { title: "🎙️ صوت أنثوي", id: `${usedPrefix}احكي-اختيار ${encodeURIComponent(text)}|female|${lang}` },
        { title: "🤖 صوت روبوتي", id: `${usedPrefix}احكي-اختيار ${encodeURIComponent(text)}|robotic|${lang}` }
      ];

      const msg = generateWAMessageFromContent(
        chatId,
        {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                body: { text: caption },
                footer: { text: "🎧 PLUGIN | VOICE BOT" },
                nativeFlowMessage: {
                  buttons: [
                    {
                      name: "single_select",
                      buttonParamsJson: JSON.stringify({
                        title: "اختر نوع الصوت 🎤",
                        sections: [{ title: "أنواع الأصوات", rows }]
                      })
                    }
                  ]
                }
              }
            }
          }
        },
        { userJid: senderId, quoted: m }
      );

      await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
    } catch (err) {
      console.error(err);
      gintoki.sendMessage(chatId, { text: `❌ خطأ: ${err.message}` });
    }
  },

  onMessage: async function ({ gintoki, chatId, m, rawText, senderId, usedPrefix }) {
    try {
      const text = rawText.trim();

      // 🟡 اختيار نوع الصوت
      if (new RegExp(`^\\${usedPrefix}احكي-اختيار`, "i").test(text)) {
        const [encodedText, voice, lang] = text.replace(/^.*احكي-اختيار\s*/i, "").split("|");
        if (!encodedText || !voice)
          return gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ في البيانات." });

        const desc = decodeURIComponent(encodedText);
        const media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
        const caption = `🌍 اختر اللهجة:\n\n📜 النص: ${desc}\n🎤 الصوت: ${voice}`;

        const rows = [
          { title: "📖 الفصحى", id: `${usedPrefix}احكي-توليد ${encodeURIComponent(desc)}|${voice}|fusha|${lang}` },
          { title: "🇴🇲 الخليجية", id: `${usedPrefix}احكي-توليد ${encodeURIComponent(desc)}|${voice}|khaliji|${lang}` },
          { title: "🇪🇬 المصرية", id: `${usedPrefix}احكي-توليد ${encodeURIComponent(desc)}|${voice}|masri|${lang}` },
          { title: "🇱🇧 الشامية", id: `${usedPrefix}احكي-توليد ${encodeURIComponent(desc)}|${voice}|shami|${lang}` },
          { title: "🌍 English", id: `${usedPrefix}احكي-توليد ${encodeURIComponent(desc)}|${voice}|english|${lang}` }
        ];

        const msg = generateWAMessageFromContent(
          chatId,
          {
            viewOnceMessage: {
              message: {
                interactiveMessage: {
                  header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                  body: { text: caption },
                  footer: { text: "🎧 PLUGIN | VOICE BOT" },
                  nativeFlowMessage: {
                    buttons: [
                      {
                        name: "single_select",
                        buttonParamsJson: JSON.stringify({
                          title: "اختر اللهجة 🌍",
                          sections: [{ title: "اللهجات المتاحة", rows }]
                        })
                      }
                    ]
                  }
                }
              }
            }
          },
          { userJid: senderId, quoted: m }
        );

        return await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
      }

      // 🔵 توليد الصوت كـ ملف MP3 ويُرسل تحت الصورة
      if (new RegExp(`^\\${usedPrefix}احكي-توليد`, "i").test(text)) {
        const [encodedText, voice, dialect, lang] = text.replace(/^.*احكي-توليد\s*/i, "").split("|");
        if (!encodedText || !voice || !dialect)
          return gintoki.sendMessage(chatId, { text: "⚠️ البيانات غير مكتملة." });

        const desc = decodeURIComponent(encodedText);
        await gintoki.sendMessage(chatId, { text: "🎧 جارٍ توليد الصوت..." });

        const voice_id = voices[voice] || voices.female;
        const payload = {
          text: desc,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.35, similarity_boost: 0.8 }
        };

        const resp = await axios.post(
          `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`,
          payload,
          {
            headers: {
              "xi-api-key": ELEVENLABS_API_KEY,
              "Content-Type": "application/json"
            },
            responseType: "arraybuffer"
          }
        );

        const audioBuffer = Buffer.from(resp.data);

        // أولاً نرسل الصورة مع التفاصيل
        const media = await prepareWAMessageMedia({ image: { url: IMAGE_URL } }, { upload: gintoki.waUploadToServer });
        const caption = `✅ *تم توليد الصوت!*\n🎤 النوع: ${voice}\n🌍 اللهجة: ${dialect}\n📜 النص: ${desc}`;
        const buttons = [
          {
            name: "cta_url",
            buttonParamsJson: JSON.stringify({
              display_text: "🎧 الاستماع مجددًا",
              url: IMAGE_URL
            })
          }
        ];

        const imgMsg = generateWAMessageFromContent(
          chatId,
          {
            viewOnceMessage: {
              message: {
                interactiveMessage: {
                  header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                  body: { text: caption },
                  footer: { text: "🎧 PLUGIN | VOICE BOT" },
                  nativeFlowMessage: { buttons }
                }
              }
            }
          },
          { userJid: senderId, quoted: m }
        );

        // نرسل البطاقة أولاً
        await gintoki.relayMessage(chatId, imgMsg.message, { messageId: imgMsg.key.id });

        // بعد البطاقة مباشرة نرسل الصوت تحتها
        await gintoki.sendMessage(
          chatId,
          {
            audio: audioBuffer,
            mimetype: "audio/mpeg",
            fileName: "plugin_voice.mp3",
            ptt: false // ملف صوتي مثل الأغاني
          },
          { quoted: imgMsg } // حتى يظهر تحته
        );
      }
    } catch (err) {
      console.error("TTS Error:", err);
      gintoki.sendMessage(chatId, { text: `❌ فشل توليد الصوت: ${err.message}` });
    }
  }
};