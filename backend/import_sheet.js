const https = require('https');
const fs = require('fs');
const csv = require('csv-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const SHEET_ID = '1hpA6XDzhqGlnEFmQo6M2PwuBlXTNahL4-NTgQ3lXeBg';
const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv`;

console.log('🔄 Подключение к Google Таблице...');

const db = new sqlite3.Database(path.join(__dirname, 'english.db'));

// Очищаем старые слова
db.run("DELETE FROM words", (err) => {
  if (err) {
    console.error("Ошибка очистки базы:", err);
    return;
  }
  console.log('🗑 Старые данные удалены. Загружаем...');
  
  let count = 0;
  let isFirstRow = true;

  https.get(SHEET_URL, (response) => {
    // Проверяем, не вернул ли нам Google ошибку доступа (HTML вместо CSV)
    if (response.statusCode !== 200) {
        console.error(`❌ Ошибка доступа! Код: ${response.statusCode}. Проверьте настройки 'Share' (Доступ) в таблице.`);
        process.exit();
    }

    response.pipe(csv())
      .on('data', (row) => {
        // 🕵️ ОТЛАДКА: Показываем заголовки первой строки
        if (isFirstRow) {
            console.log("🔍 Скрипт видит заголовки:", Object.keys(row));
            isFirstRow = false;
        }

        // Ищем слово в разных возможных вариациях названий столбцов
        const word = row['Word'] || row['word'] || row['1']; 
        const transcription = row['Transcription'] || row['transcription'] || row['2'] || '';
        const translation = row['Translation'] || row['translation'] || row['3'];
        const example = row['Example'] || row['example'] || row['4'] || '';
        const exampleTrans = row['Example Translation'] || row['example translation'] || row['5'] || '';

        // Если слова нет — пропускаем (пустая строка)
        if (!word) return;

        // Сохраняем в базу
        db.run(
          'INSERT INTO words (word, transcription, translation, example, example_trans) VALUES (?, ?, ?, ?, ?)',
          [word, transcription, translation, example, exampleTrans],
          function(err) {
            if (err) console.error("Ошибка записи в БД:", err);
          }
        );
        count++;
      })
      .on('end', () => {
        console.log(`✅ Успешно загружено ${count} слов!`);
        db.close();
      });
  }).on('error', (err) => {
    console.error('❌ Ошибка соединения:', err.message);
  });
});