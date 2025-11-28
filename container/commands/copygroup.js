const fs = require("fs");
const path = require("path");
const axios = require("axios");

const SAVE_PATH = path.join(__dirname, "../data/group_copy.json");

const dataDir = path.join(__dirname, "../data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(SAVE_PATH)) fs.writeFileSync(SAVE_PATH, JSON.stringify({}, null, 2));

module.exports = {
  name: "copygroup",
  aliases: ["نسخ", "لصق"],
  category: "جروبات",
  desc: "نسخ ولصق اعدادات الجروب",

  execute: async ({ gintoki, chatId, m, gintokireply, command, isGroup }) => {
    try {
      if (!isGroup) return gintokireply("❌ هذا الأمر يعمل في الجروبات فقط.");

      // ------------------- نسخ -------------------
      if (command === "نسخ") {

        // اسم الجروب
        let groupName = "";
        try {
          groupName = (await gintoki.groupMetadata(chatId)).subject;
        } catch {
          groupName = "بدون اسم";
        }

        // وصف الجروب
        let groupDesc = "";
        try {
          groupDesc = (await gintoki.groupMetadata(chatId)).desc || "لا يوجد وصف";
        } catch {
          groupDesc = "لا يوجد وصف";
        }

        // صورة الجروب
        let groupPhoto = null;
        try {
          groupPhoto = await gintoki.profilePictureUrl(chatId, "image");
        } catch {
          groupPhoto = null;
        }

        fs.writeFileSync(
          SAVE_PATH,
          JSON.stringify(
            {
              name: groupName,
              desc: groupDesc,
              photo: groupPhoto,
            },
            null,
            2
          )
        );

        return gintokireply("📦✔️ تم نسخ معلومات الجروب بنجاح!");
      }

      // ------------------- لصق -------------------
      if (command === "لصق") {
        const data = JSON.parse(fs.readFileSync(SAVE_PATH));

        if (!data.name && !data.desc && !data.photo)
          return gintokireply("⚠️ لا يوجد شيء محفوظ. استخدم `.نسخ` أولاً.");

        // تغيير الاسم
        try {
          if (data.name) await gintoki.groupUpdateSubject(chatId, data.name);
        } catch {}

        // تغيير الوصف
        try {
          if (data.desc) await gintoki.groupUpdateDescription(chatId, data.desc);
        } catch {}

        // تغيير الصورة
        try {
          if (data.photo) {
            const img = await axios.get(data.photo, { responseType: "arraybuffer" });
            const buffer = Buffer.from(img.data);
            await gintoki.updateProfilePicture(chatId, buffer);
          }
        } catch {}

        return gintokireply("📥✔️ تم لصق إعدادات الجروب كاملة!");
      }

    } catch (err) {
      console.log("❌ Error in copygroup:", err);
      return gintokireply("⚠️ حدث خطأ أثناء التنفيذ.");
    }
  }
};