// يبغى مكتبة الملفات والمسارات
const fs = require('fs');
const path = require('path');

// دالة تمسح اللي بالدليل (المجلد)
function clearDirectory(dirPath) {
    try {
        // يتأكد الدليل موجود ولا لا
        if (!fs.existsSync(dirPath)) {
            return { success: false, m: `، الدليل ذا ما هو موجود: ${dirPath}` };
        }
        // يجيب كل الملفات اللي بالدليل
        const files = fs.readdirSync(dirPath);
        let deletedCount = 0;
        // يمر على كل ملف ويمسحه
        for (const file of files) {
            try {
                const filePath = path.join(dirPath, file);
                fs.unlinkSync(filePath);
                deletedCount++;
            } catch (err) {
                console.error(`يا شيخ، ما قدرت امسح الملف ${file}:`, err);
            }
        }
        // رجعنا كم ملف مسحنا واسم الدليل
        return { success: true, m: `مسحت لك ${deletedCount} ملف في ${path.basename(dirPath)}`, count: deletedCount };
    } catch (error) {
        console.error('فيه مشكلة بالمسح:', error);
        return { success: false, m: ` ما قدرت امسح الملفات في ${path.basename(dirPath)}`, error: error.m };
    }
}

// دالة تمسح الدليل المؤقت (tmp) و (temp)
async function clearTmpDirectory() {
    const tmpDir = path.join(process.cwd(), 'tmp');
    const tempDir = path.join(process.cwd(), 'temp');
    const results = [];
    // امسح الدليلين
    results.push(clearDirectory(tmpDir));
    results.push(clearDirectory(tempDir));
    // نشوف نجحنا في كل شي ولا لا
    const success = results.every(r => r.success);
    // نحسب كم ملف مسحنا كله
    const totalDeleted = results.reduce((sum, r) => sum + (r.count || 0), 0);
    // نجمع الرسايل كلها
    const m = results.map(r => r.m).join(' | ');
    // رجعنا النتيجة
    return { success, m, count: totalDeleted };
}

// دالة تشغل المسح التلقائي
function startAutoClear() {
    // امسح اول مرة
    clearTmpDirectory().then(result => {
        if (!result.success) {
            console.error(`[مسح تلقائي] ${result.m}`);
        }
    });

    // شغل المسح كل 6 ساعات
    setInterval(async () => {
        const result = await clearTmpDirectory();
        if (!result.success) {
            console.error(`[مسح تلقائي] ${result.m}`);
        }
    }, 6 * 60 * 60 * 1000);
}

// شغل المسح التلقائي
startAutoClear();

// تصدير الأمر عشان البوت يستخدمه
module.exports = {
    name: 'تخفيف', // 
    aliases: ['تخقيف'], // أسماء بديلة
    premium: true, // لازم يكون عنده اشتراك مميز عشان يستخدمه
    category: 'البوت', // 
    execute: async function({ gintoki, chatId, m: msg, gintokireply }) {
        try {
            // امسح الملفات المؤقتة
            const result = await clearTmpDirectory();
            
            // اذا نجحنا نرسل رسالة نجاح
            if (result.success) {
                await gintokireply(`✅ ${result.m}`); // تم التخفيف بنجاح
            } else {
                // اذا فشلنا نرسل رسالة فشل
                await gintokireply(`❌ ${result.m}`); // ما قدرنا نخفف
            }

        } catch (error) {
            console.error('فيه مشكلة بأمر التخفيف:', error);
            await gintokireply('❌ ما قدرت امسح الملفات المؤقتة!'); // فيه مشكلة 
        }
    }
};
