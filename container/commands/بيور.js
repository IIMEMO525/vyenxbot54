const axios = require("axios");
const cheerio = require("cheerio");

module.exports = {
  name: "بيور",
  aliases: ["apkpure", "apk"],
  category: "البحث",
  desc: "📲 تحميل تطبيقات APK مباشرة من APKPure",

  execute: async ({ gintoki, m, text, gintokireply, usedPrefix: prefix, commandNam: command }) => {
    const query = text?.trim();
    if (!query) {
      return gintokireply(
`⊱⊹•─๋︩︪╾─•┈⧽ 🀄 ⧼┈•─╼─๋︩︪•⊹⊰
❗ *اكتب اسم التطبيق الذي تريد البحث عنه!*
📱 مثال:
> ${prefix + command} واتساب
> ${prefix + command} Free Fire
⊱⊹•─๋︩︪╾─•┈⧽ 🀄 ⧼┈•─╼─๋︩︪•⊹⊰`
      );
    }

    try {
      // رد فعل للبحث
      await gintoki.sendMessage(m.chat, { react: { text: '🔍', key: m.key } });

      const searchUrl = `https://apkpure.com/search?q=${encodeURIComponent(query)}`;
      const { data } = await axios.get(searchUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
      const $ = cheerio.load(data);
      const firstApp = $("dl.search-dl").first();
      if (!firstApp.length) {
        await gintoki.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
        return gintokireply("❌ لم يتم العثور على أي تطبيق بهذا الاسم.");
      }

      const title = firstApp.find("dt > a").attr("title");
      const url = "https://apkpure.com" + firstApp.find("dt > a").attr("href");
      const icon = firstApp.find("img").attr("src");

      // صفحة تفاصيل التطبيق
      const { data: detailData } = await axios.get(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      const $$ = cheerio.load(detailData);
      const downloadBtn = $$("a.da").attr("href");
      if (!downloadBtn) {
        await gintoki.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
        return gintokireply("⚠️ لا يوجد رابط تحميل مباشر حاليًا.");
      }

      const downloadPage = "https://apkpure.com" + downloadBtn;
      const { data: dlData } = await axios.get(downloadPage);
      const $$$ = cheerio.load(dlData);
      const downloadLink = $$$("#download_link").attr("href");

      if (!downloadLink) {
        await gintoki.sendMessage(m.chat, { react: { text: '🚫', key: m.key } });
        return gintokireply("🚫 لم أستطع جلب رابط التحميل، حاول لاحقًا.");
      }

      const caption = `╭───〔📦 *نتائج البحث عن: ${query}* 〕───╮
📱 *الاسم:* ${title}
🔗 *رابط التحميل:* ${downloadLink}
╰────────────────────╯

⚠️ *يتم الآن إرسال التطبيق، قد يستغرق وقت حسب الحجم...*`;

      // إرسال معلومات التطبيق
      await gintoki.sendMessage(m.chat, {
        image: { url: icon },
        caption: caption
      }, { quoted: m });

      // إرسال ملف التطبيق مباشرة
      await gintoki.sendMessage(m.chat, {
        document: { url: downloadLink },
        mimetype: 'application/vnd.android.package-archive',
        fileName: `${title.replace(/\s/g, "_")}.apk`,
        caption: `✅ تم تحميل تطبيق *${title}* بنجاح.`
      }, { quoted: m });

      await gintoki.sendMessage(m.chat, { react: { text: '✔️', key: m.key } });

    } catch (err) {
      console.error("⚠️ خطأ أثناء جلب التطبيق:", err);
      await gintoki.sendMessage(m.chat, { react: { text: '🚨', key: m.key } });
      gintokireply("🚨 حدث خطأ أثناء جلب بيانات التطبيق. حاول لاحقًا.");
    }
  }
};