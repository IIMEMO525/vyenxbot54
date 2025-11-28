const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const { downloadContentFromMessage, prepareWAMessageMedia } = require('baileys-pro');

module.exports = {
  name: 'كات',
  aliases: ['cat', 'catbox'],
  description: 'يرفع أي ملف (صورة، GIF، فيديو) إلى موقع catbox.moe ويعطيك رابط مباشر',
  category: 'الرفع',

  execute: async function ({ gintoki, chatId, m, senderId }) {
    try {
      const taguser = '@' + (senderId || '').split('@')[0] || '@user';

      // التحقق من وجود ملف
      const quoted = m.quoted ? m.quoted : m;
      const mime = (quoted.msg || quoted).mimetype || '';
      
      if (!mime) {
        await gintoki.sendMessage(chatId, {
          text: `📁 من فضلك ${taguser}، رد على صورة أو GIF أو فيديو حتى أرفعها إلى كاتبوكس.`
        }, { mentions: [senderId] });
        return;
      }

      // تحديد نوع الملف
      let fileType = '';
      let mediaType = '';
      
      if (mime.startsWith('image/')) {
        if (mime.includes('gif')) {
          fileType = 'GIF';
          mediaType = 'gif';
        } else {
          fileType = 'صورة';
          mediaType = 'image';
        }
      } else if (mime.startsWith('video/')) {
        fileType = 'فيديو';
        mediaType = 'video';
      } else {
        await gintoki.sendMessage(chatId, {
          text: `❌ ${taguser}، هذا النوع من الملفات غير مدعوم. يرجى الرد على صورة أو GIF أو فيديو فقط.`
        }, { mentions: [senderId] });
        return;
      }

      // تحميل الملف من الرسالة
      let buffer = Buffer.from([]);
      const stream = await downloadContentFromMessage(quoted, mediaType);
      for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

      // تحديد امتداد الملف
      let extension = 'jpg';
      if (mime.includes('gif')) extension = 'gif';
      else if (mime.includes('png')) extension = 'png';
      else if (mime.includes('webp')) extension = 'webp';
      else if (mime.includes('mp4')) extension = 'mp4';
      else if (mime.includes('mov')) extension = 'mov';
      else if (mime.includes('avi')) extension = 'avi';

      const filename = `file.${extension}`;

      // رفع إلى catbox
      const form = new FormData();
      form.append('reqtype', 'fileupload');
      form.append('fileToUpload', buffer, filename);

      const res = await axios.post('https://catbox.moe/user/api.php', form, {
        headers: form.getHeaders(),
      });

      const link = res.data?.trim();

      if (!link || link.includes('error')) {
        throw new Error('فشل الرفع إلى كاتبوكس');
      }

      // إعداد الوسائط للعرض
      let mediaMessage = {};
      if (mediaType === 'image' || mediaType === 'gif') {
        const media = await prepareWAMessageMedia({ image: buffer }, { upload: gintoki.waUploadToServer });
        mediaMessage = { imageMessage: media.imageMessage };
      } else if (mediaType === 'video') {
        const media = await prepareWAMessageMedia({ video: buffer }, { upload: gintoki.waUploadToServer });
        mediaMessage = { videoMessage: media.videoMessage };
      }

      // إرسال النتيجة برسالة تفاعلية
      const textBody = `✅ تم رفع ${fileType} بنجاح يا ${taguser}\n📎 الرابط:\n${link}`;

      const interactiveObj = {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header: { 
                hasMediaAttachment: true, 
                ...(mediaType === 'video' ? { videoMessage: mediaMessage.videoMessage } : { imageMessage: mediaMessage.imageMessage })
              },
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
                      display_text: '🔄 رفع آخر',
                      id: '.كات'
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
        // لو فشل النظام التفاعلي، نرسل نص فقط مع معاينة
        if (mediaType === 'image' || mediaType === 'gif') {
          await gintoki.sendMessage(chatId, { 
            image: buffer,
            caption: textBody
          });
        } else if (mediaType === 'video') {
          await gintoki.sendMessage(chatId, { 
            video: buffer,
            caption: textBody
          });
        }
      }

    } catch (err) {
      console.warn('⚠️ تم تخطي خطأ أثناء تنفيذ كات:', err.message);
      // لا نرسل أي رسالة خطأ للمستخدم
    }
  }
};