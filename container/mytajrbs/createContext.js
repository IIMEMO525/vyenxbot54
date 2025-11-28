const settings = require('../settings');
const { isBanned } = require('../lib/isBanned');
const isAdmin = require('../lib/isAdmin');
const { isMainOwner, isOwner, isPremium } = require('../lib/isOwner');

const { fileCache, getProfilePicture } = require('./cache');
const media = require('../helpers/media');
const textUtils = require('../helpers/text');
const groupUtils = require('../helpers/group');
const userUtils = require('../helpers/user');
const timeUtils = require('../helpers/time');
const utils = require('../helpers/utils');
const { getUser, updateUser } = require('../helpers/users');
const encomy = require('./encomy');
const {
    addMoney,
    transferMoney,
    sendMoney,
    addExp,
    modifyHealth
} = require('./encomy');
const makeReact = require('./ctx/react');
 /**
 * إنشاء context لكل رسالة
 */
module.exports = async function createContext(gintoki, m) {
    const chatId = m.key.remoteJid;
    const senderId = m.key.fromMe
        ? (gintoki.user.id.split(':')[0] + '@s.whatsapp.net')
        : (m.sender || m.key.participant || m.key.remoteJid);
    const isGroup = chatId.endsWith('@g.us');
    const pushname = m.pushName || 'مستخدم';
    const user = getUser(senderId, pushname);

    // النص الخام
    const rawText = (
        (m.message?.conversation || '').trim() ||
        (m.message?.extendedTextMessage?.text || '').trim() ||
        (m.message?.imageMessage?.caption || '').trim() ||
        (m.message?.videoMessage?.caption || '').trim() ||
        (m.message?.buttonsResponseMessage?.selectedButtonId || '').trim() ||
        (m.message?.listResponseMessage?.singleSelectReply?.selectedRowId || '').trim() ||
        (m.message?.templateButtonReplyMessage?.selectedId || '').trim() ||
        (() => {
            try {
                const paramsJson = m.message?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
                if (paramsJson) {
                    const params = JSON.parse(paramsJson);
                    return (params.id || '').trim();
                }
            } catch { }
            return '';
        })() ||
        ''
    );

    // استخراج البادئة
    const usedPrefix = Array.isArray(settings.prefix)
        ? settings.prefix.find(p => rawText.startsWith(p))
        : (rawText.startsWith(settings.prefix) ? settings.prefix : undefined);

    const args = usedPrefix
        ? rawText.slice(usedPrefix.length).trim().split(/ +/).slice(1)
        : [];
    const commandName = usedPrefix
        ? rawText.slice(usedPrefix.length).trim().split(/ +/)[0]
        : '';
    const text = args.join(" ");

    // تحقق من صلاحيات الأدمن
    let adminStatus = { isSenderAdmin: false, isBotAdmin: false };
    if (isGroup) {
        try {
            adminStatus = await isAdmin(gintoki, chatId, senderId, m);
        } catch (err) {
            console.error('Failed to get admin status:', err);
        }
    }

    // صورة البروفايل المصغرة
    const ppthmp = await getProfilePicture(gintoki, senderId);

    // بيانات القناة
    const channelName = settings.developerChannel.name;
    const ownerName = settings.ownerName || 'GINTOKI';
    const channelId = settings.developerChannel.id;
    const theText = settings.zText;

    // رسالة اقتباس جاهزة
    const qchanel = {
        key: {
            participants: "0@s.whatsapp.net",
            remoteJid: "status@broadcast",
            fromMe: false,
            id: "هلا"
        },
        message: {
            contactMessage: {
                vcard: `BEGIN:VCARD\nVERSION:3.0\nN:Sy;Bot;;;\nFN:${ownerName}\nitem1.TEL;waid=${senderId.split('@')[0]}:${senderId.split('@')[0]}\nitem1.X-ABLabel:Mobile\nEND:VCARD`
            }
        },
        participant: "0@s.whatsapp.net"
    };

    // دالة رد خاصة
    const gintokireply = async (wasf, mentions = [senderId]) => {
        try {
            const pJsonDocument = fileCache.get('p.json');
            if (!pJsonDocument) {
                console.error("p.json not found in cache.");
                return;
            }

            await gintoki.sendMessage(
                chatId,
                {
                    document: pJsonDocument,
                    fileName: `منور ${pushname}`,
                    fileLength: "99999999999999",
                    caption: theText || `‎╭────▣༺❖༻▣────╮\n${wasf}\n‎╰────▣༺❖༻▣────╯`,
                    mimetype: "image/png",
                    headerType: 9,
                    jpegThumbnail: ppthmp,
                    contextInfo: {
                        mentionedJid: mentions,
                        isForwarded: true,
                        forwardedNewsletterMessageInfo: {
                            newsletterName: channelName,
                            newsletterJid: channelId,
                            serverMessageId: -1
                        }
                    }
                },
                { quoted: qchanel }
            );
        } catch (error) {
            console.error('Failed to send gintokireply:', error);
        }
    };
    const react = makeReact(gintoki, m, chatId);

    // === ✨ إضافات جديدة للـ context ===

    // نوع الرسالة
    const messageType = Object.keys(m.message || {})[0] || 'unknown';

    // هل تحتوي على وسائط؟
    const hasMedia = !!(m.message?.imageMessage ||
                        m.message?.videoMessage ||
                        m.message?.audioMessage ||
                        m.message?.stickerMessage ||
                        m.message?.documentMessage);

    // بيانات المجموعة (إذا جروب)
    let groupMetadata = null;
    if (isGroup) {
        try {
            groupMetadata = await gintoki.groupMetadata(chatId);
        } catch (err) {
            console.error('Failed to fetch group metadata:', err);
        }
    }

    // الردود (quoted)
    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
    const quotedSender = m.message?.extendedTextMessage?.contextInfo?.participant || null;

    // التوقيت
    const messageTimestamp = m.messageTimestamp ? new Date(m.messageTimestamp * 1000) : new Date();

    // اختصارات إرسال
    const sendImage = async (buffer, caption = '') => {
        return await gintoki.sendMessage(chatId, { image: buffer, caption }, { quoted: m });
    };
    const sendAudio = async (buffer, ptt = false) => {
        return await gintoki.sendMessage(chatId, { audio: buffer, mimetype: 'audio/mpeg', ptt }, { quoted: m });
    };

    return {
        gintoki,
        m,
        chatId,
        senderId,
        pushname,
        isGroup,
        rawText,
        args,
        commandName,
        text,
        prefix: settings.prefix,
        config: settings,
        isBanned: isBanned(senderId),
        ...adminStatus,

        // helpers
        messageType,
        hasMedia,
        groupMetadata,
        quoted,
        quotedSender,
        messageTimestamp,
        sendImage,
        sendAudio,

        // existing
        ppthmp,
        qchanel,
        gintokireply,
        react,
        isMainOwner,
        isOwner,
        isPremium,
        settings,
        isAdmin,
        media,
        textUtils,
        groupUtils,
        userUtils,
        timeUtils,
        utils,
        user,
        updateUser,
        addMoney,
        transferMoney,
        sendMoney,
        addExp,
        modifyHealth,
        encomy
    };
};