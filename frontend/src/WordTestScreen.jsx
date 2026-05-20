import { useState, useEffect } from 'react';

export default function WordyGame({ user, onBack }) {
  const [scenarios, setScenarios] = useState([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(60);
  const [status, setStatus] = useState('loading'); // loading | playing | finished
  const [history, setHistory] = useState([]);
  const [showModal, setShowModal] = useState(null);

  // 1. Загрузка слов
  useEffect(() => {
    console.log('[Wordy] Загрузка слов...');
    fetch('/api/words')
      .then(res => res.json())
      .then(data => {
        if (!Array.isArray(data) || data.length < 2) throw new Error('Словарь пуст');
        const pool = data.sort(() => Math.random() - 0.5).slice(0, 100);
        const scenarios = pool.map(w => {
          const isMatch = Math.random() > 0.5;
          let display = w.translation;
          if (!isMatch) {
            let fake;
            do { fake = pool[Math.floor(Math.random() * pool.length)]; }
            while (fake.translation === w.translation);
            display = fake.translation;
          }
          return { word: w.word, trans: w.transcription, correct: w.translation, display, isMatch };
        });
        setScenarios(scenarios.sort(() => Math.random() - 0.5));
        setStatus('playing');
        console.log('[Wordy] Игра началась');
      })
      .catch(err => { console.error('[Wordy] Ошибка:', err); setStatus('error'); });
  }, []);

  // 2. Таймер
  useEffect(() => {
    if (status !== 'playing') return;
    const timer = setInterval(() => {
      setTime(prev => {
        if (prev <= 1) { clearInterval(timer); setStatus('finished'); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  // 3. Обработка нажатий
  const handleTap = (userChoice) => {
    if (status !== 'playing') return;
    console.log('[Wordy] Нажатие:', userChoice ? '✅ Верно' : '❌ Нет');
    
    const cur = scenarios[idx % scenarios.length];
    const isPoint = cur.isMatch === userChoice;
    
    setScore(s => s + (isPoint ? 1 : 0));
    setHistory(h => [...h, { ...cur, isPoint }]);
    setIdx(i => i + 1);

    if (window.Telegram?.WebApp?.HapticFeedback) {
      window.Telegram.WebApp.HapticFeedback.impactOccurred(isPoint ? 'success' : 'error');
    }
  };

  // 4. Рестарт
  const restart = () => {
    setScore(0); setIdx(0); setTime(60);
    setHistory([]); setStatus('playing'); setShowModal(null);
    setScenarios(prev => [...prev].sort(() => Math.random() - 0.5));
  };

  // --- МОДАЛКА ---
  const Modal = ({ type, items }) => {
    if (!showModal) return null;
    return (
      <div style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(0,0,0,0.55)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center'}} onClick={() => setShowModal(null)}>
        <div style={{background:'var(--tg-theme-bg-color, #fff)',borderRadius:'20px',width:'90%',maxWidth:'360px',maxHeight:'80vh',display:'flex',flexDirection:'column',overflow:'hidden'}} onClick={e => e.stopPropagation()}>
          <div style={{padding:'14px 16px',borderBottom:'1px solid rgba(0,0,0,0.06)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3 style={{margin:0,fontSize:'15px',fontWeight:'700'}}>{type === 'correct' ? '✅ Верно' : '❌ Ошибки'} ({items.length})</h3>
            <button onClick={() => setShowModal(null)} style={{background:'none',border:'none',fontSize:'18px',cursor:'pointer'}}>✕</button>
          </div>
          <div style={{padding:'10px 14px 16px',overflowY:'auto',flex:1}}>
            {items.length === 0 && <div style={{textAlign:'center',padding:'20px',color:'var(--tg-theme-hint-color)'}}>Пусто</div>}
            {items.map((item, i) => (
              <div key={i} style={{padding:'8px',background:'var(--tg-theme-secondary-bg-color)',borderRadius:'10px',marginBottom:'6px'}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:'4px'}}>
                  <span style={{fontWeight:'600',fontSize:'13px'}}>{item.word}</span>
                  <span style={{fontSize:'10px',padding:'2px 5px',borderRadius:'4px',background: item.isPoint ? '#dcfce7' : '#fee2e2',color: item.isPoint ? '#16a34a' : '#dc2626'}}>{item.isPoint ? 'Верно' : 'Ошибка'}</span>
                </div>
                <div style={{fontSize:'12px',display:'flex',alignItems:'center',gap:'6px'}}>
                  {item.display !== item.correct && <span style={{textDecoration:'line-through',color:'#ef4444',opacity:0.7}}>{item.display}</span>}
                  <span style={{color: item.display !== item.correct ? '#22c55e' : 'inherit', fontWeight: 600}}>{item.correct}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // --- РЕЗУЛЬТАТ ---
  if (status === 'finished') {
    const correct = history.filter(h => h.isPoint);
    const wrong = history.filter(h => !h.isPoint);
    return (
      <div className="screen-container">
        <div className="screen-header">
          <button className="back-btn" onClick={onBack}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></button>
          <span>Wordy</span>
          <span className="counter">Итог</span>
        </div>
        <div style={{padding:'20px',display:'flex',flexDirection:'column',alignItems:'center',gap:'16px',maxWidth:'380px',margin:'0 auto'}}>
          <div style={{width:'100%',background:'var(--tg-theme-bg-color)',borderRadius:'16px',padding:'18px',textAlign:'center',boxShadow:'0 4px 10px rgba(0,0,0,0.06)'}}>
            <h2 style={{margin:'0 0 10px',fontSize:'19px'}}>⏱ Время вышло!</h2>
            <div style={{display:'flex',justifyContent:'center',gap:'20px'}}>
              <div><b style={{fontSize:'24px',color:'var(--tg-theme-button-color)'}}>{score}</b><br/><span style={{fontSize:'12px',color:'var(--tg-theme-hint-color)'}}>верных</span></div>
              <div><b style={{fontSize:'24px',color:'var(--tg-theme-button-color)'}}>{history.length ? Math.round((score/history.length)*100) : 0}%</b><br/><span style={{fontSize:'12px',color:'var(--tg-theme-hint-color)'}}>точность</span></div>
            </div>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px',width:'100%'}}>
            <button className="main-btn" style={{background:'#22c55e',boxShadow:'none'}} onClick={() => setShowModal('correct')}>✅ Верно ({correct.length})</button>
            <button className="main-btn" style={{background:'#ef4444',boxShadow:'none'}} onClick={() => setShowModal('wrong')}>❌ Ошибки ({wrong.length})</button>
          </div>
          <button className="main-btn" onClick={restart}>Играть снова</button>
          <button className="main-btn" style={{background:'var(--tg-theme-secondary-bg-color)',color:'var(--tg-theme-text-color)',boxShadow:'none'}} onClick={onBack}>В меню</button>
        </div>
        <Modal type={showModal} items={showModal === 'correct' ? correct : wrong} />
      </div>
    );
  }

  if (status === 'loading') return <div className="loader">Загрузка...</div>;
  if (status === 'error') return <div className="loader">Ошибка словника</div>;

  const cur = scenarios[idx % scenarios.length];

  // --- ИГРА ---
  return (
    <div className="screen-container">
      <div className="screen-header">
        <button className="back-btn" onClick={onBack}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></button>
        <span>Wordy</span>
        <span className="counter" style={{color: time <= 10 ? '#ef4444' : 'inherit', fontWeight: '800', fontSize: '18px'}}>{time}с</span>
      </div>

      <div className="content-area listening-layout">
        <div style={{fontSize:'14px',fontWeight:'600',marginBottom:'10px',color:'var(--tg-theme-hint-color)'}}>Решено: {score}</div>
        
        <div className="word-card centered-card" style={{maxWidth:'300px',width:'100%',padding:'24px 18px',minHeight:'180px'}}>
          <h2 className="word-title" style={{fontSize:'32px'}}>{cur.word}</h2>
          <p className="word-transcription">{cur.trans}</p>
          <div className="divider" />
          <p className="word-translation">{cur.display}</p>
        </div>

        <div style={{display:'flex',gap:'10px',width:'100%',marginTop:'14px',maxWidth:'300px'}}>
          <button 
            className="main-btn" 
            style={{background:'#22c55e',boxShadow:'0 4px 10px rgba(34,197,94,0.25)',color:'#fff',touchAction:'manipulation',WebkitTapHighlightColor:'transparent',cursor:'pointer'}}
            onClick={() => handleTap(true)}
          >✅ Верно</button>
          <button 
            className="main-btn" 
            style={{background:'#ef4444',boxShadow:'0 4px 10px rgba(239,68,68,0.25)',color:'#fff',touchAction:'manipulation',WebkitTapHighlightColor:'transparent',cursor:'pointer'}}
            onClick={() => handleTap(false)}
          >❌ Нет</button>
        </div>
      </div>
    </div>
  );
}