import { Link, useNavigate } from 'react-router-dom'

import AuthCard from '../../components/auth-card/AuthCard'
import AuthField from '../../components/auth-field/AuthField'

import './styles/SignIn.css'

// Страница авторизации
function SignIn() {

  const navigate = useNavigate()

  // пока что переход на страницу альбомов
  function handleSubmit(event) {
    event.preventDefault()
    navigate('/albums')
  }

  return (
    <AuthCard title="Авторизация">

      <form
        className="auth-form"
        onSubmit={handleSubmit}
      >
        <AuthField
          label="Логин"
          name="username"
          placeholder="Введите логин"
          autoComplete="username"
        />

        <AuthField
          label="Пароль"
          name="password"
          type="password"
          placeholder="Введите пароль"
          autoComplete="current-password"
        />

        <button className="auth-button" type="submit">
          Войти
        </button>
      </form>

      <div className="sign-in-links">
        <Link className="auth-link" to="/sign-up">
          Зарегистрироваться
        </Link>

        <button
          className="auth-link forgot-password-link"
          type="button"
          disabled
        >
          Забыли пароль?
        </button>
      </div>

    </AuthCard>
  )
}

export default SignIn