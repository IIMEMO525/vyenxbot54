const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const { downloadContentFromMessage, prepareWAMessageMedia } = require('baileys-pro');

module.exports = {
  name: 'كاتبوكس',
  aliases: ['رفع', 'catbox'],
  description: 'يرفع الصورة إلى موقع catbox.moe ويعطيك رابط مباشر (آمن ومضاد للانهيار).',
  category: 'الرفع',

  execute: async function ({ gintoki, chatId, m, senderId }) {
    try {
      const taguser = '@' + (senderId || '').split('@')[0] || '@user';

      // التحقق من وجود صورة
      const quoted = m.quoted ? m.quoted : m;
      const mime = (quoted.msg || quoted).mimetype || '';
      if (!mime) {
        await gintoki.sendMessage(chatId, {
          text: `📸 من فضلك ${taguser}، رد على صورة حتى أرفعها إلى كاتبوكس.`
        }, { mentions: [senderId] });
        return;
      }

      // تحميل الصورة من الرسالة
      let buffer = Buffer.from([]);
      const stream = await downloadContentFromMessage(quoted, 'image');
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

      // رفع إلى catbox
      const form = new FormData();
      form.append('reqtype', 'fileupload');
      form.append('fileToUpload', buffer, 'image.jpg');

      const res = await axios.post('https://catbox.moe/user/api.php', form, {
        headers: form.getHeaders(),
      });

      const link = res.data?.trim();

      // إرسال النتيجة برسالة احترافية
      const media = await prepareWAMessageMedia({ image: buffer }, { upload: gintoki.waUploadToServer });
      const textBody = `🎨 تم رفع الصورة بنجاح يا ${taguser}\n📎 الرابط:\n${link}`;

      const interactiveObj = {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
              body: { text: textBody },
              contextInfo: { mentionedJid: [senderId], isForwarded: false },
              nativeFlowMessage: {
                buttons: [
                  {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                      display_text: '🌐 فتح الرابط',
                      url: link
                    })
                  },
                  {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                      display_text: '🔁 رفع آخر',
                      id: '.كاتبوكس'
                    })
                  }
                ]
              }
            }
          }
        }
      };

      try {
        await gintoki.relayMessage(chatId, interactiveObj, {});
      } catch {
        // لو فشل النظام التفاعلي، نرسل نص فقط
        await gintoki.sendMessage(chatId, { text: textBody });
      }

    } catch (err) {
      console.warn('⚠️ تم تخطي خطأ أثناء تنفيذ كاتبوكس:', err.message);
      // لا نرسل أي رسالة "راجع المسؤول" أو خطأ للمستخدم
    }
  }
};