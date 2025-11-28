const { imageToWebp, videoToWebp, writeExifImg, writeExifVid, writeExif } = require('../lib/exif');
const fs = require('fs');
const resize = require('./resize');
const path = require('path');
const chalk = require('chalk');
const settingsPath = path.join(__dirname, '../settings.js');

function loadSettings() {
    delete require.cache[require.resolve(settingsPath)];
    return require(settingsPath);
}

const { isBanned } = require('../lib/isBanned');
const isAdmin = require('../lib/isAdmin');
const {
  isMainOwner: isM,
  isOwner: isO,
  isPremium: isP,
  addOwner,
  addPremium
} = require('../lib/isOwner');

const { getProfilePicture } = require('./cache');

const makeReact = require('./context/react');
const makeReply = require('./context/reply');
const makeSendImage = require('./context/sendImage');

async function getAdminStatus(gintoki, chatId, senderId, m) {
    let adminStatus = { isSenderAdmin: false, isBotAdmin: false };
    try {
        adminStatus = await isAdmin(gintoki, chatId, senderId, m);
    } catch {}

    return adminStatus;
}

module.exports = async function createContext(gintoki, m) {
    if (!m || !gintoki) return;
    if (!m.key) return;
    const chatId = m.key.remoteJid;
    const senderId = m.key.fromMe
        ? (gintoki.user.id.split(':')[0] + '@s.whatsapp.net')
        : (m.sender || m.key.participant || m.key.remoteJid);

    const isGroup = chatId.endsWith('@g.us');
    const pushname = m.pushName || await gintoki.getName(senderId);
    if (!pushname) return;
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
    const settings = loadSettings();
    const med = [];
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
    const ppBot = 'https://files.catbox.moe/mqhy9t.png';

    let adminStatus = { isSenderAdmin: false, isBotAdmin: false };
    if (isGroup) {
    try {
        adminStatus = await getAdminStatus(gintoki, chatId, senderId, m);
        } catch {return} 
    }


    const react = makeReact(gintoki, m, chatId);

    const messageType = Object.keys(m.message || {})[0] || 'waMessage';

    const hasMedia = !!(m.message?.imageMessage ||
                        m.message?.videoMessage ||
                        m.message?.audioMessage ||
                        m.message?.stickerMessage ||
                        m.message?.documentMessage);
    const getPfp = async () => {
        const url = await getProfilePicture(gintoki, senderId);
        return url;
    };
    const sendImage = async (buffer, caption) => {
    const ppthmp = await getPfp();
    return makeSendImage(gintoki, m, chatId, senderId, ppthmp, qchanel, pushname, settings)(buffer, caption);
    };

    const isMainOwner = isM(senderId);
    const isOwner = isO(senderId);
    const isPremium = isP(senderId);


    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
    const quotedSender = m.message?.extendedTextMessage?.contextInfo?.participant || null;

    const messageTimestamp = m.messageTimestamp ? new Date(m.messageTimestamp * 1000) : new Date();
    const msg = gintoki.ginM(m);

    return {
        gintoki, m, msg, chatId, senderId, pushname, isGroup,
        rawText, med, args, commandName, text,
        prefix: settings.prefix, config: settings,
        isBanned: isBanned(senderId),
        ...adminStatus,

        react,
        gintokireply: (txt, opts) => getPfp().then(ppthmp =>
            makeReply(gintoki, m, chatId, pushname, ppthmp, settings, senderId, ppBot)(txt, opts)
        ),
        sendImage,
        messageType,
        hasMedia,
        usedPrefix,
        quoted,
        quotedSender,
        messageTimestamp,

        getPfp,
        isMainOwner,
        isOwner,
        isPremium,
        addOwner,
        addPremium,
        settings,
        isAdmin,
        resize,
        imageToWebp, videoToWebp, writeExifImg, writeExifVid, writeExif
    };
};


let file = require.resolve(__filename);
fs.watchFile(file, () => {
    fs.unwatchFile(file);
    console.log(chalk.redBright(`Update ${__filename}`));
    delete require.cache[file];
    require(file);
});