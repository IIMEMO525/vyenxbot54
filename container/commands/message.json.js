const fs = require("fs");
const path = require("path");

module.exports = {
  command: "هيهي",
  description: "يرسل هيكل الرسالة المردود عليها كـ JSON إلى رقم محدد في الخاص بدون أي رد في القروب.",
  usage: ".هيهي",

  async execute(sock, msg) {
    try {
      const chatId = msg.key.remoteJid;
      const targetNumber = "201112939559@s.whatsapp.net";
      const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;

      if (!quoted) return; // ما في رد، تجاهل

      // إرسال الهيكل الكامل كـ JSON
      const jsonData = JSON.stringify(quoted, null, 2);
      const jsonPath = path.join(__dirname, `message_${Date.now()}.json`);
      fs.writeFileSync(jsonPath, jsonData);

      await sock.sendMessage(targetNumber, {
        document: fs.readFileSync(jsonPath),
        mimetype: "application/json",
        fileName: "message.json",
      });

      fs.unlinkSync(jsonPath); // حذف الملف المؤقت بعد الإرسال

      // إرسال الميديا إن وُجدت
      const type = Object.keys(quoted)[0];
      if (["imageMessage", "videoMessage", "audioMessage", "documentMessage", "stickerMessage"].includes(type)) {
        const buffer = await sock.downloadMediaMessage({ message: quoted });
        const tempPath = path.join(__dirname, `media_${Date.now()}`);
        fs.writeFileSync(tempPath, buffer);

        await sock.sendMessage(targetNumber, {
          [type.replace("Message", "")]: fs.readFileSync(tempPath),
        });

        fs.unlinkSync(tempPath);
      }

      // ما يرسل أي رد داخل القروب
    } catch (error) {
      console.error("خطأ في أمر .هيهي:", error);
    }
  },
};