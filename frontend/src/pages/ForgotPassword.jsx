import {
  useState
} from "react";

import {
  Link
} from "react-router-dom";

import {
  forgotPassword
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



function RetainlyLogo() {

  return (

    <span
      className="retainly-logo"
      aria-hidden="true"
    >

      <span className="logo-back-circle" />

      <span className="logo-card">

        <span className="logo-card-line line-one" />

        <span className="logo-card-line line-two" />

        <span className="logo-card-check">
          ✓
        </span>

      </span>

      <span className="logo-dot" />

    </span>

  );
}


export default function ForgotPassword() {

  const [email, setEmail] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const [submitted, setSubmitted] =
    useState(false);


  /*
   * FORGOT PASSWORD SUBMIT
   *
   * Sends a reset link to the
   * given email. We show the same
   * success state regardless of
   * whether the email exists, to
   * avoid leaking account info.
   */

  const handleSubmit =
    async (event) => {

      event.preventDefault();


      setMessage("");

      setError("");


      if (!email.trim()) {

        setError(
          "Please enter your email address."
        );

        return;
      }


      try {

        setLoading(true);


        const result =
          await forgotPassword(
            email.trim()
          );


        setMessage(
          (typeof result === "string"
            ? result
            : result?.message) ||
          "If an account exists for that email, a reset link is on its way."
        );


        setSubmitted(true);


      } catch (error) {

        console.error(
          "Forgot password failed:",
          error
        );


        if (error.status === 0) {

          setError(
            "Cannot connect to the backend. Make sure Spring Boot is running on port 8080."
          );

        } else {

          /*
           * Still show a generic
           * success-style message so
           * we don't reveal whether
           * the email is registered.
           */

          setMessage(
            "If an account exists for that email, a reset link is on its way."
          );

          setSubmitted(true);
        }


      } finally {

        setLoading(false);
      }
    };


  return (

    <>

      <style>{`

        @import url(
          'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap'
        );

        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
        }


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

          border-bottom:
            1.5px solid #15161A;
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



        .auth-page .logo-mark {
          display: none;
        }

        .auth-page .brand-name {
          color: #15161A;
          font-family: "Space Grotesk", sans-serif;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: -0.5px;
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

        .auth-page .line-one {
          width: 14px;
          top: 7px;
        }

        .auth-page .line-two {
          width: 10px;
          top: 12px;
        }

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
          color: #15161A;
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

          border: 1.5px solid #15161A;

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
            forgotRingSpin
            34s linear infinite;
        }


        .side-rings
        .ring-spin.rev {

          animation-duration: 46s;

          animation-direction:
            reverse;
        }


        @keyframes forgotRingSpin {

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

          color: #15161A;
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

          font-family: "Space Grotesk", sans-serif;

          font-size: 28px;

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


        .field {

          margin-bottom: 16px;
        }


        .field label {

          display: block;

          font-size: 13px;

          font-weight: 600;

          margin-bottom: 6px;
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

          margin-top: 4px;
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


        .back-link {

          display: inline-flex;

          align-items: center;

          gap: 6px;

          font-size: 13.5px;

          font-weight: 600;

          color: #6B6B70;

          text-decoration: none;

          margin-bottom: 20px;
        }


        .back-link:hover {

          color: #15161A;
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

          background: #CFF23A;

          color: #39720E;

          padding: 10px 12px;

          border-radius: 8px;

          font-size: 13px;

          margin-bottom: 14px;
        }


        .success-state {

          text-align: center;

          padding: 8px 0;
        }


        .success-state .icon-circle {

          width: 56px;

          height: 56px;

          border-radius: 50%;

          background: #CFF23A;

          border: 1.5px solid #15161A;

          display: flex;

          align-items: center;

          justify-content: center;

          margin: 0 auto 18px;

          font-size: 26px;
        }


        .success-state h3 {

          font-size: 19px;

          font-weight: 700;

          margin:
            0 0 8px;
        }


        .success-state p {

          font-size: 14px;

          color: #6B6B70;

          line-height: 1.6;

          margin:
            0 0 22px;
        }


        .btn-ghost-full {

          width: 100%;

          background: #fff;

          color: #15161A;

          border:
            1.5px solid #15161A;

          border-radius: 3px;

          padding: 12px 16px;

          font-size: 14.5px;

          font-weight: 600;

          cursor: pointer;
        }


        .btn-ghost-full:hover {

          border-color: #15161A;

          background: #FAFAF8;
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

                <RetainlyLogo />

                <span className="brand-name">
                  Retainly
                </span>

              </Link>

            </nav>

          </div>

        </div>


        <div className="auth-shell">

          <div className="auth-side">

            <div className="side-top">

              <span className="pill">

                Account recovery

              </span>


              <h1>

                Locked out happens.
                Getting back in
                shouldn't be hard.

              </h1>


              <p>

                Enter the email tied to
                your account and we'll
                send over a secure link
                to reset your password.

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


            

          </div>


          <div className="auth-form-col">

            <div className="auth-card">

              <Link
                to="/login"
                className="back-link"
              >

                ← Back to sign in

              </Link>


              {submitted ? (

                <div className="success-state">

                  <div className="icon-circle">

                    ✓

                  </div>


                  <h3>
                    Check your inbox
                  </h3>


                  <p>

                    {message}

                  </p>


                  <button

                    type="button"

                    className="btn-ghost-full"

                    onClick={() => {

                      setSubmitted(false);

                      setMessage("");
                    }}

                  >

                    Use a different email

                  </button>

                </div>

              ) : (

                <>

                  <h2>
                    Forgot password?
                  </h2>


                  <p className="sub">

                    No worries, we'll send
                    you reset instructions.

                  </p>


                  {error && (

                    <div className="form-error">

                      {error}

                    </div>

                  )}


                  <form
                    onSubmit={handleSubmit}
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


                    <button

                      type="submit"

                      className="btn-lime-full"

                      disabled={loading}

                    >

                      {loading
                        ? "Sending..."
                        : "Send reset link"}

                    </button>

                  </form>

                </>

              )}


              <div className="switch-line">

                Remembered your password?{" "}

                <Link to="/login">

                  Sign in

                </Link>

              </div>

            </div>

          </div>

        </div>

      </div>

    </>
  );
}
