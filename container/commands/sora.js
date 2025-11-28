module.exports = {
    name: 'sora',
    aliases: ['soraai', 'sora2'],
    adminOnly: false,
    category: 'ai',
    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            // تحقق من وجود وصف
            if (!text)
                return await gintokireply(
                    `🎬 *طريقة استخدام Sora AI:*\n\n` +
                    `• اكتب وصف الفيديو:\n` +
                    `sora كلب يطير في السماء\n\n` +
                    `📌 *أمثلة للأوصاف:*\n` +
                    `• قطة ترقص على القمر\n` +
                    `• سيارة تطير في الفضاء\n` +
                    `• سمكة تسبح في الهواء\n` +
                    `• دب يطبخ في المطبخ\n` +
                    `• أرنب يقود دراجة نارية`
                );

            await gintokireply("⏳ *جاري إنشاء الفيديو باستخدام Sora AI...*\nقد يستغرق من 30-60 ثانية 🔄");

            // استدعاء API
            const apiUrl = `https://dark-api-x.vercel.app/api/v1/ai/sora?prompt=${encodeURIComponent(text)}`;
            const response = await fetch(apiUrl, { 
                headers: { 
                    'User-Agent': 'Mozilla/5.0',
                    'Accept': 'application/json'
                } 
            });

            if (!response.ok) throw new Error(`فشل الاتصال بالخادم: ${response.status}`);
            const data = await response.json();

            // تحقق من النتيجة
            if (!data.status || !data.videoUrl)
                throw new Error(data.message || "فشل إنشاء الفيديو");

            // إرسال الفيديو الناتج
            await gintoki.sendMessage(chatId, {
                video: { url: data.videoUrl },
                caption: `✅ *تم إنشاء الفيديو بنجاح!*\n\n🎞️ *الوصف:* ${data.prompt || text}\n⚙️ *المصدر:* ${data.source || "Sora AI"}\n✨ *التقنية:* OpenAI Sora\n\n_تم الإنشاء بواسطة الذكاء الاصطناعي المتقدم_`
            }, { quoted: m });

        } catch (e) {
            console.error("❌ خطأ في إنشاء الفيديو:", e);
            let msg = "⚠️ حدث خطأ أثناء إنشاء الفيديو.\n\n";
            if (e.message.includes("fetch failed")) msg += "• تحقق من اتصال الإنترنت.\n• السيرفر غير متاح.";
            else if (e.message.includes("403")) msg += "• تم رفض الوصول من الخادم.";
            else if (e.message.includes("404")) msg += "• خدمة Sora غير متوفرة حالياً.";
            else if (e.message.includes("429")) msg += "• تم تجاوز الحد المسموح، جرب لاحقاً.";
            else msg += `• ${e.message}`;
            await gintokireply(msg);
        }
    }
};