const { downloadContentFromMessage } = require("baileys-pro");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path");

module.exports = {
    name: "دارك",
    aliases: ["dark", "darkanime"],
    category: "صور",

    execute: async ({ gintoki, m, chatId }) => {
        let quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage ||
                     m.quoted?.message ||
                     null;

        let img = quoted?.imageMessage || m.message?.imageMessage;

        if (!img) {
            return gintoki.sendMessage(chatId, { text: "📸 رد على صورة بالأمر: دارك" });
        }

        await gintoki.sendMessage(chatId, { text: "⏳ جاري المعالجة… لحظة." });

        // تحميل الصورة
        const stream = await downloadContentFromMessage(img, "image");
        const buffers = [];
        for await (const chunk of stream) buffers.push(chunk);
        const buffer = Buffer.concat(buffers);

        // حفظ مؤقت للصورة
        const temp = path.join(__dirname, "dark_temp.jpg");
        fs.writeFileSync(temp, buffer);

        // رفع على telegra.ph
        const form = new FormData();
        form.append("file", fs.createReadStream(temp));

        let upload;
        try {
            upload = await axios.post("https://telegra.ph/upload", form, {
                headers: form.getHeaders()
            });
        } catch (err) {
            return gintoki.sendMessage(chatId, { text: "❌ فشل رفع الصورة (telegra.ph)." });
        }

        fs.unlinkSync(temp);

        const imageUrl = "https://telegra.ph" + upload.data[0].src;

        // API الفلتر
        const api = `https://aemt2003-official-api.vercel.app/api/dark?url=${encodeURIComponent(imageUrl)}`;

        try {
            await gintoki.sendMessage(chatId, {
                image: { url: api },
                caption: "✔️ تم تحويل الصورة إلى Dark Anime."
            });
        } catch (err) {
            return gintoki.sendMessage(chatId, { text: "❌ حصل خطأ أثناء توليد الفلتر." });
        }
    }
};