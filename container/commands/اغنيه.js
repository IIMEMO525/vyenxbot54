const axios = require("axios");
const crypto = require("crypto");
const yts = require("yt-search");
const { prepareWAMessageMedia } = require("baileys-pro");

const IMAGE_URL = "https://files.catbox.moe/9qffq1.jpg";

// 🔹 إعداد SaveTube API
const savetube = {
  api: {
    base: "https://media.savetube.me/api",
    cdn: "/random-cdn",
    info: "/v2/info",
    download: "/download",
  },
  headers: {
    accept: "*/*",
    "content-type": "application/json",
    origin: "https://yt.savetube.me",
    referer: "https://yt.savetube.me/",
    "user-agent": "Mozilla/5.0 (Linux; Android 10; Mobile)",
  },
  decrypt: async (enc) => {
    const secretKey = "C5D58EF67A7584E4A29F6C35BBC4EB12";
    const data = Buffer.from(enc, "base64");
    const iv = data.slice(0, 16);
    const content = data.slice(16);
    const key = Buffer.from(secretKey, "hex");
    const decipher = crypto.createDecipheriv("aes-128-cbc", key, iv);
    let decrypted = decipher.update(content);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return JSON.parse(decrypted.toString());
  },
  youtubeId: (url) => {
    const m = url.match(/(?:v=|\/)([0-9A-Za-z_-]{11})/);
    return m ? m[1] : null;
  },
  getCDN: async () => {
    try {
      const { data } = await axios.get("https://media.savetube.me/api/random-cdn");
      return data.cdn;
    } catch {
      return "cdn1.savetube.me";
    }
  },
  getDownload: async (url, format = "mp3") => {
    const id = savetube.youtubeId(url);
    const cdn = await savetube.getCDN();
    const info = await axios.post(`https://${cdn}${savetube.api.info}`, { url }, { headers: savetube.headers });
    const decrypted = await savetube.decrypt(info.data.data);
    const payload = {
      id,
      downloadType: format === "mp3" ? "audio" : "video",
      quality: format === "mp3" ? "128" : "720",
      key: decrypted.key,
    };
    const { data } = await axios.post(`https://${cdn}${savetube.api.download}`, payload, { headers: savetube.headers });
    return {
      title: decrypted.title || "غير معروف",
      thumbnail: decrypted.thumbnail,
      type: format === "mp3" ? "audio" : "video",
      url: data?.data?.downloadUrl || null,
    };
  },
};

// 🔹 أدوات مساعدة
function isYouTubeUrl(url) {
  return /(youtube\.com|youtu\.be)/i.test(url);
}
function encodeBase64(text) {
  return Buffer.from(text, "utf8").toString("base64");
}
function decodeBase64(b64) {
  return Buffer.from(b64, "base64").toString("utf8");
}

module.exports = {
  name: "اغنيه",
  aliases: ["اغنية", "song", "yt"],
  category: "التحميل",
  desc: "🎧 تحميل صوت أو فيديو من يوتيوب (MP3 / MP4) بدون مشاكل انقطاع.",

  async execute({ gintoki, chatId, args, senderId, usedPrefix }) {
    const [first, second] = args;
    const format = first?.toLowerCase();

    // --- تحميل مباشر من زر
    if ((format === "mp3" || format === "mp4") && second) {
      let url;
      try {
        url = decodeBase64(second);
      } catch {
        return gintoki.sendMessage(chatId, { text: "❌ الرابط المشفّر غير صالح." });
      }

      await gintoki.sendMessage(chatId, { text: "⏳ جاري تجهيز التحميل..." });

      try {
        const result = await savetube.getDownload(url, format);
        if (!result?.url) return gintoki.sendMessage(chatId, { text: "❌ لم أستطع جلب رابط التحميل." });

        const caption = `🎬 *${result.title}*\n📦 النوع: ${format.toUpperCase()}`;

        if (format === "mp3") {
          await gintoki.sendMessage(chatId, {
            audio: { url: result.url },
            mimetype: "audio/mpeg",
            fileName: `${result.title}.mp3`,
            caption,
          });
        } else {
          // ✅ تحقق أولاً من حجم الفيديو قبل التحميل
          const head = await axios.head(result.url).catch(() => null);
          const size = head?.headers?.["content-length"] ? Number(head.headers["content-length"]) / (1024 * 1024) : 0;

          if (size && size > 30) {
            // لو فوق 30MB نرسل كرابط فقط (لمنع الانقطاع)
            await gintoki.sendMessage(chatId, {
              text: `🎥 *${result.title}*\n⚠️ حجم الفيديو ${size.toFixed(1)}MB كبير جدًا.\n📎 الرابط المباشر:\n${result.url}`,
            });
          } else {
            // صغير → أرسله مباشرة كفيديو
            await gintoki.sendMessage(chatId, {
              video: { url: result.url },
              caption,
            });
          }
        }
      } catch (err) {
        console.error("❌ خطأ في تحميل الفيديو:", err);
        await gintoki.sendMessage(chatId, { text: `⚠️ فشل التحميل:\n${err.message}` });
      }
      return;
    }

    // --- بحث جديد في يوتيوب
    const query = args.join(" ");
    if (!query) {
      return gintoki.sendMessage(chatId, {
        text: `🎶 أرسل اسم الأغنية أو رابط الفيديو بعد الأمر.\nمثال:\n${usedPrefix}اغنيه Alan Walker Faded`,
      });
    }

    await gintoki.sendMessage(chatId, { text: "🔍 جاري البحث في يوتيوب..." });

    try {
      const search = await yts(query);
      const video = search.videos[0];
      if (!video) return gintoki.sendMessage(chatId, { text: "❌ لم يتم العثور على نتائج." });

      const encodedUrl = encodeBase64(video.url);

      const prepared = await prepareWAMessageMedia(
        { image: { url: video.thumbnail || IMAGE_URL } },
        { upload: gintoki.waUploadToServer }
      );

      const caption = `🎵 *${video.title}*\n\n⏱️ المدة: ${video.timestamp}\n📅 منذ: ${video.ago}\n👁️ المشاهدات: ${video.views}\n\n👇 اختر نوع التحميل`;

      const message = {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { hasMediaAttachment: true, imageMessage: prepared.imageMessage },
              body: { text: caption },
              footer: { text: "PLOGIN | BOT 🎧" },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "quick_reply",
                    buttonParamsJson: JSON.stringify({
                      display_text: "🎵 تحميل MP3",
                      id: `${usedPrefix}اغنيه mp3 ${encodedUrl}`,
                    }),
                  },
                  {
                    name: "quick_reply",
                    buttonParamsJson: JSON.stringify({
                      display_text: "🎥 تحميل MP4",
                      id: `${usedPrefix}اغنيه mp4 ${encodedUrl}`,
                    }),
                  },
                ],
              },
              contextInfo: { mentionedJid: [senderId] },
            },
          },
        },
      };

      await gintoki.relayMessage(chatId, message, {});
    } catch (err) {
      console.error("❌ خطأ أثناء البحث:", err);
      await gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ أثناء البحث في يوتيوب." });
    }
  },
};