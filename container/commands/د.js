// commands/anime.js

const animeQuestions = [
  { q: "من هو كابتن طاقم قبعة القش في ون بيس؟", options: { a: "زورو", b: "لوفي", c: "سانجي" }, answer: "b" },
  { q: "من هو قاتل عائلة تانجيرو في قاتل الشياطين؟", options: { a: "موزان", b: "رينغوكو", c: "زينتسو" }, answer: "a" },
  { q: "من هو بطل أنمي ناروتو؟", options: { a: "ساسكي", b: "كاكاشي", c: "ناروتو" }, answer: "c" },
  { q: "ما هي قدرة لوفي الأساسية؟", options: { a: "النار", b: "المطاط", c: "البرق" }, answer: "b" },
  { q: "من هو بطل أنمي ديث نوت؟", options: { a: "إل", b: "لايت", c: "ريوك" }, answer: "b" },
  { q: "ما اسم قرية ناروتو؟", options: { a: "كونوها", b: "ساند", c: "ميست" }, answer: "a" },
  { q: "من هو صديق غوكو الأقرب؟", options: { a: "فيجيتا", b: "كريلين", c: "بيكولو" }, answer: "b" },
  { q: "في أنمي ون بيس، من أكل فاكهة النار؟", options: { a: "إيس", b: "سابو", c: "لوفي" }, answer: "a" },
  { q: "من هو والد إرين في هجوم العمالقة؟", options: { a: "زيك", b: "غريشا", c: "ليفاي" }, answer: "b" },
  { q: "من هو الشينيغامي الذي أعطى مذكرة الموت؟", options: { a: "ريوك", b: "ريم", c: "شين" }, answer: "a" },
  { q: "من هو كاجي قرية الرمال؟", options: { a: "جارا", b: "كاكاشي", c: "إيتاتشي" }, answer: "a" },
  { q: "من هو أول عملاق تم كشف هويته؟", options: { a: "راينر", b: "آني", c: "بيرتولت" }, answer: "b" },
  { q: "في أنمي دراغون بول، من أول شخص يستخدم السوبر سايان؟", options: { a: "غوهان", b: "غوكو", c: "فيجيتا" }, answer: "b" },
  { q: "من هو معلم لوفي في تدريب السنتين؟", options: { a: "شانكس", b: "غارب", c: "رايلي" }, answer: "c" },
  { q: "من هو قائد فرقة الكابتن ليفاي؟", options: { a: "هانجي", b: "ليفاي", c: "إيروين" }, answer: "b" },
  { q: "في أنمي ناروتو، من هو أخ إيتاتشي؟", options: { a: "ساسكي", b: "ميناتو", c: "أوبيتو" }, answer: "a" },
  { q: "في فيري تيل، ما هي قوة ناتسو؟", options: { a: "النار", b: "الجليد", c: "الماء" }, answer: "a" },
  { q: "من هو مؤسس أكاديمية الأبطال في My Hero Academia؟", options: { a: "أول مايت", b: "نيزوكو", c: "نيزو" }, answer: "c" },
  { q: "من هو قاتل إيس في ون بيس؟", options: { a: "كايدو", b: "أكاينو", c: "بيغ مام" }, answer: "b" },
  { q: "من هو أول شخص استخدم البياكوجان؟", options: { a: "هيناتا", b: "نيجي", c: "كينشين" }, answer: "b" },
  { q: "ما هو حلم سانجي؟", options: { a: "إيجاد البحر الأزرق الكامل", b: "أن يصبح أعظم طباخ", c: "الزواج من نامي" }, answer: "a" },
  { q: "من هو والد غوهان؟", options: { a: "غوكو", b: "فيجيتا", c: "كريلين" }, answer: "a" },
  { q: "في أنمي ون بيس، ما هو اسم سفينة طاقم لوفي؟", options: { a: "غوينغ ميري", b: "ساني غو", c: "أورنج باي" }, answer: "b" },
  { q: "من هو أول شخص عرف سر إرين في هجوم العمالقة؟", options: { a: "ميكاسا", b: "أرمين", c: "ليفاي" }, answer: "b" },
  { q: "من هو صديق تانجيرو المقرب؟", options: { a: "إينوسكي", b: "زينتسو", c: "ريو" }, answer: "b" },
  { q: "في ون بيس، من هو خصم لوفي في معركة إنيس لوبي؟", options: { a: "كروكودايل", b: "روب لوتشي", c: "أكاينو" }, answer: "b" },
  { q: "من هو أول من حمل لقب الهوكاجي؟", options: { a: "هاشيرا", b: "مادارا", c: "توبيراما" }, answer: "a" },
  { q: "من هو أقوى سايان في دراغون بول سوبر؟", options: { a: "فيجيتا", b: "غوكو", c: "بيروس" }, answer: "b" },
  { q: "من هو معلم ساسكي بعد خروجه من القرية؟", options: { a: "أوروتشيمارو", b: "كاكاشي", c: "إيتاتشي" }, answer: "a" },
  { q: "في ون بيس، من هو أمير الجراند لاين؟", options: { a: "سابو", b: "لوفي", c: "تيتش" }, answer: "a" },
  { q: "من هو بطل أنمي ون بنش مان؟", options: { a: "جينوس", b: "سايتاما", c: "سونغ" }, answer: "b" },
  { q: "من هو مؤلف مذكرة الموت؟", options: { a: "ريوك", b: "لايت", c: "نيكيتا" }, answer: "b" },
  { q: "من هو قائد طاقم اللحية البيضاء؟", options: { a: "اللحية البيضاء", b: "تيتش", c: "أكاينو" }, answer: "a" },
  { q: "من هو أول شخص واجه لوفي بعد مغادرته الجزيرة؟", options: { a: "كوبي", b: "ألفيدا", c: "شانكس" }, answer: "b" },
  { q: "من هو بطل أنمي دكتور ستون؟", options: { a: "سينكو", b: "كروما", c: "جين" }, answer: "a" },
  { q: "من الذي ساعد لوفي في أرخبيل شابوندي؟", options: { a: "رايلي", b: "شانكس", c: "سابو" }, answer: "a" },
  { q: "في أنمي ناروتو، من هو أول شخص استخدم الرسنغان؟", options: { a: "ميناتو", b: "ناروتو", c: "كاكاشي" }, answer: "a" },
  { q: "في ديث نوت، ما هو اسم الفتاة التي تحب لايت؟", options: { a: "ميسا", b: "ساكورا", c: "يوكي" }, answer: "a" },
  { q: "من هو القائد الأعلى للكشافة في هجوم العمالقة؟", options: { a: "ليفاي", b: "إيروين", c: "هانجي" }, answer: "b" },
  { q: "في ون بيس، من هو الشخص الذي أعطى لوفي قبعة القش؟", options: { a: "شانكس", b: "رايلي", c: "سابو" }, answer: "a" },
  { q: "من هو أول عدو واجه غوكو في دراغون بول؟", options: { a: "يامشا", b: "بيكولو", c: "بولما" }, answer: "a" },
  { q: "في فيري تيل، من هي أفضل صديقة لناتسو؟", options: { a: "لوسي", b: "إيرزا", c: "ويندي" }, answer: "a" },
  { q: "في ون بيس، ما هو هدف لوفي النهائي؟", options: { a: "أن يصبح قرصاناً غنياً", b: "أن يصبح ملك القراصنة", c: "أن يجد جزيرة وانو" }, answer: "b" },
  { q: "من هو قائد فرقة الأكاديمية في بوكو نو هيرو؟", options: { a: "أول مايت", b: "إيزاوا", c: "إنجينيم" }, answer: "b" },
  { q: "من هو والد فيجيتا؟", options: { a: "كينغ فيجيتا", b: "باردوك", c: "غوكو" }, answer: "a" },
  { q: "في ناروتو، من هو صاحب عين الشارينغان المزدوجة؟", options: { a: "مادارا", b: "إيتاتشي", c: "أوبيتو" }, answer: "a" },
  { q: "في ديث نوت، من هو أول من شك في لايت؟", options: { a: "إل", b: "ماتسودا", c: "نيار" }, answer: "a" },
  { q: "من هو أول شخص واجه تانجيرو في قتاله ضد الشياطين؟", options: { a: "نيزوكو", b: "شيطان الجبل", c: "موزان" }, answer: "b" },
  { q: "من هو الخصم النهائي لغوكو في دراغون بول زد؟", options: { a: "سيل", b: "ماجن بوو", c: "فريزا" }, answer: "b" },
  { q: "في ون بيس، ما هو شعار طاقم لوفي؟", options: { a: "جمجمة بقبعة قش", b: "جمجمة بسيفين", c: "جمجمة بجناحين" }, answer: "a" }
];

