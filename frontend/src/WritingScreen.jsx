import { useState, useEffect } from 'react';

function WritingScreen({ user, onUpdateStats, onBack }) {
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [status, setStatus] = useState('idle'); 

  useEffect(() => {
    fetch('/api/words').then(res => res.json()).then(data => {
      setWords([...data].sort(() => Math.random() - 0.5));
    });
  }, []);

  const speakWord = () => {
    const u = new SpeechSynthesisUtterance(words[currentIndex].word);
    u.lang = 'en-US';
    window.speechSynthesis.speak(u);
  };

  const checkAnswer = () => {
    if (words.length === 0) return;
    const correct = words[currentIndex].word.toLowerCase();
    const userAns = inputValue.trim().toLowerCase();

    if (userAns === correct) {
      setStatus('correct');
      fetch('/api/reward', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({userId: user.id, type: 'test_correct'})
      }).then(r => r.json()).then(d => onUpdateStats(d));
      setTimeout(nextWord, 1000);
    } else {
      setStatus('wrong');
      // ❗❗❗ ВОТ ЭТОТ КОД СООБЩАЕТ СЕРВЕРУ ОБ ОШИБКЕ ❗❗❗
      fetch('/api/mistake', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({wordId: words[currentIndex].id}) // Отправляем ID слова
      });
      // ❗❗❗ КОНЕЦ ДОБАВЛЕНИЯ ❗❗❗
    }
  };

  const nextWord = () => {
    setInputValue("");
    setStatus('idle');
    setCurrentIndex((prev) => (prev + 1) % words.length);
  };

  if (words.length === 0) return <div className="loader">Загрузка...</div>;
  const current = words[currentIndex];

  return (
    <div className="screen-container">
      <div className="screen-header">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </button>
        <span>Диктант</span>
        <button className="back-btn" onClick={speakWord}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      </div>

      <div className="content-area listening-layout">
        <button className="listening-play-btn" onClick={speakWord}>
          <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
        </button>
        
        <h2 className="word-translation">{current.translation}</h2>
        <p className="listening-hint">Напиши это слово на английском</p>

        <div className="writing-input-container">
          <input 
            type="text" 
            value={inputValue} 
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type here..."
            className={`writing-input ${status === 'wrong' ? 'shake' : ''}`}
            onKeyDown={(e) => e.key === 'Enter' && checkAnswer()}
          />
          <button className="main-btn" onClick={checkAnswer}>Проверить</button>
        </div>

        {status === 'correct' && <div className="feedback-box success">✅ Отлично!</div>}
        {status === 'wrong' && <div className="feedback-box error">❌ Попробуй ещё</div>}
      </div>
    </div>
  );
}
export default WritingScreen;