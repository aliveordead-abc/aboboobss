import { useState, useEffect } from 'react';

export default function WordyGame({ user, onBack }) {
  const [scenarios, setScenarios] = useState([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(60);
  const [status, setStatus] = useState('loading');
  const [history, setHistory] = useState([]);
  const [modal, setModal] = useState(null);
  const [feedback, setFeedback] = useState(null); // 'success' | 'error' | null

  // 1. Загрузка и генерация пар
  useEffect(() => {
    fetch('/api/words')
      .then(res => res.json())
      .then(words => {
        if (!Array.isArray(words) || words.length < 2) throw new Error('empty');
        const pool = words.sort(() => Math.random() - 0.5).slice(0, 120);
        const scenarios = pool.map(w => {
          const isMatch = Math.random() > 0.5;
          let display = w.translation;
          if (!isMatch) {
            let fake;
            do { fake = pool[Math.floor(Math.random() * pool.length)]; }
            while (fake.translation === w.translation);
            display = fake.translation;
          }
          return { word: w.word, trans: w.transcription || '', correct: w.translation, display, isMatch };
        });
        setScenarios(scenarios.sort(() => Math.random() - 0.5));
        setStatus('playing');
      })
      .catch(() => setStatus('error'));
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
  const handleTap = (isCorrectTap) => {
    if (status !== 'playing' || scenarios.length === 0) return;
    const cur = scenarios[idx % scenarios.length];
    const gotPoint = cur.isMatch === isCorrectTap;
    
    setScore(s => s + (gotPoint ? 1 : 0));
    setHistory(h => [...h, { ...cur, gotPoint }]);
    setIdx(i => i + 1);
    
    setFeedback(gotPoint ? 'success' : 'error');
    setTimeout(() => setFeedback(null), 500);

    if (window.Telegram?.WebApp?.HapticFeedback) {
      window.Telegram.WebApp.HapticFeedback.impactOccurred(gotPoint ? 'success' : 'error');
    }
  };

  // 4. Рестарт
  const restart = () => {
    setScore(0); setIdx(0); setTime(60); setHistory([]); setStatus('playing'); 
    setModal(null); setFeedback(null);
    setScenarios(prev => [...prev].sort(() => Math.random() - 0.5));
  };

  // --- МОДАЛКА ---
  const Modal = ({ type, list }) => {
    if (!modal) return null;
    return (
      <div style={{position:'fixed',inset:0,zIndex:999,background:'rgba(0,0,0,0.5)',backdropFilter:'blur(5px)',display:'flex',alignItems:'center',justifyContent:'center'}} onClick={() => setModal(null)}>
        <div style={{background:'var(--tg-theme-bg-color, #fff)',borderRadius:'18px',width:'92%',maxWidth:'360px',maxHeight:'75vh',display:'flex',flexDirection:'column',overflow:'hidden',boxShadow:'0 8px 24px rgba(0,0,0,0.15)'}} onClick={e => e.stopPropagation()}>
          <div style={{padding:'14px 16px',borderBottom:'1px solid rgba(0,0,0,0.06)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3 style={{margin:0,fontSize:'15px',fontWeight:'700',color:'var(--tg-theme-text-color)'}}>{type === 'ok' ? '✅ Верно' : '❌ Ошибки'} ({list.length})</h3>
            <button onClick={() => setModal(null)} style={{background:'none',border:'none',fontSize:'18px',cursor:'pointer',color:'var(--tg-theme-hint-color)'}}>✕</button>
          </div>
          <div style={{padding:'10px 14px 16px',overflowY:'auto',WebkitOverflowScrolling:'touch',flex:1}}>
            {list.length === 0 && <div style={{textAlign:'center',padding:'20px',color:'var(--tg-theme-hint-color)'}}>Пусто</div>}
            {list.map((item, i) => (
              <div key={i} style={{padding:'8px',background:'var(--tg-theme-secondary-bg-color)',borderRadius:'10px',marginBottom:'6px'}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:'4px'}}>
                  <span style={{fontWeight:'600',fontSize:'13px',color:'var(--tg-theme-text-color)'}}>{item.word}</span>
                  <span style={{fontSize:'10px',padding:'2px 5px',borderRadius:'4px',background: item.gotPoint ? '#dcfce7' : '#fee2e2',color: item.gotPoint ? '#16a34a' : '#dc2626'}}>{item.gotPoint ? 'Верно' : 'Ошибка'}</span>
                </div>
                <div style={{fontSize:'12px',display:'flex',alignItems:'center',gap:'6px',flexWrap:'wrap'}}>
                  {item.display !== item.correct && <span style={{textDecoration:'line-through',color:'#ef4444',opacity:0.7}}>{item.display}</span>}
                  <span style={{color: item.display !== item.correct ? '#22c55e' : 'var(--tg-theme-text-color)', fontWeight: 600}}>{item.correct}</span>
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
    const ok = history.filter(h => h.gotPoint);
    const bad = history.filter(h => !h.gotPoint);
    return (
      <div className="screen-container">
        <div className="screen-header">
          <button className="back-btn" onClick={onBack}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></button>
          <span>Wordy</span>
          <span className="counter">Итог</span>
        </div>
        <div style={{padding:'20px',display:'flex',flexDirection:'column',alignItems:'center',gap:'14px',maxWidth:'380px',margin:'0 auto'}}>
          <div style={{width:'100%',background:'var(--tg-theme-bg-color)',borderRadius:'16px',padding:'18px',textAlign:'center',boxShadow:'0 4px 10px rgba(0,0,0,0.05)'}}>
            <h2 style={{margin:'0 0 10px',fontSize:'19px',fontWeight:'700',color:'var(--tg-theme-text-color)'}}>⏱ Время вышло!</h2>
            <div style={{display:'flex',justifyContent:'center',gap:'20px'}}>
              <div><b style={{fontSize:'24px',color:'var(--tg-theme-button-color)'}}>{score}</b><br/><span style={{fontSize:'12px',color:'var(--tg-theme-hint-color)'}}>верных</span></div>
              <div><b style={{fontSize:'24px',color:'var(--tg-theme-button-color)'}}>{history.length ? Math.round((score/history.length)*100) : 0}%</b><br/><span style={{fontSize:'12px',color:'var(--tg-theme-hint-color)'}}>точность</span></div>
            </div>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px',width:'100%'}}>
            <button type="button" className="main-btn" style={{background:'#22c55e',boxShadow:'none'}} onClick={() => setModal('ok')}>✅ Верно ({ok.length})</button>
            <button type="button" className="main-btn" style={{background:'#ef4444',boxShadow:'none'}} onClick={() => setModal('bad')}>❌ Ошибки ({bad.length})</button>
          </div>
          <button type="button" className="main-btn" onClick={restart}>Играть снова</button>
          <button type="button" className="main-btn" style={{background:'var(--tg-theme-secondary-bg-color)',color:'var(--tg-theme-text-color)',boxShadow:'none'}} onClick={onBack}>В меню</button>
        </div>
        <Modal type={modal} list={modal === 'ok' ? ok : bad} />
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
        <div className="wordy-layout">
          {/* 🟢 Слот под уведомление (фиксированная высота, не сдвигает верстку) */}
          <div className="wordy-feedback-slot">
            {feedback && (
              <span className={`wordy-feedback ${feedback}`}>
                {feedback === 'success' ? '✅ Правильно' : '❌ Ошибка'}
              </span>
            )}
          </div>

          <div className="wordy-score">Решено: {score}</div>

          {/* 🟡 Карточка с индикатором цвета под ней */}
          {/* 🟡 Карточка с радиальной вспышкой под ней */}
          <div className={`wordy-card-wrapper ${feedback === 'success' ? 'card-success' : ''} ${feedback === 'error' ? 'card-error' : ''}`}>
            <div className="word-card centered-card" style={{minHeight: '180px', padding: '24px 20px'}}>
              <h2 className="word-title" style={{fontSize: '32px', lineHeight: 1.1}}>{cur.word}</h2>
              <p className="word-transcription">{cur.trans}</p>
              <div className="divider" />
              <p className="word-translation" style={{fontSize: '18px', fontWeight: 600, lineHeight: 1.4}}>{cur.display}</p>
            </div>
            {/* 🔥 Вспышка, идущая со всех сторон вниз */}
            <div className={`wordy-flash ${feedback === 'success' ? 'flash-ok' : ''} ${feedback === 'error' ? 'flash-no' : ''}`}></div>
          </div>

          {/* 🔵 Кнопки (стабильные, без скачков) */}
          <div className="wordy-buttons">
            <button type="button" className="main-btn btn-ok" onClick={() => handleTap(true)}>✅ Верно</button>
            <button type="button" className="main-btn btn-no" onClick={() => handleTap(false)}>❌ Нет</button>
          </div>
        </div>
      </div>
    </div>
  );
}