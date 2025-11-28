// name: '../helpers/createContext',
const fs = require('fs');
const jimp = require('jimp');
const settings = require('../settings');
const { isBanned } = require('../lib/isBanned');
const isAdmin = require('../lib/isAdmin');
const { isMainOwner, isOwner, isPremium } = require('../lib/isOwner');

const imageCache = new Map();

module.exports = async function createContext(gintoki, m) {
    const chatId = m.key.remoteJid;
    const senderId =
  m.key.fromMe
  ? (gintoki.user.id.split(':')[0] + '@s.whatsapp.net')
  : (m.sender || m.key.participant || m.key.remoteJid);
    const isGroup = chatId.endsWith('@g.us');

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
        } catch {}
        return '';
    })() ||
    ''
);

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

    let adminStatus = { isSenderAdmin: false, isBotAdmin: false };
    if (isGroup) {
        try {
            adminStatus = await isAdmin(gintoki, chatId, senderId, m);
        } catch (err) {
            console.error('Failed to get admin status:', err);
        }
    }

    let image;
    try {
        image = fs.readFileSync('./assets/menu.jpg');
    } catch (err) {
        console.error('Failed to load menu.jpg:', err);
        image = null;
    }

    let ppuser;
    try {
        if (imageCache.has(senderId)) {
            ppuser = imageCache.get(senderId);
        } else {
            ppuser = await gintoki.profilePictureUrl(senderId, 'image');
            imageCache.set(senderId, ppuser);
        }
    } catch (err) {
        ppuser = image;
    }

    
    const resize = async (img, width, height) => {
        try {
            let oyy = await jimp.read(img);
            return await oyy.resize(width, height).getBufferAsync(jimp.MIME_JPEG);
        } catch (err) {
            console.error('Failed to resize image:', err);
            return null;
        }
    };

    const ppthmp = await resize(ppuser, 300, 300);

    const channelName = settings.developerChannel.name;
    const ownerName = settings.ownerName || 'GINTOKI';
    const channelId = settings.developerChannel.id;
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
    global.ppuser = ppthmp;
    const pushname = m.pushName || 'مستخدم';
    const gintokireply = async (wasf) => {
        try {
            await gintoki.sendMessage(
                m.key.remoteJid,
                {
                    text: `‎╭────▣༺❖༻▣────╮\n${wasf}\n‎╰────▣༺❖༻▣────╯`,
                    contextInfo: { 
                        mentionedJid: [senderId], 
                        isForwarded: true, 
                        forwardedNewsletterMessageInfo: {
                            newsletterName: channelName,
                            newsletterJid: channelId,
                            serverMessageId: -1
                        },
                        externalAdReply: {
                          title: `ارحب ${pushname}`,
                          body: settings.botName || '𝑾𝑰𝑳𝑳𝑰𝑨𝑴 | 𝑩𝑶𝑻',
                          thumbnail: ppthmp,
                          mediaType: 1
                        }
                    }
                },
                { quoted: m }
            );
        } catch (error) {
            console.error('Failed to send gintokireply:', error);
        }
    };

    return {
        gintoki,
        m,
        chatId,
        senderId,
        isGroup,
        rawText,
        args,
        commandName,
        prefix: settings.prefix,
        config: settings,
        isBanned: isBanned(senderId),
        ...adminStatus,
        resize,
        ppthmp,
        qchanel,
        gintokireply,
        isMainOwner,
        isOwner,
        isPremium,
        settings,
        ppuser,
        text,
        usedPrefix
    };
};