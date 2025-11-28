// تخزين مؤقت للفعاليات حسب القروب
const eventWords = new Map(); // { chatId: word أو true إذا بس تشغيل }

// أوامر الفعالية (.فعالية تشغيل / .فعالية ايقاف)
async function handleEventCommand(sock, chatId, userMessage, senderId) {
    try {

        const prefix = '.';
        const args = userMessage.slice(8).toLowerCase().trim().split(' ');
        const action = args[0];

        if (!action) {
            const usage = `\`\`\`إعدادات الفعالية ✨\n\n${prefix}فعالية تشغيل\n${prefix}فعالية ايقاف\n\`\`\``;
            await sock.sendMessage(chatId, { text: usage });
            return;
        }

        switch (action) {
            case 'تشغيل':
                if (eventWords.has(chatId)) {
                    await sock.sendMessage(chatId, { text: '*_الفعالية مشغلة بالفعل_*' });
                    return;
                }
                eventWords.set(chatId, true);
                await sock.sendMessage(chatId, { text: '*_تم تشغيل الفعالية_* ✅' });
                break;

            case 'ايقاف':
                eventWords.delete(chatId);
                await sock.sendMessage(chatId, { text: '*_تم إيقاف الفعالية_* ❌' });
                break;

            default:
                await sock.sendMessage(chatId, { text: `*_استخدم ${prefix}فعالية لتعليمات الاستخدام._*` });
        }
    } catch (error) {
        console.error('خطأ في أمر الفعالية:', error);
        await sock.sendMessage(chatId, { text: '*_حصل خطأ أثناء معالجة أمر الفعالية_*' });
    }
}

// كشف الفعالية والرد التلقائي بالكلمة
async function handleEventDetection(sock, chatId, message, userMessage, senderId) {
    try {
        if (!eventWords.has(chatId)) return;

        // التحقق إذا الرسالة فيها إعلان الفعالية
        const regexEvent = /ال\s*ك+\s*ل+\s*[يى]?\s*م+\s*ة?[\s\S]*?(?:『\s*([^』\n\r]+?)\s*』|([^\n\r↬]+))/i;
        const match = userMessage.match(regexEvent);

        if (match) {
            const word = (match[1] || match[2] || '').trim();
            eventWords.set(chatId, word);

            // البوت يرد وكأنه مشارك
            setTimeout(async () => {
                await sock.sendMessage(chatId, { text: `${word}` });
            }, 2);
            return;
        }
    } catch (error) {
        console.error('خطأ في كشف الفعالية:', error);
    }
}

module.exports = {
    handleEventCommand,
    handleEventDetection,
};