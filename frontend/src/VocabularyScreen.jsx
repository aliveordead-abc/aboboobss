// import { useState, useEffect } from 'react';

// function VocabularyScreen({ user, initialStats, onUpdateStats, onBack }) {
//   const [words, setWords] = useState([]);
//   const [currentIndex, setCurrentIndex] = useState(0);
//   const [stats, setStats] = useState(initialStats);
//   const [isProcessing, setIsProcessing] = useState(false);
//   const [showToast, setShowToast] = useState(false);
//   const [loading, setLoading] = useState(true);

//   // 🗣 Функция озвучки (Бесплатная Web Speech API)
//   const speakWord = (text) => {
//     if ('speechSynthesis' in window) {
//       // Сначала остановим предыдущую фразу, чтобы не накладывались
//       window.speechSynthesis.cancel(); 
//       const utterance = new SpeechSynthesisUtterance(text);
//       utterance.lang = 'en-US'; // Американский акцент
//       utterance.rate = 0.9;     // Чуть медленнее для обучения
//       window.speechSynthesis.speak(utterance);
//     }
//   };

//   useEffect(() => {
//     fetch('/api/words')
//       .then(res => res.json())
//       .then(data => {
//         if (data && data.length > 0) {
//           // Перемешиваем слова при каждой загрузке
//           setWords([...data].sort(() => Math.random() - 0.5));
//         }
//       })
//       .catch(err => console.error("❌ Ошибка загрузки слов:", err))
//       .finally(() => setLoading(false));
//   }, []);

//   const handleNextWord = async () => {
//     if (isProcessing || words.length === 0) return;
//     setIsProcessing(true);

//     const nextIndex = (currentIndex + 1) % words.length;
//     setCurrentIndex(nextIndex);

//     try {
//       const res = await fetch('/api/reward', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ userId: user.id, type: 'learn_word' })
//       });
//       const data = await res.json();
//       setStats(data);
//       onUpdateStats(data);

//       setShowToast(true);
//       setTimeout(() => setShowToast(false), 1500);
//     } catch (e) {
//       console.error("❌ Ошибка обновления XP:", e);
//     } finally {
//       setIsProcessing(false);
//     }
//   };

//   if (loading) return <div className="loader">Загрузка словаря...</div>;
//   if (words.length === 0) return <div className="empty">Словарь пуст</div>;

//   const currentWord = words[currentIndex];
//   const progressPercent = ((currentIndex + 1) / words.length) * 100;

//   return (
//     <div className="screen-container">
//       {showToast && <div className="xp-toast">+10 XP ⭐️</div>}

//       <div className="screen-header">
//         <button className="back-btn" onClick={onBack}>←</button>
//         <span>Словарь</span>
//         <span className="counter">{currentIndex + 1}/{words.length}</span>
//       </div>

//       <div className="content-area full-screen-card">
//         <div className="word-card centered-card">

//           {/* 🔊 КЛИКАБЕЛЬНАЯ ОБЛАСТЬ ОЗВУЧКИ */}
//           <div onClick={() => speakWord(currentWord.word)} style={{ cursor: 'pointer' }}>
//             <h1 className="word-title">{currentWord.word}</h1>
//             <p className="word-transcription">{currentWord.transcription}</p>
//           </div>

//           <div className="divider"></div>

//           <p className="word-translation">{currentWord.translation}</p>

//           <div className="example-block">
//             <span className="example-label">Пример</span>
//             <p className="example-text">{currentWord.example}</p>
//             <p className="example-text-trans">{currentWord.example_trans}</p>
//           </div>
//         </div>
//       </div>

//       <div className="footer-area">
//         <div className="progress-track">
//           <div className="progress-fill" style={{ width: `${progressPercent}%` }}></div>
//         </div>
//         <button className="main-btn" onClick={handleNextWord} disabled={isProcessing}>
//           {isProcessing ? '...' : 'Дальше →'}
//         </button>
//       </div>
//     </div>
//   );
// }

// export default VocabularyScreen;

import { useState, useEffect } from 'react';

function VocabularyScreen({ user, initialStats, onUpdateStats, onBack }) {
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stats, setStats] = useState(initialStats);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [loading, setLoading] = useState(true);

  // 🗣 Озвучка
  const speakWord = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);

      // 📱 Вибрация (Haptic Feedback)
      const tg = window.Telegram.WebApp;
      if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
    }
  };

  useEffect(() => {
    fetch('/api/words')
      .then(res => res.json())
      .then(data => {
        if (data && data.length > 0) {
          setWords([...data].sort(() => Math.random() - 0.5));
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleNextWord = async () => {
    if (isProcessing || words.length === 0) return;
    setIsProcessing(true);

    // Вибрация при нажатии
    const tg = window.Telegram.WebApp;
    if (tg.HapticFeedback) tg.HapticFeedback.selectionChanged();

    const nextIndex = (currentIndex + 1) % words.length;
    setCurrentIndex(nextIndex);

    // ... (код начисления XP без изменений) ...
    try {
      const res = await fetch('/api/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, type: 'learn_word' })
      });
      const data = await res.json();
      setStats(data);
      onUpdateStats(data);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 1500);
    } catch (e) { console.error(e); }
    finally { setIsProcessing(false); }
  };

  if (loading) return <div className="loader">Загрузка...</div>;
  if (words.length === 0) return <div className="empty">Пусто</div>;

  const currentWord = words[currentIndex];

  // 👈 Функция Свайпа Влево (Назад)
  const handleSwipe = (e) => {
    const touchStart = e.changedTouches[0].pageX;
    const touchEnd = e.changedTouches[0].pageY;
    // Если свайп был от левого края (менее 50px) вправо
    if (touchStart < 50 && touchEnd < touchStart + 50) {
      onBack();
    }
  };

  return (
    <div className="screen-container">
      {showToast && <div className="xp-toast">✨ Супер!</div>}

      <div className="screen-header">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <span>Словарь</span>
        <span className="counter">{currentIndex + 1}/{words.length}</span>
      </div>

      <div className="content-area full-screen-card">
        {/* Анимация карточки: key={currentIndex} заставляет React перезапускать анимацию при смене слова */}
        <div className="word-card centered-card fade-in" key={currentIndex}>

          <div className="word-title-container">
            <h1 className="word-title">{currentWord.word}</h1>

            {/* 🔊 КРАСИВАЯ ИКОНКА ДИНАМИКА */}
            <button className="icon-btn" onClick={() => speakWord(currentWord.word)}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
            </button>
          </div>

          <p className="word-transcription">{currentWord.transcription}</p>
          <div className="divider"></div>
          <p className="word-translation">{currentWord.translation}</p>

          <div className="example-block">
            <span className="example-label">Пример</span>
            <p className="example-text">{currentWord.example}</p>
            <p className="example-text-trans">{currentWord.example_trans}</p>
          </div>
        </div>
      </div>

      <div className="footer-area">
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}></div>
        </div>
        <button className="main-btn" onClick={handleNextWord} disabled={isProcessing}>
          {isProcessing ? '...' : 'Дальше →'}
        </button>
      </div>
    </div>
  );
}
export default VocabularyScreen;