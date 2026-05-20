require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
app.use(cors({ origin: ['https://*.telegram.org', 'http://localhost:5173', 'http://localhost:5174'], credentials: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Проверка initData
function verifyTelegramWebAppData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return false;
  params.delete('hash');
  const sortedKeys = [...params.keys()].sort();
  const dataCheckString = sortedKeys.map(key => `${key}=${params.get(key)}`).join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  return computedHash === hash;
}

// === АВТО-ОБНОВЛЕНИЕ БАЗЫ (Добавляем счетчик ошибок) ===
db.run(`CREATE TABLE IF NOT EXISTS migration_log (version INTEGER)`, () => {
  db.get("SELECT * FROM migration_log WHERE version = 1", (err, row) => {
    if (!row) { 
      db.run("ALTER TABLE words ADD COLUMN mistake_count INTEGER DEFAULT 0", (err) => {
        if (err && err.message.includes("duplicate column")) {
          console.log("✅ Колонка ошибок уже есть.");
        } else {
          console.log("✅ Добавлена колонка mistake_count в базу слов.");
        }
        db.run("INSERT INTO migration_log VALUES (1)");
      });
    }
  });
});

// === МАРШРУТЫ ===

app.post('/api/init', (req, res) => {
  const { initData } = req.body;
  if (!initData) return res.status(400).json({ error: 'initData missing' });
  const isValid = verifyTelegramWebAppData(initData, process.env.BOT_TOKEN);
  if (!isValid) return res.status(403).json({ error: 'Invalid initData' });
  const params = new URLSearchParams(initData);
  const userRaw = params.get('user');
  const user = userRaw ? JSON.parse(decodeURIComponent(userRaw)) : null;
  res.json({ status: 'ok', userId: user?.id || null, username: user?.username || null });
});

app.get('/api/words', (req, res) => { db.all('SELECT * FROM words', [], (err, rows) => res.json(rows || [])); });

// 🆕 МАРШРУТ: Получить список слов с ошибками (для режима "Повтор")
app.get('/api/words/mistakes', (req, res) => {
  db.all('SELECT * FROM words WHERE mistake_count > 0 ORDER BY mistake_count DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// 🆕 МАРШРУТ: Сообщить об ошибке (Увеличить счетчик слова)
app.post('/api/mistake', (req, res) => {
  const { wordId } = req.body;
  db.run('UPDATE words SET mistake_count = mistake_count + 1 WHERE id = ?', [wordId], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ status: 'ok' });
  });
});

app.get('/api/grammar', (req, res) => { 
  db.all('SELECT * FROM grammar_tasks', [], (err, rows) => 
    res.json(rows.map(task => ({ ...task, options: JSON.parse(task.options) })))
  );
});

app.get('/api/user/:userId', (req, res) => {
  const userId = String(req.params.userId);
  db.get('SELECT * FROM users WHERE telegram_id = ?', [userId], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) {
      db.run('INSERT INTO users (telegram_id, xp, streak, level) VALUES (?, 0, 0, 1)', [userId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ telegram_id: userId, xp: 0, streak: 0, level: 1 });
      });
    } else {
      res.json(user);
    }
  });
});

app.post('/api/reward', (req, res) => {
  const { userId, type } = req.body;
  const userStrId = String(userId);
  db.get('SELECT * FROM users WHERE telegram_id = ?', [userStrId], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) {
       db.run('INSERT INTO users (telegram_id, xp, streak, level) VALUES (?, 10, 0, 1)', [userStrId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ telegram_id: userStrId, xp: 10, streak: 0, level: 1 });
      });
      return;
    }

    let newXp = user.xp;
    if (type === 'learn_word') newXp += 10;
    if (type === 'grammar_correct') newXp += 20;
    if (type === 'test_correct') newXp += 15;

    const newLevel = Math.floor(newXp / 100) + 1;
    db.run('UPDATE users SET xp = ?, streak = ?, level = ? WHERE telegram_id = ?',
      [newXp, user.streak, newLevel, userStrId], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ xp: newXp, streak: user.streak, level: newLevel });
      }
    );
  });
});

app.get('/api/quiz', (req, res) => {
  db.all('SELECT * FROM words', [], (err, allWords) => {
    if (err) return res.status(500).json({ error: err.message });
    allWords.sort(() => Math.random() - 0.5);
    const correctWord = allWords[0];
    const distractors = allWords.slice(1, 4);
    const options = [
      { id: correctWord.id, text: correctWord.translation },
      ...distractors.map(w => ({ id: w.id, text: w.translation }))
    ].sort(() => Math.random() - 0.5);
    res.json({ targetWord: correctWord.word, transcription: correctWord.transcription, correctId: correctWord.id, options });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Backend running on http://localhost:${PORT}`));