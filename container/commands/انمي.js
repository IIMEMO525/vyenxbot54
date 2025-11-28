const fs = require("fs");
const path = require("path");
const axios = require("axios");

// مسار لحفظ حالة الأنمي الحالية ورقم الحلقة - (مطلوب لعمل أمر تالي)
const STATE_PATH = path.join(__dirname, "../data/current_anime_state.json");

/**
 * دالة وهمية للحصول على رابط تحميل الحلقة بجودة محددة
 * ⚠️ ملاحظة: بما أن Jikan API لا يوفر روابط مباشرة لتحميل الفيديو، هذا الرابط وهمي (Mock Link).
 * يجب استبدال محتوى هذه الدالة بـ API حقيقي يوفر روابط تحميل الأنمي بجودة 400p.
 */
async function getEpisodeDownloadLink(animeName, episodeNumber, quality = "400p") {
  const mockLink = `https://mock-anime-downloader.com/download/${encodeURIComponent(animeName)}/ep${episodeNumber}_${quality}.mp4`;
  
  // لضمان جودة منخفضة، لنفترض حجم ملف صغير لـ 400p
  const fileSize = (200 + Math.floor(Math.random() * 50)) + "MB"; // بين 200MB و 250MB
  
  return {
    link: mockLink,
    message: `📥 رابط تحميل الحلقة *${episodeNumber}* من أنمي *${animeName}* بجودة *${quality}* وحجم تقديري *${fileSize}*:\n🔗 ${mockLink}`
  };
}


