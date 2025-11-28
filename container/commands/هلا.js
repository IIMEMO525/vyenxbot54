const fs = require("fs");
const path = require("path");
const { generateWAMessageFromContent, prepareWAMessageMedia } = require("baileys-pro");
const { isElite, extractPureNumber } = require("../haykala/elite");

const THUMB_URL = path.join(__dirname, "../media/thumb.jpg"); // لو حاب تحط صورة مصغّرة داخل المجلد

module.exports = {
  name: "هلا",
  aliases: ["hello", "انا_جيت"],
  category: "النخبة",
  desc: "🎬 يرسل فيديو ترحيبي عشوائي من مجلد media فقط.",

  execute: async function ({ gintoki, chatId, m, senderId, pushname, rawText }) {
    try {
      const senderNumber = extractPureNumber(senderId);

      // 🧠 السماح للنخبة فقط
      if (!isElite(senderNumber)) {
        return gintoki.sendMessage(chatId, {
          text: "🚫 هذا الأمر مخصص فقط لأعضاء النخبة.",
        }, { quoted: m });
      }

      const text = rawText.trim();
      if (!/^(انا\s*جيت|انا جيت)$/i.test(text)) {
        return gintoki.sendMessage(chatId, {
          text: "👋 اكتب *أنا جيت* لتفعيل الترحيب النخبوي.",
        }, { quoted: m });
      }

      // 📂 المسار إلى مجلد الفيديوهات
      const mediaDir = path.join(__dirname, "../media");

      // 🧾 تحقق أن المجلد موجود
      if (!fs.existsSync(mediaDir)) {
        return gintoki.sendMessage(chatId, {
          text: "⚠️ مجلد 'media' غير موجود! أنشئه وضع فيه فيديوهات hala.mp4 إلى hala20.mp4.",
        }, { quoted: m });
      }

      // 📜 اجمع فقط الفيديوهات اللي تبدأ بـ hala وتنتهي بـ .mp4
      const videoFiles = fs.readdirSync(mediaDir).filter(file => /^hala\d*\.mp4$/i.test(file));

      if (videoFiles.length === 0) {
        return gintoki.sendMessage(chatId, {
          text: "⚠️ لا يوجد أي فيديوهات في مجلد 'media' (تأكد من وجود ملفات مثل hala.mp4 أو hala2.mp4).",
        }, { quoted: m });
      }

      // 🎲 اختار فيديو عشوائي
      const randomVideo = videoFiles[Math.floor(Math.random() * videoFiles.length)];
      const videoPath = path.join(mediaDir, randomVideo);

      console.log("🎥 الفيديو المختار:", randomVideo);

      // 🖼️ إعداد الصورة المصغّرة (اختياري)
      let media = null;
      if (fs.existsSync(THUMB_URL)) {
        media = await prepareWAMessageMedia(
          { image: { url: THUMB_URL } },
          { upload: gintoki.waUploadToServer }
        );
      }

      // 💬 رسالة قبل الفيديو (اختياري)
      if (media) {
        const msg = generateWAMessageFromContent(chatId, {
          viewOnceMessage: {
            message: {
              interactiveMessage: {
                header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
                body: { text: `🔥 أهلاً وسهلاً بالنخبة ${pushname || "المحترم"}!` },
                footer: { text: "⚜️ WILLIAM | Elite Access" },
              }
            }
          }
        }, { userJid: senderId, quoted: m });

        await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });
      }

      // 🎥 أرسل الفيديو من المجلد
      const videoBuffer = fs.readFileSync(videoPath);
      await gintoki.sendMessage(chatId, {
        video: videoBuffer,
        mimetype: "video/mp4",
        fileName: randomVideo,
        caption: "🔥 النخبة وصلت!",
        ptv: true,
      }, { quoted: m });

    } catch (err) {
      console.error("❌ خطأ في أمر هلا:", err);
      gintoki.sendMessage(chatId, {
        text: `❌ حدث خطأ أثناء تنفيذ الأمر:\n${err.message}`,
      }, { quoted: m });
    }
  }
};