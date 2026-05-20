import React from 'react';

function ProfileScreen({ user, stats }) {
  const getRank = (xp) => {
    if (xp < 100) return 'Новичок';
    if (xp < 300) return 'Ученик';
    if (xp < 600) return 'Знаек';
    return 'Эксперт';
  };

  return (
    <div className="profile-content">
      <div className="profile-header">
        <div className="profile-avatar">
          <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.first_name || 'User')}&background=8b5cf6&color=fff&size=128`} alt="avatar" />
        </div>
        <h2 className="profile-name">{user?.first_name} {user?.last_name || ''}</h2>
        <p className="profile-username">@{user?.username || 'telegram_user'}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><b>{stats.xp || 0}</b><span>XP</span></div>
        <div className="stat-card"><b>Lvl {stats.level || 1}</b><span>Уровень</span></div>
        <div className="stat-card"><b>{stats.streak || 0} 🔥</b><span>Дней</span></div>
        <div className="stat-card"><b>{getRank(stats.xp || 0)}</b><span>Ранг</span></div>
      </div>

      <div className="profile-actions">
        <div className="action-card">
          <div className="action-icon">📊</div>
          <div className="action-info"><h4>Повтор ошибок</h4><p>Слова, которые требуют внимания</p></div>
          <span className="action-arrow">→</span>
        </div>
        <div className="action-card">
          <div className="action-icon">⚙️</div>
          <div className="action-info"><h4>Настройки</h4><p>Звук, тема, уведомления</p></div>
          <span className="action-arrow">→</span>
        </div>
        <div className="action-card">
          <div className="action-icon">💬</div>
          <div className="action-info"><h4>Поддержка</h4><p>Написать разработчику</p></div>
          <span className="action-arrow">→</span>
        </div>
      </div>
    </div>
  );
}

export default ProfileScreen;