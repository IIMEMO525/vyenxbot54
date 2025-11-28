module.exports = {
    command: 'مطور',
    description: 'يرسل رابط المطور مع زخرفة جميلة 💻🔥',
    category: 'info',

    async execute(sock, msg) {
        const jid = msg.key.remoteJid;

        const text = `
┏━━━💻 ＰＬＯＧＩＮ 💻━━━┓
┃ 👨‍💻 المطور الرسمي:
┃ 📞 wa.me/962786444223?text=أنا+اجيت+من+طرف+ＰＬＯＧＩＮ💻🔥
┃ ✨ لا تنسى تقول جاي من طرف ＰＬＯＧＩＮ 😎
┗━━━━━━━━━━━━━━━━━━┛
        `;

        await sock.sendMessage(jid, { text }, { quoted: msg });
    }
};