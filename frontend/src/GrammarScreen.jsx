import { useState, useEffect } from 'react';

function GrammarScreen({ user, onUpdateStats, onBack }) {
  const [tasks, setTasks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    fetch('/api/grammar')
      .then(res => res.json())
      .then(data => setTasks(data));
  }, []);

  if (tasks.length === 0) return <div className="empty">Загрузка вопросов...</div>;

  const currentTask = tasks[currentIndex];

  const handleOptionClick = async (index) => {
    if (isAnswered) return;

    setSelectedOption(index);
    setIsAnswered(true);

    // Если ответ правильный, начисляем XP
    if (index === currentTask.correct) {
      try {
        const res = await fetch('/api/reward', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id, type: 'grammar_correct' })
        });
        const data = await res.json();
        onUpdateStats(data);
      } catch (e) {
        console.error("Ошибка начисления XP:", e);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex < tasks.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setIsFinished(true);
    }
  };

  if (isFinished) {
    return (
      <div className="screen-container centered">
        <h2>🎉 Поздравляем!</h2>
        <p>Ты прошел все задания по грамматике.</p>
        <button className="main-btn" onClick={onBack}>В меню</button>
      </div>
    );
  }

  const isCorrect = selectedOption === currentTask.correct;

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
      <div className="screen-header">
        <button className="back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <span>Грамматика</span>
        <span>{currentIndex + 1}/{tasks.length}</span>
      </div>

      <div className="content-area quiz-mode">
        <div className="quiz-card">
          <h2 className="question-text">{currentTask.question}</h2>

          <div className="options-grid">
            {currentTask.options.map((option, idx) => {
              let className = 'option-btn';
              if (isAnswered) {
                if (idx === currentTask.correct) className += ' correct';
                else if (idx === selectedOption) className += ' wrong';
                else className += ' disabled';
              }

              return (
                <button
                  key={idx}
                  className={className}
                  onClick={() => handleOptionClick(idx)}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className={`explanation-box ${isCorrect ? 'success' : 'error'}`}>
              <p className="result-title">{isCorrect ? '✅ Правильно!' : '❌ Неверно'}</p>
              <p className="explanation-text">{currentTask.explanation}</p>
              <button className="next-btn" onClick={handleNext}>
                Далее →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default GrammarScreen;