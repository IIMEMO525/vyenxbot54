module.exports = {
    name: 'sora2',
    aliases: ['sora', 'فيديوsora'],
    adminOnly: false,
    category: 'ai',
    execute: async function ({ gintoki, chatId, m, text, gintokireply }) {
        try {
            // 🔑 **المفتاح المُضاف هنا**
            const API_KEY = "sk-p5HHCAh4ctkvzmq4MKuF8sq3f5UarvY47JZtsaANRvhxmNdd";

            if (!text)
                return await gintokireply(
                    '🎬 *طريقة الاستخدام:*\n\n' +
                    '• اكتب وصف الفيديو:\n' +
                    'فيديو رجل يقف على قمة جبل عند الغروب\n\n' +
                    '📌 *أمثلة:* \n' +
                    '• فتاة تمشي تحت المطر\n' +
                    '• قطة تنظر إلى السماء'
                );

            await gintokireply("⏳ *جاري إنشاء الفيديو باستخدام Sora2 AI...*\nيرجى الانتظار قليلاً 🔄");

            // **تم تعديل رابط apiUrl لإضافة مفتاح API**
            const apiUrl = `https://dark-api-x.vercel.app/api/v1/ai/sora2?prompt=${encodeURIComponent(text)}&apiKey=${API_KEY}`;
            
            const response = await fetch(apiUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });

            if (!response.ok) throw new Error(`فشل الاتصال بالخادم: ${response.status}`);

            const data = await response.json();
            if (!data.status || !data.videoUrl)
                throw new Error(data.message || "لم يتم إنشاء الفيديو بنجاح.");

            await gintoki.sendMessage(chatId, {
                video: { url: data.videoUrl },
                caption: `✅ *تم إنشاء الفيديو بواسطة Sora2 AI*\n\n🎞️ *الوصف:* ${data.prompt}\n\n_تم الإنشاء بواسطة الذكاء الاصطناعي_`
            }, { quoted: m });

        } catch (e) {
            console.error("❌ خطأ في Sora2:", e);
            let msg = "⚠️ حدث خطأ أثناء إنشاء الفيديو.\n\n";
            if (e.message.includes("fetch failed")) msg += "• تحقق من اتصال الإنترنت.\n• السيرفر غير متاح.";
            else if (e.message.includes("403")) msg += "• تم رفض الوصول من الخادم. (قد يكون المفتاح غير صحيح)";
            else if (e.message.includes("404")) msg += "• الخدمة غير متوفرة حالياً.";
            else msg += `• ${e.message}`;
            await gintokireply(msg);
        }
    }
};