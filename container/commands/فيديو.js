module.exports = {
    name: 'فيديو',
    aliases: ['veo3', 'video'],
    adminOnly: false,
    category: 'ai',
    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            // تحقق من وجود وصف
            if (!text)
                return await gintokireply(
                    `🎬 *طريقة الاستخدام:*\n\n` +
                    `• اكتب وصف الفيديو:\n` +
                    `فيديو قطة تجري بسرعة\n\n` +
                    `📌 *أمثلة للأوصاف:*\n` +
                    `• رجل يسير في المطر\n` +
                    `• فتاة تطهو في المطبخ\n` +
                    `• نمر يركض في الغابة`
                );

            await gintokireply("⏳ *جاري إنشاء الفيديو باستخدام Veo3...*\nيرجى الانتظار قليلاً 🔄");

            // استدعاء API
            const apiUrl = `https://dark-api-x.vercel.app/api/v1/ai/veo3?prompt=${encodeURIComponent(text)}`;
            const response = await fetch(apiUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });

            if (!response.ok) throw new Error(`فشل الاتصال بالخادم: ${response.status}`);
            const data = await response.json();

            // تحقق من النتيجة
            if (!data.status || !data.videoUrl)
                throw new Error(data.message || "فشل إنشاء الفيديو");

            // إرسال الفيديو الناتج
            await gintoki.sendMessage(chatId, {
                video: { url: data.videoUrl },
                caption: `✅ *تم إنشاء الفيديو بنجاح!*\n\n🎞️ *الوصف:* ${data.prompt}\n⚙️ *المصدر:* ${data.source || "Veo3 AI"}\n\n_تم الإنشاء بواسطة الذكاء الاصطناعي_`
            }, { quoted: m });

        } catch (e) {
            console.error("❌ خطأ في إنشاء الفيديو:", e);
            let msg = "⚠️ حدث خطأ أثناء إنشاء الفيديو.\n\n";
            if (e.message.includes("fetch failed")) msg += "• تحقق من اتصال الإنترنت.\n• السيرفر غير متاح.";
            else if (e.message.includes("403")) msg += "• تم رفض الوصول من الخادم.";
            else if (e.message.includes("404")) msg += "• الخدمة غير متوفرة حالياً.";
            else msg += `• ${e.message}`;
            await gintokireply(msg);
        }
    }
};