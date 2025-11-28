const axios = require("axios");

module.exports = {
  name: "بدي",
  aliases: ["اكل", "وصفة"],
  category: "🍽️ الطبخ",
  desc: "يجلب وصفات أكل عربية",
  execute: async function ({ gintoki, chatId, m }) {
    try {
      const text = (m.message?.conversation || m.message?.extendedTextMessage?.text || "").trim();
      const query = text.replace(/^(\.بدي|\!بدي)/i, "").trim();

      if (!query) {
        return await gintoki.sendMessage(
          chatId,
          { text: "🍽️ اكتب اسم الأكلة بعد الأمر\nمثال: .بدي مندي" },
          { quoted: m }
        );
      }

      // 🧠 جلب الوصفة من TheMealDB
      const res = await axios.get(
        `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`
      );
      const meal = res.data.meals ? res.data.meals[0] : null;

      if (!meal) {
        return await gintoki.sendMessage(
          chatId,
          { text: `😔 ما لقيت وصفة لـ "${query}" حاول باسم ثاني.` },
          { quoted: m }
        );
      }

      const name = meal.strMeal;
      const category = meal.strCategory || "غير محدد";
      const area = meal.strArea || "غير محدد";
      const instructions = meal.strInstructions;

      // المكونات
      const ingredients = [];
      for (let i = 1; i <= 20; i++) {
        const ing = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        if (ing) ingredients.push(`- ${ing} (${measure || ""})`);
      }

      // ✨ ترجمة النصوص إلى العربية باستخدام Google Translate المجاني
      async function translate(text) {
        const tRes = await axios.get("https://translate.googleapis.com/translate_a/single", {
          params: {
            client: "gtx",
            sl: "en",
            tl: "ar",
            dt: "t",
            q: text,
          },
        });
        return tRes.data[0].map((t) => t[0]).join("");
      }

      const nameAr = await translate(name);
      const categoryAr = await translate(category);
      const areaAr = await translate(area);
      const instructionsAr = await translate(instructions);
      const ingredientsAr = await translate(ingredients.join("\n"));

      const image = meal.strMealThumb;

      const msg = `
🍲 *${nameAr}*
🏷️ التصنيف: ${categoryAr}
🌍 الأصل: ${areaAr}

🧂 *المكونات:*
${ingredientsAr}

👨‍🍳 *طريقة التحضير:*
${instructionsAr}
`;

      await gintoki.sendMessage(
        chatId,
        {
          image: { url: image },
          caption: msg,
        },
        { quoted: m }
      );
    } catch (err) {
      console.error("❌ خطأ في أمر الطبخ:", err);
      await gintoki.sendMessage(
        chatId,
        { text: "⚠️ صار خطأ أثناء جلب أو ترجمة الوصفة." },
        { quoted: m }
      );
    }
  },
};