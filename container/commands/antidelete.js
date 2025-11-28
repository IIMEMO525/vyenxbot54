const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage } = require('baileys-pro');
const { writeFile } = require('fs/promises');

const messageStore = new Map();
const CONFIG_PATH = path.join(__dirname, '../data/antidelete.json');
const TEMP_MEDIA_DIR = path.join(__dirname, '../tmp');
const MAX_TEMP_SIZE_MB = 100;
const TEMP_CLEANUP_INTERVAL = 60 * 1000;

// إنشاء مجلد مؤقت إذا ما كان موجود
if (!fs.existsSync(TEMP_MEDIA_DIR)) {
    fs.mkdirSync(TEMP_MEDIA_DIR, { recursive: true });
}

// دالة حساب حجم المجلد
const getFolderSizeInMB = (folderPath) => {
    try {
        const files = fs.readdirSync(folderPath);
        let totalSize = 0;
        for (const file of files) {
            const filePath = path.join(folderPath, file);
            if (fs.statSync(filePath).isFile()) {
                totalSize += fs.statSync(filePath).size;
            }
        }
        return totalSize / (1024 * 1024);
    } catch {
        return 0;
    }
};

// تنظيف المجلد المؤقت
const cleanTempFolderIfLarge = () => {
    try {
        const sizeMB = getFolderSizeInMB(TEMP_MEDIA_DIR);
        if (sizeMB > MAX_TEMP_SIZE_MB) {
            const files = fs.readdirSync(TEMP_MEDIA_DIR);
            for (const file of files) {
                fs.unlinkSync(path.join(TEMP_MEDIA_DIR, file));
            }
        }
    } catch (err) {
        console.error('Temp cleanup error:', err);
    }
};

// تشغيل التنظيف كل دقيقة
setInterval(cleanTempFolderIfLarge, TEMP_CLEANUP_INTERVAL);

// تحميل/حفظ الإعدادات
function loadAntideleteConfig() {
    try {
        if (!fs.existsSync(CONFIG_PATH)) return { enabled: false };
        return JSON.parse(fs.readFileSync(CONFIG_PATH));
    } catch {
        return { enabled: false };
    }
}

function saveAntideleteConfig(config) {
    try {
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
    } catch (err) {
        console.error('Config save error:', err);
    }
}

