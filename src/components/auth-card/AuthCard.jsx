import './styles/AuthCard.css'

// 
function AuthCard({ title, children, topContent }) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        {topContent}

        <h1 className="auth-title">{title}</h1>

        {children}
      </div>
    </main>
  )
}

export default AuthCard