const axios = require('axios');

module.exports = {
  name: 'وصفات',
  aliases: ['بدي', 'اكل', 'طبخ'],
  category: 'ترفيه',
  desc: 'يبحث عن وصفات أكل حسب اسم الطبخة',
  execute: async function({ gintoki, chatId, m }) {
    try {
      // الحصول على النص بعد كلمة .بدي
      const text = (m.message?.conversation || m.message?.extendedTextMessage?.text || '').trim();
      const match = text.match(/^[.!]?(?:بدي|اكل|وصفة)\s+(.+)/i);
      if (!match) {
        return await gintoki.sendMessage(chatId, { text: '🍳 اكتب اسم الأكلة بعد الأمر\nمثال:\n.بدي مندي\n.بدي كبسة\n.بدي شاورما' }, { quoted: m });
      }

      const query = match[1];
      const url = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`;

      const { data } = await axios.get(url);
      if (!data.meals) {
        return await gintoki.sendMessage(chatId, { text: `😕 ما لقيت وصفة ل "${query}"` }, { quoted: m });
      }

      const meal = data.meals[0];
      const name = meal.strMeal;
      const category = meal.strCategory || 'غير محدد';
      const area = meal.strArea || 'غير محدد';
      const instructions = meal.strInstructions?.split('\n').slice(0, 5).join('\n');
      const image = meal.strMealThumb;
      const ingredients = [];

      for (let i = 1; i <= 20; i++) {
        const ing = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        if (ing) ingredients.push(`• ${ing} ${measure || ''}`);
      }

      const message = `
🍽️ *${name}*
🏷️ التصنيف: ${category}
🌍 الأصل: ${area}

🥣 *المكونات:*
${ingredients.slice(0, 10).join('\n')}

👨‍🍳 *الطريقة:*
${instructions}...

📸 صورة الطبق أدناه ↓`;

      await gintoki.sendMessage(chatId, {
        image: { url: image },
        caption: message
      }, { quoted: m });

    } catch (error) {
      console.error('❌ خطأ في أمر وصفات:', error);
      await gintoki.sendMessage(chatId, { text: '⚠️ صار خطأ أثناء جلب الوصفة، حاول لاحقًا.' }, { quoted: m });
    }
  }
};