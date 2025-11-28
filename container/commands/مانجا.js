const fs = require("fs");
const path = require("path");
const axios = require("axios");

module.exports = {
  // ⬅️ تم تغيير الاسم الأساسي ليصبح "مانجا"
  name: "مانجا", 
  // ⬅️ تم الاحتفاظ فقط بالوسائط المتعلقة بالمانجا/المانهوا
  aliases: ["manga", "مانهوا", "manhwa"], 
  category: "مانجا/مانهوا",

  execute: async ({ gintoki, m, text, gintokireply, usedPrefix: prefix, commandNam: command }) => {
    const query = text?.trim();
    if (!query) {
      // 🎌 رسالة توضيحية مخصصة للمانجا/المانهوا
      return gintokireply(
        `📖 *اكتب اسم المانجا أو المانهوا للبحث عنه*\n\nمثال:\n> ${prefix + command} Solo Leveling\n> ${prefix + command} One Piece`
      );
    }

    try {
      await gintoki.sendMessage(m.chat, { react: { text: "🔎", key: m.key } });

      const mediaName = query; 

      // ➡️ استخدام نقطة نهاية المانجا فقط
      const apiUrl = `https://api.jikan.moe/v4/manga?q=${encodeURIComponent(mediaName)}&limit=1`;
      
      const { data } = await axios.get(apiUrl);

      if (!data.data || data.data.length === 0) {
        await gintoki.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return gintokireply("❌ لم يتم العثور على أي مانجا أو مانهوا بهذا الاسم.");
      }

      const media = data.data[0];
      
      // ℹ️ تنسيق معلومات الميديا (مانجا/مانهوا)
      const mediaTitle = media.title;
      const mediaStatus = media.status || "غير معروف";
      const mediaScore = media.score || "N/A";
      const mediaChapters = media.chapters || "غير معروف"; 
      const mediaVolumes = media.volumes || "غير معروف";
      const mediaType = media.type || "غير محدد";
      const mediaURL = media.url;
      const mediaYear = media.published?.prop?.from?.year || "غير محددة";


      let info = `📖 *معلومات المانجا/المانهوا:*\n\n`;
      info += `🎌 *العنوان:* ${mediaTitle}\n`;
      info += `📅 *سنة النشر:* ${mediaYear}\n`;
      info += `🎭 *النوع:* ${mediaType}\n`;
      info += `⭐ *التقييم:* ${mediaScore}\n`;
      info += `🚨 *الحالة:* ${mediaStatus}\n`;
      info += `📚 *عدد الفصول:* ${mediaChapters}\n`;
      info += `📦 *عدد المجلدات:* ${mediaVolumes}\n`;
      info += `🌐 *الرابط:* ${mediaURL}`;
      
      // 💾 حفظ النتائج (اختياري)
      const savePath = path.join(__dirname, `../data/manga_results.json`);
      fs.writeFileSync(savePath, JSON.stringify(media, null, 2));

      // 🖼️ إرسال الصورة والمعلومات
      await gintoki.sendMessage(
        m.chat,
        {
          image: { url: media.images.jpg.image_url },
          caption: info,
        },
        { quoted: m }
      );

      await gintoki.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });
      
    } catch (err) {
      console.error("⚠️ خطأ أثناء جلب المانجا/المانهوا:", err.message);
      await gintoki.sendMessage(m.chat, { react: { text: "🚨", key: m.key } });
      gintokireply("🚨 حدث خطأ أثناء جلب معلومات المانجا/المانهوا. حاول لاحقًا.");
    }
  },
};