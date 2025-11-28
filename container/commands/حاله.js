const fs = require('fs');
const path = require('path');
const axios = require('axios');

function formatJid(number) {
  if (!number) return null;
  let cleaned = ('' + number).replace(/\D/g, '');
  if (!cleaned) return null;
  if (cleaned.startsWith('0')) cleaned = cleaned.substring(1);
  return `${cleaned}@s.whatsapp.net`;
}

// خريطة بسيطة لتحويل mime => امتداد
const mimeToExt = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/wav': '.wav',
  'application/pdf': '.pdf'
};

async function downloadToFile(url, destPath) {
  const writer = fs.createWriteStream(destPath);
  const res = await axios.get(url, { responseType: 'stream', timeout: 20000 });
  // احفظ نوع المحتوى لو احتجنا
  const contentType = res.headers['content-type'] || '';
  await new Promise((resolve, reject) => {
    res.data.pipe(writer);
    let error = null;
    writer.on('error', err => {
      error = err;
      writer.close();
      reject(err);
    });
    writer.on('close', () => {
      if (!error) resolve();
    });
  });
  return { path: destPath, contentType };
}

module.exports = {
  name: 'حاله',
  aliases: ['status', 'story', 'استوري', 'ستوري'],
  category: 'واتساب',
  desc: 'جلب حالة (ستوري) مستخدم بالرقم، تحميل الميديا مؤقتًا ثم إرسالها (يتطلب إذن مشاهدة).',

  execute: async function ({ gintoki, chatId, m, args, usedPrefix }) {
    try {
      const text = (args || []).join(' ').trim();
      if (!text) return await gintoki.sendMessage(chatId, { text: `📲 أرسل رقم بعد الأمر\nمثال: ${usedPrefix}حاله 9665XXXXXXXX` });

      const targetNumber = text.split(/\s+/)[0];
      const targetJid = formatJid(targetNumber);
      if (!targetJid) return await gintoki.sendMessage(chatId, { text: '⚠️ رقم غير صالح.' });

      await gintoki.sendMessage(chatId, { text: `🔎 جارٍ البحث عن حالة ${targetNumber}...` });

      // حاول عدة طرق للحصول على الحالة (كما في الشرح السابق)
      let rawStatus = null;
      try { rawStatus = await gintoki.fetchStatus?.(targetJid); } catch(e) {}
      if (!rawStatus) {
        try { rawStatus = await gintoki.getStatus?.(targetJid); } catch(e) {}
      }
      if (!rawStatus && gintoki.store) {
        try { rawStatus = await gintoki.store.fetchStatus?.(targetJid); } catch(e) {}
        if (!rawStatus) {
          const maybe = gintoki.store.statuses || gintoki.store.userStatus || gintoki.store.presences;
          if (maybe) {
            if (typeof maybe.get === 'function') rawStatus = maybe.get(targetJid) || maybe.get(targetNumber) || rawStatus;
            else rawStatus = maybe[targetJid] || maybe[targetNumber] || rawStatus;
          }
        }
      }

      console.log('DEBUG rawStatus for', targetJid, rawStatus);

      if (!rawStatus) return await gintoki.sendMessage(chatId, { text: `❌ لم نعثر على حالة مرئية لهذا الرقم أو دالة جلب الحالة غير متاحة.` });

      // تطبيع إلى مصفوفة عناصر
      let items = [];
      if (Array.isArray(rawStatus)) items = rawStatus;
      else if (rawStatus.items && Array.isArray(rawStatus.items)) items = rawStatus.items;
      else if (rawStatus.statuses && Array.isArray(rawStatus.statuses)) items = rawStatus.statuses;
      else items = [rawStatus];

      if (!items.length) return await gintoki.sendMessage(chatId, { text: `❌ لا توجد عناصر حالة قابلة للعرض.` });

      // عرض ملخص أول عنصر
      const first = items[0] || {};
      const setAtRaw = first.setAt ?? first.timestamp ?? first.t ?? null;
      let setAt = 'غير متوفر';
      try {
        if (setAtRaw) {
          const n = Number(setAtRaw);
          const ts = n > 1e12 ? n : (n > 1 ? n * 1000 : n);
          setAt = new Date(ts).toLocaleString();
        }
      } catch (e) {}
      const textContent = first.text ?? first.caption ?? first.body ?? '';
      let summary = `✨ حالة ${targetNumber}\n🗓️: ${setAt}\n`;
      summary += textContent ? `📝: ${textContent}` : `📝: لا يوجد نص (قد تكون ميديا).`;
      await gintoki.sendMessage(chatId, { text: summary }, { quoted: m });

      // مجلد لحفظ الملفات مؤقتًا
      const baseTemp = path.join('/tmp', 'statuses');
      if (!fs.existsSync(baseTemp)) fs.mkdirSync(baseTemp, { recursive: true });

      // معالجة كل عنصر: تحميل ثم إرسال ثم حذف
      for (const it of items) {
        try {
          // إيجاد رابط ميديا محتمل
          const possible = [
            it.url, it.directUrl, it.direct_url, it.mediaUrl, it.media_url,
            it.cdnUrl, it.imageUrl, it.image_url, it.videoUrl, it.video_url,
            it.downloadUrl, it.download_url, it.link
          ].filter(Boolean);
          const url = possible[0] || null;

          // لو لا رابط لكن باينري موجود
          const hasBinary = it.data || it.buffer || it.binary;

          if (!url && !hasBinary) {
            await gintoki.sendMessage(chatId, { text: '⚠️ لا يوجد رابط ميديا أو بيانات باينري في هذا العنصر.' }, { quoted: m });
            continue;
          }

          // اسم ملف مؤقت
          const fileStamp = `status_${targetNumber.replace('@s.whatsapp.net','')}_${Date.now()}`;
          let ext = '.bin';
          let tmpPath = path.join(baseTemp, `${fileStamp}${ext}`);

          if (url) {
            // حاول الحصول على امتداد من رابط أولاً
            const urlExt = path.extname(new URL(url).pathname || '') || '';
            // سنحمل ثم نستخدم content-type إن وُجد
            // تنزيل الملف
            try {
              // جلب الرأس أولًا قد يساعد في معرفة الامتداد لكن سنجرب تحميل مباشرة
              const { path: savedPath, contentType } = await downloadToFile(url, tmpPath);
              tmpPath = savedPath;
              if (contentType && mimeToExt[contentType]) ext = mimeToExt[contentType];
              else if (urlExt) ext = urlExt;
              // إن لم يكن الامتداد مطابقاً لاسم الملف، نعيد تسمية الملف ليتضمن الامتداد
              const finalPath = tmpPath.endsWith(ext) ? tmpPath : `${tmpPath}${ext}`;
              if (!fs.existsSync(finalPath)) fs.renameSync(tmpPath, finalPath);
              tmpPath = finalPath;
            } catch (dlErr) {
              console.error('خطأ أثناء تحميل الملف من الرابط:', dlErr);
              await gintoki.sendMessage(chatId, { text: `❌ فشل تحميل الميديا من الرابط: ${dlErr?.message || dlErr}` }, { quoted: m });
              continue;
            }
          } else {
            // معالجة الباينري المباشر
            const buffer = Buffer.isBuffer(it.data) ? it.data
                          : (typeof it.data === 'string' ? Buffer.from(it.data, 'base64') : (Buffer.isBuffer(it.buffer) ? it.buffer : null));
            if (!buffer) {
              await gintoki.sendMessage(chatId, { text: '⚠️ وجدنا بيانات لكن لم نستطع تحويلها إلى باينري صالح.' }, { quoted: m });
              continue;
            }
            // حاول استخدام mime إن وُجد
            const contentType = it.mimetype || it.mime || '';
            if (contentType && mimeToExt[contentType]) ext = mimeToExt[contentType];
            tmpPath = path.join(baseTemp, `${fileStamp}${ext}`);
            fs.writeFileSync(tmpPath, buffer);
          }

          // إرسال الملف اعتمادًا على امتداده/نوعه
          const mime = (it.mimetype || it.mime || '').toString();
          const isImage = mime.startsWith?.('image') || /\.(jpe?g|png|webp|gif)$/i.test(tmpPath);
          const isVideo = mime.startsWith?.('video') || /\.(mp4|mov|webm)$/i.test(tmpPath);
          const isAudio = mime.startsWith?.('audio') || /\.(mp3|m4a|wav)$/i.test(tmpPath);

          try {
            if (isImage) {
              await gintoki.sendMessage(chatId, { image: fs.createReadStream(tmpPath), caption: textContent || undefined }, { quoted: m });
            } else if (isVideo) {
              await gintoki.sendMessage(chatId, { video: fs.createReadStream(tmpPath), caption: textContent || undefined }, { quoted: m });
            } else if (isAudio) {
              await gintoki.sendMessage(chatId, { audio: fs.createReadStream(tmpPath), mimetype: it.mimetype || 'audio/mpeg' }, { quoted: m });
            } else {
              // كملف/مستند
              await gintoki.sendMessage(chatId, { document: fs.createReadStream(tmpPath), fileName: path.basename(tmpPath) }, { quoted: m });
            }
          } catch (sendErr) {
            console.error('فشل إرسال الملف بعد التحميل:', sendErr);
            await gintoki.sendMessage(chatId, { text: `❌ فشل إرسال الملف بعد التحميل: ${sendErr?.message || sendErr}` }, { quoted: m });
          }

          // حذف الملف المؤقت بعد الإرسال (يمكن التعطيل لو حابب تحتفظ بالملفات)
          try {
            if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
          } catch (delErr) {
            console.warn('تعذر حذف الملف المؤقت:', tmpPath, delErr);
          }

        } catch (inner) {
          console.error('خطأ داخل حلقة معالجة العناصر:', inner);
          await gintoki.sendMessage(chatId, { text: `❌ فشل جزء من عملية معالجة الحالة: ${inner?.message || inner}` });
        }
      }

    } catch (err) {
      console.error('General status error', err);
      await gintoki.sendMessage(chatId, { text: `❌ خطأ أثناء العملية: ${err?.message || 'غير معروف'}` });
    }
  }
};