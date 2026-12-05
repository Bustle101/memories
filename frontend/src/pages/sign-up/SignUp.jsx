import { Link } from 'react-router-dom'

import AuthCard from '../../components/auth-card/AuthCard'
import AuthField from '../../components/auth-field/AuthField'

import './styles/SignUp.css'

// Страница регистрации

function SignUp() {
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
        onSubmit={(event) => event.preventDefault()}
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

        <button className="auth-button" type="submit">
          Зарегистрироваться
        </button>
      </form>

    </AuthCard>
  )
}

export default SignUp