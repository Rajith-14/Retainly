import {
  useState
} from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import {
  signup,
  googleSignupUrl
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


// ==========================================
// RETAINLY ILLUSTRATION LOGO
// ==========================================

function RetainlyLogo() {

  return (

    <span
      className="retainly-logo"
      aria-hidden="true"
    >

      <span className="logo-back-circle" />


      <span className="logo-card">

        <span
          className="
            logo-card-line
            line-one
          "
        />

        <span
          className="
            logo-card-line
            line-two
          "
        />


        <span className="logo-card-check">

          ✓

        </span>

      </span>


      <span className="logo-dot" />

    </span>

  );
}


// ==========================================
// RING DOTS
// ==========================================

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

        r *

        Math.cos(angle)
      ).toFixed(1);


    const cy =

      (
        130 +

        r *

        Math.sin(angle)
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


// ==========================================
// GOOGLE ICON
// ==========================================

function GoogleIcon() {

  return (

    <svg

      width="18"

      height="18"

      viewBox="0 0 18 18"

      aria-hidden="true"

    >

      <path

        fill="#4285F4"

        d="
          M17.64 9.2
          c0-.64-.06-1.25-.16-1.84
          H9v3.48h4.84
          a4.14 4.14 0 0 1-1.8 2.72
          v2.26h2.9
          c1.7-1.57 2.7-3.88 2.7-6.62z
        "

      />


      <path

        fill="#34A853"

        d="
          M9 18
          c2.43 0 4.47-.8 5.96-2.18
          l-2.9-2.26
          c-.8.54-1.84.86-3.06.86
          -2.35 0-4.34-1.59-5.05-3.72
          H.96v2.33
          A9 9 0 0 0 9 18z
        "

      />


      <path

        fill="#FBBC05"

        d="
          M3.95 10.7
          A5.4 5.4 0 0 1 3.67 9
          c0-.59.1-1.17.28-1.7
          V4.97H.96
          A9 9 0 0 0 0 9
          c0 1.45.35 2.83.96 4.03
          l2.99-2.33z
        "

      />


      <path

        fill="#EA4335"

        d="
          M9 3.58
          c1.32 0 2.51.46 3.44 1.35
          l2.58-2.58
          C13.46.89 11.43 0 9 0
          A9 9 0 0 0 .96 4.97
          L3.95 7.3
          C4.66 5.17 6.65 3.58 9 3.58z
        "

      />

    </svg>

  );

}


// ==========================================
// PASSWORD STRENGTH
// ==========================================

function PasswordStrength({
  value
}) {

  const score = [

    value.length >= 8,

    /[A-Z]/.test(value),

    /[0-9]/.test(value),

    /[^A-Za-z0-9]/.test(value)

  ].filter(Boolean).length;


  const labels = [

    "Weak",

    "Fair",

    "Good",

    "Strong"

  ];


  const colors = [

    "#E5484D",

    "#F0A93A",

    "#8D6DF0",

    "#69A91E"

  ];


  if (!value) {

    return null;

  }


  return (

    <div className="pw-strength">


      <div className="pw-bars">

        {[0, 1, 2, 3].map(

          index => (

            <span

              key={index}

              style={{

                background:

                  index < score

                    ? colors[

                        Math.max(

                          score - 1,

                          0

                        )

                      ]

                    : "#DDD8D1"

              }}

            />

          )

        )}

      </div>


      <span

        className="pw-label"

        style={{

          color:

            score

              ? colors[score - 1]

              : "#A6A6AA"

        }}

      >

        {

          score

            ? labels[score - 1]

            : ""

        }

      </span>


    </div>

  );

}


// ==========================================
// SIGNUP
// ==========================================

export default function Signup() {

  const navigate =
    useNavigate();


  const [name, setName] =
    useState("");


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


  // ========================================
  // NORMAL SIGNUP
  // ========================================

  const handleSignup =
    async event => {

      event.preventDefault();


      setError("");

      setMessage("");


      if (

        !name.trim() ||

        !email.trim() ||

        !password

      ) {

        setError(

          "Please fill in all fields."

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


      try {

        setLoading(true);


        const result =

          await signup(

            name.trim(),

            email.trim(),

            password

          );


        if (
          typeof result === "string"
        ) {

          setMessage(

            result ||

            "Account created successfully"

          );

        } else {

          setMessage(

            result?.message ||

            "Account created successfully"

          );

        }


        /*
         * Normal signup creates the account.
         *
         * User then signs in normally.
         */

        setTimeout(() => {

          navigate(

            "/login",

            {
              replace: true
            }

          );

        }, 700);


      } catch (error) {

        console.error(

          "Signup failed:",

          error

        );


        if (
          error.status === 409
        ) {

          setError(

            "An account with this email already exists."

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

            "Unable to create account."

          );

        }


      } finally {

        setLoading(false);

      }

    };


  // ========================================
  // GOOGLE SIGNUP
  // ========================================

  const handleGoogleSignup = () => {

    /*
     * OAuth must use a browser redirect.
     *
     * Do not use fetch() here.
     */

    window.location.href =

      googleSignupUrl();

  };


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


        .auth-page {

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
              rgba(21, 22, 26, 0.05)
              1px,
              transparent 1px
            ),

            linear-gradient(
              90deg,
              rgba(21, 22, 26, 0.05)
              1px,
              transparent 1px
            );

          background-size:
            40px 40px;

        }


        .auth-page .wrap {

          width:
            min(
              1180px,
              calc(100% - 56px)
            );

          margin:
            0 auto;

        }


        /* =====================================
           HEADER
        ===================================== */


        .auth-page .site-header {

          background:
            #FFFAF5;

          border-bottom:
            1.5px solid #15161A;

        }


        .auth-page nav {

          min-height:
            72px;

          display:
            flex;

          align-items:
            center;

          justify-content:
            space-between;

        }


        /* =====================================
           RETAINLY LOGO
        ===================================== */


        .auth-page .logo {

          display:
            inline-flex;

          align-items:
            center;

          gap:
            11px;

          text-decoration:
            none;

        }


        .auth-page .brand-name {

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


        .auth-page .retainly-logo {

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


        .auth-page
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


        .auth-page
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


        .auth-page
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


        .auth-page
        .line-one {

          width:
            14px;

          top:
            7px;

        }


        .auth-page
        .line-two {

          width:
            10px;

          top:
            12px;

        }


        .auth-page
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

          background:
            #FFFFFF;

          border:
            1.4px solid #15161A;

          border-radius:
            50%;

          color:
            #15161A;

          font-size:
            8px;

          font-weight:
            900;

        }


        .auth-page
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
           AUTH LAYOUT
        ===================================== */


        .auth-shell {

          display:
            grid;

          grid-template-columns:
            1.05fr 1fr;

          min-height:
            calc(
              100vh - 73px
            );

        }


        /* =====================================
           LEFT SIDE
        ===================================== */


        .auth-side {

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
            56px 48px;

          color:
            #15161A;

          background:
            #E9DDFF;

          border-right:
            1.5px solid #15161A;

        }


        .side-top {

          max-width:
            410px;

          position:
            relative;

          z-index:
            2;

        }


        .pill {

          display:
            inline-block;

          margin-bottom:
            20px;

          padding:
            7px 12px;

          color:
            #15161A;

          background:
            #CFF23A;

          border:
            1.5px solid #15161A;

          border-radius:
            3px;

          font-size:
            12px;

          font-weight:
            700;

          text-transform:
            uppercase;

          letter-spacing:
            0.5px;

        }


        .auth-side h1 {

          max-width:
            420px;

          margin:
            0 0 16px;

          color:
            #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size:
            clamp(
              34px,
              4vw,
              52px
            );

          line-height:
            1.02;

          letter-spacing:
            -0.045em;

        }


        .auth-side p {

          max-width:
            390px;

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
           DECORATIVE RINGS
        ===================================== */


        .side-rings {

          position:
            absolute;

          right:
            -30px;

          bottom:
            -20px;

          opacity:
            0.55;

        }


        .ring-spin {

          transform-origin:
            130px 130px;

          animation:
            signupSpin
            34s
            linear
            infinite;

        }


        .ring-spin.rev {

          animation-direction:
            reverse;

          animation-duration:
            46s;

        }


        @keyframes signupSpin {

          from {

            transform:
              rotate(0deg);

          }

          to {

            transform:
              rotate(360deg);

          }

        }


        /* =====================================
           SIDE BENEFITS
        ===================================== */


        .side-checks {

          max-width:
            440px;

          display:
            flex;

          flex-direction:
            column;

          gap:
            13px;

          position:
            relative;

          z-index:
            2;

          padding-top:
            25px;

          border-top:
            1px solid
            rgba(
              21,
              22,
              26,
              0.22
            );

        }


        .side-checks div {

          display:
            flex;

          align-items:
            center;

          gap:
            11px;

          color:
            #353238;

          font-size:
            14px;

          font-weight:
            500;

        }


        .dot {

          width:
            10px;

          min-width:
            10px;

          height:
            10px;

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


        .auth-form-col {

          display:
            flex;

          justify-content:
            center;

          align-items:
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


        .auth-card {

          width:
            100%;

          max-width:
            440px;

          padding:
            34px;

          background:
            #FFFAF5;

          border:
            1.5px solid #15161A;

          box-shadow:
            7px 7px 0 #15161A;

        }


        .auth-card h2 {

          margin:
            0 0 8px;

          color:
            #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size:
            29px;

          letter-spacing:
            -0.03em;

        }


        .sub {

          margin:
            0 0 28px;

          color:
            #6B6B70;

          font-size:
            14.5px;

          line-height:
            1.6;

        }


        /* =====================================
           GOOGLE BUTTON
        ===================================== */


        .btn-google {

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

          gap:
            10px;

          padding:
            12px 16px;

          color:
            #15161A;

          background:
            #FFFFFF;

          border:
            1.5px solid #15161A;

          border-radius:
            3px;

          font-size:
            14px;

          font-weight:
            700;

          cursor:
            pointer;

          transition:
            0.18s ease;

        }


        .btn-google:hover {

          transform:
            translate(
              -2px,
              -2px
            );

          box-shadow:
            4px 4px 0 #15161A;

        }


        .btn-google:disabled {

          opacity:
            0.6;

          cursor:
            not-allowed;

        }


        /* =====================================
           DIVIDER
        ===================================== */


        .divider {

          display:
            flex;

          align-items:
            center;

          gap:
            12px;

          margin:
            22px 0;

          color:
            #77737A;

          font-size:
            12px;

        }


        .divider::before,
        .divider::after {

          content:
            "";

          height:
            1px;

          flex:
            1;

          background:
            #D7D1CA;

        }


        /* =====================================
           FIELDS
        ===================================== */


        .field {

          margin-bottom:
            16px;

        }


        .field label {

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


        .input-wrap {

          position:
            relative;

        }


        .field input {

          width:
            100%;

          padding:
            12px 14px;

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


        .field input:focus {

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


        .field input:disabled {

          background:
            #F3EFE9;

          cursor:
            not-allowed;

        }


        .pw-toggle {

          position:
            absolute;

          right:
            12px;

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
            12px;

          font-weight:
            700;

          cursor:
            pointer;

        }


        /* =====================================
           PASSWORD STRENGTH
        ===================================== */


        .pw-strength {

          display:
            flex;

          align-items:
            center;

          gap:
            10px;

          margin-top:
            9px;

        }


        .pw-bars {

          display:
            flex;

          flex:
            1;

          gap:
            4px;

        }


        .pw-bars span {

          height:
            5px;

          flex:
            1;

          border:
            1px solid
            rgba(
              21,
              22,
              26,
              0.12
            );

          border-radius:
            1px;

        }


        .pw-label {

          min-width:
            42px;

          font-size:
            11px;

          font-weight:
            700;

        }


        /* =====================================
           TERMS
        ===================================== */


        .terms-line {

          margin:
            6px 0 20px;

          color:
            #6B6B70;

          font-size:
            12.5px;

          line-height:
            1.6;

        }


        .terms-line a {

          color:
            #15161A;

          font-weight:
            700;

          text-decoration:
            underline;

          text-decoration-color:
            #8D6DF0;

          text-decoration-thickness:
            2px;

          text-underline-offset:
            3px;

        }


        /* =====================================
           CREATE ACCOUNT BUTTON
        ===================================== */


        .btn-lime-full {

          width:
            100%;

          min-height:
            48px;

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
            15px;

          font-weight:
            800;

          cursor:
            pointer;

          transition:
            0.18s ease;

        }


        .btn-lime-full:hover:not(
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


        .btn-lime-full:disabled {

          opacity:
            0.6;

          cursor:
            not-allowed;

        }


        /* =====================================
           LOGIN SWITCH
        ===================================== */


        .switch-line {

          margin-top:
            24px;

          color:
            #6B6B70;

          text-align:
            center;

          font-size:
            14px;

        }


        .switch-line a {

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
           MESSAGES
        ===================================== */


        .form-error {

          margin-bottom:
            14px;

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

        }


        .form-success {

          margin-bottom:
            14px;

          padding:
            11px 12px;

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

        }


        /* =====================================
           RESPONSIVE
        ===================================== */


        @media (
          max-width: 880px
        ) {

          .auth-shell {

            grid-template-columns:
              1fr;

          }


          .auth-side {

            display:
              none;

          }


          .auth-form-col {

            min-height:
              calc(
                100vh - 73px
              );

          }

        }


        @media (
          max-width: 560px
        ) {

          .auth-page .wrap {

            width:
              calc(100% - 24px);

          }


          .auth-page nav {

            min-height:
              64px;

          }


          .auth-page
          .brand-name {

            font-size:
              18px;

          }


          .auth-page
          .retainly-logo {

            transform:
              scale(0.9);

            transform-origin:
              left center;

          }


          .auth-form-col {

            padding:
              28px 14px 42px;

          }


          .auth-card {

            padding:
              25px 20px;

            box-shadow:
              5px 5px 0 #15161A;

          }


          .auth-card h2 {

            font-size:
              25px;

          }

        }

      `}</style>


      <div className="auth-page">


        {/* ==================================
            HEADER
        ================================== */}


        <div className="site-header">

          <div className="wrap">

            <nav>


              <Link

                to="/"

                className="logo"

              >

                <RetainlyLogo />


                <span className="brand-name">

                  Retainly

                </span>

              </Link>


            </nav>

          </div>

        </div>


        {/* ==================================
            AUTH CONTENT
        ================================== */}


        <div className="auth-shell">


          {/* LEFT PANEL */}


          <div className="auth-side">


            <div className="side-top">


              <span className="pill">

                Free to start

              </span>


              <h1>

                Connect Gmail.
                See every subscription
                in minutes.

              </h1>


              <p>

                Retainly scans for recurring
                charges, flags the ones
                you've forgotten, and tells
                you before the next renewal
                fires.

              </p>


            </div>


            {/* Decorative animation */}


            <svg

              className="side-rings"

              width="260"

              height="260"

              viewBox="0 0 260 260"

              aria-hidden="true"

            >


              {RING_CONFIG.map(

                (
                  config,
                  index
                ) => (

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

                stroke="#15161A"

                strokeWidth="1"

              />


              <circle

                cx="140"

                cy="138"

                r="5"

                fill="#8DE3D1"

                stroke="#15161A"

                strokeWidth="1"

              />


            </svg>


            <div className="side-checks">


              <div>

                <span className="dot" />

                Read-only, revocable
                Gmail access

              </div>


              <div>

                <span className="dot" />

                No manual entry —
                we detect it for you

              </div>


              <div>

                <span className="dot" />

                Alerts before your
                next renewal

              </div>


            </div>


          </div>


          {/* ==================================
              SIGNUP FORM
          ================================== */}


          <div className="auth-form-col">


            <div className="auth-card">


              <h2>

                Create your account

              </h2>


              <p className="sub">

                Takes about a minute.
                No card required.

              </p>


              {/* GOOGLE SIGNUP */}


              <button

                type="button"

                className="btn-google"

                onClick={
                  handleGoogleSignup
                }

                disabled={
                  loading
                }

              >

                <GoogleIcon />

                Sign up with Google

              </button>


              <div className="divider">

                or sign up with email

              </div>


              {/* ERROR */}


              {error && (

                <div className="form-error">

                  {error}

                </div>

              )}


              {/* SUCCESS */}


              {message && (

                <div className="form-success">

                  {message}

                </div>

              )}


              {/* NORMAL SIGNUP */}


              <form
                onSubmit={
                  handleSignup
                }
              >


                <div className="field">


                  <label htmlFor="name">

                    Full name

                  </label>


                  <input

                    id="name"

                    type="text"

                    placeholder=
                      "Jordan Fernandes"

                    value={
                      name
                    }

                    required

                    autoComplete=
                      "name"

                    disabled={
                      loading
                    }

                    onChange={
                      event =>

                        setName(

                          event
                            .target
                            .value

                        )
                    }

                  />


                </div>


                <div className="field">


                  <label htmlFor="email">

                    Email

                  </label>


                  <input

                    id="email"

                    type="email"

                    placeholder=
                      "you@example.com"

                    value={
                      email
                    }

                    required

                    autoComplete=
                      "email"

                    disabled={
                      loading
                    }

                    onChange={
                      event =>

                        setEmail(

                          event
                            .target
                            .value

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
                        "At least 8 characters"

                      value={
                        password
                      }

                      minLength={
                        8
                      }

                      required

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

                      className="pw-toggle"

                      onClick={() =>

                        setShowPw(

                          current =>

                            !current

                        )
                      }

                    >

                      {

                        showPw

                          ? "Hide"

                          : "Show"

                      }

                    </button>


                  </div>


                  <PasswordStrength

                    value={
                      password
                    }

                  />


                </div>


                

                  .

                


                <button

                  type="submit"

                  className=
                    "btn-lime-full"

                  disabled={
                    loading
                  }

                >

                  {

                    loading

                      ? "Creating account..."

                      : "Create account"

                  }

                </button>


              </form>


              <div className="switch-line">

                Already on Retainly?{" "}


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