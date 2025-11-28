const axios = require("axios");
const crypto = require("crypto");
const yts = require("yt-search");

const userSession = {};
const IMAGE_URL = "https://files.catbox.moe/cuqc9o.jpg";

// إعداد SaveTube API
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
      title: decrypted.title,
      thumbnail: decrypted.thumbnail,
      type: format === "mp3" ? "audio" : "video",
      url: data.data.downloadUrl,
    };
  },
};

function isYouTubeUrl(url) {
  return /(youtube\.com|youtu\.be)/i.test(url);
}

module.exports = {
  name: "يوتيوب",
  aliases: ["youtube", "yt", "تحميل"],
  category: "التحميل",
  desc: "🎥 تحميل صوت أو فيديو من يوتيوب بخطوات تفاعلية باستخدام SaveTube",

  async execute({ gintoki, chatId, m, args, senderId, usedPrefix }) {
    const query = args.join(" ");
    if (!query) {
      return gintoki.sendMessage(chatId, {
        text: `🎶 أرسل اسم الأغنية أو رابط الفيديو بعد الأمر.\n\nمثال:\n${usedPrefix}يوتيوب Alan Walker Faded`,
      });
    }

    userSession[senderId] = { step: "search", query };
    await gintoki.sendMessage(chatId, { text: "🔍 جاري البحث في يوتيوب..." });

    try {
      let video;
      if (isYouTubeUrl(query)) {
        const search = await yts({ videoId: query.split("v=")[1] });
        video = search.videos[0];
      } else {
        const search = await yts(query);
        if (!search.videos.length) {
          delete userSession[senderId];
          return gintoki.sendMessage(chatId, { text: "❌ لم يتم العثور على نتائج." });
        }
        video = search.videos[0];
      }

      userSession[senderId].video = video;
      userSession[senderId].step = "choose_format";

      const caption = `🎵 *${video.title}*\n\n⏱️ المدة: ${video.timestamp}\n📅 منذ: ${video.ago}\n👁️ المشاهدات: ${video.views}\n\n🎧 أرسل "mp3" لتحميل الصوت أو "mp4" لتحميل الفيديو`;

      await gintoki.sendMessage(chatId, {
        image: { url: video.thumbnail },
        caption,
      });
    } catch (err) {
      console.error(err);
      delete userSession[senderId];
      gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ أثناء البحث في يوتيوب." });
    }
  },

  async onMessage({ gintoki, chatId, m, senderId, rawText }) {
    const user = userSession[senderId];
    if (!user) return;

    const text = rawText.trim().toLowerCase();
    try {
      if (user.step === "choose_format") {
        if (!["mp3", "mp4"].includes(text)) {
          return gintoki.sendMessage(chatId, { text: '⚠️ اكتب فقط "mp3" أو "mp4" لاختيار نوع التحميل.' });
        }

        user.format = text;
        user.step = "downloading";
        await gintoki.sendMessage(chatId, { text: "⏳ جاري تجهيز التحميل..." });

        const result = await savetube.getDownload(user.video.url, user.format);
        const caption = `🎬 *${result.title}*\n📦 النوع: ${user.format.toUpperCase()}`;

        if (user.format === "mp3") {
          await gintoki.sendMessage(chatId, {
            audio: { url: result.url },
            mimetype: "audio/mpeg",
            fileName: `${result.title}.mp3`,
            caption,
          });
        } else {
          await gintoki.sendMessage(chatId, {
            video: { url: result.url },
            caption,
          });
        }

        delete userSession[senderId];
      }
    } catch (err) {
      console.error(err);
      delete userSession[senderId];
      gintoki.sendMessage(chatId, { text: `❌ حدث خطأ أثناء التحميل:\n${err.message}` });
    }
  },
};