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
    name: 'فلتر',
    aliases: ['filter', 'anime'],
    adminOnly: false,
    category: 'ai',

    execute: async function({ gintoki, chatId, m, text, gintokireply }) {
        try {
            const filterType = text.trim();

            if (!filterType)
                return await gintokireply(
                    `📝 *طريقة الاستخدام:*\n` +
                    `• رد على صورة واكتب:\n` +
                    `فلتر زنجي\n` +
                    `فلتر حليبي\n\n` +
                    `🎨 *الخيارات المتاحة:* زنجي | حليبي`
                );

            if (!["زنجي", "حليبي"].includes(filterType))
                return await gintokireply("❌ الخيارات: زنجي | حليبي فقط!");

            // جلب الصورة من الرسالة المردود عليها
            const quoted =
                m.message?.extendedTextMessage?.contextInfo?.quotedMessage ||
                m.quoted?.message ||
                null;

            const imageMessage =
                quoted?.imageMessage ||
                m.message?.imageMessage ||
                (m.quoted && m.quoted.message?.imageMessage);

            if (!imageMessage)
                return await gintokireply("❌ رد على صورة!");

            await gintokireply("⏳ جاري رفع الصورة...");
            const imageUrl = await uploadToCatbox(imageMessage);

            // إنشاء البرومبت حسب الفلتر
            let stylePrompt = "";

            if (filterType === "زنجي") {
                stylePrompt =
                    "high-contrast dark anime style, deep shadows, dark brown tones, dramatic lighting, detailed anime shading";
            } else if (filterType === "حليبي") {
                stylePrompt =
                    "soft bright anime style, pale light tone, smooth highlights, glowing clean aesthetic, bright anime lighting";
            }

            await gintokireply("🎨 جاري معالجة صورة الأنمي...");

            // Pollinations API
            const apiUrl =
                `https://pollinations.ai/prompt/` +
                encodeURIComponent(`${stylePrompt} | enhance face | high detail`) +
                `?image=${encodeURIComponent(imageUrl)}`;

            const response = await fetch(apiUrl, {
                headers: { "User-Agent": "Mozilla/5.0" }
            });

            if (!response.ok) throw new Error(`فشل الاتصال بـ API: ${response.status}`);

            const arrayBuffer = await response.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);

            await gintoki.sendMessage(chatId, {
                image: buffer,
                caption: `✅ *تم تطبيق فلتر ${filterType} (أنمي)*\n🔗 الصورة الأصلية: ${imageUrl}`
            });

        } catch (e) {
            console.error("❌ خطأ في فلتر الأنمي:", e);
            let msg = "⚠️ حدث خطأ أثناء تنفيذ الفلتر.\n\n";
            msg += `• ${e.message}`;
            await gintokireply(msg);
        }
    }
};