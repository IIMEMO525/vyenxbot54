// commands/adminmode.js

const fs = require('fs');

const path = require('path');

// مسار ملف الحالة

const DATA_PATH = path.join(__dirname, '..', 'data');

const FILE = path.join(DATA_PATH, 'adminmode.json');

// تأكد من وجود الملف

if (!fs.existsSync(DATA_PATH)) fs.mkdirSync(DATA_PATH, { recursive: true });

if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify({ status: "off" }, null, 2));

// دالة قراءة الحالة الحالية

function getMode() {

    const data = JSON.parse(fs.readFileSync(FILE));

    return data.status || "off";

}

// دالة تغيير الحالة

function setMode(status) {

    fs.writeFileSync(FILE, JSON.stringify({ status }, null, 2));

}

// الأمر

module.exports = {

    command: ["مشرف"],

    description: "تفعيل أو تعطيل وضع المشرفين فقط",

    category: "التحكم",

    async execute(sock, msg, args, reply) {

        const sender = msg.key.participant || msg.key.remoteJid;

        const text = (args[0] || "").toLowerCase();

        // التحقق من المالك فقط

        const config = require('../config');

        const cleanSender = sender.replace(/[^0-9]/g, "");

        if (String(config.ownerNumber) !== cleanSender) {

            return reply("❌ فقط صاحب البوت يقدر يتحكم بهذا الأمر!");

        }

        if (text === "اون" || text === "on") {

            setMode("on");

            return reply("✅ تم تفعيل وضع المشرفين فقط.\nالآن فقط مشرفي القروب يقدرون يستخدمون الأوامر الإدارية.");

        } else if (text === "اوف" || text === "off") {

            setMode("off");

            return reply("✅ تم تعطيل وضع المشرفين فقط.\nالآن الكل يقدر يستخدم الأوامر الإدارية.");

        } else {

            const current = getMode() === "on" ? "مفعل ✅" : "متوقف ❌";

            return reply(`⚙️ حالة وضع المشرفين حاليًا: ${current}\nاستخدم: .مشرف اون أو .مشرف اوف`);

        }

    },

    getMode,

};