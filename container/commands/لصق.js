const fs = require("fs");
const path = require("path");
const axios = require("axios");

const SAVE_PATH = path.join(__dirname, "../data/group_copy.json");

module.exports = {
  name: "لصق",
  aliases: ["paste"],
  category: "جروبات",
  desc: "📌 لصق معلومات الجروب من النسخة المحفوظة",

  execute: async function ({ gintoki, chatId, m, gintokireply, isGroup }) {
    try {
      if (!isGroup)
        return gintokireply("❌ هذا الأمر يعمل داخل الجروبات فقط.");

      if (!fs.existsSync(SAVE_PATH))
        return gintokireply("⚠️ لا يوجد ملف نسخة محفوظة.\nاستخدم `.نسخ` أولاً.");

      const data = JSON.parse(fs.readFileSync(SAVE_PATH));

      const { name, desc, photo } = data;

      if (!name && !desc && !photo)
        return gintokireply("⚠️ الملف لا يحتوي بيانات صالحة!");

      // تغيير الاسم
      if (name) {
        try {
          await gintoki.groupUpdateSubject(chatId, name);
        } catch (e) {
          console.log("Error Name:", e.message);
        }
      }

      // تغيير الوصف
      if (desc) {
        try {
          await gintoki.groupUpdateDescription(chatId, desc);
        } catch (e) {
          console.log("Error Desc:", e.message);
        }
      }

      // تغيير صورة الجروب
      if (photo) {
        try {
          const img = (await axios.get(photo, { responseType: "arraybuffer" })).data;
          await gintoki.updateProfilePicture(chatId, img);
        } catch (e) {
          console.log("Error Photo:", e.message);
        }
      }

      return gintokireply("📌✔️ *تم اللصق بنجاح!*");

    } catch (err) {
      console.error("❌ Error in لصق:", err);
      return gintokireply("⚠️ حدث خطأ أثناء اللصق.");
    }
  },
};