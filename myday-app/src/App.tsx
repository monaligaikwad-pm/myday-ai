
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [completedTasks, setCompletedTasks] = useState<string[]>(() => {
  const savedTasks = localStorage.getItem('myday-completed-tasks')
  return savedTasks ? JSON.parse(savedTasks) : []
})

  const tasks = [
    'Review today’s tasks',
    'Spend time learning',
    'Make time for a walk',
  ]

  const schedule = [
    {
      time: '10:00 AM',
      title: 'Morning planning',
      description: 'Review your priorities',
    },
    {
      time: '2:00 PM',
      title: 'Project work',
      description: 'MyDay AI development',
    },
  ]

  const toggleTask = (task: string) => {
    setCompletedTasks((previous) =>
      previous.includes(task)
        ? previous.filter((item) => item !== task)
        : [...previous, task]
    )
  }
   useEffect(() => {
    localStorage.setItem(
      'myday-completed-tasks',
      JSON.stringify(completedTasks)
    )
  }, [completedTasks])
  const now = new Date()

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).toUpperCase()

  const hour = now.getHours()

  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening'
        const connectGoogleCalendar = () => {
  window.location.href = 'http://localhost:8001/auth/google/login'  
}
  return (

    <div className="app">
      <header className="header">
        <div>
          <h1>MyDay AI</h1>
          <p>Your day, thoughtfully organised.</p>
        </div>
        <button className="icon-button" aria-label="Notifications">
          ♧
        </button>
      </header>

      <main className="dashboard">
        <section className="greeting">
          <p className="eyebrow">{formattedDate}</p>
<h2>{greeting}, Monali!</h2>
          <p>Let's make today a little more manageable.</p>
        </section>

        <section className="card briefing">
          <div className="section-heading">
            <span>☀️ Your daily briefing</span>
            <span className="tag">TODAY</span>
          </div>
          <h3>You've got this!</h3>
          <p>
            You have a few priorities today. There's room to make time
            for yourself, too.
          </p>
          
<div className="briefing-stats">
  <div>
   <strong>{schedule.length}</strong>
<span>Appointments</span>
  </div>
  <div>
    <strong>{tasks.length - completedTasks.length}</strong>
    <span>Pending tasks</span>
  </div>
  <div>
    <strong>1</strong>
    <span>Wellness goal</span>
  </div>
</div>

        </section>

        <section className="card">
          <div className="section-heading">
            <h3>Today's schedule</h3>
                    <section className="card">
          <div className="section-heading">
            <h3>Connections</h3>
            <span className="tag">SET UP</span>
          </div>

          <p>Connect your calendar to bring your day together.</p>

          <button
            className="connect-button"
            onClick={connectGoogleCalendar}
          >
            Connect Google Calendar
          </button>
        </section>
            <span className="muted">View all →</span>
          </div>
          {schedule.map((item) => (
            <div className="schedule-item" key={`${item.time}-${item.title}`}>
              <span className="time">{item.time}</span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </section>

<section className="card">
  <div className="section-heading">
    <h3>Your priorities</h3>
    <span className="muted">
      {tasks.length - completedTasks.length} pending
    </span>
  </div>

  {tasks.map((task) => (
    <label className="task" key={task}>
      <input
        type="checkbox"
        checked={completedTasks.includes(task)}
        onChange={() => toggleTask(task)}
      />
      <span>{task}</span>
    </label>
  ))}
</section>

        

        <section className="card wellness">
          <div className="section-heading">
            <h3>Wellness check-in</h3>
            <span>♡</span>
          </div>
          <p>A little progress is still progress.</p>
          <div className="wellness-grid">
            <div>
              <span>💧</span>
              <strong>Water</strong>
              <small>Stay hydrated</small>
            </div>
            <div>
              <span>🚶</span>
              <strong>Movement</strong>
              <small>Find time to move</small>
            </div>
            <div>
              <span>🥗</span>
              <strong>Nutrition</strong>
              <small>Plan your next meal</small>
            </div>
          </div>
        </section>

        <section className="assistant-prompt">
          <div>
            <span className="assistant-icon">✦</span>
            <div>
              <strong>Ask MyDay</strong>
              <p>What would you like help with?</p>
            </div>
          </div>
          <button aria-label="Start a conversation">→</button>
        </section>

        <footer>
          MyDay AI · Your personal day companion
        </footer>
      </main>
    </div>
  )
}

export default App
