import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { registerUser } from '../../services/authApi'

import AuthCard from '../../components/auth-card/AuthCard'
import AuthField from '../../components/auth-field/AuthField'

import './styles/SignUp.css'


// Страница регистрации

function SignUp() {

  const navigate = useNavigate()

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Регистрация пользователя

  async function handleSubmit(event) {
    event.preventDefault()

    const form = new FormData(event.currentTarget)

    setError('')

    // Проверка совпадения паролей

    if (form.get('password') !== form.get('confirmPassword')) {
      setError('Пароли не совпадают')
      return
    }

    setLoading(true)

    try {

      await registerUser({
        username: form.get('username'),
        email: form.get('email'),
        password: form.get('password')
      })

      // Переход на страницу авторизации

      navigate('/sign-in', { replace: true })

    } catch (error) {

      setError(error.message)

    } finally {

      setLoading(false)

    }
  }

  return (
    <AuthCard
      title="Регистрация"
      topContent={
        <Link className="auth-link sign-up-back" to="/sign-in">
          ← Назад
        </Link>
      }
    >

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
          label="Почта"
          name="email"
          type="email"
          placeholder="Введите почту"
          autoComplete="email"
        />

        <AuthField
          label="Пароль"
          name="password"
          type="password"
          placeholder="Введите пароль"
          autoComplete="new-password"
        />

        <AuthField
          label="Повторите пароль"
          name="confirmPassword"
          type="password"
          placeholder="Повторите пароль"
          autoComplete="new-password"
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
          {loading ? 'Регистрация...' : 'Зарегистрироваться'}
        </button>

      </form>

    </AuthCard>
  )
}

export default SignUp