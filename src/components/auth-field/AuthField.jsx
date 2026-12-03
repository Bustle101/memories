function AuthField({
  label,
  name,
  type = 'text',
  placeholder,
  autoComplete
}) {
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>

      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
      />
    </div>
  )
}

export default AuthField