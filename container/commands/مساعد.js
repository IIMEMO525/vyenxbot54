const fs = require('fs');
const path = require('path');
const axios = require('axios');

module.exports = {
    name: "مساعد",
    aliases: ["دعم", "تبرع", "support", "donate"],
    category: "عام",
    desc: "💰 دعم وتطوير البوت عبر PayPal",

    execute: async function ({ gintoki, chatId, m, gintokireply }) {
        try {
            const paypalLink = "https://www.paypal.me/Zoldixwld";
            const ownerName = "Zoldix";
            
            // يمكنك إضافة صورة للدعم إذا أردت
            const supportImage = "https://files.catbox.moe/example.jpg"; // ضع رابط صورة هنا
            
            const message = 
                `💰 *دعم وتطوير البوت*\n\n` +
                `🎯 *ماذا سيضيف دعمك؟*\n` +
                `• ⚡ ميزات أسرع وأفضل\n` +
                `• 🛠️ إصلاح جميع الأخطاء\n` +
                `• 🔥 أوامر جديدة وحصرية\n` +
                `• 📱 واجهة مستخدم محسنة\n\n` +
                `💳 *الدعم عبر:*\n` +
                `PayPal: ${paypalLink}\n\n` +
                `👨‍💻 *المطور:* ${ownerName}\n\n` +
                `💙 *كل تبرع يساعد في استمرار البوت وتطويره!*`;

            // محاولة إرسال مع صورة إذا كانت موجودة
            try {
                if (supportImage) {
                    await gintoki.sendMessage(chatId, {
                        image: { url: supportImage },
                        caption: message,
                        templateButtons: [
                            {
                                index: 1,
                                urlButton: {
                                    displayText: "💰 دعم عبر PayPal",
                                    url: paypalLink
                                }
                            },
                            {
                                index: 2,
                                quickReplyButton: {
                                    displayText: "💡 اقتراحات",
                                    id: ".اقتراح"
                                }
                            }
                        ]
                    }, { quoted: m });
                } else {
                    throw new Error('No image');
                }
            } catch (imageError) {
                // إذا فشل إرسال الصورة، نرسل نص فقط
                await gintoki.sendMessage(chatId, {
                    text: message,
                    templateButtons: [
                        {
                            index: 1,
                            urlButton: {
                                displayText: "💰 دعم عبر PayPal",
                                url: paypalLink
                            }
                        },
                        {
                            index: 2,
                            quickReplyButton: {
                                displayText: "📋 الميزات القادمة",
                                id: ".ميزات"
                            }
                        }
                    ]
                }, { quoted: m });
            }

        } catch (err) {
            console.error("❌ خطأ في أمر مساعد:", err);
            await gintokireply('❌ حدث خطأ في النظام، حاول مرة أخرى!');
        }
    }
};