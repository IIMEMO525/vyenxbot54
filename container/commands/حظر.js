// commands/حظر.js
/**
 * أمر: .حظر
 * وظيفة: حظر كل أعضاء الجروب (بدون طرد) ما عدا الأدمنز والمطورين
 * سلوك: يطلب تأكيد أولاً (.حظر) ثم نفّذ بالكتابة: .حظر تأكيد
 * - يتخطى الأخطاء ويستمر
 * - يدعم عدة طرق للحظر لأن إصدارات Baileys تختلف
 * - يرسل تقرير نهائي بعد الانتهاء
 */

const PENDING = new Map(); // { chatId -> { requester, expiresAt } }
const DEFAULT_OWNER = "962786444223@s.whatsapp.net"; // غيّر هذا لو تحب أو اجعل مصفوفة لمطورين متعددين
const CONFIRM_TTL_MS = 30 * 1000; // فترة تأكيد 30 ثانية
const DELAY_BETWEEN_BLOCK_MS = 1200; // تأخير بين كل محاولة حظر

function now() { return Date.now(); }

module.exports = {
  name: "حظر",
  aliases: ["banall", "blockall", "منع_الكل"],
  description: "حظر كل أعضاء الجروب ما عدا الأدمنز والمطورين (يتخطى الأخطاء ويعطي تقرير).",
  category: "الإدارة",

  execute: async function({ gintoki, m, chatId, args, settings = {} }) {
    try {
      // تأكيد السياق: داخل جروب
      if (!chatId || !chatId.endsWith("@g.us")) {
        try { await gintoki.sendMessage(chatId || (m && m.key && (m.key.remoteJid || m.key.participant)), { text: "⚠️ هذا الأمر يعمل داخل المجموعات فقط." }); } catch(e){}
        return;
      }

      // المرسل
      const sender = (m && m.key && (m.key.participant || m.participant)) || '';

      // جلب metadata آمن
      let metadata;
      try {
        metadata = await gintoki.groupMetadata(chatId);
      } catch (err) {
        try { await gintoki.sendMessage(chatId, { text: "⚠️ لم أتمكن من جلب معلومات المجموعة الآن. حاول مرة أخرى." }); } catch(e){}
        console.warn("حظر: فشل جلب metadata:", err?.message || err);
        return;
      }

      const participants = metadata.participants || [];
      // دالة كشف الأدمن (دعم لعدة أشكال لخاصية admin)
      const isAdminObj = (p) => {
        if (!p) return false;
        if (typeof p.admin === 'string') return p.admin === 'admin' || p.admin === 'superadmin';
        if (typeof p.admin === 'boolean') return p.admin === true;
        if (p.isAdmin === true || p.isSuperAdmin === true) return true;
        if (p.role && (p.role === 'admin' || p.role === 'superadmin')) return true;
        return false;
      };

      const adminIds = participants.filter(isAdminObj).map(p => p.id);
      // مطورين من الإعدادات إن وجد (مصفوفة)، وإلا الافتراضي
      const owners = Array.isArray(settings?.owners) && settings.owners.length ? settings.owners : [DEFAULT_OWNER];

      // تحقق أن من نفّذ الأمر أدمن
      if (!adminIds.includes(sender) && !owners.includes(sender)) {
        try { await gintoki.sendMessage(chatId, { text: "⛔ هذا الأمر مخصص للمشرفين فقط." }); } catch(e){}
        return;
      }

      // تجميع قائمة الذين سيتم حظرهم (ما عدا الأدمنز والمطورين)
      const toBlock = participants
        .map(p => p.id)
        .filter(id => !adminIds.includes(id) && !owners.includes(id));

      if (!toBlock.length) {
        try { await gintoki.sendMessage(chatId, { text: "✅ لا يوجد أعضاء ليتم حظرهم — كل الأعضاء مشرفون أو مطورون." }); } catch(e){}
        return;
      }

      // هل المستخدم أرسل "تأكيد"؟
      const restText = (args && args.length) ? args.join(' ').trim().toLowerCase() : '';
      if (restText === 'تأكيد' || restText === 'confirm') {
        // تحقق من وجود طلب تأكيد صالح
        const pending = PENDING.get(chatId);
        if (!pending || pending.requester !== sender || pending.expiresAt < now()) {
          try { await gintoki.sendMessage(chatId, { text: "⚠️ لم يتم العثور على طلب تأكيد صالح. أرسل `.حظر` أولاً ثم `.حظر تأكيد` خلال 30 ثانية." }); } catch(e){}
          return;
        }
        // إزالة حالة الانتظار لتفادي تنفيذ مزدوج
        PENDING.delete(chatId);

        // إرسال رسالة بداية
        try { await gintoki.sendMessage(chatId, { text: `🚫 بدء عملية الحظر على ${toBlock.length} عضو...\n⏳ يجري التنفيذ الآن — سأتخطى أي أخطاء.` }); } catch(e){}

        // تنفيذ الحظر واحدًا تلو الآخر مع تجاوز الأخطاء
        let success = 0;
        const errors = [];

        for (const id of toBlock) {
          try {
            // نجرب عدة دوال للحظر للتوافق مع نسخ Baileys المختلفة
            let blocked = false;

            // 1) updateBlockStatus (شائع في بعض الإصدارات)
            if (!blocked && typeof gintoki.updateBlockStatus === 'function') {
              try {
                await gintoki.updateBlockStatus(id, "block");
                blocked = true;
              } catch(e){}
            }

            // 2) blockUser (بعض الإصدارات القديمة)
            if (!blocked && typeof gintoki.blockUser === 'function') {
              try {
                // بعض المكتبات تستخدم sock.blockUser(jid, action)
                await gintoki.blockUser(id, "add").catch(()=>{}); // try with add
                // أو try without action
                blocked = true;
              } catch(e){}
            }

            // 3) block (fallback)
            if (!blocked && typeof gintoki.block === 'function') {
              try {
                await gintoki.block(id);
                blocked = true;
              } catch(e){}
            }

            // 4) updateBlock (another possible name)
            if (!blocked && typeof gintoki.updateBlock === 'function') {
              try {
                await gintoki.updateBlock(id, true);
                blocked = true;
              } catch(e){}
            }

            // إذا لم تتوفر أي دالة، حاول استخدام relayMessage trick (نادر) - فقط سجل كفشل
            if (!blocked) {
              throw new Error("لا توجد دالة حظر متاحة على هذه النسخة من البايلس");
            }

            success++;
          } catch (errBlock) {
            // سجّل الخطأ واستمر
            errors.push({ id, err: (errBlock && errBlock.message) ? errBlock.message : String(errBlock) });
            console.warn("حظر: فشل حظر:", id, errBlock?.message || errBlock);
          }

          // تأخير بين المحاولات لتخفيف الضغط على الAPI
          await new Promise(r => setTimeout(r, DELAY_BETWEEN_BLOCK_MS));
        }

        // تقرير نهائي
        const reportLines = [
          `✅ انتهت عملية الحظر.`,
          `🔹 إجمالي محاولات: ${toBlock.length}`,
          `🔹 محظور بنجاح: ${success}`,
          `🔹 فشل: ${errors.length}`
        ];
        if (errors.length) {
          reportLines.push(`\n⚠️ بعض الأخطاء (أو أرقام لم تُقبل الحظر):`);
          // نضيف حتى 10 أخطاء مختصرة في التقرير
          errors.slice(0, 10).forEach(e => reportLines.push(`- ${e.id.split('@')[0]}: ${e.err}`));
          if (errors.length > 10) reportLines.push(`... ومزيد (${errors.length - 10})`);
        }

        try { await gintoki.sendMessage(chatId, { text: reportLines.join("\n") }); } catch(e){}
        return;
      }

      // إذا لم يكن تأكيدًا، أرسل رسالة تأكيد وانتظر
      PENDING.set(chatId, { requester: sender, expiresAt: now() + CONFIRM_TTL_MS });
      setTimeout(() => { if (PENDING.has(chatId) && PENDING.get(chatId).requester === sender) PENDING.delete(chatId); }, CONFIRM_TTL_MS);

      try {
        await gintoki.sendMessage(chatId, {
          text: `⚠️ *تأكيد حظر الأعضاء*\nأنت على وشك حظر ${toBlock.length} عضو في هذه المجموعة (بدون طرد).\n\nللتأكيد اكتب الآن:\n* .حظر تأكيد *\n\n(صلاحية الطلب ${CONFIRM_TTL_MS/1000} ثانية)`
        });
      } catch (e) { /* تجاهل */ }

    } catch (err) {
      console.error("خطأ غير متوقع في أمر حظر:", err?.message || err);
      try { await gintoki.sendMessage(chatId, { text: "⚠️ حدث خطأ غير متوقع أثناء تنفيذ الأمر. تم تخطيه." }); } catch(e){}
    }
  }
};