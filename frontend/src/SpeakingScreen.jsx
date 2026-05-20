import { useState, useEffect } from 'react';

function SpeakingScreen({ user, onUpdateStats, onBack }) {
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState('idle'); // idle, listening, processing, correct, wrong
  const [supported, setSupported] = useState(true);

  // 1. Загрузка слов и проверка API
  useEffect(() => {
    fetch('/api/words').then(res => res.json()).then(data => {
      setWords([...data].sort(() => Math.random() - 0.5));
    });

    // Проверяем поддержку Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
    }
  }, []);

  const currentWord = words[currentIndex];
  if (!currentWord) return <div className="loader">Загрузка...</div>;

  // 2. Функция старта
  const startListening = () => {
    if (status !== 'idle' || isListening) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    setStatus('listening');
    setTranscript("");

    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript.trim().toLowerCase();
      setTranscript(spoken);
      checkAnswer(spoken);
    };

    recognition.onerror = (event) => {
      console.error('Speech error:', event.error);
      setIsListening(false);
      setStatus('error');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (e) {
      console.error("Mic start error:", e);
      setIsListening(false);
      setStatus('error');
    }
  };

  // 3. Проверка ответа
  const checkAnswer = (spoken) => {
    setStatus('processing');
    const target = currentWord.word.toLowerCase().trim();
    
    // Простая нормализация (убираем лишнее)
    const clean = (str) => str.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, "").replace(/\s{2,}/g, " ");
    
    setTimeout(() => {
      if (clean(spoken) === clean(target)) {
        setStatus('correct');
        if (window.Telegram.WebApp.HapticFeedback) window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
        
        // Награда
        fetch('/api/reward', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id, type: 'test_correct' })
        })
        .then(r => r.json())
        .then(d => onUpdateStats(d))
        .catch(console.error);

        setTimeout(nextWord, 1200);
      } else {
        setStatus('wrong');
        if (window.Telegram.WebApp.HapticFeedback) window.Telegram.WebApp.HapticFeedback.notificationOccurred('error');
      }
    }, 300);
  };

  const nextWord = () => {
    setCurrentIndex((prev) => (prev + 1) % words.length);
    setTranscript("");
    setStatus('idle');
  };

  // Если API не поддерживается (редко, но бывает)
  if (!supported) {
    return (
      <div className="screen-container centered-screen">
        <h2>🎙 Ошибка</h2>
        <p style={{marginBottom:'20px', color: '#888'}}>Этот браузер не поддерживает голосовой ввод.</p>
        <button className="main-btn" onClick={onBack}>Вернуться</button>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div className="screen-header">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </button>
        <span>Говорим</span>
        <button className="back-btn" onClick={() => {
          const u = new SpeechSynthesisUtterance(currentWord.word);
          u.lang = 'en-US'; window.speechSynthesis.speak(u);
        }}>
           <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
        </button>
      </div>

      <div className="content-area listening-layout">
        <div className="word-card centered-card" style={{height:'auto', padding:'24px', marginBottom:'10px'}}>
          <h2 className="word-title">{currentWord.word}</h2>
          <p className="word-transcription">{currentWord.transcription}</p>
          <p className="word-translation">{currentWord.translation}</p>
        </div>

        <p className="listening-hint">Нажми микрофон и произнеси слово</p>

        <button 
          className={`mic-btn ${isListening ? 'pulse' : ''}`} 
          onClick={startListening}
          disabled={status !== 'idle'}
        >
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        </button>

        {transcript && <div className="speech-result">Услышано: <b>{transcript}</b></div>}

        {status === 'correct' && <div className="feedback-box success">✅ Отлично!</div>}
        {status === 'wrong' && <div className="feedback-box error">❌ Попробуй ещё!</div>}
        {status === 'error' && <div className="feedback-box error">⚠️ Ошибка микрофона</div>}
      </div>
    </div>
  );
}

export default SpeakingScreen;