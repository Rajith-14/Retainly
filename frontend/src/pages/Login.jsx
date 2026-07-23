import {
  useEffect,
  useState
} from "react";

import {
  Link,
  useLocation,
  useNavigate
} from "react-router-dom";

import {
  login,
  googleLoginUrl
} from "../api/auth";


const RING_CONFIG = [

  {
    r: 70,
    count: 18,
    size: 1.8,
    opacity: 0.5
  },

  {
    r: 92,
    count: 24,
    size: 1.6,
    opacity: 0.32
  },

  {
    r: 114,
    count: 30,
    size: 1.4,
    opacity: 0.18
  }

];


function RingDots({
  r,
  count,
  size,
  opacity
}) {

  const dots = [];


  for (
    let i = 0;
    i < count;
    i++
  ) {

    const angle =
      (i / count) *
      Math.PI *
      2;


    const cx =
      (
        130 +
        r * Math.cos(angle)
      ).toFixed(1);


    const cy =
      (
        130 +
        r * Math.sin(angle)
      ).toFixed(1);


    dots.push(

      <circle

        key={i}

        cx={cx}

        cy={cy}

        r={size}

        fill="#15161A"

        opacity={opacity}

      />

    );
  }


  return <>{dots}</>;
}


function GoogleIcon() {

  return (

    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
    >

      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z"
      />

      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.96v2.33A9 9 0 0 0 9 18z"
      />

      <path
        fill="#FBBC05"
        d="M3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.17.28-1.7V4.97H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.03l2.99-2.33z"
      />

      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.97L3.95 7.3C4.66 5.17 6.65 3.58 9 3.58z"
      />

    </svg>
  );
}


