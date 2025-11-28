const axios = require('axios');
const { fileTypeFromBuffer } = require('file-type');
const FormData = require('form-data');
const fs = require('fs');

// رفع الصورة على Uguu
async function uploadToUguu(buffer) {
  try {
    const { ext = "jpg", mime = "image/jpeg" } =
      (await fileTypeFromBuffer(buffer)) || {};
    const form = new FormData();
    form.append("files[]", buffer, { filename: `image.${ext}`, contentType: mime });

    const res = await axios.post("https://uguu.se/upload.php", form, {
      headers: {
        ...form.getHeaders(),
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      timeout: 30000
    });
    
    if (res.status !== 200) throw new Error(`فشل رفع الصورة: ${res.status}`);
    
    return res.data.files?.[0]?.url;
  } catch (error) {
    console.error('❌ خطأ في رفع الصورة:', error);
    throw new Error('فشل في رفع الصورة إلى السيرفر');
  }
}

module.exports = {
    name: 'veo3',
    aliases: ['فيديو', 'video'],
    adminOnly: false,
    category: 'ai',
    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            const isQuotedImage = m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage;

            // تحقق من وجود وصف أو صورة
            if (!text && !isQuotedImage)
                return await gintokireply(
                    `🎬 *طريقة الاستخدام:*\n\n` +
                    `• اكتب وصف الفيديو:\n` +
                    `فيديو قطة تجري بسرعة\n\n` +
                    `📌 *أمثلة للأوصاف:*\n` +
                    `• رجل يسير في المطر\n` +
                    `• فتاة تطهو في المطبخ\n` +
                    `• نمر يركض في الغابة\n\n` +
                    `🖼️ *أو بالرد على صورة:*\n` +
                    `• أرسل صورة أولاً\n` +
                    `• ثم ارد عليها بالأمر\n` +
                    `.veo3 اجعلها تتحرك`
                );

            await gintokireply("⏳ *جاري إنشاء الفيديو باستخدام Veo3...*\nيرجى الانتظار قليلاً 🔄");

            let imageUrl = "";
            let prompt = text || "Make moving";

            // إذا كان رد على صورة
            if (isQuotedImage) {
                try {
                    const mediaBuffer = await gintoki.downloadAndSaveMediaMessage(
                        m.message.extendedTextMessage.contextInfo.quotedMessage.imageMessage
                    );
                    
                    const buffer = fs.readFileSync(mediaBuffer);
                    imageUrl = await uploadToUguu(buffer);
                    
                    // تنظيف الملف المؤقت
                    fs.unlinkSync(mediaBuffer);
                    
                    if (!imageUrl) {
                        throw new Error('فشل رفع الصورة');
                    }
                } catch (uploadError) {
                    console.error('خطأ في رفع الصورة:', uploadError);
                    throw new Error('فشل في معالجة الصورة');
                }
            }

            // استدعاء API باستخدام axios
            let apiUrl = `https://dark-api-x.vercel.app/api/v1/ai/veo3pro?prompt=${encodeURIComponent(prompt)}`;
            if (imageUrl) {
                apiUrl += `&imageUrl=${encodeURIComponent(imageUrl)}`;
            }

            const response = await axios.get(apiUrl, {
                headers: { 
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' 
                },
                timeout: 60000 // 60 ثانية
            });

            if (response.status !== 200) throw new Error(`فشل الاتصال بالخادم: ${response.status}`);
            const data = response.data;

            // تحقق من النتيجة
            if (!data.status || !data.videoUrl)
                throw new Error(data.message || "فشل إنشاء الفيديو");

            // إرسال الفيديو الناتج
            await gintoki.sendMessage(chatId, {
                video: { url: data.videoUrl },
                caption: `✅ *تم إنشاء الفيديو بنجاح!*\n\n🎞️ *الوصف:* ${data.prompt || prompt}\n⚙️ *المصدر:* ${data.source || "Veo3 AI"}\n🎬 *النوع:* ${imageUrl ? 'صورة إلى فيديو' : 'نص إلى فيديو'}\n\n_تم الإنشاء بواسطة الذكاء الاصطناعي_`
            }, { quoted: m });

        } catch (e) {
            console.error("❌ خطأ في إنشاء الفيديو:", e);
            let msg = "⚠️ حدث خطأ أثناء إنشاء الفيديو.\n\n";
            
            if (e.message.includes("fetch failed") || e.message.includes("fetch is not a function") || e.message.includes("Cannot find package")) 
                msg += "• مشكلة في الاتصال بالخادم\n• جاري إصلاح النظام";
            else if (e.message.includes("403")) 
                msg += "• تم رفض الوصول من الخادم";
            else if (e.message.includes("404")) 
                msg += "• الخدمة غير متوفرة حالياً";
            else if (e.message.includes("صورة")) 
                msg += "• فشل في معالجة الصورة\n• جرب صورة أخرى";
            else if (e.message.includes("timeout")) 
                msg += "• انتهت مهلة الانتظار\n• جرب مرة أخرى";
            else if (e.message.includes("ENOTFOUND")) 
                msg += "• مشكلة في الاتصال بالإنترنت";
            else 
                msg += `• ${e.message}`;
            
            await gintokireply(msg);
        }
    }
};