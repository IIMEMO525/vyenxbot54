let timeout = 60000;
let poin = 500;

module.exports = {
  name: 'عين',
  aliases: [],
  category: 'الألعاب',
  desc: 'لعبة تخمين الأعلام',
  execute: async function (ctx) {
    const { gintoki, m, chatId, gintokireply, usedPrefix: prefix, commandName: command } = ctx;

    // إنشاء التخزين المؤقت للجلسات
    if (!gintoki.tebakbendera) gintoki.tebakbendera = {};
    const id = chatId;

    // إذا في سؤال لسا ما انجاوب عليه
    if (id in gintoki.tebakbendera) {
      gintokireply('*⌬ ❛╏لم يتم الاجابة على السؤال بعد┃❌ ❯*', gintoki.tebakbendera[id][0]);
      return;
    }

    // جلب بيانات اللعبة من gist
    const src = await (await fetch('https://gist.githubusercontent.com/Kyutaka101/4e01c190b7d67225ad7a86d388eeedf6/raw/67f0de059cea4b965a3f3bf211c12fc9c48043e5/gistfile1.txt')).json();
    const json = src[Math.floor(Math.random() * src.length)];

    // الرسالة
    const caption = `*╭──『⛩️Gintoki』──╮*
*┆⏳ الوقت: ${(timeout / 1000).toFixed(2)} ثواني┇*
*┆💰 الجائزة: ${poin} نقاط┇*
*┆↩️ استخدم "انسحب" للانسحاب أو "تلميح" لطلب تلميح*
*╰──『⛩️Gintoki』──╯*`.trim();

    // حفظ اللعبة في التخزين المؤقت
    gintoki.tebakbendera[id] = [
      await gintoki.sendMessage(chatId, { image: { url: json.img }, caption }, { quoted: m }),
      json,
      poin,
      setTimeout(() => {
        if (gintoki.tebakbendera[id]) {
          gintokireply(`*❮ ⌛┇انتهي الوقت┇⌛❯*\n*❐↞┇الاجـابـة✅↞ ${json.name}┇*`, gintoki.tebakbendera[id][0]);
          delete gintoki.tebakbendera[id];
        }
      }, timeout)
    ];
  },

  // تقدر تضيف هنا استماع للرسائل لو تبي تعالج الإجابة
  onMessage: async (sak) => {
    const { m, chatId, senderId, gintoki, gintokireply, rawText } = sak;

    if (!gintoki.tebakbendera) return;
    if (!(chatId in gintoki.tebakbendera)) return;

    const room = gintoki.tebakbendera[chatId];
    if (!room) return;

    const json = room[1];
    const answer = json.name.toLowerCase();
    const body = (rawText || '').toLowerCase().trim();

    // إذا المستخدم كتب الإجابة
    if (body === answer) {
      clearTimeout(room[3]);
      gintokireply(`🎉 مبروك! الاجابة الصحيحة: *${json.name}* (+${room[2]} نقاط)`, room[0]);
      delete gintoki.tebakbendera[chatId];
    }
    // انسحاب
    else if (body === 'انسحب') {
      clearTimeout(room[3]);
      gintokireply(`❌ انسحبت. الاجابة الصحيحة كانت: *${json.name}*`, room[0]);
      delete gintoki.tebakbendera[chatId];
    }
    // تلميح
    else if (body === 'تلميح') {
      gintokireply(`💡 تلميح: ${json.name[0]}... (${json.name.length} أحرف)`, room[0]);
    }
  }
};