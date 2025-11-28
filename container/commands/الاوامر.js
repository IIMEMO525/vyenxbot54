const fs = require('fs');
const path = require('path');
const { prepareWAMessageMedia } = require('baileys-pro');
module.exports = {
    name: 'الاوامر',
    aliases: ['منيو', 'menu', 'قائمة', 'القائمة'],
    description: 'عرض قائمة أوامر البوت مقسمة حسب الأقسام.',
    category: 'البوت',
    execute: async function({ gintoki, chatId, m, senderId, settings }) {
        const taguser = '@' + senderId.split('@')[0];

        // معلومات البوت
        const botName = settings.botName;
        const ownerName = settings.ownerName;
        const ownerNumber = settings.ownerNumber;
        const groupUrl = settings.supportGroup.url;
        const channelUrl = settings.developerChannel.url;
        const menuImage = settings.menu.image;

        // تجهيز صورة المينيو
        let media = {};
        if (menuImage) {
            media = await prepareWAMessageMedia(
                { image: { url: menuImage } },
                { upload: gintoki.waUploadToServer }
            );
        }

        // معلومات اليوم والتاريخ
        const now = new Date();
        const week = now.toLocaleDateString('ar-SA', { weekday: 'long' });
        const date = now.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' });

        // نص الرسالة المزخرف
        const textBody = `أهلا بـك يـــا:*┆⌊*${taguser}*⌉┆
⊱ ∙ ─๋︩︪─︩─═⊐‹#☕›⊏═─๋︩︪─๋︩︪─┈ ∙ ⊰ـ
╮╮˚᳝ ─✦🌙معلومات البوت🌙☇─˚᳝᳝𖥻
┤┌─ׅ─ׅ┈⥶ـ
│┊ ۬.͜ـ🌙˖اســم الـبـوت: ${botName}
│┊ ۬.͜ـ🕋˖الـــمـــــطور: ${ownerName}
│┊ ۬.͜ـ⚡˖رقـــم الـمـــطور: ⚓
│┊ ۬.͜${'+' + ownerNumber}
│┊ ۬.͜ـ👾˖الــيــوم : ${week}
│┊ ۬.͜ـ🐢˖ الــتــاريــخ : ${date}
┘└─ׅ─ׅ┈⥶ـ
╯˚᳝ ─︩︪✦☕معلومات البوت☕☇─˚᳝᳝𖥻`;

        // قراءة كل الملفات الموجودة في المجلد نفسه لجلب الأقسام تلقائيًا
        const commandFiles = fs.readdirSync(__dirname).filter(f => f.endsWith('.js'));
        const categoriesSet = new Set();

        for (const file of commandFiles) {
            if (file === path.basename(__filename)) continue; // تجاهل نفس الملف
            const cmd = require(path.join(__dirname, file));
            if (cmd.category) categoriesSet.add(cmd.category);
        }

        const categories = Array.from(categoriesSet);

        // إعداد أقسام nativeFlow مع الزخرفة
        const zNumbers = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر'];
        const sections = [{
            title: '❪🐣┊مـهـام_الـبـوت┊🍡❫',
            highlight_label: botName.replace(/\s+/g, '_'),
            rows: categories.map((cat, i) => ({
                header: `👑┊القـ👑ـسـم ${zNumbers[i] || (i+1)}`,
                title: `🍫┊「${cat.replace(/_/g, ' ')}」🍥`,
                id: `.قسم ${cat}`
            }))
        }];

        // بناء الرسالة التفاعلية
        const message = {
            viewOnceMessage: {
                message: {
                    interactiveMessage: {
                        header: { title: "قائمة أوامر البوت", hasMediaAttachment: true, ...media },
                        body: { text: textBody },
                        contextInfo: { mentionedJid: [senderId], isForwarded: false },
                        nativeFlowMessage: {
                            buttons: [
                                {
                                    name: 'single_select',
                                    buttonParamsJson: JSON.stringify({
                                        title: '⌈🍭┊اوامر┊🍬⌋',
                                        sections
                                    })
                                },
                                {
                                    name: "cta_url",
                                    buttonParamsJson: JSON.stringify({
                                        display_text: "⌈📩╎قناة البوت╎📩⌋",
                                        url: channelUrl
                                    })
                                },
                                {
                                    name: "quick_reply",
                                    buttonParamsJson: JSON.stringify({
                                        display_text: "⌈🌟╎تقييم╎🌟⌋",
                                        id: ".تقيم"
                                    })
                                },
                                {
                                    name: "quick_reply",
                                    buttonParamsJson: JSON.stringify({
                                        display_text: "⌈🚀╎المطور╎🚀⌋",
                                        id: ".المطور"
                                    })
                                }
                            ]
                        }
                    }
                }
            }
        };

        // إرسال الرسالة
        await gintoki.relayMessage(chatId, message, {});
    }
};