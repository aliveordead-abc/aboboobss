const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'english.db'), (err) => {
  if (err) console.error('❌ Ошибка БД', err.message);
  else console.log('✅ База данных подключена');
});

db.serialize(() => {
  // 1. Обновленная таблица слов (добавили example_trans)
  db.run(`CREATE TABLE IF NOT EXISTS words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT, 
    transcription TEXT, 
    translation TEXT, 
    example TEXT,
    example_trans TEXT
  )`);

  // 2. Таблица пользователей
  db.run(`CREATE TABLE IF NOT EXISTS users (
    telegram_id TEXT PRIMARY KEY,
    xp INTEGER DEFAULT 0,
    streak INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1
  )`);

  // 3. Таблица грамматики
  db.run(`CREATE TABLE IF NOT EXISTS grammar_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT,
    options TEXT,
    correct INTEGER,
    explanation TEXT
  )`);

  // === ДАННЫЕ ДЛЯ ЗАГРУЗКИ ===
  const wordsData = [
    { w: "success", t: "/səkˈses/", tr: "Успех", ex: "Hard work leads to success.", ex_t: "Тяжелый труд приводит к успеху." },
    { w: "challenge", t: "/ˈtʃæl.ndʒ/", tr: "Вызов", ex: "Every challenge is an opportunity.", ex_t: "Каждый вызов — это возможность." },
    { w: "determine", t: "/dɪˈtɜː.mɪn/", tr: "Определять", ex: "We need to determine the cause.", ex_t: "Нам нужно определить причину." },
    { w: "achieve", t: "/əˈtʃiːv/", tr: "Достигать", ex: "She achieved her goal.", ex_t: "Она достигла своей цели." },
    { w: "opportunity", t: "/ˌɒp.əˈtjuː.nə.ti/", tr: "Возможность", ex: "Don't miss this opportunity.", ex_t: "Не упускай эту возможность." },
    { w: "knowledge", t: "/ˈnɒl.dʒ/", tr: "Знания", ex: "Knowledge is power.", ex_t: "Знания — это сила." },
    { w: "environment", t: "/ɪnˈvaɪ.rən.mənt/", tr: "Окружающая среда", ex: "We must protect the environment.", ex_t: "Мы должны защищать окружающую среду." },
    { w: "improve", t: "/ɪmˈpruːv/", tr: "Улучшать", ex: "I want to improve my English.", ex_t: "Я хочу улучшить свой английский." },
    { w: "experience", t: "/ɪkˈspɪə.ri.əns/", tr: "Опыт", ex: "He has 5 years of experience.", ex_t: "У него 5 лет опыта." },
    { w: "decision", t: "/dɪˈsɪʒ.ən/", tr: "Решение", ex: "It was a difficult decision.", ex_t: "Это было трудное решение." },
    { w: "influence", t: "/ˈɪn.flu.əns/", tr: "Влияние", ex: "Music has a great influence on me.", ex_t: "Музыка оказывает на меня большое влияние." },
    { w: "benefit", t: "/ˈben.ɪ.fɪt/", tr: "Польза", ex: "Exercise is a great benefit.", ex_t: "Упражнения — это большая польза." },
    { w: "consequence", t: "/ˈkɒn.sɪ.kwəns/", tr: "Последствие", ex: "You must face the consequences.", ex_t: "Ты должен принять последствия." },
    { w: "solution", t: "/səˈluː.ʃən/", tr: "Решение (проблемы)", ex: "We need a quick solution.", ex_t: "Нам нужно быстрое решение." },
    { w: "method", t: "/ˈmeθ.əd/", tr: "Метод", ex: "Which method do you prefer?", ex_t: "Какой метод ты предпочитаешь?" },
    { w: "factor", t: "/ˈfæk.tər/", tr: "Фактор", ex: "Price is a key factor.", ex_t: "Цена — ключевой фактор." },
    { w: "result", t: "/rɪˈzʌlt/", tr: "Результат", ex: "The result is positive.", ex_t: "Результат положительный." },
    { w: "process", t: "/ˈprəʊ.ses/", tr: "Процесс", ex: "Learning is a long process.", ex_t: "Обучение — это долгий процесс." },
    { w: "quality", t: "/ˈkwɒl.ə.ti/", tr: "Качество", ex: "Quality is more important than quantity.", ex_t: "Качество важнее количества." },
    { w: "purpose", t: "/ˈpɜː.pəs/", tr: "Цель", ex: "What is the purpose of this?", ex_t: "В чем цель этого?" },
    { w: "structure", t: "/ˈstrʌk.tʃər/", tr: "Структура", ex: "The structure of the house is solid.", ex_t: "Структура дома прочная." },
    { w: "behavior", t: "/bɪˈheɪ.vjər/", tr: "Поведение", ex: "His behavior was strange.", ex_t: "Его поведение было странным." },
    { w: "condition", t: "/kənˈdɪʃ.ən/", tr: "Условие", ex: "Health is a necessary condition.", ex_t: "Здоровье — необходимое условие." },
    { w: "effect", t: "/ɪˈfekt/", tr: "Эффект", ex: "The medicine had no effect.", ex_t: "Лекарство не имело эффекта." },
    { w: "issue", t: "/ˈɪʃ.uː/", tr: "Вопрос / Проблема", ex: "We need to discuss this issue.", ex_t: "Нам нужно обсудить этот вопрос." },
  ];

  // === ЗАГРУЗКА ДАННЫХ ===
  db.get("SELECT count(*) as count FROM words", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO words VALUES (null, ?, ?, ?, ?, ?)");
      wordsData.forEach(w => stmt.run(w.w, w.t, w.tr, w.ex, w.ex_t));
      stmt.finalize();
      console.log(`📚 Загружено ${wordsData.length} слов`);
    }
  });

  // Заполняем грамматику (если пусто)
  db.get("SELECT count(*) as count FROM grammar_tasks", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO grammar_tasks VALUES (null, ?, ?, ?, ?)");
      stmt.run("I usually ___ coffee.", '["drinking", "drink", "drank"]', 1, "Present Simple для привычек.");
      stmt.run("Look! It is ___.", '["raining", "rain", "rained"]', 0, "Present Continuous прямо сейчас.");
      stmt.run("She ___ to school.", '["go", "goes", "going"]', 1, "She + окончание -es.");
      stmt.finalize();
      console.log('📝 Грамматика загружена');
    }
  });
});

module.exports = db;