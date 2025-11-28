const settings = require("../settings");

module.exports = {
    name: 'تست', // اسم الأمر: تست (يختبر حالة البوت)
    aliases: ['تيت', 'تتس', 'تءت'],
    category: 'البوت',
    execute: async function({ gintoki, chatId, m, gintokireply }) {
        try {
            const message1 = `*🤖 ${settings.botName} صافي ويعمل!* \n\n` + // البوت صافي!
                           `*النسخة:* ${settings.version}\n` + // رقم الإصدار
                           `*الحالة:* اونلاين يا عيني\n` + // حالة البوت
                           `*الوضع:* ${settings.commandMode}\n\n` + // وضعه (عام، خاص، الخ)
                           `*🌐 مميزات البوت:* \n` + // معلومات عن مميزات البوت
                           `• إدارة القروبات\n` + // يقدر يضبط القروبات
                           `• حماية من الروابط الخبيثة\n` + // حماية من الروابط الضارة
                           `• أوامر فلّة وضحك\n` + // أوامر ممتعة
                           `• وأشياء ثانية بعد!\n\n` + // مزايا إضافية
                           `اكتب *.اوامر* عشان تشوف كل الأوامر`; // تعليم المستخدم على القائمة

            // استخدام gintokireply للرد على نفس الرسالة
            gintokireply(message1);

            // أو يمكن استخدام الطريقة الرسمية لإرسال الرسالة
            // await gintoki.sendMessage(chatId, {
            //     text: message1,
            //     contextInfo: {
            //         forwardingScore: 999, // كأنها رسالة مهمة
            //         isForwarded: true, // تم تحويلها
            //         forwardedNewsletterMessageInfo: {
            //             newsletterJid: settings.developerChannel.id, // قناة المطور
            //             newsletterName: settings.developerChannel.name, // اسم القناة
            //             serverMessageId: -1 // رقم الرسالة في السيرفر (ماله داعي)
            //         }
            //     }
            // }, { quoted: m }); // يرد على الرسالة الأصلية

        } catch (error) { // لو صار خطأ
            console.error('حدث خطأ في أمر تست:', error); // يطبع الخطأ في الكونصول
            await gintoki.sendMessage(chatId, { text: 'البوت صافي وشغال!' }, { quoted: m }); // رسالة بديلة في حال الخطأ
        }
    }
};