module.exports = {
    name: 'antidelete',
    aliases: ['منع', 'antidelete'],
    category: 'الحماية',
    owner: true,

    // أمر التفعيل/الإيقاف
    execute: async function ({ gintoki, chatId, args, gintokireply, m }) {
        if (!m.key.fromMe) {
            return gintokireply('*❌ هذا الأمر مخصص فقط لصاحب البوت.*');
        }

        const config = loadAntideleteConfig();
        const action = args[0];

        if (!action) {
            return gintokireply(
                `📛 *إعدادات منع الحذف*\n\nالحالة: ${config.enabled ? '✅ مفعّل' : '❌ غير مفعّل'}\n\n*.منع تشغيل* ← للتفعيل\n*.منع إيقاف* ← للتعطيل`
            );
        }

        if (action === 'تشغيل') {
            config.enabled = true;
        } else if (action === 'إيقاف') {
            config.enabled = false;
        } else {
            return gintokireply('*❌ أمر غير صحيح، استخدم .منع لمعرفة الطريقة.*');
        }

        saveAntideleteConfig(config);
        return gintokireply(`✅ *تم ${action === 'تشغيل' ? 'تفعيل' : 'إيقاف'} ميزة منع الحذف.*`);
    },

    // تخزين الرسائل
    onMessage: async function ({ m, senderId }) {
        try {
            const config = loadAntideleteConfig();
            if (!config.enabled) return;
            if (!m.key?.id) return;

            const messageId = m.key.id;
            let content = '';
            let mediaType = '';
            let mediaPath = '';
            const sender = senderId;

            if (m.message?.conversation) {
                content = m.message.conversation;
            } else if (m.message?.extendedTextMessage?.text) {
                content = m.message.extendedTextMessage.text;
            } else if (m.message?.imageMessage) {
                mediaType = 'image';
                content = m.message.imageMessage.caption || '';
                const buffer = await downloadContentFromMessage(m.message.imageMessage, 'image');
                mediaPath = path.join(TEMP_MEDIA_DIR, `${messageId}.jpg`);
                await writeFile(mediaPath, buffer);
            } else if (m.message?.stickerMessage) {
                mediaType = 'sticker';
                const buffer = await downloadContentFromMessage(m.message.stickerMessage, 'sticker');
                mediaPath = path.join(TEMP_MEDIA_DIR, `${messageId}.webp`);
                await writeFile(mediaPath, buffer);
            } else if (m.message?.videoMessage) {
                mediaType = 'video';
                content = m.message.videoMessage.caption || '';
                const buffer = await downloadContentFromMessage(m.message.videoMessage, 'video');
                mediaPath = path.join(TEMP_MEDIA_DIR, `${messageId}.mp4`);
                await writeFile(mediaPath, buffer);
            } else if (m.message?.audioMessage) {
                mediaType = 'audio';
                const buffer = await downloadContentFromMessage(m.message.audioMessage, 'audio');
                mediaPath = path.join(TEMP_MEDIA_DIR, `${messageId}.mp3`);
                await writeFile(mediaPath, buffer);
            } else if (m.message?.documentMessage) {
                mediaType = 'document';
                const buffer = await downloadContentFromMessage(m.message.documentMessage, 'document');
                const ext = m.message.documentMessage?.fileName?.split('.').pop() || 'doc';
                mediaPath = path.join(TEMP_MEDIA_DIR, `${messageId}.${ext}`);
                await writeFile(mediaPath, buffer);
                content = m.message.documentMessage?.fileName || 'ملف بدون اسم';
            }

            messageStore.set(messageId, {
                content,
                mediaType,
                mediaPath,
                sender,
                group: m.key.remoteJid.endsWith('@g.us') ? m.key.remoteJid : null,
                timestamp: new Date().toISOString()
            });
        } catch (err) {
            console.error('storeMessage error:', err);
        }
    },

    // عند الحذف
    onMessageRevoke: async function (gintoki, m) {
        try {
            const config = loadAntideleteConfig();
            if (!config.enabled) return;

            const messageId = m.message.protocolMessage.key.id;
            const deletedBy = m.participant || m.key.participant || m.key.remoteJid || null;
            const ownerNumber = gintoki.user.id.split(':')[0] + '@s.whatsapp.net';
            const mainOwner = '966553357953@s.whatsapp.net';
            if (deletedBy.includes(gintoki.user.id) || deletedBy === ownerNumber || deletedBy === mainOwner) return;

            const original = messageStore.get(messageId);
            if (!original) return;

            const sender = original.sender;
            const senderName = sender.split('@')[0];
            const groupName = original.group ? (await gintoki.groupMetadata(original.group)).subject : '';

            const time = new Date().toLocaleString('ar-SA', {
                timeZone: 'Asia/Riyadh',
                hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit',
                day: '2-digit', month: '2-digit', year: 'numeric'
            });

            let text = `📛 *تم حذف رسالة!*\n\n` +
                `🗑️ *الحذف بواسطة:* @${deletedBy.split('@')[0]}\n` +
                `👤 *المرسل:* @${senderName}\n` +
                `📱 *الرقم:* ${sender}\n` +
                `🕒 *الوقت:* ${time}\n`;
            if (groupName) text += `👥 *القروب:* ${groupName}\n`;
            if (original.content) text += `\n📝 *المحتوى:*\n${original.content}`;

            await gintoki.sendMessage(ownerNumber, {
                text,
                mentions: [deletedBy, sender]
            });

            if (original.mediaType && fs.existsSync(original.mediaPath)) {
                try {
                    switch (original.mediaType) {
                        case 'image':
                            await gintoki.sendMessage(ownerNumber, { image: { url: original.mediaPath }, caption: `📎 *صورة محذوفة*\nمن: @${senderName}`, mentions: [sender] });
                            break;
                        case 'sticker':
                            await gintoki.sendMessage(ownerNumber, { sticker: { url: original.mediaPath }, mentions: [sender] });
                            break;
                        case 'video':
                            await gintoki.sendMessage(ownerNumber, { video: { url: original.mediaPath }, caption: `📎 *فيديو محذوف*\nمن: @${senderName}`, mentions: [sender] });
                            break;
                        case 'audio':
                            await gintoki.sendMessage(ownerNumber, { audio: { url: original.mediaPath }, mimetype: 'audio/mp4', mentions: [sender] });
                            break;
                        case 'document':
                            await gintoki.sendMessage(ownerNumber, { document: { url: original.mediaPath }, fileName: path.basename(original.mediaPath), mimetype: 'application/octet-stream', mentions: [sender] });
                            break;
                    }
                } catch (err) {
                    await gintoki.sendMessage(ownerNumber, { text: `⚠️ خطأ أثناء إرسال الوسائط: ${err.message}` });
                }
                try { fs.unlinkSync(original.mediaPath); } catch {}
            }

            messageStore.delete(messageId);
        } catch (err) {
            console.error('handleMessageRevocation error:', err);
        }
    }
};