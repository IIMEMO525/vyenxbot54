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

// حفظ التقييم
function saveRating(userId, userName, rating, comment = '') {
    try {
        initRatingsFile();
        
        const data = JSON.parse(fs.readFileSync(RATINGS_FILE, 'utf8'));
        const existingIndex = data.ratings.findIndex(r => r.userId === userId);
        
        const ratingData = {
            userId,
            userName,
            rating,
            comment,
            date: new Date().toISOString()
        };
        
        if (existingIndex !== -1) {
            data.ratings[existingIndex] = ratingData;
        } else {
            data.ratings.push(ratingData);
        }
        
        fs.writeFileSync(RATINGS_FILE, JSON.stringify(data, null, 2));
        console.log(`✅ تم حفظ تقييم ${rating} نجوم من ${userName}`);
        return ratingData;
    } catch (error) {
        console.error('❌ خطأ في حفظ التقييم:', error);
        throw error;
    }
}

// ردود مختلفة لكل تقييم
function getRatingResponse(rating, userName) {
    const responses = {
        1: {
            stars: '⭐☆☆☆☆',
            title: '💔 تقييم ضعيف',
            message: `للأسف لم نلبي توقعاتك ${userName} 😔\nسنعمل على تحسين البوت ليقدم لك تجربة أفضل 🌹`
        },
        2: {
            stars: '⭐⭐☆☆☆', 
            title: '😐 تقييم مقبول',
            message: `شكراً لتقييمك ${userName} 🙏\nنعمل على تطوير البوت ليصبح أفضل 💪`
        },
        3: {
            stars: '⭐⭐⭐☆☆',
            title: '😊 تقييم جيد', 
            message: `شكراً لك ${userName} على التقييم 🌟\nنعدك بالمزيد من التطوير ✨`
        },
        4: {
            stars: '⭐⭐⭐⭐☆',
            title: '🔥 تقييم ممتاز',
            message: `واو! شكراً ${userName} 🌈\nتقييمك يشجعنا لنقدم الأفضل دائماً 🚀`
        },
        5: {
            stars: '⭐⭐⭐⭐⭐',
            title: '🎉 تقييم مذهل',
            message: `مذهل! ${userName} أنت رائع! 🌟\nشكراً لتقييمك المميز، هذا يحفزنا للأفضل 💫`
        }
    };
    
    return responses[rating] || responses[3];
}

module.exports = {
    name: 'تقييم',
    aliases: ['rate', 'rating'],
    category: 'البوت',
    desc: '⭐ تقييم البوت من 1 إلى 5 نجوم',
    
    execute: async function({ gintoki, m, chatId, args, senderId, gintokireply, isOwner }) {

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

        const rating = parseInt(args[0]);
        const comment = args.slice(1).join(' ') || '';
        
        if (!rating || rating < 1 || rating > 5) {
            await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
            return gintokireply(`⭐ *نظام التقييم*\n\nيرجى إدخال تقييم من 1 إلى 5 نجوم\n\n📋 الأمثلة:\n• *.تقييم 1* - ضعيف\n• *.تقييم 3* - جيد  \n• *.تقييم 5* - مذهل\n• *.تقييم 5 البوت رائع* - مع تعليق\n\n${'⭐'.repeat(5)}`);
        }

        try {
            // 🔄 إرسال رد بالبداية
            await gintoki.sendMessage(chatId, { react: { text: "⏳", key: m.key } });
            
            // الحصول على اسم المستخدم - الطريقة الصحيحة
            let userName = 'مستخدم';
            try {
                // محاولة الحصول على اسم المستخدم من الرسالة
                if (m.pushName) {
                    userName = m.pushName;
                } else if (m.sender && m.sender.name) {
                    userName = m.sender.name;
                }
            } catch (error) {
                console.log('⚠️ لم يتم الحصول على اسم المستخدم، استخدام الافتراضي');
            }
            
            // الحصول على الرد المناسب للتقييم
            const response = getRatingResponse(rating, userName);
            
            // حفظ التقييم
            saveRating(senderId, userName, rating, comment);
            
            // ✅ إرسال النتيجة النهائية
            await gintoki.sendMessage(chatId, { react: { text: "✅", key: m.key } });
            
            let resultMessage = `✨ *${response.title}*\n\n`;
            resultMessage += `📊 *التقييم:* ${response.stars}\n`;
            resultMessage += `👤 *المقيم:* ${userName}\n`;
            resultMessage += `💫 *الرسالة:* ${response.message}\n`;
            
            if (comment) {
                resultMessage += `\n💬 *تعليقك:* ${comment}\n`;
            }
            
            resultMessage += `\n✅ *تم حفظ تقييمك بنجاح!*\n`;
            resultMessage += `📈 *لعرض التقييمات:* .عرض\n\n`;
            resultMessage += `*منوࢪين 🤍*`;

            return gintokireply(resultMessage);

        } catch (error) {
            console.error("❌ خطأ في أمر التقييم:", error);
            await gintoki.sendMessage(chatId, { react: { text: "❌", key: m.key } });
            
            // رسالة خطأ مبسطة
            let errorMessage = `❌ *حصل خطأ أثناء حفظ التقييم*\n\n`;
            errorMessage += `🔧 *السبب:* ${error.message || 'خطأ غير معروف'}\n`;
            errorMessage += `\n⚠️ *حاول مرة أخرى*`;
            
            return gintokireply(errorMessage);
        }
    }
};