const fs = require("fs");
const path = require("path");

const savePath = "./data/groupCopy.json";

// إنشاء ملف التخزين إذا غير موجود
if (!fs.existsSync("./data")) fs.mkdirSync("./data");
if (!fs.existsSync(savePath)) fs.writeFileSync(savePath, JSON.stringify({}, null, 2));

module.exports = {
  name: "copy_group",
  command: ["نسخ", "لصق"],
  category: "الجروبات",
  desc: "نسخ ولصق إعدادات الجروب (الاسم - الوصف - الصورة)",

  execute: async function ({ gintoki, reply, command, m, from, isGroup }) {

    if (!isGroup) return reply("❌ هذا الأمر يعمل داخل الجروبات فقط.");

    const meta = await gintoki.groupMetadata(from);

    // ============ أمر النسخ =============
    if (command === "نسخ") {
      let groupData = {};

      // نسخ الاسم
      groupData.subject = meta.subject || "";

      // نسخ الوصف
      groupData.desc = meta.desc || "";

      // نسخ الصورة
      try {
        const pfp = await gintoki.profilePictureUrl(from, "image");
        groupData.photo = pfp;
      } catch {
        groupData.photo = null;
      }

      fs.writeFileSync(savePath, JSON.stringify(groupData, null, 2));

      return reply("📦 **تم نسخ إعدادات الجروب بنجاح!**\n✔ الاسم\n✔ الوصف\n✔ الصورة");
    }

    // ============ أمر اللصق =============
    if (command === "لصق") {
      const saved = JSON.parse(fs.readFileSync(savePath));

      if (!saved.subject && !saved.desc && !saved.photo)
        return reply("❌ لا توجد بيانات محفوظة. استخدم أمر: `.نسخ` أولاً");

      // تغيير الاسم
      if (saved.subject) {
        await gintoki.groupUpdateSubject(from, saved.subject).catch(() => {});
      }

      // تغيير الوصف
      if (saved.desc) {
        await gintoki.groupUpdateDescription(from, saved.desc).catch(() => {});
      }

      // تغيير الصورة
      if (saved.photo) {
        try {
          const imgBuffer = await fetch(saved.photo).then(res => res.buffer());
          await gintoki.updateProfilePicture(from, imgBuffer);
        } catch (e) {}
      }

      return reply("📥 **تم لصق إعدادات الجروب بالكامل!**\n✔ تم تعيين الاسم\n✔ تم تعيين الوصف\n✔ تم تعيين الصورة");
    }
  }
};