const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { downloadContentFromMessage } = require('baileys-pro');

// ✅ إصلاح fetch في Node.js
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

// 🖼️ رفع الصورة إلى catbox.moe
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
    name: 'تصميم',
    aliases: ['design', 'edit'],
    category: 'ai',
    desc: '🎨 تعديل الصور باستخدام الذكاء الاصطناعي',

    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage || m.quoted?.message || null;

            if (!text)
                return await gintokireply(
                    `🖌️ *طريقة الاستخدام:*\n\n` +
                    `1️⃣ رد على صورة واكتب:\n` +
                    `تصميم يركب حصان 🐎\n\n` +
                    `2️⃣ أو استخدم رابط صورة:\n` +
                    `تصميم https://example.com/image.jpg | اجعلها كرتونية\n\n` +
                    `🎨 *أمثلة:* \n` +
                    `• تصميم في خلفية خيالية\n` +
                    `• تصميم يمسك سيف\n` +
                    `• تصميم كرتوني واقعي\n` +
                    `• تصميم يركب حصان\n`
                );

            let imageUrl = '';
            let prompt = '';

            // الحالة: إذا كان المستخدم أرسل رابط
            if (text.includes('http')) {
                const parts = text.split('|');
                if (parts.length < 2)
                    return await gintokireply("❌ استخدم الصيغة الصحيحة: الرابط | وصف التصميم\nمثال:\nhttps://example.com/image.jpg | تصميم أنمي");

                imageUrl = parts[0].trim();
                prompt = parts.slice(1).join('|').trim();
            } else {
                // الرد على صورة
                const imageMessage =
                    quoted?.imageMessage ||
                    m.message?.imageMessage ||
                    (m.quoted && m.quoted.message?.imageMessage);

                if (!imageMessage)
                    return await gintokireply("❌ يجب أن ترد على صورة مع وصف التصميم!");

                await gintokireply("⏳ جاري رفع الصورة...");
                imageUrl = await uploadToCatbox(imageMessage);
                prompt = text;
            }

            if (!prompt) return await gintokireply("⚠️ يجب كتابة وصف التصميم المطلوب!");

            await gintokireply("🎨 جاري معالجة الصورة بالذكاء الاصطناعي...\n⏱️ انتظر قليلاً...");

            // 🔗 استدعاء API للتصميم
            const apiUrl = `https://dark-api-x.vercel.app/api/v1/ai/edit-img?imageUrl=${encodeURIComponent(imageUrl)}&prompt=${encodeURIComponent(prompt)}`;
            const response = await fetch(apiUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });

            if (!response.ok) throw new Error(`فشل الاتصال بالخادم: ${response.status}`);
            const data = await response.json();

            if (!data.status || !data.result) throw new Error(data.message || "فشل إنشاء التصميم");

            // تحميل الصورة الناتجة
            const imageRes = await fetch(data.result);
            if (!imageRes.ok) throw new Error("فشل تحميل التصميم الناتج");

            const buffer = Buffer.from(await imageRes.arrayBuffer());

            await gintoki.sendMessage(chatId, {
                image: buffer,
                caption: `✅ *تم إنشاء التصميم بنجاح!*\n\n🎨 *الوصف:* ${prompt}\n🖼️ *الصورة الأصلية:* ${imageUrl}\n✨ *التصميم النهائي:* ${data.result}\n\n_تم الإنشاء بواسطة الذكاء الاصطناعي_`
            });

        } catch (e) {
            console.error("❌ خطأ أثناء التصميم:", e);
            let msg = "⚠️ حدث خطأ أثناء معالجة التصميم.\n\n";
            if (e.message.includes("fetch failed")) msg += "• تحقق من الاتصال بالإنترنت أو جرب لاحقاً.";
            else if (e.message.includes("403")) msg += "• تم رفض الوصول من الخادم.";
            else if (e.message.includes("404")) msg += "• السيرفر غير متاح حالياً.";
            else msg += `• ${e.message}`;
            await gintokireply(msg);
        }
    }
};