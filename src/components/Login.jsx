import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import loginEditorialBackground from "../assets/login-editorial-background.png";
import "./Login.css";

const API_URL = "http://localhost:5001/api";

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [helpMessage, setHelpMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setHelpMessage("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to log in.");
      }

      if (!result.token || !result.user) {
        throw new Error("The server returned an invalid login response.");
      }

      onLogin(result);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleForgotPassword() {
    setHelpMessage(
      "For a password reset, please contact your THREAD & NEEDLE administrator."
    );
  }

  return (
    <main
      className="login-page"
      style={{ "--login-editorial-image": `url("${loginEditorialBackground}")` }}
    >
      <div className="login-backdrop-shade" aria-hidden="true" />

      <div className="login-language" aria-label="Selected language: English">
        <Globe2 size={19} strokeWidth={1.7} />
        <span>English</span>
        <ChevronDown size={16} strokeWidth={1.8} />
      </div>

      <section className="login-glass-panel" aria-labelledby="login-title">
        <div className="login-panel-highlight" aria-hidden="true" />

        <div className="login-panel-content">
          <header className="login-brand">
            <div className="login-monogram" aria-label="Thread and Needle monogram">
              <span>T</span>
              <span>N</span>
            </div>
            <h1>THREAD &amp; NEEDLE</h1>
            <p className="login-brand-tagline">
              <span /> THE ART OF BESPOKE <span />
            </p>
          </header>

          <div className="login-heading">
            <h2 id="login-title">Welcome back.</h2>
            <p>Sign in to continue to your atelier.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="login-field" htmlFor="login-email">
              <span className="login-field-icon">
                <Mail size={22} strokeWidth={1.65} />
              </span>
              <input
                id="login-email"
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                aria-label="Email address"
                required
              />
            </label>

            <label className="login-field" htmlFor="login-password">
              <span className="login-field-icon">
                <LockKeyhole size={22} strokeWidth={1.65} />
              </span>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                aria-label="Password"
                required
              />
              <button
                className="login-password-toggle"
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </label>

            <div className="login-form-options">
              <label className="login-remember" htmlFor="login-remember">
                <input
                  id="login-remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span className="login-custom-checkbox" aria-hidden="true">
                  <Check size={13} strokeWidth={2.5} />
                </span>
                <span>Remember me</span>
              </label>
              <button
                className="login-forgot"
                type="button"
                onClick={handleForgotPassword}
              >
                Forgot password?
              </button>
            </div>

            {helpMessage && (
              <p className="login-help-message" role="status">
                {helpMessage}
              </p>
            )}

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button className="login-submit" type="submit" disabled={loading}>
              <span>{loading ? "Signing in..." : "Sign in"}</span>
              {!loading && <ArrowRight size={21} strokeWidth={1.8} />}
            </button>
          </form>

          <div className="login-security">
            <div className="login-tailoring-divider" aria-hidden="true">
              <span />
              <span className="login-tailoring-mark">✂</span>
              <span />
            </div>
            <p>
              <ShieldCheck size={19} strokeWidth={1.6} />
              <span>Secure access to your atelier</span>
            </p>
          </div>
        </div>
      </section>

      <div className="login-editorial-footer">
        <span>CRAFTED WITH PRECISION.</span>
        <span className="login-footer-rule" />
      </div>
    </main>
  );
}

export default Login;
