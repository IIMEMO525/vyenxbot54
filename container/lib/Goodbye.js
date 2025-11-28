const { addGoodbye, delGoodBye, isGoodByeOn } = require('../lib/index');
const { delay } = require('baileys-pro');

async function handleGoodbye(sock, chatId, message, match) {
    const lower = match?.toLowerCase();

    if (!match) {
        return sock.sendMessage(chatId, {
            text: `📤 *Goodbye Message Setup*\n\nUse the following commands:\n\n✅ *.goodbye on* — Enable goodbye messages\n🛠️ *.goodbye Your custom message* — Set a custom goodbye message\n🚫 *.goodbye off* — Disable goodbye messages\n\n*Available Variables:*\n• {user} - Mentions the leaving member\n• {group} - Shows group name`,
            quoted: message
        });
    }

    if (lower === 'on') {
        if (await isGoodByeOn(chatId)) {
            return sock.sendMessage(chatId, { text: '⚠️ Goodbye messages are *already enabled*.', quoted: message });
        }
        await addGoodbye(chatId, true, null);
        return sock.sendMessage(chatId, { text: '✅ Goodbye messages *enabled*. Use *.goodbye [your message]* to customize.', quoted: message });
    }

    if (lower === 'off') {
        if (!(await isGoodByeOn(chatId))) {
            return sock.sendMessage(chatId, { text: '⚠️ Goodbye messages are *already disabled*.', quoted: message });
        }
        await delGoodBye(chatId);
        return sock.sendMessage(chatId, { text: '✅ Goodbye messages *disabled* for this group.', quoted: message });
    }

    await delay(2000);
    await addGoodbye(chatId, true, match);
    return sock.sendMessage(chatId, { text: '✅ Custom goodbye message *set successfully*.', quoted: message });
}

module.exports = { handleGoodbye };
// This code handles goodbye messages in a WhatsApp group using the Baileys library.