module.exports = function makeReact(gintoki, m, chatId) {
    return async function react(emoji) {
        try {
            await gintoki.sendMessage(chatId, {
                react: {
                    text: emoji,
                    key: m.key
                }
            });
        } catch (err) {
            console.error("Failed to react:", err);
        }
    };
};