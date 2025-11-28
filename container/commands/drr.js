const { downloadContentFromMessage } = require("baileys-pro");
const axios = require("axios");

// تخزين الوسائط في الذاكرة
let savedMedia = {
    lastVideo: null,
    lastImage: null, 
    lastAudio: null,
    lastSticker: null,
    lastDocument: null,
    lastGif: null
};

module.exports = {
    name: "drr",
    aliases: ["تحميل", "download", "نزل"],
    category: "أدوات",
    desc: "📥 حفظ وإرسال الوسائط مثل ptt",

    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;

            // 📌 إذا لم يكن هناك رد - نرسل آخر وسائط محفوظة
            if (!quoted && !text) {
                return await sendLastMedia(gintoki, chatId, m, gintokireply);
            }

            // 🌐 إذا كان رابط
            if (text && (text.startsWith('http') || text.includes('.'))) {
                return await downloadFromUrl(gintoki, chatId, m, text, gintokireply);
            }

            // 📎 إذا كان رد على وسائط - نحفظها
            if (quoted) {
                return await saveQuotedMedia(gintoki, chatId, m, quoted, gintokireply);
            }

        } catch (err) {
            console.error("❌ خطأ في أمر drr:", err);
            await gintokireply(`❌ حدث خطأ: ${err.message}`);
        }
    },
};

// 📥 حفظ الوسائط المقتبسة
async function saveQuotedMedia(gintoki, chatId, m, quoted, gintokireply) {
    try {
        let mediaType, stream, mimeType, fileBuffer;

        if (quoted.imageMessage) {
            mediaType = 'image';
            stream = await downloadContentFromMessage(quoted.imageMessage, "image");
            mimeType = 'image/jpeg';
        }
        else if (quoted.videoMessage) {
            mediaType = 'video';
            stream = await downloadContentFromMessage(quoted.videoMessage, "video");
            mimeType = 'video/mp4';
        }
        else if (quoted.audioMessage) {
            mediaType = 'audio';
            stream = await downloadContentFromMessage(quoted.audioMessage, "audio");
            mimeType = 'audio/mpeg';
        }
        else if (quoted.stickerMessage) {
            mediaType = 'sticker';
            stream = await downloadContentFromMessage(quoted.stickerMessage, "sticker");
            mimeType = 'image/webp';
        }
        else if (quoted.gifMessage) {
            mediaType = 'gif';
            stream = await downloadContentFromMessage(quoted.gifMessage, "video");
            mimeType = 'video/mp4';
        }
        else if (quoted.documentMessage) {
            mediaType = 'document';
            stream = await downloadContentFromMessage(quoted.documentMessage, "document");
            mimeType = quoted.documentMessage.mimetype || 'application/octet-stream';
        }
        else {
            return await gintokireply("❌ نوع الوسائط غير مدعوم");
        }

        // تحميل البيانات
        fileBuffer = Buffer.from([]);
        for await (const chunk of stream) {
            fileBuffer = Buffer.concat([fileBuffer, chunk]);
        }

        // حفظ في الذاكرة
        savedMedia[`last${mediaType.charAt(0).toUpperCase() + mediaType.slice(1)}`] = {
            buffer: fileBuffer,
            mimeType: mimeType,
            timestamp: Date.now()
        };

        await gintokireply(`✅ تم حفظ ${getMediaTypeName(mediaType)} بنجاح!\n\n📌 الآن استخدم .drr بدون رد لإرسالها`);

    } catch (error) {
        console.error('خطأ في حفظ الوسائط:', error);
        await gintokireply('❌ فشل حفظ الوسائط');
    }
}

