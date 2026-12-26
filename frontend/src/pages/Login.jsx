import { API_BASE_URL } from "../config";
import axios from "axios";
import { useState } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ScanSearch,
  BrainCircuit,
  Zap,
  ArrowLeft,
  UserPlus
} from "lucide-react";

import "./Login.css";

const AUTH_URL = `${API_BASE_URL}/auth`;

function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setNewPassword("");
    setOtp("");
    setOtpSent(false);
    setShowPassword(false);
  };

  const getErrorMessage = (error, fallback) => {
    const detail = error.response?.data?.detail;
    return typeof detail === "string" ? detail : fallback;
  };

  // USER LOGIN

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const response = await axios.post(
        `${AUTH_URL}/login`,
        {
          email: email.trim(),
          password
        }
      );

      if (response.data.status === "success") {
        const token = response.data.access_token;

        if (!token) {
          alert("Authentication token not received.");
          return;
        }

        onLogin(token);
      }
    } catch (error) {
      alert(
        getErrorMessage(
          error,
          "Login failed. Please check your email and password."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // NEW USER REGISTRATION

  const handleRegister = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (password.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${AUTH_URL}/register`,
        {
          email: email.trim(),
          password
        }
      );

      if (response.data.status === "success") {
        alert("Account created successfully! Please sign in.");
        changeMode("login");
      }
    } catch (error) {
      alert(
        getErrorMessage(
          error,
          "Registration failed. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // SEND PASSWORD RESET OTP

  const handleSendOTP = async (e) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const response = await axios.post(
        `${AUTH_URL}/forgot-password`,
        {
          email: email.trim()
        }
      );

      alert(response.data.message);
      setOtpSent(true);
    } catch (error) {
      alert(
        getErrorMessage(
          error,
          "Unable to send OTP. Please try again."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // VERIFY OTP AND RESET PASSWORD

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (!/^\d{6}$/.test(otp)) {
      alert("Please enter a valid 6-digit OTP.");
      return;
    }

    if (newPassword.length < 8) {
      alert("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${AUTH_URL}/reset-password`,
        {
          email: email.trim(),
          otp,
          new_password: newPassword
        }
      );

      alert(response.data.message);
      changeMode("login");
    } catch (error) {
      alert(
        getErrorMessage(
          error,
          "Password reset failed. Please check your OTP."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      {/* BRAND SECTION */}

      <div className="login-brand">

        <div className="login-logo">
          <ShieldCheck size={55} />
        </div>

        <h1>
          PhishGuard <span>AI</span>
        </h1>

        <h2>
          Intelligent Phishing Website
          Detection and Prevention System
          Using Machine Learning
        </h2>

        <div className="login-security">
          <ScanSearch size={22} />
          <span>AI-Powered Website Protection</span>
        </div>

        <div className="login-features">

          <div className="login-feature">
            <ShieldCheck size={32} />
            <p>Smart<br />Detection</p>
          </div>

          <div className="login-feature">
            <BrainCircuit size={32} />
            <p>Machine<br />Learning</p>
          </div>

          <div className="login-feature">
            <Zap size={32} />
            <p>Real-Time<br />Analysis</p>
          </div>

        </div>
      </div>

      {/* AUTHENTICATION CARD */}

      <div className="login-card">

        <div className="login-card-icon">
          {mode === "register"
            ? <UserPlus size={30} />
            : <LockKeyhole size={30} />}
        </div>

        {/* LOGIN AND REGISTRATION */}

        {mode !== "forgot" ? (
          <>
            <h2>
              {mode === "register"
                ? "Create Account"
                : "Welcome Back"}
            </h2>

            <p>
              {mode === "register"
                ? "Join PhishGuard AI and protect your digital experience."
                : "Sign in to access your security dashboard."}
            </p>

            <form
              onSubmit={
                mode === "register"
                  ? handleRegister
                  : handleSubmit
              }
            >

              <label htmlFor="auth-email">
                Email Address
              </label>

              <div className="login-input">
                <Mail size={19} />

                <input
                  id="auth-email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  disabled={loading}
                  required
                />
              </div>

              <label htmlFor="auth-password">
                Password
              </label>

              <div className="login-input">

                <LockKeyhole size={19} />

                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    mode === "register"
                      ? "Create a password"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={mode === "register" ? 8 : undefined}
                  autoComplete={
                    mode === "register"
                      ? "new-password"
                      : "current-password"
                  }
                  disabled={loading}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword
                    ? <EyeOff size={20} />
                    : <Eye size={20} />}
                </button>

              </div>

              {/* CONFIRM PASSWORD FOR REGISTRATION */}

              {mode === "register" && (
                <>
                  <label htmlFor="register-confirm">
                    Confirm Password
                  </label>

                  <div className="login-input">

                    <LockKeyhole size={19} />

                    <input
                      id="register-confirm"
                      type="password"
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      minLength={8}
                      autoComplete="new-password"
                      disabled={loading}
                      required
                    />

                  </div>

                  <p className="password-hint">
                    Use at least 8 characters for your password.
                  </p>
                </>
              )}

              {/* FORGOT PASSWORD OPTION */}

              {mode === "login" &&
                import.meta.env.VITE_ENABLE_OTP !== "false" && (
                <div className="login-options">

                  <button
                    type="button"
                    className="auth-link"
                    disabled={loading}
                    onClick={() => changeMode("forgot")}
                  >
                    Forgot Password?
                  </button>

                </div>
              )}

              <button
                type="submit"
                className="login-submit"
                disabled={loading}
              >

                {mode === "register"
                  ? <UserPlus size={19} />
                  : <ShieldCheck size={19} />}

                {mode === "register"
                  ? loading
                    ? "Creating Account..."
                    : "Create Account"
                  : loading
                    ? "Signing In..."
                    : "Sign In →"}

              </button>

            </form>

            {/* SWITCH BETWEEN LOGIN AND REGISTRATION */}

            <div className="auth-switch">

              <span>
                {mode === "register"
                  ? "Already have an account?"
                  : "Don't have an account?"}
              </span>

              <button
                type="button"
                className="auth-link"
                disabled={loading}
                onClick={() =>
                  changeMode(
                    mode === "register"
                      ? "login"
                      : "register"
                  )
                }
              >
                {mode === "register"
                  ? "Sign In"
                  : "Create Account"}
              </button>

            </div>

          </>
        ) : (

          /* FORGOT PASSWORD SECTION */

          <>
            <h2>
              {otpSent
                ? "Reset Password"
                : "Forgot Password?"}
            </h2>

            <p>
              {otpSent
                ? "Enter the OTP sent to your registered email and create a new password."
                : "Enter your registered email address to receive a password reset OTP."}
            </p>

            {!otpSent ? (

              <form onSubmit={handleSendOTP}>

                <label htmlFor="forgot-email">
                  Email Address
                </label>

                <div className="login-input">

                  <Mail size={19} />

                  <input
                    id="forgot-email"
                    type="email"
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    disabled={loading}
                    required
                  />

                </div>

                <button
                  type="submit"
                  className="login-submit"
                  disabled={loading}
                >
                  <Mail size={19} />

                  {loading
                    ? "Sending OTP..."
                    : "Send OTP"}
                </button>

              </form>

            ) : (

              <form onSubmit={handleResetPassword}>

                <label htmlFor="reset-email">
                  Email Address
                </label>

                <div className="login-input">

                  <Mail size={19} />

                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    readOnly
                  />

                </div>

                <label htmlFor="reset-otp">
                  6-Digit OTP
                </label>

                <div className="login-input">

                  <ShieldCheck size={19} />

                  <input
                    id="reset-otp"
                    type="text"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) =>
                      setOtp(
                        e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6)
                      )
                    }
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    disabled={loading}
                    required
                  />

                </div>

                <label htmlFor="reset-password">
                  New Password
                </label>

                <div className="login-input">

                  <LockKeyhole size={19} />

                  <input
                    id="reset-password"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) =>
                      setNewPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    disabled={loading}
                    required
                  />

                </div>

                <label htmlFor="reset-confirm">
                  Confirm New Password
                </label>

                <div className="login-input">

                  <LockKeyhole size={19} />

                  <input
                    id="reset-confirm"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    autoComplete="new-password"
                    minLength={8}
                    disabled={loading}
                    required
                  />

                </div>

                <button
                  type="submit"
                  className="login-submit"
                  disabled={loading}
                >

                  <ShieldCheck size={19} />

                  {loading
                    ? "Resetting..."
                    : "Reset Password"}

                </button>

              </form>

            )}

            <button
              type="button"
              className="auth-back"
              disabled={loading}
              onClick={() => changeMode("login")}
            >
              <ArrowLeft size={17} />
              Back to Login
            </button>

          </>
        )}

        <div className="login-footer">
          <ShieldCheck size={14} />
          &nbsp; Protected by PhishGuard AI
        </div>

      </div>

    </div>
  );
}

export default Login;
