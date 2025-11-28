const isAdmin = require('../../lib/isAdmin');

/**
 * يحضر معلومات القروب (metadata + حالة الأدمن)
 */
module.exports = async function makeGroupInfo(gintoki, chatId, senderId, m) {
    let groupMetadata = null;
    let adminStatus = { isSenderAdmin: false, isBotAdmin: false };

    if (chatId.endsWith('@g.us')) {
        try {
            groupMetadata = await gintoki.groupMetadata(chatId);
        } catch (err) {
            console.error('Failed to fetch group metadata:', err);
        }

        try {
            adminStatus = await isAdmin(gintoki, chatId, senderId, m);
        } catch (err) {
            console.error('Failed to check admin status:', err);
        }
    }

    return { groupMetadata, ...adminStatus };
};