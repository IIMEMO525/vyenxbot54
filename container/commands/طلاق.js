// plugins/طلاق.js
const fs = require("fs");
const path = require("path");

const marriageFile = path.join(__dirname, "../data/marriage.json");

module.exports = {
  name: "طلاق",
  command: "طلاق",
  category: "تسلية",

  execute: async ({ gintoki, chatId, m }) => {
    try {
      let marriage = JSON.parse(fs.readFileSync(marriageFile));

      const mentioned = m?.message?.extendedTextMessage?.contextInfo?.mentionedJid;
      const user = m.sender;

      if (!mentioned || mentioned.length === 0)
        return gintoki.sendMessage(chatId, { text: "❗ لازم تمنشن الشخص\nمثال:\n`.طلاق @الشخص`" });

      const partner = mentioned[0];

      if (!marriage[user] || !marriage[user].includes(partner))
        return gintoki.sendMessage(chatId, {
          text: `❗ أنت مو متزوج من @${partner.split("@")[0]}`,
          mentions: [partner]
        });

      // إزالة الشريكين من بعض
      marriage[user] = marriage[user].filter(p => p !== partner);
      marriage[partner] = marriage[partner].filter(p => p !== user);

      // إذا أصبح الشخص بلا زوجات نحذف اسمه
      if (marriage[user].length === 0) delete marriage[user];
      if (marriage[partner].length === 0) delete marriage[partner];

      fs.writeFileSync(marriageFile, JSON.stringify(marriage, null, 2));

      await gintoki.sendMessage(chatId, {
        text: `💔 تم الطلاق!\n\n@${user.split("@")[0]} طلق @${partner.split("@")[0]} 😭`,
        mentions: [user, partner]
      });

    } catch (err) {
      console.log("Divorce Error:", err);
    }
  }
};