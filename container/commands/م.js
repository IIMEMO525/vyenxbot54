const { downloadMediaMessage } = require("baileys-pro");

module.exports = {
  name: "م",
  aliases: ["فتح", "media", "فتح_الوسائط"],
  category: "الوسائط",
  desc: "🔓 فك الوسائط المعروضة مرة واحدة (صورة / فيديو / صوت)",

  execute: async function ({ gintoki, chatId, m }) {
    try {
      // تحقق من أن المستخدم رد على رسالة
      if (!m.message?.extendedTextMessage?.contextInfo?.quotedMessage) {
        return await gintoki.sendMessage(chatId, {
          text: "⚠️ *يرجى الرد على الوسائط التي تُعرض مرة واحدة (صورة أو فيديو أو صوت).*",
        });
      }

      const quoted = m.message.extendedTextMessage.contextInfo.quotedMessage;
      let mediaMsg = quoted;

      // إذا كانت الوسائط ViewOnce (مره واحدة)
      if (quoted.viewOnceMessageV2 || quoted.viewOnceMessage) {
        mediaMsg =
          quoted.viewOnceMessageV2?.message ||
          quoted.viewOnceMessage?.message ||
          null;
      }

      if (!mediaMsg) {
        return gintoki.sendMessage(chatId, {
          text: "⚠️ لم يتم العثور على وسائط صالحة.",
        });
      }

      const type = Object.keys(mediaMsg)[0];
      if (!["imageMessage", "videoMessage", "audioMessage"].includes(type)) {
        return gintoki.sendMessage(chatId, {
          text: "⚠️ هذه الرسالة ليست وسائط (صورة / فيديو / صوت).",
        });
      }

      // تحميل الوسائط
      const buffer = await downloadMediaMessage(
        { message: mediaMsg },
        "buffer",
        {},
        { logger: console, reuploadRequest: gintoki.updateMediaMessage }
      );

      // تحديد النوع وإعادة الإرسال
      if (type === "imageMessage") {
        await gintoki.sendMessage(chatId, {
          image: buffer,
          caption: `✅ *تم فتح الصورة بنجاح*`,
        });
      } else if (type === "videoMessage") {
        await gintoki.sendMessage(chatId, {
          video: buffer,
          caption: `✅ *تم فتح الفيديو بنجاح*`,
        });
      } else if (type === "audioMessage") {
        await gintoki.sendMessage(chatId, {
          audio: buffer,
          mimetype: "audio/mp4",
          fileName: "opened_audio.mp4",
        });
        await gintoki.sendMessage(chatId, {
          text: `✅ *تم فتح الصوت بنجاح*`,
        });
      }
    } catch (err) {
      console.error("خطأ في أمر .م:", err);
      await gintoki.sendMessage(chatId, {
        text: "❌ حدث خطأ أثناء فتح الوسائط، حاول مرة أخرى.",
      });
    }
  },
};