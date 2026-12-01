import { useState } from "react";
import { api } from "../api";
import type { User } from "../types";

export default function AuthScreen({ onAuth, notice }: { onAuth: (u: User) => void; notice?: string }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [f, setF] = useState({ nombre: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (isRegister && !f.nombre.trim()) e.nombre = "Escribí tu nombre";
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Ingresá un email válido";
    if (isRegister ? f.password.length < 6 : !f.password) e.password = isRegister ? "Mínimo 6 caracteres" : "Ingresá tu contraseña";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    setBusy(true);
    try {
      const user = isRegister ? await api.register(f.nombre, f.email, f.password) : await api.login(f.email, f.password);
      onAuth(user);
    } catch (e) {
      setServerError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => { setMode(isRegister ? "login" : "register"); setErrors({}); setServerError(""); };

  
const field = (k: keyof typeof f, label: string, type = "text", auto = "") => {
  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <label className="field">
      <span>{label}</span>
      {isPassword ? (
        <div className="password-wrap">
          <input
            type={inputType}
            value={f[k]}
            autoComplete={auto}
            data-testid={`auth-${k}`}
            onChange={(e) => setF({ ...f, [k]: e.target.value })}
            aria-invalid={!!errors[k]}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-7.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      ) : (
        <input
          type={type}
          value={f[k]}
          autoComplete={auto}
          data-testid={`auth-${k}`}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
          aria-invalid={!!errors[k]}
        />
      )}
      {errors[k] && <small className="err">{errors[k]}</small>}
    </label>
  );
};
  return (
    <div className="auth">
      <form className="panel form" onSubmit={submit} noValidate>
        <div className="brand">
        <img src="/flopify_logo.png" alt="" width={28} height={28} >
        </img>
        <h1>Flopify</h1>
      </div>
        <h2>{isRegister ? "Crear Cuenta" : "Iniciar Sesión"}</h2>
        {notice && <p className="err" role="alert">{notice}</p>}
        {isRegister && field("nombre", "Nombre", "text", "name")}
        {field("email", "Email", "email", "email")}
        {field("password", "Contraseña", "password", isRegister ? "new-password" : "current-password")}
        {serverError && <p className="err" role="alert" data-testid="auth-error">{serverError}</p>}
        <button className="btn primary" disabled={busy} data-testid="auth-submit">
          {isRegister ? "Crear cuenta" : "Entrar"}
        </button>
       
      <p className="auth-switch-text">
      {isRegister ? "Ya tengo cuenta: " : "No tengo cuenta: "}
      <span
      role="button"
      tabIndex={0}
      className="auth-action-word"
      data-testid="auth-switch"
      onClick={switchMode}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          switchMode();
        }
      }}
      >
      {isRegister ? "Iniciar sesión" : "Registrarme"}
      </span>
      </p>
      </form>
    </div>
  );
}
