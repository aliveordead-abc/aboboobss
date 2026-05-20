import { useState, useEffect } from 'react';

function ListeningScreen({ user, onUpdateStats, onBack }) {
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [options, setOptions] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/words').then(res => res.json()).then(data => {
      const shuffled = [...data].sort(() => Math.random() - 0.5).slice(0, 10);
      setWords(shuffled);
      prepareNextWord(0, shuffled);
      setLoading(false);
    });
  }, []);

  const prepareNextWord = (index, currentList) => {
    if (index >= currentList.length) return;
    const target = currentList[index];
    const distractors = currentList.filter(w => w.id !== target.id).sort(() => Math.random() - 0.5).slice(0, 3);
    
    const opts = [
      { id: 'correct', text: target.translation },
      ...distractors.map(w => ({ id: `wrong-${w.id}`, text: w.translation }))
    ].sort(() => Math.random() - 0.5);

    setOptions(opts);
    setTimeout(() => speak(target.word), 400);
  };

  const speak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      window.speechSynthesis.speak(u);
      if (window.Telegram.WebApp.HapticFeedback) window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
    }
  };

  const handleAnswer = (id) => {
    if (selectedOption) return;
    
    const isWin = id === 'correct';
    setSelectedOption(id);
    setIsCorrect(isWin);

    // ❗❗❗ ВОТ ЗДЕСЬ ДОБАВЛЕНА ОТПРАВКА ОШИБКИ ❗❗
    if (!isWin) {
      // Если ошибка, отправляем ID правильного слова в базу
      fetch('/api/mistake', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({wordId: words[currentIndex].id})
      });
    }
    // ❗❗❗ КОНЕЦ ❗❗

    if (isWin) {
      fetch('/api/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, type: 'test_correct' })
      }).then(r => r.json()).then(d => onUpdateStats(d));
    }

    setTimeout(() => {
      const nextIndex = currentIndex + 1;
      if (nextIndex < words.length) {
        setCurrentIndex(nextIndex);
        setSelectedOption(null);
        setIsCorrect(null);
        prepareNextWord(nextIndex, words);
      } else {
        setLoading(true);
        setTimeout(() => setLoading(false), 1000);
      }
    }, 1200);
  };

  if (currentIndex >= words.length) {
    return (
      <div className="screen-container centered-screen">
        <div className="result-icon">🎉</div>
        <h2>Отличное ухо!</h2>
        <p className="result-text">Ты прошел все слова.</p>
        <button className="main-btn" style={{ marginTop: '24px' }} onClick={onBack}>В меню</button>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-header">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </button>
        <span>На слух</span>
        <button className="back-btn" onClick={() => speak(words[currentIndex].word)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      </div>

      <div className="content-area listening-layout">
        <button className="listening-play-btn" onClick={() => speak(words[currentIndex].word)}>
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
        
        <p className="listening-hint">Выбери перевод слова</p>

        <div className="options-grid">
          {options.map((opt, idx) => {
            let styleClass = '';
            if (selectedOption) {
              if (opt.id === 'correct') styleClass = 'correct';
              else if (opt.id === selectedOption) styleClass = 'wrong';
              else styleClass = 'disabled';
            }
            return (
              <button 
                key={idx} 
                className={`option-btn ${styleClass}`} 
                onClick={() => handleAnswer(opt.id)}
                disabled={selectedOption !== null}
              >
                {opt.text}
              </button>
            );
          })}
        </div>

        {selectedOption && (
          <div className={`feedback-box ${isCorrect ? 'success' : 'error'}`}>
            {isCorrect ? '✅ Правильно!' : '❌ Неправильно'}
          </div>
        )}
      </div>
    </div>
  );
}

export default ListeningScreen;