// 📤 إرسال آخر وسائط محفوظة
async function sendLastMedia(gintoki, chatId, m, gintokireply) {
    try {
        // البحث عن آخر وسائط محفوظة
        let lastMedia = null;
        let mediaType = '';

        // نبحث عن أحدث وسائط محفوظة
        const mediaTypes = ['video', 'image', 'audio', 'sticker', 'gif', 'document'];
        let latestTime = 0;

        for (const type of mediaTypes) {
            const key = `last${type.charAt(0).toUpperCase() + type.slice(1)}`;
            if (savedMedia[key] && savedMedia[key].timestamp > latestTime) {
                latestTime = savedMedia[key].timestamp;
                lastMedia = savedMedia[key];
                mediaType = type;
            }
        }

        if (!lastMedia) {
            return await gintokireply(
                "⚠️ لا توجد وسائط محفوظة.\n\n" +
                "📌 قم بالرد على أي وسائط بالأمر .drr لحفظها أولاً"
            );
        }

        // إرسال الوسائط المحفوظة
        const caption = `🎯 ${getMediaTypeName(mediaType)} المحفوظة\n⏰ ${new Date(lastMedia.timestamp).toLocaleTimeString()}`;

        if (mediaType === 'image') {
            await gintoki.sendMessage(chatId, {
                image: lastMedia.buffer,
                caption: caption
            }, { quoted: m });
        }
        else if (mediaType === 'video') {
            await gintoki.sendMessage(chatId, {
                video: lastMedia.buffer,
                caption: caption
            }, { quoted: m });
        }
        else if (mediaType === 'audio') {
            await gintoki.sendMessage(chatId, {
                audio: lastMedia.buffer,
                caption: caption
            }, { quoted: m });
        }
        else if (mediaType === 'sticker') {
            await gintoki.sendMessage(chatId, {
                sticker: lastMedia.buffer
            }, { quoted: m });
        }
        else {
            await gintoki.sendMessage(chatId, {
                document: lastMedia.buffer,
                fileName: `${mediaType}_${lastMedia.timestamp}`,
                mimetype: lastMedia.mimeType,
                caption: caption
            }, { quoted: m });
        }

    } catch (error) {
        console.error('خطأ في إرسال الوسائط:', error);
        await gintokireply('❌ فشل إرسال الوسائط المحفوظة');
    }
}

// 🌐 تحميل من الرابط وحفظه
async function downloadFromUrl(gintoki, chatId, m, url, gintokireply) {
    try {
        const response = await axios({
            method: 'GET',
            url: url,
            responseType: 'arraybuffer',
            timeout: 30000
        });

        const contentType = response.headers['content-type'];
        const fileBuffer = Buffer.from(response.data);

        // تحديد نوع الوسائط وحفظها
        if (contentType.startsWith('video/')) {
            savedMedia.lastVideo = {
                buffer: fileBuffer,
                mimeType: contentType,
                timestamp: Date.now()
            };
            await gintokireply("✅ تم حفظ الفيديو من الرابط!\nاستخدم .drr لإرساله");
        }
        else if (contentType.startsWith('image/')) {
            savedMedia.lastImage = {
                buffer: fileBuffer,
                mimeType: contentType,
                timestamp: Date.now()
            };
            await gintokireply("✅ تم حفظ الصورة من الرابط!\nاستخدم .drr لإرساله");
        }
        else if (contentType.startsWith('audio/')) {
            savedMedia.lastAudio = {
                buffer: fileBuffer,
                mimeType: contentType,
                timestamp: Date.now()
            };
            await gintokireply("✅ تم حفظ الصوت من الرابط!\nاستخدم .drr لإرساله");
        }
        else {
            savedMedia.lastDocument = {
                buffer: fileBuffer,
                mimeType: contentType,
                timestamp: Date.now()
            };
            await gintokireply("✅ تم حفظ الملف من الرابط!\nاستخدم .drr لإرساله");
        }

    } catch (error) {
        console.error('خطأ في تحميل الرابط:', error);
        await gintokireply('❌ فشل تحميل الرابط');
    }
}

// 🛠️ دوال مساعدة
function getMediaTypeName(mediaType) {
    const types = {
        'image': '🖼️ الصورة',
        'video': '🎥 الفيديو', 
        'audio': '🎵 الصوت',
        'sticker': '✨ الملصق',
        'gif': '🔄 GIF',
        'document': '📄 الملف'
    };
    return types[mediaType] || 'الملف';
}