export default function Login() {

  const navigate =
    useNavigate();

  const location =
    useLocation();


  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPw, setShowPw] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");


  /*
   * If ProtectedRoute sent:
   *
   * /login?redirect=/profile
   *
   * return to /profile after login.
   */

  const params =
    new URLSearchParams(
      location.search
    );


  const requestedRedirect =
    params.get("redirect");


  const redirectTo =

    requestedRedirect &&

    requestedRedirect.startsWith("/") &&

    !requestedRedirect.startsWith("//")

      ? requestedRedirect

      : "/dashboard";


  /*
   * Read Google OAuth errors:
   *
   * /login?error=...
   */

  useEffect(() => {

    const googleError =
      params.get("error");


    if (googleError) {

      setError(googleError);
    }

  }, [location.search]);


  /*
   * EMAIL + PASSWORD LOGIN
   */

  const handleLogin =
    async (event) => {

      event.preventDefault();


      setMessage("");

      setError("");


      if (
        !email.trim() ||
        !password
      ) {

        setError(
          "Please enter email and password."
        );

        return;
      }


      try {

        setLoading(true);


        const result =
          await login(
            email.trim(),
            password
          );


        if (
          typeof result === "string"
        ) {

          setMessage(
            result ||
            "Login successful"
          );

        } else {

          setMessage(
            result?.message ||
            "Login successful"
          );
        }


        /*
         * JWT is already stored by
         * Spring Boot in HttpOnly cookie.
         *
         * Do NOT use localStorage.
         */

        setTimeout(() => {

          navigate(
            redirectTo,
            {
              replace: true
            }
          );

        }, 350);


      } catch (error) {

        console.error(
          "Login failed:",
          error
        );


        if (error.status === 401) {

          setError(
            "Invalid email or password."
          );

        } else if (
          error.status === 0
        ) {

          setError(
            "Cannot connect to the backend. Make sure Spring Boot is running on port 8080."
          );

        } else {

          setError(
            error.message ||
            "Unable to login."
          );
        }


      } finally {

        setLoading(false);
      }
    };


  /*
   * GOOGLE LOGIN
   *
   * Important:
   *
   * This is a browser redirect.
   * Do not call it with fetch().
   */

  const handleGoogleLogin = () => {

    window.location.href =
      googleLoginUrl();
  };


  return (

    <>

      <style>{`

        .auth-page {

          font-family:
            -apple-system,
            BlinkMacSystemFont,
            "Inter",
            "Segoe UI",
            sans-serif;

          color: #15161A;

          background-color: #F7F3EE;

          background-image:
            linear-gradient(rgba(21,22,26,.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(21,22,26,.05) 1px, transparent 1px);

          background-size: 40px 40px;

          min-height: 100vh;
        }


        .auth-page .wrap {

          max-width: 1240px;

          margin: 0 auto;

          padding: 0 32px;
        }


        .auth-page .site-header {
          background: #FFFAF5;
          border-bottom: 1.5px solid #15161A;
        }


        .auth-page nav {

          display: flex;

          align-items: center;

          justify-content:
            space-between;

          padding: 20px 0;
        }


        .auth-page .logo {

          display: flex;

          align-items: center;

          gap: 10px;

          font-weight: 600;

          font-size: 19px;
        }


        .auth-page .brand-name {
          color: #15161A;
          font-family: "Space Grotesk", "Inter", sans-serif;
          font-weight: 700;
        }

        .auth-page .retainly-logo {
          position: relative;
          width: 40px;
          height: 38px;
          display: inline-block;
          flex-shrink: 0;
        }

        .auth-page .logo-back-circle {
          position: absolute;
          width: 29px;
          height: 29px;
          left: 0;
          top: 2px;
          background: #8D6DF0;
          border: 1.7px solid #15161A;
          border-radius: 50%;
        }

        .auth-page .logo-card {
          position: absolute;
          width: 27px;
          height: 31px;
          right: 0;
          bottom: 0;
          background: #CFF23A;
          border: 1.7px solid #15161A;
          border-radius: 4px;
          transform: rotate(7deg);
          box-shadow: 2px 2px 0 #15161A;
        }

        .auth-page .logo-card-line {
          position: absolute;
          left: 5px;
          height: 2px;
          background: #15161A;
          border-radius: 20px;
        }

        .auth-page .line-one { width: 14px; top: 7px; }
        .auth-page .line-two { width: 10px; top: 12px; }

        .auth-page .logo-card-check {
          position: absolute;
          right: 3px;
          bottom: 2px;
          width: 12px;
          height: 12px;
          display: grid;
          place-items: center;
          background: #fff;
          border: 1.4px solid #15161A;
          border-radius: 50%;
          font-size: 8px;
          font-weight: 900;
        }

        .auth-page .logo-dot {
          position: absolute;
          width: 8px;
          height: 8px;
          left: 2px;
          bottom: 1px;
          background: #8DE3D1;
          border: 1.5px solid #15161A;
          border-radius: 50%;
        }


        .auth-page .logo-mark {

          width: 26px;

          height: 20px;

          display: flex;

          gap: 3px;
        }


        .auth-page .logo-mark span {

          width: 10px;

          height: 20px;

          border-radius: 2px;

          box-sizing: border-box;
        }


        .auth-page
        .logo-mark
        span:first-child {

          background: #15161A;
        }


        .auth-page
        .logo-mark
        span:last-child {

          background: transparent;

          border:
            1.5px solid #15161A;
        }


        .auth-shell {

          display: grid;

          grid-template-columns:
            1.05fr 1fr;

          min-height:
            calc(100vh - 73px);
        }


        .auth-side {

          background: #E9DDFF;

          border-right: 1.5px solid #15161A;

          position: relative;

          overflow: hidden;

          display: flex;

          flex-direction: column;

          justify-content:
            space-between;

          padding: 56px 48px;

          color: #15161A;
        }


        .auth-side .side-top {

          max-width: 360px;

          position: relative;

          z-index: 2;
        }


        .auth-side .pill {

          display: inline-block;

          background: #CFF23A;

          color: #15161A;

          border: 1px solid #15161A;

          font-size: 12px;

          font-weight: 600;

          padding: 6px 12px;

          border-radius: 3px;

          margin-bottom: 20px;
        }


        .auth-side h1 {

          font-size: 30px;

          line-height: 1.25;

          font-weight: 700;

          margin:
            0 0 14px;
        }


        .auth-side p {

          font-size: 15px;

          line-height: 1.6;

          color: #555158;

          margin: 0;
        }


        .side-rings {

          position: absolute;

          right: -30px;

          bottom: -30px;

          opacity: .9;
        }


        .side-rings .ring-spin {

          transform-origin:
            130px 130px;

          animation:
            loginRingSpin
            34s linear infinite;
        }


        .side-rings
        .ring-spin.rev {

          animation-duration: 46s;

          animation-direction:
            reverse;
        }


        @keyframes loginRingSpin {

          from {

            transform:
              rotate(0deg);
          }

          to {

            transform:
              rotate(360deg);
          }
        }


        .side-stat {

          display: flex;

          gap: 28px;

          padding-top: 24px;

          border-top:
            1px solid
            rgba(21,22,26,.22);

          max-width: 360px;

          position: relative;

          z-index: 2;
        }


        .side-stat strong {

          display: block;

          font-size: 22px;

          color: #CFF23A;
        }


        .side-stat span {

          font-size: 13px;

          color: #5D5960;
        }


        .auth-form-col {

          background: rgba(255,250,245,.78);

          display: flex;

          align-items: center;

          justify-content: center;

          padding: 48px 32px;
        }


        .auth-card {

          width: 100%;

          max-width: 420px;

          background: #FFFAF5;

          border: 1.5px solid #15161A;

          box-shadow: 7px 7px 0 #15161A;

          padding: 34px;
        }


        .auth-card h2 {

          font-size: 26px;

          font-weight: 700;

          margin:
            0 0 8px;
        }


        .auth-card .sub {

          font-size: 14.5px;

          color: #6B6B70;

          margin:
            0 0 28px;
        }


        .btn-google {

          width: 100%;

          display: flex;

          align-items: center;

          justify-content: center;

          gap: 10px;

          background: #fff;

          border:
            1px solid #DCDAD3;

          border-radius: 3px;

          padding: 12px 16px;

          font-size: 14.5px;

          font-weight: 600;

          cursor: pointer;
        }


        .btn-google:hover {

          border-color: #15161A;

          background: #FAFAF8;
        }


        .divider {

          display: flex;

          align-items: center;

          gap: 12px;

          margin: 22px 0;

          color: #A6A6AA;

          font-size: 12.5px;
        }


        .divider::before,
        .divider::after {

          content: "";

          flex: 1;

          height: 1px;

          background: #ECEAE3;
        }


        .field {

          margin-bottom: 16px;
        }


        .field label {

          display: block;

          font-size: 13px;

          font-weight: 600;

          margin-bottom: 6px;
        }


        .input-wrap {

          position: relative;
        }


        .field input {

          width: 100%;

          box-sizing: border-box;

          padding: 12px 14px;

          border-radius: 3px;

          border:
            1px solid #DCDAD3;

          font-size: 14.5px;

          outline: none;
        }


        .field input:focus {

          border-color: #8D6DF0;

          box-shadow:
            0 0 0 3px
            rgba(141,109,240,.08);
        }


        .pw-toggle {

          position: absolute;

          right: 12px;

          top: 50%;

          transform:
            translateY(-50%);

          background: none;

          border: none;

          cursor: pointer;

          font-weight: 600;
        }


        .row-between {

          display: flex;

          justify-content:
            space-between;

          align-items: center;

          font-size: 13.5px;

          margin:
            4px 0 22px;
        }


        .row-between label {

          display: flex;

          align-items: center;

          gap: 7px;
        }


        .row-between a {

          color: #15161A;

          text-decoration: none;

          font-weight: 600;
        }


        .btn-lime-full {

          width: 100%;

          background: #CFF23A;

          color: #15161A;

          border: 1.5px solid #15161A;

          border-radius: 3px;

          box-shadow: 3px 3px 0 #15161A;

          padding: 13px 16px;

          font-size: 15px;

          font-weight: 700;

          cursor: pointer;
        }


        .btn-lime-full:disabled {

          opacity: .6;

          cursor: not-allowed;
        }


        .switch-line {

          text-align: center;

          font-size: 14px;

          color: #6B6B70;

          margin-top: 24px;
        }


        .switch-line a {

          color: #15161A;

          font-weight: 700;

          text-decoration: none;
        }


        .form-error {

          background: #FFF0F0;

          color: #B42318;

          padding: 10px 12px;

          border-radius: 8px;

          font-size: 13px;

          margin-bottom: 14px;
        }


        .form-success {

          background: #F1F8E8;

          color: #39720E;

          padding: 10px 12px;

          border-radius: 8px;

          font-size: 13px;

          margin-bottom: 14px;
        }


        @media (
          max-width: 880px
        ) {

          .auth-shell {

            grid-template-columns:
              1fr;
          }


          .auth-side {

            display: none;
          }
        }

      `}</style>


      <div className="auth-page">

        <div className="site-header">

          <div className="wrap">

            <nav>

              <Link
                to="/"
                className="logo"
                style={{
                  textDecoration: "none",
                  color: "#15161A"
                }}
              >

                <span className="retainly-logo" aria-hidden="true">
                  <span className="logo-back-circle" />
                  <span className="logo-card">
                    <span className="logo-card-line line-one" />
                    <span className="logo-card-line line-two" />
                    <span className="logo-card-check">✓</span>
                  </span>
                  <span className="logo-dot" />
                </span>

                <span className="brand-name">Retainly</span>

              </Link>

            </nav>

          </div>

        </div>


        <div className="auth-shell">

          <div className="auth-side">

            <div className="side-top">

              <span className="pill">

                Welcome back

              </span>


              <h1>

                Every subscription you
                forgot, back in view.

              </h1>


              <p>

                Sign in to see what's
                renewing next, what's
                quietly gone up in price,
                and what you can finally
                cancel.

              </p>

            </div>


            <svg
              className="side-rings"
              width="260"
              height="260"
              viewBox="0 0 260 260"
            >

              {RING_CONFIG.map(
                (config, index) => (

                  <g

                    key={index}

                    className={
                      `ring-spin${
                        index % 2
                          ? " rev"
                          : ""
                      }`
                    }

                  >

                    <RingDots
                      {...config}
                    />

                  </g>

                )
              )}


              <circle
                cx="130"
                cy="130"
                r="34"
                fill="#CFF23A"
                stroke="#15161A"
                strokeWidth="1.5"
              />


              <circle
                cx="120"
                cy="122"
                r="8"
                fill="#8D6DF0"
              />


              <circle
                cx="140"
                cy="138"
                r="4"
                fill="#CFF23A"
              />

            </svg>


            <div className="side-stat">

              <div>

                

                <span>
                  Copyright © 2026 Retainly.
            All rights reserved.
                </span>

              </div>


              <div>

                

              </div>

            </div>

          </div>


          <div className="auth-form-col">

            <div className="auth-card">

              <h2>
                Sign in
              </h2>


              <p className="sub">

                Pick up right where your
                inbox left off.

              </p>


              <button

                type="button"

                className="btn-google"

                onClick={
                  handleGoogleLogin
                }

                disabled={loading}

              >

                <GoogleIcon />

                Continue with Google

              </button>


              <div className="divider">

                or sign in with email

              </div>


              {error && (

                <div className="form-error">

                  {error}

                </div>

              )}


              {message && (

                <div className="form-success">

                  {message}

                </div>

              )}


              <form
                onSubmit={handleLogin}
              >

                <div className="field">

                  <label htmlFor="email">

                    Email

                  </label>


                  <input

                    id="email"

                    type="email"

                    placeholder=
                      "you@example.com"

                    value={email}

                    required

                    autoComplete="email"

                    disabled={loading}

                    onChange={(event) =>
                      setEmail(
                        event.target.value
                      )
                    }

                  />

                </div>


                <div className="field">

                  <label htmlFor="password">

                    Password

                  </label>


                  <div className="input-wrap">

                    <input

                      id="password"

                      type={
                        showPw
                          ? "text"
                          : "password"
                      }

                      placeholder=
                        "Enter your password"

                      value={password}

                      required

                      autoComplete=
                        "current-password"

                      disabled={loading}

                      onChange={(event) =>
                        setPassword(
                          event.target.value
                        )
                      }

                    />


                    <button

                      type="button"

                      className="pw-toggle"

                      onClick={() =>
                        setShowPw(
                          current =>
                            !current
                        )
                      }

                    >

                      {showPw
                        ? "Hide"
                        : "Show"}

                    </button>

                  </div>

                </div>


                <div className="row-between">

                  <label>

                    <input
                      type="checkbox"
                      style={{
                        width: "auto"
                      }}
                    />

                    Remember me

                  </label>


                  <Link to="/forgot-password">
  Forgot password?
</Link>

                </div>


                <button

                  type="submit"

                  className="btn-lime-full"

                  disabled={loading}

                >

                  {loading
                    ? "Signing in..."
                    : "Sign in"}

                </button>

              </form>


              <div className="switch-line">

                Don't have an account?{" "}

                <Link to="/signup">

                  Sign up free

                </Link>

              </div>

            </div>

          </div>

        </div>

      </div>

    </>
  );
}