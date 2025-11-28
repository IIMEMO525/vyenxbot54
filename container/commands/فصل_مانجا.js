const axios = require("axios");

// تم إزالة مكتبات 'fs' و 'path' لتبسيط العملية
// هذا الكود هو هيكل لا يعمل مباشرة ما لم يتم ربط endpoints بـ MangaDex بشكل صحيح
// وهو يوضح الخطوات المنطقية للوظيفة المطلوبة.

module.exports = {
  name: "فصل_مانجا",
  aliases: ["chap", "chapter"],
  category: "مانجا/مانهوا",

  execute: async ({ gintoki, m, text, gintokireply, usedPrefix: prefix, commandNam: command }) => {
    // 1. تحليل الأمر: توقع اسم المانجا ورقم الفصل
    // مثال: .chap Solo Leveling 59
    const parts = text?.trim().split(" ");
    if (!parts || parts.length < 2 || isNaN(parts[parts.length - 1])) {
      return gintokireply(
        `📚 *اكتب اسم المانجا ورقم الفصل*\n\nمثال:\n> ${prefix + command} Solo Leveling 59`
      );
    }
    
    // افتراض أن الرقم هو الكلمة الأخيرة
    const chapterNumber = parts.pop(); 
    const mangaName = parts.join(" ");

    try {
      await gintoki.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });

      // ⚠️ الخطوة الأهم: البحث عن ID المانجا (هذا يتطلب API مختلف)
      // مثال افتراضي: const mangaID = await getMangaID(mangaName);
      const mangaID = "YOUR_MANGA_ID_HERE"; // يجب استبدالها بدالة بحث

      // ⚠️ الخطوة التالية: جلب روابط صور الفصل
      // يجب البحث عن الفصل بالرقم (chapterNumber) وجلب قائمة بروابط الصور
      // مثال افتراضي: const imageLinks = await getChapterImages(mangaID, chapterNumber);
      const imageLinks = [
         "https://example.com/page1.jpg", 
         "https://example.com/page2.jpg", 
         // ...
      ];
      
      if (!imageLinks || imageLinks.length === 0) {
        await gintoki.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return gintokireply(`❌ لم يتم العثور على الفصل ${chapterNumber} للمانجا ${mangaName}.`);
      }

      // 🖼️ إرسال الصور عموديًا (بالتتابع)
      let caption = `📚 *صور الفصل ${chapterNumber} - ${mangaName}*`;
      
      for (const link of imageLinks) {
          // جلب buffer الصورة
          const imageResponse = await axios.get(link, { responseType: 'arraybuffer' });
          const imageBuffer = Buffer.from(imageResponse.data);
          
          await gintoki.sendMessage(
              m.chat,
              { 
                  image: imageBuffer, 
                  caption: caption 
              },
              { quoted: m }
          );
          // يتم إرسال Caption مع الصورة الأولى فقط أو مع كل صورة حسب الرغبة
          caption = ''; // إفراغ الـ caption بعد الصورة الأولى

          // إضافة تأخير بسيط لتجنب حظر الرسائل في بعض المنصات
          await new Promise(resolve => setTimeout(resolve, 500)); 
      }

      await gintoki.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });

    } catch (err) {
      console.error("🚨 خطأ أثناء جلب الفصل:", err.message);
      await gintoki.sendMessage(m.chat, { react: { text: "🚨", key: m.key } });
      gintokireply("🚨 حدث خطأ أثناء جلب صور الفصل. تأكد من أن اسم المانجا صحيح.");
    }
  },
};