import {
  useState
} from "react";

import {
  Link,
  useNavigate,
  useSearchParams
} from "react-router-dom";

import {
  resetPassword
} from "../api/auth";


// ==========================================
// RETAINLY LOGO
// ==========================================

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


// ==========================================
// RESET PASSWORD
// ==========================================

export default function ResetPassword() {

  const navigate =
    useNavigate();


  const [searchParams] =
    useSearchParams();


  const token =
    searchParams.get(
      "token"
    );


  const [password, setPassword] =
    useState("");


  const [
    confirmPassword,
    setConfirmPassword
  ] =
    useState("");


  const [showPassword, setShowPassword] =
    useState(false);


  const [
    showConfirmPassword,
    setShowConfirmPassword
  ] =
    useState(false);


  const [loading, setLoading] =
    useState(false);


  const [error, setError] =
    useState("");


  const [success, setSuccess] =
    useState("");


  // ========================================
  // PASSWORD STRENGTH
  // ========================================

  const passwordScore = [

    password.length >= 8,

    /[A-Z]/.test(password),

    /[0-9]/.test(password),

    /[^A-Za-z0-9]/.test(password)

  ].filter(Boolean).length;


  const strengthLabels = [

    "",

    "Weak",

    "Fair",

    "Good",

    "Strong"

  ];


  // ========================================
  // RESET PASSWORD
  // ========================================

  async function handleSubmit(
    event
  ) {

    event.preventDefault();


    setError("");

    setSuccess("");


    if (!token) {

      setError(

        "This password reset link is invalid."

      );

      return;

    }


    if (
      password.length < 8
    ) {

      setError(

        "Password must contain at least 8 characters."

      );

      return;

    }


    if (
      password !==
      confirmPassword
    ) {

      setError(

        "Passwords do not match."

      );

      return;

    }


    try {

      setLoading(true);


      const response =

        await resetPassword(

          token,

          password

        );


      setSuccess(

        response?.message ||

        "Password reset successfully."

      );


      setTimeout(

        () => {

          navigate(

            "/login",

            {
              replace: true
            }

          );

        },

        1800

      );


    } catch (error) {

      setError(

        error.message ||

        "Unable to reset password."

      );


    } finally {

      setLoading(false);

    }

  }


  return (

    <>

      <style>{`

        @import url(
          'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap'
        );


        * {

          box-sizing:
            border-box;

        }


        body {

          margin:
            0;

        }


        /* =====================================
           PAGE
        ===================================== */


        .reset-page {

          min-height:
            100vh;

          color:
            #15161A;

          font-family:
            "Inter",
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;

          background-color:
            #F7F3EE;

          background-image:

            linear-gradient(
              rgba(
                21,
                22,
                26,
                0.05
              ) 1px,
              transparent 1px
            ),

            linear-gradient(
              90deg,
              rgba(
                21,
                22,
                26,
                0.05
              ) 1px,
              transparent 1px
            );

          background-size:
            40px 40px;

        }


        /* =====================================
           HEADER
        ===================================== */


        .reset-header {

          min-height:
            72px;

          display:
            flex;

          align-items:
            center;

          background:
            #FFFAF5;

          border-bottom:
            1.5px solid #15161A;

        }


        .reset-header-inner {

          width:
            min(
              1180px,
              calc(100% - 56px)
            );

          margin:
            0 auto;

        }


        /* =====================================
           LOGO
        ===================================== */


        .reset-logo {

          display:
            inline-flex;

          align-items:
            center;

          gap:
            11px;

          color:
            #15161A;

          text-decoration:
            none;

        }


        .brand-name {

          color:
            #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size:
            20px;

          font-weight:
            700;

          letter-spacing:
            -0.5px;

        }


        .retainly-logo {

          position:
            relative;

          width:
            40px;

          height:
            38px;

          display:
            inline-block;

          flex-shrink:
            0;

        }


        .logo-back-circle {

          position:
            absolute;

          width:
            29px;

          height:
            29px;

          left:
            0;

          top:
            2px;

          background:
            #8D6DF0;

          border:
            1.7px solid #15161A;

          border-radius:
            50%;

        }


        .logo-card {

          position:
            absolute;

          width:
            27px;

          height:
            31px;

          right:
            0;

          bottom:
            0;

          background:
            #CFF23A;

          border:
            1.7px solid #15161A;

          border-radius:
            4px;

          transform:
            rotate(7deg);

          box-shadow:
            2px 2px 0 #15161A;

        }


        .logo-card-line {

          position:
            absolute;

          left:
            5px;

          height:
            2px;

          background:
            #15161A;

          border-radius:
            20px;

        }


        .line-one {

          width:
            14px;

          top:
            7px;

        }


        .line-two {

          width:
            10px;

          top:
            12px;

        }


        .logo-card-check {

          position:
            absolute;

          right:
            3px;

          bottom:
            2px;

          width:
            12px;

          height:
            12px;

          display:
            grid;

          place-items:
            center;

          color:
            #15161A;

          background:
            #FFFFFF;

          border:
            1.4px solid #15161A;

          border-radius:
            50%;

          font-size:
            8px;

          font-weight:
            900;

        }


        .logo-dot {

          position:
            absolute;

          width:
            8px;

          height:
            8px;

          left:
            2px;

          bottom:
            1px;

          background:
            #8DE3D1;

          border:
            1.5px solid #15161A;

          border-radius:
            50%;

        }


        /* =====================================
           MAIN LAYOUT
        ===================================== */


        .reset-main {

          min-height:
            calc(
              100vh - 73px
            );

          display:
            grid;

          grid-template-columns:
            0.9fr 1.1fr;

        }


        /* =====================================
           LEFT ILLUSTRATION
        ===================================== */


        .reset-visual {

          position:
            relative;

          overflow:
            hidden;

          display:
            flex;

          flex-direction:
            column;

          justify-content:
            space-between;

          padding:
            58px 50px;

          background:
            #E9DDFF;

          border-right:
            1.5px solid #15161A;

        }


        .visual-content {

          position:
            relative;

          z-index:
            2;

          max-width:
            450px;

        }


        .visual-pill {

          display:
            inline-flex;

          align-items:
            center;

          padding:
            7px 12px;

          margin-bottom:
            21px;

          color:
            #15161A;

          background:
            #CFF23A;

          border:
            1.5px solid #15161A;

          border-radius:
            3px;

          font-size:
            11px;

          font-weight:
            800;

          text-transform:
            uppercase;

          letter-spacing:
            0.7px;

        }


        .reset-visual h2 {

          max-width:
            470px;

          margin:
            0 0 18px;

          color:
            #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size:
            clamp(
              38px,
              4vw,
              57px
            );

          line-height:
            1;

          letter-spacing:
            -0.05em;

        }


        .reset-visual p {

          max-width:
            410px;

          margin:
            0;

          color:
            #555158;

          font-size:
            15px;

          line-height:
            1.7;

        }


        /* =====================================
           SECURITY ILLUSTRATION
        ===================================== */


        .security-illustration {

          position:
            absolute;

          width:
            310px;

          height:
            310px;

          right:
            -45px;

          bottom:
            -35px;

        }


        .orbit {

          position:
            absolute;

          border:
            1.5px dashed
            rgba(
              21,
              22,
              26,
              0.28
            );

          border-radius:
            50%;

          animation:
            orbitSpin
            24s
            linear
            infinite;

        }


        .orbit-one {

          width:
            280px;

          height:
            280px;

          left:
            15px;

          top:
            15px;

        }


        .orbit-two {

          width:
            210px;

          height:
            210px;

          left:
            50px;

          top:
            50px;

          animation-direction:
            reverse;

          animation-duration:
            18s;

        }


        @keyframes orbitSpin {

          from {

            transform:
              rotate(0deg);

          }

          to {

            transform:
              rotate(360deg);

          }

        }


        .orbit-dot {

          position:
            absolute;

          width:
            18px;

          height:
            18px;

          background:
            #CFF23A;

          border:
            1.5px solid #15161A;

          border-radius:
            50%;

        }


        .dot-one {

          top:
            -9px;

          left:
            130px;

        }


        .dot-two {

          right:
            -9px;

          top:
            95px;

          background:
            #8DE3D1;

        }


        .security-card {

          position:
            absolute;

          width:
            115px;

          height:
            135px;

          left:
            98px;

          top:
            87px;

          display:
            flex;

          flex-direction:
            column;

          align-items:
            center;

          justify-content:
            center;

          gap:
            11px;

          background:
            #FFFAF5;

          border:
            1.5px solid #15161A;

          box-shadow:
            6px 6px 0 #15161A;

          transform:
            rotate(-4deg);

        }


        .lock-circle {

          width:
            47px;

          height:
            47px;

          display:
            grid;

          place-items:
            center;

          background:
            #CFF23A;

          border:
            1.5px solid #15161A;

          border-radius:
            50%;

          font-size:
            22px;

        }


        .security-lines {

          display:
            grid;

          gap:
            6px;

        }


        .security-lines span {

          display:
            block;

          height:
            3px;

          background:
            #15161A;

        }


        .security-lines span:first-child {

          width:
            48px;

        }


        .security-lines span:last-child {

          width:
            34px;

        }


        .visual-footer {

          position:
            relative;

          z-index:
            2;

          max-width:
            430px;

          padding-top:
            24px;

          border-top:
            1px solid
            rgba(
              21,
              22,
              26,
              0.22
            );

          display:
            grid;

          gap:
            12px;

        }


        .security-point {

          display:
            flex;

          align-items:
            center;

          gap:
            10px;

          color:
            #353238;

          font-size:
            13.5px;

          font-weight:
            500;

        }


        .security-point span {

          width:
            9px;

          height:
            9px;

          flex-shrink:
            0;

          background:
            #CFF23A;

          border:
            1.3px solid #15161A;

          border-radius:
            50%;

        }


        /* =====================================
           FORM AREA
        ===================================== */


        .reset-form-area {

          display:
            flex;

          align-items:
            center;

          justify-content:
            center;

          padding:
            48px 32px;

          background:
            rgba(
              255,
              250,
              245,
              0.78
            );

        }


        .reset-card {

          width:
            100%;

          max-width:
            440px;

          padding:
            35px;

          background:
            #FFFAF5;

          border:
            1.5px solid #15161A;

          box-shadow:
            7px 7px 0 #15161A;

        }


        .reset-card h1 {

          margin:
            0 0 9px;

          color:
            #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size:
            30px;

          line-height:
            1.1;

          letter-spacing:
            -0.035em;

        }


        .reset-sub {

          margin:
            0 0 27px;

          color:
            #6B6B70;

          font-size:
            14px;

          line-height:
            1.65;

        }


        /* =====================================
           FIELDS
        ===================================== */


        .reset-field {

          margin-bottom:
            17px;

        }


        .reset-field label {

          display:
            block;

          margin-bottom:
            7px;

          color:
            #15161A;

          font-size:
            13px;

          font-weight:
            700;

        }


        .password-wrap {

          position:
            relative;

        }


        .reset-field input {

          width:
            100%;

          padding:
            12px 68px 12px 14px;

          color:
            #15161A;

          background:
            #FFFFFF;

          border:
            1.5px solid #CFC9C2;

          border-radius:
            3px;

          font-family:
            inherit;

          font-size:
            14px;

          outline:
            none;

          transition:
            0.18s ease;

        }


        .reset-field input:focus {

          border-color:
            #8D6DF0;

          box-shadow:
            3px 3px 0
            rgba(
              141,
              109,
              240,
              0.22
            );

        }


        .reset-field input:disabled {

          background:
            #F3EFE9;

          cursor:
            not-allowed;

        }


        .password-toggle {

          position:
            absolute;

          right:
            11px;

          top:
            50%;

          transform:
            translateY(-50%);

          padding:
            4px;

          color:
            #15161A;

          background:
            transparent;

          border:
            none;

          font-family:
            inherit;

          font-size:
            11.5px;

          font-weight:
            800;

          cursor:
            pointer;

        }


        /* =====================================
           PASSWORD STRENGTH
        ===================================== */


        .strength-area {

          margin-top:
            9px;

        }


        .strength-bars {

          display:
            grid;

          grid-template-columns:
            repeat(
              4,
              1fr
            );

          gap:
            4px;

        }


        .strength-bar {

          height:
            5px;

          background:
            #DDD8D1;

          border:
            1px solid
            rgba(
              21,
              22,
              26,
              0.1
            );

        }


        .strength-bar.active-1 {

          background:
            #E5484D;

        }


        .strength-bar.active-2 {

          background:
            #F0A93A;

        }


        .strength-bar.active-3 {

          background:
            #8D6DF0;

        }


        .strength-bar.active-4 {

          background:
            #69A91E;

        }


        .strength-text {

          display:
            flex;

          justify-content:
            space-between;

          margin-top:
            6px;

          color:
            #77737A;

          font-size:
            11px;

        }


        /* =====================================
           BUTTON
        ===================================== */


        .reset-button {

          width:
            100%;

          min-height:
            48px;

          margin-top:
            6px;

          padding:
            13px 16px;

          color:
            #15161A;

          background:
            #CFF23A;

          border:
            1.5px solid #15161A;

          border-radius:
            3px;

          box-shadow:
            3px 3px 0 #15161A;

          font-family:
            inherit;

          font-size:
            14.5px;

          font-weight:
            800;

          cursor:
            pointer;

          transition:
            0.18s ease;

        }


        .reset-button:hover:not(
          :disabled
        ) {

          transform:
            translate(
              -2px,
              -2px
            );

          box-shadow:
            5px 5px 0 #15161A;

        }


        .reset-button:disabled {

          opacity:
            0.6;

          cursor:
            not-allowed;

        }


        /* =====================================
           MESSAGES
        ===================================== */


        .reset-error {

          margin-bottom:
            17px;

          padding:
            11px 12px;

          color:
            #9B2018;

          background:
            #FFE5E1;

          border:
            1px solid #B42318;

          border-radius:
            3px;

          font-size:
            13px;

          line-height:
            1.5;

        }


        .reset-success {

          margin-bottom:
            17px;

          padding:
            13px;

          color:
            #315D0A;

          background:
            #E9F7CC;

          border:
            1px solid #69A91E;

          border-radius:
            3px;

          font-size:
            13px;

          line-height:
            1.5;

        }


        /* =====================================
           BACK TO LOGIN
        ===================================== */


        .reset-login {

          margin-top:
            24px;

          color:
            #6B6B70;

          text-align:
            center;

          font-size:
            13.5px;

        }


        .reset-login a {

          color:
            #15161A;

          font-weight:
            800;

          text-decoration:
            underline;

          text-decoration-color:
            #CFF23A;

          text-decoration-thickness:
            3px;

          text-underline-offset:
            3px;

        }


        /* =====================================
           INVALID LINK
        ===================================== */


        .invalid-actions {

          display:
            grid;

          gap:
            10px;

        }


        .request-link {

          width:
            100%;

          min-height:
            46px;

          display:
            flex;

          align-items:
            center;

          justify-content:
            center;

          color:
            #15161A;

          background:
            #CFF23A;

          border:
            1.5px solid #15161A;

          box-shadow:
            3px 3px 0 #15161A;

          text-decoration:
            none;

          font-size:
            14px;

          font-weight:
            800;

        }


        /* =====================================
           RESPONSIVE
        ===================================== */


        @media (
          max-width: 900px
        ) {

          .reset-main {

            grid-template-columns:
              1fr;

          }


          .reset-visual {

            display:
              none;

          }


          .reset-form-area {

            min-height:
              calc(
                100vh - 73px
              );

          }

        }


        @media (
          max-width: 560px
        ) {

          .reset-header {

            min-height:
              64px;

          }


          .reset-header-inner {

            width:
              calc(
                100% - 24px
              );

          }


          .retainly-logo {

            transform:
              scale(0.9);

            transform-origin:
              left center;

          }


          .brand-name {

            font-size:
              18px;

          }


          .reset-form-area {

            padding:
              28px 14px 42px;

          }


          .reset-card {

            padding:
              26px 20px;

            box-shadow:
              5px 5px 0 #15161A;

          }


          .reset-card h1 {

            font-size:
              26px;

          }

        }

      `}</style>


      <div className="reset-page">


        {/* ==================================
            HEADER
        ================================== */}


        <header className="reset-header">

          <div className="reset-header-inner">


            <Link
              to="/"
              className="reset-logo"
            >

              <RetainlyLogo />


              <span className="brand-name">

                Retainly

              </span>

            </Link>


          </div>

        </header>


        {/* ==================================
            MAIN
        ================================== */}


        <main className="reset-main">


          {/* LEFT PANEL */}


          <section className="reset-visual">


            <div className="visual-content">


              <span className="visual-pill">

                Secure account recovery

              </span>


              <h2>

                Create a fresh password.
                Keep your account secure.

              </h2>


              <p>

                Choose a strong password
                for your Retainly account.
                Once it is updated, you can
                sign in again using your
                new credentials.

              </p>


            </div>


            {/* Decorative illustration */}


            <div
              className="security-illustration"
              aria-hidden="true"
            >


              <div className="orbit orbit-one">

                <span className="orbit-dot dot-one" />

                <span className="orbit-dot dot-two" />

              </div>


              <div className="orbit orbit-two" />


              <div className="security-card">


                <div className="lock-circle">

                  🔒

                </div>


                <div className="security-lines">

                  <span />

                  <span />

                </div>


              </div>


            </div>


            <div className="visual-footer">


              <div className="security-point">

                <span />

                Password reset links are
                securely verified

              </div>


              <div className="security-point">

                <span />

                Your new password is never
                stored as plain text

              </div>


              <div className="security-point">

                <span />

                Return to sign in after
                resetting successfully

              </div>


            </div>


          </section>


          {/* ==================================
              RESET FORM
          ================================== */}


          <section className="reset-form-area">


            <div className="reset-card">


              <h1>

                Create a new password

              </h1>


              <p className="reset-sub">

                Choose a strong password
                with at least 8 characters
                to secure your account.

              </p>


              {/* INVALID TOKEN */}


              {!token && (

                <>

                  <div className="reset-error">

                    This reset link is invalid
                    or does not contain a reset
                    token. Please request a new
                    password reset link.

                  </div>


                  <div className="invalid-actions">

                    <Link
                      to="/forgot-password"
                      className="request-link"
                    >

                      Request a new reset link

                    </Link>

                  </div>

                </>

              )}


              {/* ERROR */}


              {error && token && (

                <div className="reset-error">

                  {error}

                </div>

              )}


              {/* SUCCESS */}


              {success && (

                <div className="reset-success">

                  ✓ {success}

                  {" "}

                  Redirecting to sign in...

                </div>

              )}


              {/* RESET FORM */}


              {token && !success && (

                <form
                  onSubmit={
                    handleSubmit
                  }
                >


                  {/* NEW PASSWORD */}


                  <div className="reset-field">


                    <label htmlFor="password">

                      New password

                    </label>


                    <div className="password-wrap">


                      <input

                        id="password"

                        type={

                          showPassword

                            ? "text"

                            : "password"

                        }

                        value={
                          password
                        }

                        minLength={
                          8
                        }

                        required

                        placeholder=
                          "At least 8 characters"

                        autoComplete=
                          "new-password"

                        disabled={
                          loading
                        }

                        onChange={
                          event =>

                            setPassword(

                              event
                                .target
                                .value

                            )
                        }

                      />


                      <button

                        type="button"

                        className="password-toggle"

                        onClick={() =>

                          setShowPassword(

                            current =>

                              !current

                          )
                        }

                      >

                        {

                          showPassword

                            ? "Hide"

                            : "Show"

                        }

                      </button>


                    </div>


                    {/* PASSWORD STRENGTH */}


                    {password && (

                      <div className="strength-area">


                        <div className="strength-bars">


                          {[1, 2, 3, 4].map(

                            level => (

                              <span

                                key={
                                  level
                                }

                                className={

                                  `strength-bar ${

                                    level <=
                                    passwordScore

                                      ? `active-${passwordScore}`

                                      : ""

                                  }`

                                }

                              />

                            )

                          )}


                        </div>


                        <div className="strength-text">

                          <span>

                            Password strength

                          </span>


                          <strong>

                            {

                              strengthLabels[
                                passwordScore
                              ]

                            }

                          </strong>

                        </div>


                      </div>

                    )}


                  </div>


                  {/* CONFIRM PASSWORD */}


                  <div className="reset-field">


                    <label htmlFor="confirmPassword">

                      Confirm password

                    </label>


                    <div className="password-wrap">


                      <input

                        id="confirmPassword"

                        type={

                          showConfirmPassword

                            ? "text"

                            : "password"

                        }

                        value={
                          confirmPassword
                        }

                        minLength={
                          8
                        }

                        required

                        placeholder=
                          "Enter password again"

                        autoComplete=
                          "new-password"

                        disabled={
                          loading
                        }

                        onChange={
                          event =>

                            setConfirmPassword(

                              event
                                .target
                                .value

                            )
                        }

                      />


                      <button

                        type="button"

                        className="password-toggle"

                        onClick={() =>

                          setShowConfirmPassword(

                            current =>

                              !current

                          )
                        }

                      >

                        {

                          showConfirmPassword

                            ? "Hide"

                            : "Show"

                        }

                      </button>


                    </div>


                    {

                      confirmPassword &&

                      password !==
                      confirmPassword && (

                        <div
                          style={{

                            marginTop:
                              "7px",

                            color:
                              "#B42318",

                            fontSize:
                              "11.5px",

                            fontWeight:
                              "600"

                          }}
                        >

                          Passwords do not match

                        </div>

                      )

                    }


                  </div>


                  <button

                    className="reset-button"

                    type="submit"

                    disabled={
                      loading
                    }

                  >

                    {

                      loading

                        ? "Resetting password..."

                        : "Reset password"

                    }

                  </button>


                </form>

              )}


              <div className="reset-login">

                Back to{" "}


                <Link to="/login">

                  Sign in

                </Link>

              </div>


            </div>


          </section>


        </main>


      </div>

    </>

  );

}