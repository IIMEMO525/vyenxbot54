const fs = require('fs'); // هذا عشان نقرا ونكتب ملفات
const path = require('path'); // هذا عشان نعرف وين مكان الملفات

// ايموجي الانتظار، يعني البوت يحطه لما تنطلب منه شغلة
const commandEmojis = ['⏳', '😉']; 
// مكان الملف اللي بنحفظ فيه حالة الرياكشن التلقائي (شغال ولا طافي)
const USER_GROUP_DATA = path.join(__dirname, '../data/userGroupData.json');

// دالة عشان تحمل حالة الرياكشن التلقائي من الملف
function loadAutoReactionState() {
    try {
        if (fs.existsSync(USER_GROUP_DATA)) { // اذا الملف موجود
            const data = JSON.parse(fs.readFileSync(USER_GROUP_DATA)); // اقرا الملف وحوله لجيسون
            return data.autoReaction || false; // رجع قيمة الرياكشن التلقائي، واذا ما فيه رجع "لا" (false)
        }
    } catch (error) {
        console.error('Error loading auto-reaction state:', error); // اذا صار فيه مشكلة، اطبعها في الكونسول
    }
    return false; // اذا ما لقينا الملف ولا قدرنا نقراه، رجع "لا"
}

// دالة عشان تحفظ حالة الرياكشن التلقائي في الملف
function saveAutoReactionState(state) {
    try {
        const data = fs.existsSync(USER_GROUP_DATA) // اذا الملف موجود
            ? JSON.parse(fs.readFileSync(USER_GROUP_DATA)) // اقراه وحوله لجيسون
            : { groups: [], chatbot: {} }; // اذا مو موجود، سوي اوبجكت جديد فاضي

        data.autoReaction = state; // عدل قيمة الرياكشن التلقائي
        fs.writeFileSync(USER_GROUP_DATA, JSON.stringify(data, null, 2)); // اكتب الاوبجكت في الملف بصيغة جيسون مرتبة
    } catch (error) {
        console.error('Error saving auto-reaction state:', error); // اذا صار فيه مشكلة، اطبعها في الكونسول
    }
}

// هنا نخزن حالة الرياكشن التلقائي (شغال ولا طافي)
let isAutoReactionEnabled = loadAutoReactionState(); // اول ما يشتغل الكود، حمل الحالة من الملف

function getRandomEmoji() {
    return commandEmojis[0]; // رجع الايموجي حق الانتظار (اللي هو الوحيد الموجود)
}

// دالة عشان نضيف الرياكشن على الرسالة
async function addCommandReaction(sock, message) {
    try {
        if (!isAutoReactionEnabled || !message?.key?.id) return; // اذا الرياكشن التلقائي طافي، او الرسالة ما فيها معرف، لا تسوي شي

        const emoji = getRandomEmoji(); // جيب الايموجي
        await sock.sendMessage(message.key.remoteJid, { // ارسل الرياكشن
            react: {
                text: emoji, // الايموجي اللي بنحطه
                key: message.key // معلومات الرسالة اللي بنحط عليها الرياكشن
            }
        });
    } catch (error) {
        console.error('Error adding command reaction:', error); // اذا صار فيه مشكلة، اطبعها في الكونسول
    }
}

// دالة عشان نتعامل مع الامر حق تشغيل واطفاء الرياكشن التلقائي (.areact)
async function handleAreactCommand(sock, chatId, message, isOwner) {
    try {
        if (!isOwner) { // اذا اللي يبي يشغل او يطفي الامر مو المالك
            await sock.sendMessage(chatId, { // ارسل له رسالة
                text: '❌ هذا الامر بس للمالك!', // "يا حبيبي هذا الامر حق الكبار بس"
                quoted: message // رد على رسالته
            });
            return; // وقف هنا
        }

        const args = message.message?.conversation?.split(' ') || []; // قسم الرسالة عشان نعرف وش يبي (on ولا off)
        const action = args[1]?.toLowerCase(); // جيب الكلمة الثانية في الرسالة وحولها لحروف صغيرة

        if (action === 'تشغيل') { // اذا يبي يشغل
            isAutoReactionEnabled = true; // شغل الرياكشن التلقائي
            saveAutoReactionState(true); // احفظ الحالة في الملف
            await sock.sendMessage(chatId, { // ارسل له رسالة
                text: '✅ تم تفعيل الرياكشنات التلقائية عالميا', // "ابشر طال عمرك، فعلنا لك الرياكشنات"
                quoted: message // رد على رسالته
            });
        } else if (action === 'تعطيل') { // اذا يبي يطفي
            isAutoReactionEnabled = false; // طفي الرياكشن التلقائي
            saveAutoReactionState(false); // احفظ الحالة في الملف
            await sock.sendMessage(chatId, { // ارسل له رسالة
                text: '✅ تم تعطيل الرياكشنات التلقائية عالميا', // "ابشر طال عمرك، طفينا لك الرياكشنات"
                quoted: message // رد على رسالته
            });
        } else { // اذا ما كتب لا on ولا off
            const currentState = isAutoReactionEnabled ? 'مفعله' : 'معطله'; // جيب الحالة الحالية
            await sock.sendMessage(chatId, { // ارسل له رسالة
                text: `الرياكشنات التلقائية حاليا ${currentState} عالميا.\n\nاستخدم:\n.ريكيشن تشغيل - لتفعيل الرياكشنات التلقائية\n.ريكيشن تعطيل - لتعطيل الرياكشنات التلقائية`, // "يا صاحبي، يا تشغل يا تطفي، لا تعلقنا"
                quoted: message // رد على رسالته
            });
        }
    } catch (error) {
        console.error('Error handling ريكيشن command:', error); // اذا صار فيه مشكلة، اطبعها في الكونسول
        await sock.sendMessage(chatId, { // ارسل له رسالة
            text: '❌ فيه مشكلة في التحكم في الرياكشنات التلقائية', // "يا عمي فيه مشكلة، مدري وش السالفة"
            quoted: message // رد على رسالته
        });
    }
}

module.exports = {
    addCommandReaction, // صدر الدالة حق اضافة الرياكشن
    handleAreactCommand // صدر الدالة حق التعامل مع الامر
};
