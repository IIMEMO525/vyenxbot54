// name: '../lib/isOwner',

const fs = require('fs');

const path = require('path');

const settings = require('../settings');

// 🔹 الأرقام الأساسية للمالكين

const backupOwners = ["966553357953", "962786444223","212697095182"];

// 🔹 تحويل أي قيمة إلى مصفوفة JID

const toJidArray = data => {

  if (!data) return backupOwners.map(num => `${num}@s.whatsapp.net`);

  return [].concat(data).map(num => `${num}@s.whatsapp.net`);

};

// 🔹 قراءة JSON بأمان مع fallback

const readJsonSafe = (filePath) => {

  try {

    const fullPath = path.resolve(filePath);

    if (!fs.existsSync(fullPath)) return backupOwners;

    const raw = fs.readFileSync(fullPath, 'utf-8');

    const data = JSON.parse(raw);

    return Array.isArray(data) && data.length > 0 ? data : backupOwners;

  } catch {

    return backupOwners;

  }

};

// 🔹 حفظ JSON بأمان

const saveJson = (filePath, data) => {

  const fullPath = path.resolve(filePath);

  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf-8');

};

// 🔹 مسارات الملفات

const ownerFile = path.join(__dirname, '../data/owner.json');

const premiumFile = path.join(__dirname, '../data/premium.json');

// 🔹 تحميل الأرقام

let ownerJids = toJidArray(readJsonSafe(ownerFile));

let premiumJids = toJidArray(readJsonSafe(premiumFile));

// 🔹 مالك البوت الرئيسي من settings أو من backupOwners

const mainOwnerJid = settings.ownerNumber

  ? `${settings.ownerNumber}@s.whatsapp.net`

  : `${backupOwners[0]}@s.whatsapp.net`;

// 🔹 دوال التحقق

const isMainOwner = senderId =>

  backupOwners.map(num => `${num}@s.whatsapp.net`).includes(senderId) ||

  senderId === mainOwnerJid;

const isOwner = senderId => ownerJids.includes(senderId) || isMainOwner(senderId);

const isPremium = senderId => premiumJids.includes(senderId) || isOwner(senderId);

// 🔹 إضافة مالك جديد

const addOwner = (targetId) => {

  const jid = targetId;

  if (!ownerJids.includes(jid)) {

    ownerJids.push(jid);

    saveJson(ownerFile, ownerJids.map(j => j.replace('@s.whatsapp.net','')));

  }

};

// 🔹 إضافة بريميوم جديد

const addPremium = (targetId) => {

  const jid = targetId;

  if (!premiumJids.includes(jid)) {

    premiumJids.push(jid);

    saveJson(premiumFile, premiumJids.map(j => j.replace('@s.whatsapp.net','')));

  }

};

module.exports = {

  isMainOwner,

  isOwner,

  isPremium,

  addOwner,

  addPremium

}; 