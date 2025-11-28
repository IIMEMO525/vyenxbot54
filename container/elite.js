const fs = require('fs');

const path = require('path');

const elitePath = path.join(__dirname, '../data/elite.json');

// إنشاء ملف التخزين إذا لم يوجد

if (!fs.existsSync(elitePath)) {

  fs.mkdirSync(path.dirname(elitePath), { recursive: true });

  fs.writeFileSync(elitePath, JSON.stringify([]));

}

// دالة جلب النخبة

function getEliteList() {

  return JSON.parse(fs.readFileSync(elitePath));

}

// حفظ القائمة

function saveEliteList(list) {

  fs.writeFileSync(elitePath, JSON.stringify(list, null, 2));

}

// فحص إن كان المستخدم نخبة

function isElite(id) {

  const list = getEliteList();

  return list.includes(id);

}

// إضافة نخبة

function addElite(id) {

  const list = getEliteList();

  if (!list.includes(id)) {

    list.push(id);

    saveEliteList(list);

  }

}

// إزالة نخبة

function removeElite(id) {

  const list = getEliteList().filter(x => x !== id);

  saveEliteList(list);

}

module.exports = { isElite, addElite, removeElite, getEliteList };