// plugins/زواج.js
const fs = require("fs");
const path = require("path");

const marriageFile = path.join(__dirname, "../data/marriage.json");
const IMAGE_URL = "https://files.catbox.moe/y8np56.jpg";

if (!fs.existsSync(marriageFile)) {
  fs.mkdirSync(path.dirname(marriageFile), { recursive: true });
  fs.writeFileSync(marriageFile, JSON.stringify({}, null, 2));
}

module.exports = {
  name: "زواج",
  command: "زواج",
  category: "تسلية",

  execute: async ({ gintoki, chatId, m }) => {
    try {
      let marriage = JSON.parse(fs.readFileSync(marriageFile));

      const mentioned = m?.message?.extendedTextMessage?.contextInfo?.mentionedJid;
      const user = m.sender;

      if (!mentioned || mentioned.length === 0)
        return gintoki.sendMessage(chatId, { text: "❗ لازم تمنشن الشخص\nمثال:\n`.زواج @الشخص`" });

      const partner = mentioned[0];

      if (user === partner)
        return gintoki.sendMessage(chatId, { text: "❗ ما تتزوج نفسك 😂🔥" });

      if (!marriage[user]) marriage[user] = [];
      if (!marriage[partner]) marriage[partner] = [];

      if (marriage[user].length >= 4)
        return gintoki.sendMessage(chatId, { text: "❗ ما تقدر تتزوج أكثر من 4!" });

      if (marriage[partner].length >= 4)
        return gintoki.sendMessage(chatId, {
          text: `❗ @${partner.split("@")[0]} عنده/عندها 4 زوجات`,
          mentions: [partner]
        });

      if (marriage[user].includes(partner))
        return gintoki.sendMessage(chatId, { text: "❗ أنت متزوج منه أصلاً 😂" });

      marriage[user].push(partner);
      marriage[partner].push(user);

      fs.writeFileSync(marriageFile, JSON.stringify(marriage, null, 2));

      const wifeNumber = marriage[user].length;
      const rank = ["الأولى", "الثانية", "الثالثة", "الرابعة"];
      const wifeLabel = rank[wifeNumber - 1];

      await gintoki.sendMessage(chatId, {
        image: { url: IMAGE_URL },
        caption:
          `💍✨ مبرووووك ✨💍\n\n` +
          `❤️ @${user.split("@")[0]} تزوج @${partner.split("@")[0]}\n` +
          `👰‍♀️ هذه زوجته *${wifeLabel}* ❤️`,
        mentions: [user, partner]
      });

    } catch (err) {
      console.log("Marriage Error:", err);
    }
  }
};