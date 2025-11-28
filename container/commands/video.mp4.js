const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const tempDir = path.join(__dirname, 'temp');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

// 🧹 تنظيف كل ساعة
setInterval(() => {
    try {
        const files = fs.readdirSync(tempDir);
        const oneHour = 60 * 60 * 1000;
        const now = Date.now();

        for (const file of files) {
            const filePath = path.join(tempDir, file);
            const stats = fs.statSync(filePath);
            if (now - stats.mtimeMs > oneHour) {
                fs.unlinkSync(filePath);
                console.log(`[CLEANER] تم حذف: ${file}`);
            }
        }
    } catch (e) {
        console.error("❌ خطأ أثناء التنظيف:", e);
    }
}, 60 * 60 * 1000);

module.exports = {
    command: ['تحميل'],
    category: '𝐌𝐄𝐃𝐈𝐀',
    description: 'تحميل فيديو من جميع المنصات عبر الرد على الرابط.',
    usage: '.تحميل (بالرد على رابط)',

    async execute(sock, msg, args) {
        try {
            const chatId = msg.key.remoteJid;
            let url = null;

            if (args.length) {
                url = args.join(" ").trim();
            } else if (msg.message?.extendedTextMessage?.contextInfo?.quotedMessage) {
                const q = msg.message.extendedTextMessage.contextInfo.quotedMessage;
                if (q.conversation) url = q.conversation.trim();
                else if (q.extendedTextMessage?.text) url = q.extendedTextMessage.text.trim();
            }

            const validPattern = /(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be|vm\.tiktok\.com|vt\.tiktok\.com|tiktok\.com|instagram\.com|facebook\.com|fb\.watch|twitter\.com|x\.com)/i;

            if (!url || !validPattern.test(url)) {
                return sock.sendMessage(chatId, { 
                    text: '❌ لازم ترد على رسالة فيها رابط فيديو أو تكتب الرابط مع الأمر.' 
                }, { quoted: msg });
            }

            await sock.sendMessage(chatId, { react: { text: "⬇️", key: msg.key } });

            const timestamp = Date.now();
            const fileTag = `${timestamp}_video`;

            exec(`yt-dlp -o "${tempDir}/${fileTag}.%(ext)s" "${url}" --no-playlist --print-json`,
                async (err, stdout) => {
                if (err) {
                    console.error('[ERROR] تحميل الفيديو:', err.message);
                    await sock.sendMessage(chatId, { react: { text: "❌", key: msg.key } });
                    return;
                }

                try {
                    const data = JSON.parse(stdout.split('\n').filter(x => x.trim())[0]);
                    const files = fs.readdirSync(tempDir).filter(f => f.startsWith(fileTag));

                    if (files.length === 0) {
                        await sock.sendMessage(chatId, { react: { text: "❌", key: msg.key } });
                        return;
                    }

                    const downloadedFile = path.join(tempDir, files[0]);
                    const stats = fs.statSync(downloadedFile);
                    const sizeMB = stats.size / (1024 * 1024);

                    if (sizeMB <= 10) {
                        await sock.sendMessage(chatId, {
                            video: { url: downloadedFile },
                            mimetype: 'video/mp4',
                            fileName: `video.mp4`,
                            caption: "✅ تم التحميل بنجاح"
                        }, { quoted: msg });
                    } else {
                        await sock.sendMessage(chatId, {
                            text:
                                `⚠️ حجم الفيديو ${sizeMB.toFixed(2)}MB أكبر من 10MB.\n` +
                                `🎥 رابط التحميل المباشر:\n${data.url}`
                        }, { quoted: msg });
                    }

                    await sock.sendMessage(chatId, { react: { text: "✅", key: msg.key } });

                } catch (e) {
                    console.error('❌ خطأ أثناء الإرسال:', e);
                    await sock.sendMessage(chatId, { react: { text: "⚠️", key: msg.key } });
                }
            });

        } catch (e) {
            console.error('❌ خطأ أثناء التنفيذ:', e);
            await sock.sendMessage(msg.key.remoteJid, {
                text: `❌ خطأ:\n${e.message || e}`
            }, { quoted: msg });
        }
    }
};