const fs = require('fs');
const path = require('path');

// مجلد البيانات
const DATA_DIR = path.join(__dirname, '..', 'data');
// ملف حفظ التقييمات
const RATINGS_FILE = path.join(DATA_DIR, 'ratings.json');

// تأكد من وجود مجلد data
function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        console.log('✅ تم إنشاء مجلد data');
    }
}

// تهيئة ملف التقييمات إذا لم يكن موجوداً
function initRatingsFile() {
    ensureDataDir();
    if (!fs.existsSync(RATINGS_FILE)) {
        fs.writeFileSync(RATINGS_FILE, JSON.stringify({ ratings: [] }, null, 2));
        console.log('✅ تم إنشاء ملف ratings.json');
    }
}

// جلب جميع التقييمات
function getRatings() {
    try {
        initRatingsFile();
        const data = JSON.parse(fs.readFileSync(RATINGS_FILE, 'utf8'));
        return data.ratings || [];
    } catch (error) {
        console.error('❌ خطأ في قراءة التقييمات:', error);
        return [];
    }
}

// حساب متوسط التقييم
function getAverageRating() {
    const ratings = getRatings();
    if (ratings.length === 0) return 0;
    
    const total = ratings.reduce((sum, r) => sum + r.rating, 0);
    return (total / ratings.length).toFixed(1);
}

// الحصول على أيقونة النجوم
function getStarsIcon(rating) {
    const stars = {
        1: '⭐☆☆☆☆',
        2: '⭐⭐☆☆☆', 
        3: '⭐⭐⭐☆☆',
        4: '⭐⭐⭐⭐☆',
        5: '⭐⭐⭐⭐⭐'
    };
    return stars[rating] || '⭐⭐⭐☆☆';
}

module.exports = {
    name: 'عرض',
    aliases: ['عرض التقييمات', 'ratings', 'التقييمات'],
    category: 'البوت',
    desc: '📊 عرض تقييمات البوت والإحصائيات',
    
    execute: async function({ gintoki, m, chatId, gintokireply, isOwner }) {

        // 🧠 فحص وضع التطوير
        try {
            const devDataPath = path.join(DATA_DIR, 'devmode.json');
            if (fs.existsSync(devDataPath)) {
                const devData = JSON.parse(fs.readFileSync(devDataPath, 'utf8'));
                if (devData.active && !isOwner) {
                    return gintokireply("⚙️ البوت حالياً في *وضع التطوير*، الأوامر متاحة فقط للمالك 👑");
                }
            }
        } catch (error) {
            console.log("⚠️ ملف devmode.json غير موجود أو فيه خطأ");
        }

        try {
            // 🔄 إرسال رد بالبداية
            await gintoki.sendMessage(chatId, { react: { text: "⏳", key: m.key } });
            
            const ratings = getRatings();
            const average = getAverageRating();
            const totalRatings = ratings.length;
            
            if (totalRatings === 0) {
                await gintoki.sendMessage(chatId, { react: { text: "📭", key: m.key } });
                return gintokireply(`📊 *تقييمات البوت*\n\n📭 لا توجد تقييمات حتى الآن!\n\n⭐ كن أول من يقيم البوت باستخدام:\n*.تقييم 5*\n\n*منوࢪين 🤍*`);
            }
            
            let message = `📊 *تقييمات البوت*\n\n`;
            message += `⭐ *المتوسط العام:* ${average}/5\n`;
            message += `👥 *عدد المقيمين:* ${totalRatings}\n\n`;
            
            // إحصائيات التقييمات
            const ratingCounts = {1:0, 2:0, 3:0, 4:0, 5:0};
            ratings.forEach(r => ratingCounts[r.rating]++);
            
            message += `📈 *الإحصائيات:*\n`;
            for (let i = 5; i >= 1; i--) {
                const percentage = totalRatings > 0 ? ((ratingCounts[i] / totalRatings) * 100).toFixed(1) : 0;
                const bar = '█'.repeat(Math.round(percentage / 10)) + '░'.repeat(10 - Math.round(percentage / 10));
                message += `${getStarsIcon(i)}: ${bar} ${percentage}% (${ratingCounts[i]})\n`;
            }
            
            message += `\n🎯 *آخر 8 تقييمات:*\n\n`;
            
            // عرض آخر 8 تقييمات
            const recentRatings = ratings.slice(-8).reverse();
            
            recentRatings.forEach((rate, index) => {
                const stars = getStarsIcon(rate.rating);
                const date = new Date(rate.date).toLocaleDateString('ar-SA');
                message += `${index + 1}. ${rate.userName}\n`;
                message += `   ${stars} (${rate.rating}/5)\n`;
                message += `   📅 ${date}\n`;
                if (rate.comment && rate.comment.trim() !== '') {
                    message += `   💬 ${rate.comment}\n`;
                }
                message += `\n`;
            });
            
            // معلومات إضافية
            message += `🔍 *معلومات سريعة:*\n`;
            message += `• أعلى تقييم: ${Math.max(...ratings.map(r => r.rating))}/5 ⭐\n`;
            message += `• أحدث تقييم: ${new Date(ratings[ratings.length-1].date).toLocaleDateString('ar-SA')}\n`;
            message += `• للتقييم: *.تقييم 5*\n\n`;
            
            message += `*منوࢪين 🤍*`;

            // ✅ إرسال النتيجة النهائية
            await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
            
            return gintokireply(message);

        } catch (error) {
            console.error("❌ خطأ في أمر العرض:", error);
            await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
            
            let errorMessage = `❌ *حصل خطأ أثناء جلب التقييمات*\n\n`;
            errorMessage += `🔧 *السبب:* ${error.message || 'خطأ غير معروف'}\n`;
            errorMessage += `\n⚠️ *تأكد من وجود ملف التقييمات*`;
            
            return gintokireply(errorMessage);
        }
    }
};