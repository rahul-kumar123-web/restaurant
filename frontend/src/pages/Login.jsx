
import { useState } from "react";
import "./Login.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  `http://${window.location.hostname}:5001/api`;

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setMessage("");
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

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed");
      }

      if (data.user?.role !== "admin") {
        throw new Error("This account is not an admin account.");
      }

      if (!data.token) {
        throw new Error("Authentication token not received.");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      window.location.href = "/admin";

    } catch (error) {
      setMessage(
        error instanceof TypeError
          ? "Unable to connect to server. Please check your connection."
          : error.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="smart-login">

      {/* Left Branding Section */}
      <section className="sl-brand-section">

        <a href="/menu" className="sl-brand">
          🍴 Smart<span>Bite.</span>
        </a>

        <div className="sl-brand-content">

          <span className="sl-tag">
            SMART RESTAURANT MANAGEMENT
          </span>

          <h1>
            Manage smarter.
            <br />
            <span>Serve better.</span>
          </h1>

          <p>
            Everything you need to manage your restaurant,
            customer orders and digital menu in one place.
          </p>

          <div className="sl-features">

            <div className="sl-feature">
              <span className="sl-feature-icon">⚡</span>
              <div>
                <h3>Real-time Orders</h3>
                <p>Manage customer orders instantly.</p>
              </div>
            </div>

            <div className="sl-feature">
              <span className="sl-feature-icon">▣</span>
              <div>
                <h3>Smart QR Ordering</h3>
                <p>Contactless ordering for every table.</p>
              </div>
            </div>

            <div className="sl-feature">
              <span className="sl-feature-icon">🍽️</span>
              <div>
                <h3>Menu Management</h3>
                <p>Manage dishes, prices and availability.</p>
              </div>
            </div>

          </div>
        </div>

        <div className="sl-brand-footer">
          © {new Date().getFullYear()} SmartBite Restaurant
        </div>

      </section>

      {/* Right Login Section */}
      <section className="sl-form-section">

        <div className="sl-login-card">

          <div className="sl-lock-icon">🔐</div>

          <span className="sl-admin-tag">
            ADMIN PORTAL
          </span>

          <h2>Welcome back!</h2>

          <p className="sl-subtitle">
            Sign in to access your restaurant dashboard.
          </p>

          {message && (
            <div className="sl-error" role="alert">
              ⚠ {message}
            </div>
          )}

          <form
            className="sl-form"
            onSubmit={handleSubmit}
          >

            {/* Email */}
            <label htmlFor="admin-email">
              Email Address
            </label>

            <div className="sl-input-group">
              <span className="sl-input-icon">✉</span>

              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                autoComplete="username"
                disabled={loading}
                required
              />
            </div>

            {/* Password */}
            <label htmlFor="admin-password">
              Password
            </label>

            <div className="sl-input-group">
              <span className="sl-input-icon">🔒</span>

              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={loading}
                required
              />

              <button
                type="button"
                className="sl-password-toggle"
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button
              type="submit"
              className="sl-login-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="sl-spinner"></span>
                  Signing in...
                </>
              ) : (
                "Sign In to Dashboard →"
              )}
            </button>

          </form>

          <div className="sl-security">
            🔒 Authorized administrators only
          </div>

          <div className="sl-divider"></div>

          <a href="/menu" className="sl-back-link">
            ← Back to Restaurant Menu
          </a>

        </div>

        <p className="sl-bottom-text">
          Powered by SmartBite Restaurant Management System
        </p>

      </section>

    </main>
  );
}

export default Login;