module.exports = {
  name: "انمي",
  aliases: ["anime", "أنمي", "حلقات_انمي", "تالي", "next", "تحميل"],
  category: "أنمي",
  
  execute: async ({ gintoki, m, text, gintokireply, usedPrefix: prefix, commandNam: command }) => {
    
    // --- 1. معالجة أمر 'تالي' (next) أولاً ---
    // هذا الجزء يعمل عندما يكون اسم الأمر المُستخدم فعلياً هو 'تالي' أو 'next'
    if (command === "تالي" || command === "next") {
      try {
        if (!fs.existsSync(STATE_PATH)) {
          return gintokireply(`❌ لا توجد حلقة سابقة تم طلبها. ابدأ بطلب تحميل حلقة أولاً عبر:\n${prefix}انمي اسم_الأنمي تحميل رقم_الحلقة`);
        }
        
        const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
        
        // التحقق من نهاية الحلقات
        if (state.episodesCount && state.currentEpisode >= state.episodesCount) {
             return gintokireply(`⚠️ وصلت إلى نهاية الحلقات المعلنة (${state.episodesCount}) لأنمي *${state.animeName}*.`);
        }
        
        state.currentEpisode += 1; // الانتقال للحلقة التالية
        
        fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));

        await gintoki.sendMessage(m.chat, { react: { text: "⏩", key: m.key } });

        // جلب الرابط للحلقة التالية
        const downloadResult = await getEpisodeDownloadLink(state.animeName, state.currentEpisode, "400p");
        
        const replyMessage = `↩️ تم الانتقال إلى الحلقة *${state.currentEpisode}* من أنمي *${state.animeName}*.\n\n${downloadResult.message}`;
        return gintokireply(replyMessage);

      } catch (err) {
        console.error("⚠️ خطأ في أمر تالي:", err.message);
        return gintokireply("🚨 حدث خطأ أثناء محاولة الانتقال للحلقة التالية.");
      }
    }


    // --- 2. معالجة أمر 'انمي' (البحث/التحميل/الحلقات) ---
    const query = text?.trim();
    if (!query) {
      return gintokireply(
        `🎌 *اكتب اسم الأنمي للبحث عنه أو لتحميل حلقة*\n\nمثال للبحث:\n> ${prefix + command} naruto\nمثال للتحميل:\n> ${prefix + command} naruto تحميل 5\n\nللانتقال للحلقة التالية: ${prefix}تالي`
      );
    }
    
    
    // تقسيم الاستعلام للتحقق من أمر 'تحميل' و 'الحلقات'
    const parts = query.split(" ");
    const lastWord = parts[parts.length - 1].toLowerCase();
    
    let isEpisodes = false;
    let isDownload = false;
    let animeName = query;
    let episodeToDownload = null;

    if (lastWord === "الحلقات") {
        isEpisodes = true;
        animeName = parts.slice(0, -1).join(" ");
    } else if (lastWord === "تحميل" && parts.length > 1 && !isNaN(parseInt(parts[parts.length - 2]))) {
        // إذا كان الطلب بصيغة: [اسم_انمي] [رقم] تحميل (صيغة خاطئة لكن قد يستخدمها المستخدم)
        episodeToDownload = parseInt(parts[parts.length - 2]);
        animeName = parts.slice(0, -2).join(" ");
        isDownload = true;
    } else if (!isNaN(parseInt(lastWord)) && parts.length > 1 && parts[parts.length - 2].toLowerCase() === "تحميل") {
        // الصيغة القياسية: [اسم_انمي] تحميل [رقم_الحلقة]
        episodeToDownload = parseInt(lastWord);
        animeName = parts.slice(0, -2).join(" "); // اسم الأنمي هو ما قبل "تحميل رقم"
        isDownload = true;
    } else if (lastWord === "تحميل") {
        // [اسم_انمي] تحميل -> يطلب رقم الحلقة
        return gintokireply(`⚠️ الرجاء تحديد رقم الحلقة المراد تحميلها.\nمثال: ${prefix + command} ناروتو تحميل 5`);
    } else {
         // بحث عادي
         animeName = query;
    }


    try {
      await gintoki.sendMessage(m.chat, { react: { text: "🔎", key: m.key } });

      const apiUrl = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(animeName)}&limit=1`;
      const { data } = await axios.get(apiUrl);

      if (!data.data || data.data.length === 0) {
        await gintoki.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return gintokireply(`❌ لم يتم العثور على أي أنمي بالاسم: *${animeName}*`);
      }

      const anime = data.data[0];
      const info = `🎬 *${anime.title}*\n\n📅 *سنة العرض:* ${anime.year || "غير محددة"}\n🎭 *النوع:* ${anime.type}\n⭐ *التقييم:* ${anime.score || "N/A"}\n📺 *عدد الحلقات:* ${anime.episodes || "غير معروف"}\n🌐 *الرابط:* ${anime.url}`;

      const savePath = path.join(__dirname, "../data/anime_results.json");
      fs.writeFileSync(savePath, JSON.stringify(anime, null, 2));


      // --- 3. معالجة أمر 'تحميل' ---
      if (isDownload && episodeToDownload !== null) {
          if (episodeToDownload <= 0 || (anime.episodes && episodeToDownload > anime.episodes)) {
              await gintoki.sendMessage(m.chat, { react: { text: "⚠️", key: m.key } });
              return gintokireply(`⚠️ رقم الحلقة *${episodeToDownload}* غير صالح. عدد حلقات الأنمي هو ${anime.episodes || "غير معروف"}.`);
          }

          // حفظ الحالة للاستخدام مع أمر 'تالي'
          const state = {
              animeName: anime.title,
              animeId: anime.mal_id,
              currentEpisode: episodeToDownload,
              episodesCount: anime.episodes // لحساب نهاية الحلقات
          };
          fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
          
          const downloadResult = await getEpisodeDownloadLink(anime.title, episodeToDownload, "400p");

          const nextEpisode = episodeToDownload + 1;
          const caption = `⬇️ *طلب تحميل حلقة أنمي*\n\n${info}\n\n---\n${downloadResult.message}\n\n*استخدم الأمر ${prefix}تالي للانتقال إلى الحلقة ${nextEpisode}*`;
          
          await gintoki.sendMessage(
            m.chat,
            {
              image: { url: anime.images.jpg.image_url },
              caption,
            },
            { quoted: m }
          );

          await gintoki.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
          return;
      }
      

      // --- 4. معالجة أمر 'الحلقات' ---
      if (isEpisodes) {
          const epApi = `https://api.jikan.moe/v4/anime/${anime.mal_id}/episodes`;
          const epRes = await axios.get(epApi);
          const epData = epRes.data;

          if (!epData.data || epData.data.length === 0) {
            await gintoki.sendMessage(m.chat, { react: { text: "⚠️", key: m.key } });
            return gintokireply("⚠️ لم يتم العثور على حلقات لهذا الأنمي.");
          }

          const epList = epData.data
            .slice(0, 50) // عرض أول 50 حلقة لتجنب رسالة طويلة جداً
            .map((ep) => `🎞️ *${ep.mal_id}. ${ep.title}*`)
            .join("\n");

          const epPath = path.join(__dirname, `../data/${anime.title.replace(/\s/g, "_")}_episodes.json`);
          fs.writeFileSync(epPath, JSON.stringify(epData.data, null, 2));

          const caption = `📺 *الحلقات المتوفرة للأنمي:* ${anime.title}\n\n${epList}\n${epData.data.length > 50 ? '...\n(تم عرض أول 50 حلقة فقط)' : ''}\n\n*للتحميل، استخدم: ${prefix + command} ${anime.title} تحميل رقم_الحلقة*`;

          await gintoki.sendMessage(
            m.chat,
            {
              image: { url: anime.images.jpg.image_url },
              caption,
            },
            { quoted: m }
          );

          await gintoki.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });
          return;
      }
      
      // --- 5. معالجة البحث العادي (افتراضي) ---
      
      await gintoki.sendMessage(
          m.chat,
          {
            image: { url: anime.images.jpg.image_url },
            caption: info + `\n\n*للتحميل، استخدم: ${prefix + command} ${anime.title} تحميل رقم_الحلقة*\n*للتنقل بين الحلقات: ${prefix}تالي*`,
          },
          { quoted: m }
      );

      await gintoki.sendMessage(m.chat, { react: { text: "✔️", key: m.key } });
      
    } catch (err) {
      console.error("⚠️ خطأ أثناء جلب الأنمي:", err.message);
      await gintoki.sendMessage(m.chat, { react: { text: "🚨", key: m.key } });
      gintokireply("🚨 حدث خطأ أثناء جلب معلومات الأنمي. حاول لاحقًا.");
    }
  },
};