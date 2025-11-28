const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { downloadContentFromMessage } = require('baileys-pro');

// دالة رفع الصورة إلى catbox.moe
async function uploadToCatbox(imageMessage) {
    const stream = await downloadContentFromMessage(imageMessage, 'image');
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const buffer = Buffer.concat(chunks);

    const tempDir = path.join(__dirname, '../temp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

    const filePath = path.join(tempDir, `upload_${Date.now()}.jpg`);
    fs.writeFileSync(filePath, buffer);

    return new Promise((resolve, reject) => {
        exec(`curl -F "reqtype=fileupload" -F "fileToUpload=@${filePath}" https://catbox.moe/user/api.php`, (error, stdout) => {
            fs.unlinkSync(filePath);
            if (error) return reject(error);
            const url = stdout.trim();
            if (!url.startsWith('https://')) return reject(new Error('❌ فشل رفع الصورة إلى Catbox'));
            resolve(url);
        });
    });
}

module.exports = {
    name: 'تعديل',
    aliases: ['edit'],
    adminOnly: false,
    category: 'ai',
    execute: async function({ gintoki, chatId, m, text, gintokireply }) {
        try {
            // تحديد الرسالة المردود عليها
            const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage || m.quoted?.message || null;

            // التحقق من وجود وصف
            if (!text)
                return await gintokireply(
                    `📝 *طريقة الاستخدام:*\n\n` +
                    `• رد على صورة مع وصف التعديل:\n` +
                    `تعديل اجعلها كرتونية\n\n` +
                    `• أو أرسل رابط صورة مع الوصف:\n` +
                    `تعديل https://example.com/image.jpg | اجعلها ملونة\n\n` +
                    `🎨 *أمثلة التعديلات:*\n` +
                    `• اجعلها كرتونية\n` +
                    `• أضف خلفية زرقاء\n` +
                    `• اجعلها أبيض وأسود\n` +
                    `• أضف تأثير قديم`
                );

            let imageUrl = '';
            let prompt = '';

            // حالة وجود رابط في النص
            if (text.includes('http')) {
                const parts = text.split('|');
                if (parts.length < 2)
                    return await gintokireply("❌ استخدم الصيغة: الرابط | الوصف\nمثال:\nhttps://example.com/image.jpg | اجعلها ملونة");

                imageUrl = parts[0].trim();
                prompt = parts.slice(1).join('|').trim();
            } else {
                // التحقق من أن هناك صورة سواء في الرد أو الرسالة نفسها
                const imageMessage =
                    quoted?.imageMessage ||
                    m.message?.imageMessage ||
                    (m.quoted && m.quoted.message?.imageMessage);

                if (!imageMessage)
                    return await gintokireply("❌ قم بالرد على صورة مع وصف التعديل!");

                await gintokireply("⏳ جاري رفع الصورة...");
                imageUrl = await uploadToCatbox(imageMessage);
                prompt = text;
            }

            if (!prompt) return await gintokireply("❌ يجب كتابة وصف التعديل المطلوب!");

            await gintokireply("🎨 جاري تعديل الصورة بالذكاء الاصطناعي...\n⏱️ انتظر قليلاً...");

            // استدعاء API
            const apiUrl = `https://dark-api-x.vercel.app/api/v1/ai/edit-img?imageUrl=${encodeURIComponent(imageUrl)}&prompt=${encodeURIComponent(prompt)}`;
            const response = await fetch(apiUrl, {
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });

            if (!response.ok) throw new Error(`فشل الاتصال بالخادم: ${response.status}`);
            const data = await response.json();

            if (!data.status || !data.result) throw new Error(data.message || "فشل تعديل الصورة");

            const imageRes = await fetch(data.result);
            if (!imageRes.ok) throw new Error("فشل تحميل الصورة المعدلة");

            const buffer = Buffer.from(await imageRes.arrayBuffer());

            await gintoki.sendMessage(chatId, {
                image: buffer,
                caption: `✅ *تم تعديل الصورة بنجاح!*\n\n📝 *الوصف:* ${prompt}\n🔗 *الرابط الأصلي:* ${imageUrl}\n🎨 *الرابط المعدل:* ${data.result}\n\n_تم التعديل بواسطة الذكاء الاصطناعي_`
            });

        } catch (e) {
            console.error("❌ خطأ في تعديل الصورة:", e);
            let msg = "⚠️ حدث خطأ أثناء تعديل الصورة.\n\n";
            if (e.message.includes("fetch failed")) msg += "• تحقق من اتصال الإنترنت.\n• السيرفر غير متاح.";
            else if (e.message.includes("403")) msg += "• تم رفض الوصول من الخادم.";
            else if (e.message.includes("404")) msg += "• الخدمة غير متوفرة حالياً.";
            else msg += `• ${e.message}`;
            await gintokireply(msg);
        }
    }
};