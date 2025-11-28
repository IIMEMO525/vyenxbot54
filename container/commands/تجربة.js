const { proto, generateWAMessageFromContent } = require('baileys-pro');

module.exports = {
    name: 'تجربة',
    aliases: ['test', 'تج'],
    description: 'تجربة إرسال كل زر في رسالة منفصلة.',
    category: 'البوت',
    execute: async function({ gintoki, chatId, senderId, settings }) {
        const taguser = '@' + senderId.split('@')[0];

        // مصفوفة الأزرار
        const buttons = [
            {
                name: "single_select",
                buttonParamsJson: JSON.stringify({
                    title: "الأقسام",
                    sections: [{
                        title: "القائمة",
                        rows: [
                            { header: "قسم 1", title: "قسم أول", description: "أوامر القسم الأول", id: ".قسم أول" }
                        ]
                    }]
                })
            },
            {
                name: "cta_reply",
                buttonParamsJson: JSON.stringify({
                    display_text: "رد سريع",
                    id: ".رد_سريع"
                })
            },
            {
                name: "cta_url",
                buttonParamsJson: JSON.stringify({
                    display_text: "فتح رابط",
                    url: "https://www.google.com",
                    merchant_url: "https://www.google.com"
                })
            },
            {
                name: "cta_call",
                buttonParamsJson: JSON.stringify({
                    display_text: "اتصال",
                    id: ".اتصال"
                })
            },
            {
                name: "cta_copy",
                buttonParamsJson: JSON.stringify({
                    display_text: "نسخ نص",
                    id: "123456789",
                    copy_code: "هذا نص للتجربة"
                })
            },
            {
                name: "cta_reminder",
                buttonParamsJson: JSON.stringify({
                    display_text: "تذكير",
                    id: "reminder_1"
                })
            },
            {
                name: "address_message",
                buttonParamsJson: JSON.stringify({
                    display_text: "مشاركة العنوان",
                    id: "address_1"
                })
            },
            {
                name: "send_location",
                buttonParamsJson: JSON.stringify({
                    display_text: "إرسال الموقع"
                })
            }
        ];

        // حلقة ترسل رسالة لكل زر
        for (const btn of buttons) {
            let msg = generateWAMessageFromContent(chatId, {
                viewOnceMessage: {
                    message: {
                        interactiveMessage: proto.Message.InteractiveMessage.create({
                            body: proto.Message.InteractiveMessage.Body.create({
                                text: `مرحبًا ${taguser}\nزر: ${btn.name}`
                            }),
                            footer: proto.Message.InteractiveMessage.Footer.create({
                                text: settings.botName || "Bot"
                            }),
                            header: proto.Message.InteractiveMessage.Header.create({
                                title: "تجربة زر منفصل",
                                hasMediaAttachment: false
                            }),
                            nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
                                buttons: [btn]
                            })
                        })
                    }
                }
            }, {});
            
            await gintoki.relayMessage(msg.key.remoteJid, msg.message, {});
        }
    }
};