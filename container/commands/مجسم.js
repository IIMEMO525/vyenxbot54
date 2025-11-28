const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { fileTypeFromBuffer } = require('file-type');
const { generateWAMessageFromContent, prepareWAMessageMedia, downloadContentFromMessage } = require('baileys-pro');

// 📤 رفع الصورة إلى Catbox
async function uploadToCatbox(msg) {
  const quotedMsg = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || msg.quoted || msg.message;

  if (!quotedMsg?.imageMessage) throw new Error('❌ يجب أن ترد على صورة فقط.');

  const msgContent = quotedMsg.imageMessage;
  const stream = await downloadContentFromMessage(msgContent, 'image');
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const buffer = Buffer.concat(chunks);

  const tempDir = path.join(__dirname, '../temp');
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

  const filePath = path.join(tempDir, `upload_${Date.now()}.jpg`);
  fs.writeFileSync(filePath, buffer);

  return new Promise((resolve, reject) => {
    exec(
      `curl -s -F "reqtype=fileupload" -F "fileToUpload=@${filePath}" https://catbox.moe/user/api.php`,
      (error, stdout) => {
        fs.unlinkSync(filePath);
        if (error) return reject(error);
        const url = stdout.trim();
        if (!url.startsWith('https://')) return reject(new Error('❌ فشل رفع الصورة إلى Catbox'));
        resolve(url);
      }
    );
  });
}

module.exports = {
  name: 'مجسم',
  aliases: ['لمجسم', 'figure3d'],
  category: 'ذكاء اصطناعي',
  desc: '🧠 تحويل الصورة إلى مجسم واقعي ثلاثي الأبعاد باستخدام الذكاء الاصطناعي',

  execute: async function ({ gintoki, chatId, m, senderId }) {
    try {
      const q = m.quoted ? m.quoted : m;
      const mime = (q.msg || q).mimetype || q.mediaType || "";
      if (!/image\/(jpe?g|png)/.test(mime))
        return gintoki.sendMessage(chatId, { text: "🖼️ أرسل صورة فقط للتحويل إلى مجسم." });

      await gintoki.sendMessage(chatId, { text: "⏳ جاري رفع الصورة ومعالجتها..." });

      const imageUrl = await uploadToCatbox(m);

      const FIXED_PROMPT = `Create a 1/7 scale figure from the uploaded image, using a realistic style and environment. The figure is displayed on a desk with a transparent stand, with a monitor showing its 3D wireframe model and a Bandai-style box next to it.`;

      // روابط الخوادم
      const apiPrimary = `https://dark-api-x.vercel.app/api/v1/ai/edit-img?imageUrl=${encodeURIComponent(imageUrl)}&prompt=${encodeURIComponent(FIXED_PROMPT)}`;
      const apiBackup = `https://imagepollinations.ai/prompt/${encodeURIComponent(FIXED_PROMPT)}?image=${encodeURIComponent(imageUrl)}`;

      let resultUrl = null;

      // 🧠 المحاولة الأولى
      try {
        const res = await axios.get(apiPrimary, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          timeout: 25000
        });
        if (res.status === 200 && res.data?.result) {
          resultUrl = res.data.result;
          console.log("✅ تم من الخادم الأساسي");
        } else {
          console.warn("⚠️ لم يرجع نتيجة من الخادم الأساسي");
        }
      } catch (err) {
        console.log("❌ فشل الخادم الأساسي:", err.response?.status || err.message);
      }

      // 🔁 الخادم الاحتياطي
      if (!resultUrl) {
        await gintoki.sendMessage(chatId, { text: "🔁 الخادم الرئيسي غير متاح، سيتم استخدام خادم بديل..." });
        resultUrl = apiBackup;
      }

      if (!resultUrl)
        return gintoki.sendMessage(chatId, { text: "❌ تعذر معالجة الصورة من جميع الخوادم." });

      // 📦 إعداد الرسالة التفاعلية
      const media = await prepareWAMessageMedia({ image: { url: resultUrl } }, { upload: gintoki.waUploadToServer });
      const caption = "✅ تم تحويل الصورة إلى مجسم ثلاثي الأبعاد بنجاح!\n\n🧠 *نموذج واقعي مستوحى من الشكل المرسل.*";

      const msg = generateWAMessageFromContent(chatId, {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
              body: { text: caption },
              footer: { text: "🤖 AI | 3D Figure Generator" },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: "cta_url",
                    buttonParamsJson: JSON.stringify({
                      display_text: "🖼️ عرض الصورة بجودة عالية",
                      url: resultUrl
                    })
                  },
                  {
                    name: "cta_url",
                    buttonParamsJson: JSON.stringify({
                      display_text: "📤 رابط الصورة الأصلية",
                      url: imageUrl
                    })
                  }
                ]
              }
            }
          }
        }
      }, { userJid: senderId, quoted: m });

      await gintoki.relayMessage(chatId, msg.message, { messageId: msg.key.id });

    } catch (err) {
      console.error("❌ خطأ أثناء المعالجة:", err);
      gintoki.sendMessage(chatId, { text: `⚠️ حدث خطأ في التنفيذ:\n${err.message}` });
    }
  }
};