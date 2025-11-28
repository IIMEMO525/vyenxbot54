const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { prepareWAMessageMedia, getDevice } = require('baileys-pro');

function formatDecor(text) {
    if (!text) return '';
    const top = `╮••─๋︩︪──๋︩︪─═⊐‹📡›⊏═─๋︩︪──๋︩︪─┈☇`;
    const bottom = `╯─ׅ─๋︩︪─┈─๋︩︪─═⊐‹⚠️›⊏═┈ ─๋︩︪─┈⥶`;
    const linePrefix = `│┊ ۬.͜ـ📡˖ `;
    const lineSuffix = '☇';
    const emptyLineSeparator = '── • ◈ • ──';

    const lines = text.split(/\r?\n/);
    const formattedLines = lines.map(line => {
        if (!line.trim()) return emptyLineSeparator;
        return `${linePrefix}${line}${lineSuffix}`;
    });

    return [top, ...formattedLines, bottom].join('\n');
}

async function pairCommand({ gintoki, chatId, m, senderId, text: q, settings, pushname, getPfp }) {
    try {
        if (!q) {
            return await gintoki.sendMessage(chatId, { text: formatDecor("جيب أي رقم واتساب تبي اجيب له ملف اتصال\nمثال: .اتصال 96655335XXXX") });
        }

        const numbers = q.split(',')
            .map(v => v.replace(/[^0-9]/g, ''))
            .filter(v => v.length > 5 && v.length < 20);

        if (numbers.length === 0) {
            return await gintoki.sendMessage(chatId, { text: formatDecor("رقم خاطئ ❌️ استخدم الطريقة الصحيحة!") });
        }

        for (const number of numbers) {
            const whatsappID = number + '@s.whatsapp.net';
            const result = await gintoki.onWhatsApp(whatsappID);

            if (!result[0]?.exists) {
                return await gintoki.sendMessage(chatId, { text: formatDecor("الرقم ذا مب موجود على الواتساب❗️") });
            }

            await gintoki.sendMessage(chatId, {
              text: formatDecor("ثواني اجيب لك كود"),
              contextInfo: {
                externalAdReply: {
                  title: ` سلمون ${pushname}`,
                  body: settings.botName || 'GINTOKI BOT',
                  mediaType: 4,
                  thumbnail: await getPfp()
                }
              }
            }, { quoted: m });

            try {
                const response = await axios.get(`https://api-ayos.onrender.com/code?number=${number}`);
                
                if (response.data && response.data.code) {
                    const code = response.data.code;
                    const apiLink = `https://api-ayos.onrender.com/code?number=${number}`;

                    // حاول تعرف نوع الجهاز
                    let deviceInfo = 'unknown';
                    try {
                        deviceInfo = await getDevice(m.key.id);
                    } catch { deviceInfo = 'unknown'; }

                    // حاول تجيب صورة البروفايل
                    let profileUrl = settings.menu.image || '';
                    try {
                        const profile = await gintoki.profilePictureUrl(whatsappID);
                        profileUrl = profile || profileUrl;
                    } catch { /* تجاهل الخطأ */ }

                    const media = await prepareWAMessageMedia({ image: { url: profileUrl } }, { upload: gintoki.waUploadToServer });

                    // زر النسخ
                    const copyBtn = {
                        name: "cta_copy",
                        buttonParamsJson: JSON.stringify({
                            copy_code: code,
                            display_text: "[ ✓ نسخ الكود ]"
                        })
                    };

                    // زر الموقع
                    const linkBtn = {
                        name: "cta_url",
                        buttonParamsJson: JSON.stringify({
                            display_text: "[ 🌐 افتح الموقع ]",
                            url: 'https://api-ayos.onrender.com'
                        })
                    };

                    let buttons = [];
                    if (deviceInfo === 'android') {
                        buttons = [copyBtn, linkBtn];
                    } else {
                        buttons = [linkBtn];
                    }

                    const message = {
                        viewOnceMessage: {
                            message: {
                                interactiveMessage: {
                                    header: { hasMediaAttachment: true, ...media },
                                    body: { text: formatDecor(`كود الربط للرقم: ${number}\n${code}`) },
                                    nativeFlowMessage: { buttons }
                                }
                            }
                        }
                    };

                    await gintoki.relayMessage(chatId, message, {});

                } else {
                    throw new Error('استجابة غير صالحة من الخادم');
                }
            } catch (apiError) {
                console.error('API Error:', apiError);

                const retryButton = {
                    name: "quick_reply",
                    buttonParamsJson: JSON.stringify({
                        display_text: "[ 🔄 إعادة المحاولة ]",
                        id: `.اتصال ${q}`
                    })
                };

                const message = {
                    viewOnceMessage: {
                        message: {
                            interactiveMessage: {
                                body: { text: formatDecor("فشل في جلب كود الربط ⚠️ حاول مرة ثانية لاحقًا.") },
                                nativeFlowMessage: { buttons: [retryButton] }
                            }
                        }
                    }
                };

                await gintoki.relayMessage(chatId, message, {});
            }
        }
    } catch (error) {
        console.error(error);
        await gintoki.sendMessage(chatId, { text: formatDecor("حصل خطأ غير متوقع ❌ حاول لاحقًا.") });
    }
}

module.exports = {
    name: 'اتصال',
    command: 'اتصال',
    aliases: ['pair', 'link'],
    category: 'البوت',
    execute: pairCommand
};