const fs = require("fs");
const path = require("path");
const axios = require("axios");

const SAVE_PATH = path.join(__dirname, "../data/group_copy.json");

// إنشاء مجلد data إذا غير موجود
if (!fs.existsSync(path.join(__dirname, "../data"))) {
  fs.mkdirSync(path.join(__dirname, "../data"), { recursive: true });
}

// إنشاء ملف إن ما كان موجود
if (!fs.existsSync(SAVE_PATH)) {
  fs.writeFileSync(SAVE_PATH, JSON.stringify({}, null, 2));
}

module.exports = {
  name: "نسخ",
  aliases: ["copy"],
  category: "جروبات",
  desc: "📦 نسخ معلومات الجروب (اسم + وصف + صورة)",

  execute: async function ({ gintoki, chatId, m, gintokireply, isGroup }) {
    try {
      if (!isGroup)
        return gintokireply("❌ هذا الأمر يعمل داخل الجروبات فقط.");

      // جلب معلومات الجروب
      let meta;
      try {
        meta = await gintoki.groupMetadata(chatId);
      } catch (e) {
        return gintokireply("⚠️ فشل في جلب معلومات الجروب.");
      }

      const groupName = meta.subject || "بدون اسم";
      const groupDesc = meta.desc || "لا يوجد وصف";

      // صورة الجروب
      let photo = null;
      try {
        photo = await gintoki.profilePictureUrl(chatId, "image");
      } catch {
        photo = null;
      }

      // تخزين البيانات
      fs.writeFileSync(
        SAVE_PATH,
        JSON.stringify(
          {
            name: groupName,
            desc: groupDesc,
            photo: photo,
          },
          null,
          2
        )
      );

      return gintokireply("📦✔️ *تم نسخ معلومات الجروب بنجاح!*");

    } catch (err) {
      console.log("❌ Error in نسخ:", err);
      return gintokireply("⚠️ حدث خطأ أثناء النسخ.");
    }
  },
};