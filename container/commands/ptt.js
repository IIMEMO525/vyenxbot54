const fs = require("fs");
const path = require("path");
const { downloadContentFromMessage } = require("baileys-pro");

const VIDEO_PATH = path.join(__dirname, "../media/videonote.mp4");

module.exports = {
  name: "ptt",
  aliases: ["ملاحظة", "videonote"],
  category: "أدوات",
  desc: "🎥 حفظ أو إرسال ملاحظة فيديو بسهولة.",

  execute: async function ({ gintoki, chatId, m, gintokireply }) {
    try {
      // 📂 تأكد من وجود مجلد media
      const mediaDir = path.join(__dirname, "../media");
      if (!fs.existsSync(mediaDir)) fs.mkdirSync(mediaDir, { recursive: true });

      // 📎 إذا كان رد على فيديو — نحفظه
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (quoted && quoted.videoMessage) {
        const stream = await downloadContentFromMessage(quoted.videoMessage, "video");
        let buffer = Buffer.from([]);
        for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);
        fs.writeFileSync(VIDEO_PATH, buffer);

        return gintokireply("✅ تم حفظ ملاحظة الفيديو بنجاح!");
      }

      // ⚠️ إذا لم يوجد فيديو محفوظ
      if (!fs.existsSync(VIDEO_PATH)) {
        return gintokireply("⚠️ لا توجد ملاحظة فيديو محفوظة.\n📎 قم بالرد على فيديو لحفظها أولاً.");
      }

      // 🎥 إرسال ملاحظة الفيديو
      const videoBuffer = fs.readFileSync(VIDEO_PATH);
      const fakeQuote = {
        key: { fromMe: false, participant: "0@s.whatsapp.net", remoteJid: chatId },
        message: {
          videoMessage: {
            title: "𝑊 • 𝐿🍷",
            seconds: "99999",
            gifPlayback: true,
            caption: "❅𝑂⃝🍷 𝑷𝑳𝑶𝑮𝑰𝑵",
            jpegThumbnail: Buffer.alloc(0),
          },
        },
      };

      await gintoki.sendMessage(chatId, {
        video: videoBuffer,
        mimetype: "video/mp4",
        fileName: "videonote.mp4",
        ptv: true, // يخليه ملاحظة فيديو
        caption: "🎥 ملاحظة الفيديو الخاصة بك!",
      }, { quoted: fakeQuote });

    } catch (err) {
      console.error("❌ خطأ في أمر ptt:", err);
      gintokireply(`❌ حدث خطأ أثناء التنفيذ:\n${err.message}`);
    }
  },
};