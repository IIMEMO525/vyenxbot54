module.exports = function makeSendAudio(gintoki, m, chatId) {
    return async (buffer, ptt = false) => {
        try {
            return await gintoki.sendMessage(
                chatId,
                { audio: buffer, mimetype: 'audio/mpeg', ptt },
                { quoted: m }
            );
        } catch (err) {
            console.error("sendAudio error:", err);
        }
    };
};