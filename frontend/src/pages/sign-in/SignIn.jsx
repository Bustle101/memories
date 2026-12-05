import { useState } from 'react'
import { Link } from 'react-router-dom'

import { loginUser } from '../../services/authApi'

import AuthCard from '../../components/auth-card/AuthCard'
import AuthField from '../../components/auth-field/AuthField'

import './styles/SignIn.css'

// Страница авторизации

function SignIn({ onLogin }) {

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Отправка данных на сервер

  async function handleSubmit(event) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    setError('')
    setLoading(true)

    try {

      const user = await loginUser({
        username: form.get('username'),
        password: form.get('password')
      })

      onLogin(user)

    } catch (error) {

      setError(error.message)

    } finally {

      setLoading(false)

    }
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

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="auth-button"
          type="submit"
          disabled={loading}
        >
          {loading ? 'Вход...' : 'Войти'}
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