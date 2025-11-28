// • Feature : Instagram Direct Downloader
// • Developers : izana x radio
// • Channel : https://whatsapp.com/channel/0029Vb7EcdO5Ui2ZfjnAue2o

const axios = require('axios');

module.exports = {
    name: 'انستا',
    aliases: ['instagram', 'ig'],
    adminOnly: false,
    category: 'downloader',
    execute: async function ({ gintoki, chatId, m, text, gintokireply, usedPrefix, command }) {
        try {
            if (!text)
                return await gintokireply(
                    `❗️استخدم الأمر هكذا:\n${usedPrefix}${command} <رابط إنستغرام>\n\n📌 مثال:\n${usedPrefix}${command} https://www.instagram.com/reel/DQILkqPD59T/`
                );

            const url = text.trim();
            if (!/instagram\.com\/(reel|p|tv)\//i.test(url))
                return await gintokireply('⚠️ الرجاء إدخال رابط إنستغرام صالح يحتوي على /reel/ أو /p/');

            await gintokireply('⏳ جاري تحميل الفيديو من إنستغرام ...');

            const api = `https://dark-api-x.vercel.app/api/v1/download/instagram?url=${encodeURIComponent(url)}`;
            const res = await axios.get(api, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                timeout: 30000
            });

            let videoUrl = null;
            let caption = '🎥 تم التحميل من إنستغرام بنجاح';

            const contentType = res.headers['content-type'];

            if (contentType && contentType.includes('application/json')) {
                const json = res.data;
                if (json.status && json.result?.url) {
                    videoUrl = json.result.url;
                    if (json.result.caption) caption = json.result.caption;
                } else {
                    return await gintokireply('❌ لم يتم العثور على فيديو صالح في هذا الرابط.');
                }
            } else if (contentType && contentType.includes('video')) {
                // API أرسل فيديو مباشر
                videoUrl = api;
            } else {
                // محاولة التعامل مع البيانات بشكل مباشر
                const json = res.data;
                if (json.status && json.result?.url) {
                    videoUrl = json.result.url;
                    if (json.result.caption) caption = json.result.caption;
                } else {
                    return await gintokireply('⚠️ الرد من الخادم غير معروف، حاول مرة أخرى لاحقًا.');
                }
            }

            await gintoki.sendMessage(
                chatId,
                {
                    video: { url: videoUrl },
                    caption: `📸 *Instagram Downloader*\n\n${caption}\n\n> ✦┇𝐌𝐈𝐊𝐄𝐘 |♕| 𝐁𝐎𝐓┇✦`
                },
                { quoted: m }
            );

        } catch (err) {
            console.error(err);
            await gintokireply(`❌ حدث خطأ أثناء التحميل من إنستغرام!\n\n${err.message}`);
        }
    }
};