let currentQuestion = {};
let answeredUsers = {};

module.exports = {
  name: "د",
  aliases: ["anime", "quiz"],
  category: "العاب",
  desc: "لعبة أسئلة أنمي 🎌",

  execute: async function (ctx) {
    const { gintoki, chatId, gintokireply } = ctx;

    if (currentQuestion[chatId]) {
      return gintokireply("❗ هناك سؤال لم يُجب عليه بعد! أجب عليه أولاً.");
    }

    const random = animeQuestions[Math.floor(Math.random() * animeQuestions.length)];
    currentQuestion[chatId] = random;
    answeredUsers[chatId] = [];

    const questionText = `🎌 *سؤال أنمي جديد!* 🎌\n\n❓ ${random.q}\n\n🅐 ${random.options.a}\n🅑 ${random.options.b}\n🅒 ${random.options.c}\n\n✍️ أرسل حرف الجواب (A, B, C)`;

    await gintoki.sendMessage(chatId, { text: questionText });
  },

  onMessage: async (ctx) => {
    const { m, senderId, chatId, gintoki } = ctx;
    if (!currentQuestion[chatId]) return;

    const userAnswer = (m.text || "").trim().toLowerCase();
    const validAnswers = ["a", "b", "c"];
    if (!validAnswers.includes(userAnswer)) return;

    const correctAnswer = currentQuestion[chatId].answer;

    if (userAnswer === correctAnswer) {
      await gintoki.sendMessage(chatId, {
        text: `✅ *إجابة صحيحة!* 🎉 مبروك <@${senderId.split("@")[0]}>`,
        mentions: [senderId],
      });
      delete currentQuestion[chatId];
    } else {
      await gintoki.sendMessage(chatId, {
        text: `❌ خطأ يا <@${senderId.split("@")[0]}> 😅`,
        mentions: [senderId],
      });
    }
  },
};