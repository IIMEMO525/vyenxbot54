const axios = require('axios');

module.exports = {
    name: "شخره",
    aliases: ["ضحك", "خخخ"],
    category: "ترفيه",
    desc: "يرد ب صوت ضحك وخخخ على شخص سواء بمنشن أو رد",

    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            const body = text || '';
            const args = body.split(' ');

            // نحاول نجيب المنشن أو الشخص اللي اترد عليه
            const mentionedJid = m.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
            const quotedMsg = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
            const quotedParticipant = m.message?.extendedTextMessage?.contextInfo?.participant;

            const targetJid = mentionedJid || quotedParticipant;

            // تحديد عدد الخخخخ
            let count = 200;
            for (const word of args) {
                const num = parseInt(word);
                if (!isNaN(num) && num > 0) {
                    count = num;
                    break;
                }
            }

            const laugh = 'خخ'.repeat(count);

            // تحديد الرسالة اللي هنرد عليها (لو فيه رد على رسالة)
            const replyTo = quotedMsg ? {
                key: {
                    remoteJid: chatId,
                    id: m.message.extendedTextMessage.contextInfo.stanzaId,
                    fromMe: false,
                    participant: quotedParticipant
                },
                message: quotedMsg
            } : m;

            // تحميل الصوت من الرابط
            const audioUrl = "https://files.catbox.moe/3hthc5.mp3";

            // تحميل الصوت كـ buffer
            const audioResponse = await axios.get(audioUrl, {
                responseType: 'arraybuffer',
                timeout: 30000
            });

            const audioBuffer = Buffer.from(audioResponse.data);

            // إرسال الصوت كملف صوتي عادي مثل أمر احكي (بدون ptt: true)
            await gintoki.sendMessage(chatId, {
                audio: audioBuffer,
                mimetype: 'audio/mpeg',
                ptt: false, // ⬅️ هذا مهم: يجعلها ملف صوتي عادي وليس ملاحظة صوتية
                fileName: 'ضحكة.mp3'
            }, { quoted: m });

            // انتظار بسيط قبل إرسال النص
            await new Promise(resolve => setTimeout(resolve, 1000));

            // لو فيه هدف (منشن أو اقتباس)
            if (targetJid) {
                const tag = '@' + targetJid.split('@')[0];
                await gintoki.sendMessage(chatId, {
                    text: `${tag} ${laugh} 🗿`,
                    mentions: [targetJid]
                }, { quoted: replyTo });
            } else {
                // لو مفيش ولا منشن ولا رد
                await gintoki.sendMessage(chatId, {
                    text: `${laugh} 🗿`,
                }, { quoted: m });
            }

        } catch (err) {
            console.error("❌ خطأ في أمر شخره:", err);
            await gintokireply(`❌ حدث خطأ: ${err.message}`);
        }
    }
};