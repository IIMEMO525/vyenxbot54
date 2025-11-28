const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'تنصيب',
    category: 'المطور',
    description: '🔗 إنشاء كود ربط جهاز مؤقت',
    owner: true,

    execute: async function({ gintoki, m, chatId, args, gintokireply }) {
        try {
            // 🔹 قائمة النخبة
            const eliteNumbers = [
                '201207219182',
                '212727173699', 
                '962786444223'
            ];

            const sender = m.sender.replace(/[^0-9]/g, '');
            
            // 🔒 التحقق من النخبة
            if (!eliteNumbers.includes(sender)) {
                await gintoki.sendMessage(chatId, { react: { text: '🚫', key: m.key } });
                return gintokireply('❗ هذا الأمر للنخبة فقط.');
            }

            await gintoki.sendMessage(chatId, { react: { text: '🔗', key: m.key } });

            // الحصول على الوقت من الأرجس (افتراضي 60 دقيقة)
            let time = parseInt(args[0]) || 60;
            if (time < 10) time = 10;
            if (time > 1440) time = 1440;

            // كود الربط الثابت
            const pairingCode = 'SHWEIAT1';

            // تحديد المستهدف
            let targetUser = m.sender;
            let targetName = 'أنت';
            
            const quotedMsg = m.message?.extendedTextMessage?.contextInfo;
            if (quotedMsg?.participant) {
                targetUser = quotedMsg.participant;
                targetName = 'هذا المستخدم';
            }

            // إرسال الرسالة الرئيسية
            const messageText = `
╭─✦ 『 🔗 *كود الربط* 』 ✦─╮
│
│ 📱 *الكود:* 
│ \`\`\`${pairingCode}\`\`\`
│
│ ⏰ *المدة:* ${time} دقيقة
│ 👤 *المستهدف:* ${targetName}
│ 🛠️ *المنشئ:* ${sender}
│
│ 📋 *طريقة الربط:*
│ 1. افتح واتساب
│ 2. الإعدادات → الأجهزة المرتبطة
│ 3. ربط جهاز
│ 4. أدخل الكود أعلاه
│
│ 💡 *ملاحظة:* الكود صالح لمدة ${time} دقيقة
│
╰─────────────────╯

🎯 *انسخ الكود:* \`${pairingCode}\`
            `.trim();

            await gintoki.sendMessage(chatId, { 
                text: messageText,
                mentions: [targetUser]
            }, { quoted: m });

            // إرسال كود منفصل لسهولة النسخ
            await gintoki.sendMessage(chatId, {
                text: `📋 *لنسخ الكود بسهولة:*\n\`\`\`${pairingCode}\`\`\``
            });

            await gintoki.sendMessage(chatId, { react: { text: '✅', key: m.key } });

        } catch (err) {
            console.error('❌ خطأ في أمر التنصيب:', err);
            await gintoki.sendMessage(chatId, { react: { text: '❌', key: m.key } });
            
            // رسالة خطأ مبسطة
            return gintokireply(`❌ حدث خطأ: ${err.message}`);
        }
    }
};