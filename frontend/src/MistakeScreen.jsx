import { useState, useEffect } from 'react';

function MistakeScreen({ user, onUpdateStats, onBack }) {
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [status, setStatus] = useState('idle'); // idle | correct | wrong
  const [loading, setLoading] = useState(true); // 🔑 Исправление: Сначала загрузка

  useEffect(() => {
    setLoading(true);
    setCurrentIndex(0);
    setWords([]);

    fetch('/api/words/mistakes')
      .then(res => res.json())
      .then(data => {
        // Фильтруем слова, чтобы не было пустых карточек
        const validWords = data.filter(w => w && w.translation && w.word);
        setWords(validWords.sort(() => Math.random() - 0.5));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const speakWord = () => {
    if (words[currentIndex]) {
      const u = new SpeechSynthesisUtterance(words[currentIndex].word);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
    }
  };

  const checkAnswer = () => {
    if (!words[currentIndex] || !inputValue.trim()) return;

    // 🔑 УМНАЯ ПРОВЕРКА (Учитывает скобки)
    const correctRaw = words[currentIndex].word; // Например: "see(saw, seen)"
    const userAns = inputValue.trim().toLowerCase();

    // 1. Создаем массив всех возможных правильных ответов
    let validVariants = [correctRaw.trim().toLowerCase()]; // По умолчанию просто само слово

    if (correctRaw.includes('(')) {
        // Если есть скобки: "see(saw, seen)"
        
        // А) Берем слово ДО скобки -> "see"
        const baseWord = correctRaw.split('(')[0].trim().toLowerCase();
        
        // Б) Берем текст ВНУТРИ скобок -> "saw, seen"
        const insideBrackets = correctRaw.match(/\((.*)\)/)[1];
        
        // В) Разбиваем текст в скобках по запятой -> ["saw", " seen"]
        const forms = insideBrackets.split(',').map(s => s.trim().toLowerCase());
        
        // Г) Объединяем всё: ["see", "saw", "seen"]
        validVariants = [baseWord, ...forms];
    }

    // 2. Проверяем, есть ли ответ пользователя в этом списке
    if (validVariants.includes(userAns)) {
      // ✅ ПРАВИЛЬНО
      setStatus('correct');
      haptic('success');
      fetchReward();
      setTimeout(nextWord, 1000);
    } else {
      // ❌ НЕПРАВИЛЬНО
      setStatus('wrong');
      haptic('error');
      fetchMistake();
      setTimeout(nextWord, 1500);
    }
  };

  const nextWord = () => {
    setInputValue("");
    setStatus('idle');
    if (currentIndex + 1 < words.length) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const haptic = (type) => {
    if (window.Telegram.WebApp.HapticFeedback) {
      window.Telegram.WebApp.HapticFeedback.notificationOccurred(type);
    }
  };

  const fetchReward = () => {
    fetch('/api/reward', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, type: 'test_correct' })
    }).then(r => r.json()).then(d => onUpdateStats(d)).catch(console.error);
  };

  const fetchMistake = () => {
    fetch('/api/mistake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ wordId: words[currentIndex].id })
    }).catch(console.error);
  };

  if (loading) return <div className="loader">Загружаем ошибки...</div>;

  if (words.length === 0) {
    return (
      <div className="screen-container centered-screen">
        <h2>🎉 Ура!</h2>
        <p className="result-text">У тебя нет проблемных слов.</p>
        <button className="main-btn" style={{marginTop:'20px'}} onClick={onBack}>В меню</button>
      </div>
    );
  }

  const current = words[currentIndex];

  return (
    <div className="screen-container">
      <div className="screen-header">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </button>
        <span>Повтор ошибок</span>
        <button className="back-btn" onClick={speakWord}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      </div>

      <div className="content-area listening-layout">
        <div className="word-card centered-card" style={{height:'auto', padding:'24px', marginBottom:'16px'}}>
          <p className="listening-hint" style={{marginBottom:'8px', color: 'rgba(0,0,0,0.6)'}}>Напиши слово на английском</p>
          {/* Показываем перевод (русский) */}
          <h2 className="word-title" style={{color:'var(--tg-theme-text-color)', fontSize:'32px'}}>{current.translation}</h2>
          <p className="word-transcription">{current.transcription}</p>
        </div>

        <div className="writing-input-container">
          <input 
            type="text" 
            value={inputValue} 
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Введи перевод..."
            className={`writing-input ${status === 'wrong' ? 'shake' : ''}`}
            onKeyDown={(e) => e.key === 'Enter' && checkAnswer()}
            disabled={status !== 'idle'}
          />
          <button className="main-btn" onClick={checkAnswer} disabled={status !== 'idle'}>Проверить</button>
        </div>

        {status === 'correct' && <div className="feedback-box success" style={{marginTop:'16px'}}>✅ Верно! +XP</div>}
        
        {status === 'wrong' && (
          <div style={{marginTop:'16px', textAlign:'center'}}>
            <div className="feedback-box error">❌ Не совсем</div>
            <div style={{
              marginTop:'12px', padding:'14px', borderRadius:'12px',
              background:'#fef2f2', border:'1px solid #fecaca', color:'#b91c1c',
              fontSize:'16px', fontWeight:'600', lineHeight:'1.4'
            }}>
              Правильный ответ:<br/>
              <span style={{fontSize:'20px', fontWeight:'800', color:'#dc2626'}}>{current.word}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default MistakeScreen;