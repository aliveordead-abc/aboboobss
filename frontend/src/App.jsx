import { useState, useEffect } from 'react';
import VocabularyScreen from './VocabularyScreen';
import GrammarScreen from './GrammarScreen';
import WordTestScreen from './WordTestScreen';
import ListeningScreen from './ListeningScreen';
import WritingScreen from './WritingScreen';
import SpeakingScreen from './SpeakingScreen';
import MistakeScreen from './MistakeScreen';
import WordyGame from './WordyGame';
import ProfileScreen from './ProfileScreen';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [activeMode, setActiveMode] = useState(null);
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ xp: 0, streak: 0, level: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
    tg.setHeaderColor(tg.themeParams.secondary_bg_color || '#f5f5f5');

    const params = new URLSearchParams(tg.initData);
    const userData = JSON.parse(decodeURIComponent(params.get('user')));

    if (userData) {
      setUser(userData);
      fetch(`/api/user/${userData.id}`)
        .then(res => res.json())
        .then(data => { setStats(data); setLoading(false); });
    }
  }, []);

  if (activeMode === 'learn') return <VocabularyScreen user={user} initialStats={stats} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
  if (activeMode === 'test') return <WordTestScreen user={user} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
  if (activeMode === 'grammar') return <GrammarScreen user={user} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
  if (activeMode === 'listening') return <ListeningScreen user={user} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
  if (activeMode === 'writing') return <WritingScreen user={user} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
  if (activeMode === 'speaking') return <SpeakingScreen user={user} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
  if (activeMode === 'mistakes') return <MistakeScreen user={user} onUpdateStats={setStats} onBack={() => setActiveMode(null)} />;
 if (activeMode === 'wordy') return <WordyGame user={user} onBack={() => setActiveMode(null)} />;

  if (loading) return <div className="loader">Загрузка...</div>;

  return (
    <div className="app-container clean-ui">
      {activeTab === 'home' && (
        <div className="home-content">
          <div className="header-clean">
            <h1 className="greeting-text">Привет, {user?.first_name} 👋</h1>
            <p className="subtitle-text">Выбери режим тренировки</p>
          </div>
          <div className="menu-grid clean">
            <div className="section-title">Режимы</div>
            <div className="menu-card modern" onClick={() => setActiveMode('wordy')}>
              <div className="icon-box" style={{ background: 'linear-gradient(135deg, #f97316, #ef4444)' }}>⚡️</div>
              <div className="card-content"><h3>Wordy Game</h3><p>40 слов за 60 секунд</p></div>
            </div>
            <div className="menu-card modern" onClick={() => setActiveMode('mistakes')}>
              <div className="icon-box" style={{ background: '#e74c3c' }}>🆘</div>
              <div className="card-content"><h3>Повтор ошибок</h3><p>Закрепи проблемные слова</p></div>
            </div>
            <div className="menu-card modern" onClick={() => setActiveMode('learn')}>
              <div className="icon-box blue-gradient">📚</div>
              <div className="card-content"><h3>Словарь</h3><p>Изучение карточками</p></div>
            </div>
            <div className="menu-card modern" onClick={() => setActiveMode('writing')}>
              <div className="icon-box purple-gradient">✍️</div>
              <div className="card-content"><h3>Диктант</h3><p>Напиши слово правильно</p></div>
            </div>
            <div className="menu-card modern" onClick={() => setActiveMode('listening')}>
              <div className="icon-box green-gradient">🎧</div>
              <div className="card-content"><h3>На слух</h3><p>Угадай слово по звуку</p></div>
            </div>
            <div className="menu-card modern" onClick={() => setActiveMode('test')}>
              <div className="icon-box orange-gradient">⚡️</div>
              <div className="card-content"><h3>Тест</h3><p>Тренировка на скорость</p></div>
            </div>
            <div className="menu-card modern" onClick={() => setActiveMode('speaking')}>
              <div className="icon-box" style={{ background: '#e74c3c' }}>🎙</div>
              <div className="card-content"><h3>Говорим</h3><p>Тренировка произношения</p></div>
            </div>
          </div>
        </div>
      )}

      {/* {activeTab === 'stats' && (
        <div className="stats-content">
          <div className="header-clean"><h1 className="greeting-text">Мой прогресс</h1></div>
          <div className="daily-goal-card">
            <div className="goal-text"><h3>Цель на сегодня</h3><p>Продолжай учиться!</p></div>
            <div className="progress-ring">
              <svg width="120" height="120" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="50" stroke="var(--tg-theme-hint-color)" strokeWidth="8" fill="none" opacity="0.2" />
                <circle cx="60" cy="60" r="50" stroke="var(--tg-theme-button-color)" strokeWidth="8" fill="none" strokeDasharray="314" strokeDashoffset={314 - (314 * ((stats.xp || 0) % 100) / 100)} transform="rotate(-90 60 60)" />
              </svg>
              <div className="ring-center"><span className="ring-icon">🔥</span><span className="ring-text">{(stats.xp || 0) % 100}%</span></div>
            </div>
            <div className="stats-row-horizontal">
              <div className="stat-pill purple"><div className="stat-val">{stats.xp}</div><div className="stat-label">XP</div></div>
              <div className="stat-pill blue"><div className="stat-val">Lvl {stats.level}</div><div className="stat-label">{stats.xp < 100 ? 'Новичок' : stats.xp < 300 ? 'Ученик' : stats.xp < 600 ? 'Знаек' : 'Эксперт'}</div></div>
            </div>
          </div>
        </div>
      )} */}

      {activeTab === 'profile' && (
        <ProfileScreen user={user} stats={stats} />
      )}

      <nav className="bottom-nav">
        <button className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => { setActiveTab('home'); setActiveMode(null); }}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
          <span>Обучение</span>
        </button>
        <button className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /></svg>
          <span>Профиль</span>
        </button>
      </nav>
    </div>
  );
}
export default App;