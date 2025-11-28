const axios = require("axios");

const MANGADEX = "https://api.mangadex.org";

// User-Agent مهم لمنع الخطأ 400
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (WhatsAppBot Gintoki)",
  "Accept": "application/json"
};

async function searchManga(name) {
  const res = await axios.get(`${MANGADEX}/manga`, {
    params: { title: name, limit: 5 },
    headers: HEADERS
  });

  if (!res.data.data.length) return null;
  return res.data.data[0].id;
}

async function findChapterID(mangaID, chapterNumber) {
  const res = await axios.get(`${MANGADEX}/chapter`, {
    params: {
      manga: mangaID,
      translatedLanguage: ["en", "ar"],
      limit: 500,
      order: { chapter: "asc" }
    },
    headers: HEADERS
  });

  const chapters = res.data.data.filter(c => c.attributes.chapter);

  let exact = chapters.find(c => c.attributes.chapter === chapterNumber);
  if (exact) return exact.id;

  let partial = chapters.find(c => c.attributes.chapter.startsWith(chapterNumber));
  if (partial) return partial.id;

  // أحيانًا MangaDex يكتب الفصل 59.0 بدل 59
  let fuzzy = chapters.find(c => parseInt(c.attributes.chapter) == chapterNumber);
  if (fuzzy) return fuzzy.id;

  return null;
}

async function getChapterImages(chapterID) {
  const res = await axios.get(`${MANGADEX}/at-home/server/${chapterID}`, {
    headers: HEADERS
  });

  const hash = res.data.chapter.hash;
  let data = res.data.chapter.dataSaver;

  if (!data.length) data = res.data.chapter.data;

  const base = res.data.baseUrl;

  return data.map(img => `${base}/data-saver/${hash}/${img}`);
}

module.exports = {
  name: "فصل",
  aliases: ["chapter", "chap", "فصول"],
  category: "مانجا",

  execute: async function ({ gintoki, chatId, m, args, usedPrefix }) {
    if (!args.length || args.length < 2) {
      return gintoki.sendMessage(chatId, {
        text: `📘 اكتب اسم المانجا ورقم الفصل:\nمثال:\n${usedPrefix}فصل Solo Leveling 59`
      });
    }

    const chapterNumber = args.pop();
    const mangaName = args.join(" ");

    try {
      await gintoki.sendMessage(chatId, { react: { text: "⏳", key: m.key } });

      const mangaID = await searchManga(mangaName);
      if (!mangaID) {
        return gintoki.sendMessage(chatId, { text: "❌ لم يتم العثور على المانجا." });
      }

      const chapterID = await findChapterID(mangaID, chapterNumber);
      if (!chapterID) {
        return gintoki.sendMessage(chatId, { text: "❌ لم يتم العثور على هذا الفصل." });
      }

      const images = await getChapterImages(chapterID);
      if (!images.length) {
        return gintoki.sendMessage(chatId, { text: "❌ لا توجد صفحات." });
      }

      let caption = `📘 *${mangaName} — الفصل ${chapterNumber}*`;

      for (const link of images) {
        const img = await axios.get(link, { responseType: "arraybuffer" });

        await gintoki.sendMessage(
          chatId,
          { image: Buffer.from(img.data), caption },
          { quoted: m }
        );

        caption = "";
        await new Promise(r => setTimeout(r, 300));
      }

      gintoki.sendMessage(chatId, { react: { text: "✔️", key: m.key } });

    } catch (err) {
      console.log(err);
      gintoki.sendMessage(chatId, { text: "🚨 خطأ أثناء جلب الفصل.\n" + err.message });
    }
  },

  onMessage: async () => {}
};