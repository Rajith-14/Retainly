import { Link } from "react-router-dom";

import {
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  WalletCards
} from "lucide-react";


const INK = "#15161A";

const LIME = "#CFF23A";

const VIOLET = "#8D6DF0";

const CREAM = "#F7F3EE";

const MINT = "#8DE3D1";


// ==========================================
// RETAINLY ILLUSTRATION LOGO
// ==========================================

function RetainlyLogo() {

  return (

    <span className="retainly-logo">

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
// HOME
// ==========================================

export default function Home() {

  return (

    <div className="home-page">

      <style>{`

        @import url(
          'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap'
        );


        :root {

          --ink: ${INK};

          --lime: ${LIME};

          --violet: ${VIOLET};

          --cream: ${CREAM};

          --mint: ${MINT};

        }


        * {

          box-sizing: border-box;

        }


        html {

          scroll-behavior: smooth;

        }


        body {

          margin: 0;

        }


        .home-page {

          min-height: 100vh;

          background-color:
            var(--cream);

          background-image:

            linear-gradient(
              rgba(21, 22, 26, 0.05) 1px,
              transparent 1px
            ),

            linear-gradient(
              90deg,
              rgba(21, 22, 26, 0.05) 1px,
              transparent 1px
            );

          background-size:
            40px 40px;

          color:
            var(--ink);

          font-family:
            Inter,
            sans-serif;

        }


        a {

          text-decoration: none;

          color: inherit;

        }


        .container {

          width:
            min(
              1180px,
              calc(100% - 56px)
            );

          margin: auto;

        }


        /* =====================================
           LOGO
        ===================================== */


        .brand {

          display: inline-flex;

          align-items: center;

          gap: 11px;

          color:
            var(--ink);

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size: 20px;

          font-weight: 700;

          letter-spacing:
            -0.5px;

        }


        .brand-name {

          color:
            #15161A;

        }


        .retainly-logo {

          position: relative;

          width: 40px;

          height: 38px;

          display: inline-block;

          flex-shrink: 0;

        }


        /*
         * Purple background circle
         */

        .logo-back-circle {

          position: absolute;

          width: 29px;

          height: 29px;

          left: 0;

          top: 2px;

          background:
            var(--violet);

          border:
            1.7px solid var(--ink);

          border-radius:
            50%;

        }


        /*
         * Small subscription card illustration
         */

        .logo-card {

          position: absolute;

          width: 27px;

          height: 31px;

          right: 0;

          bottom: 0;

          background:
            var(--lime);

          border:
            1.7px solid var(--ink);

          border-radius:
            4px;

          transform:
            rotate(7deg);

          box-shadow:
            2px 2px 0 var(--ink);

        }


        .logo-card-line {

          position: absolute;

          left: 5px;

          height: 2px;

          background:
            var(--ink);

          border-radius:
            20px;

        }


        .line-one {

          width: 14px;

          top: 7px;

        }


        .line-two {

          width: 10px;

          top: 12px;

        }


        .logo-card-check {

          position: absolute;

          right: 3px;

          bottom: 2px;

          width: 12px;

          height: 12px;

          display: grid;

          place-items: center;

          background:
            #ffffff;

          border:
            1.4px solid var(--ink);

          border-radius:
            50%;

          color:
            var(--ink);

          font-size: 8px;

          font-weight: 900;

        }


        .logo-dot {

          position: absolute;

          width: 8px;

          height: 8px;

          left: 2px;

          bottom: 1px;

          background:
            var(--mint);

          border:
            1.5px solid var(--ink);

          border-radius:
            50%;

        }


        /* =====================================
           HEADER
        ===================================== */


        header {

          position: sticky;

          top: 0;

          z-index: 50;

          background:
            #fffaf5;

          border-bottom:
            1.5px solid var(--ink);

        }


        nav {

          height: 72px;

          display: grid;

          grid-template-columns:
            1fr auto 1fr;

          align-items: center;

          gap: 24px;

        }


        .nav-links {

          display: flex;

          justify-content: center;

          gap: 32px;

          font-size: 14px;

          font-weight: 500;

        }


        .nav-links a {

          position: relative;

          color:
            #68676d;

          transition:
            color 0.2s ease;

        }


        .nav-links a:hover {

          color:
            var(--ink);

        }


        .nav-links a:first-child {

          color:
            var(--ink);

          font-weight: 700;

        }


        .nav-links a:first-child::after {

          content: "";

          position: absolute;

          left: 0;

          right: 0;

          bottom: -8px;

          height: 3px;

          background:
            var(--lime);

          border:
            1px solid var(--ink);

        }


        .nav-actions {

          display: flex;

          justify-content:
            flex-end;

          align-items: center;

        }


        /* =====================================
           BUTTONS
        ===================================== */


        .btn {

          display:
            inline-flex;

          align-items:
            center;

          justify-content:
            center;

          gap: 8px;

          min-height:
            44px;

          padding:
            0 18px;

          border:
            1.5px solid var(--ink);

          border-radius:
            3px;

          font-weight:
            700;

          font-size:
            14px;

          transition:
            0.18s ease;

        }


        .btn:hover {

          transform:
            translate(
              -2px,
              -2px
            );

          box-shadow:
            4px 4px 0 var(--ink);

        }


        .btn-dark {

          background:
            var(--ink);

          color:
            #ffffff;

        }


        .btn-lime {

          background:
            var(--lime);

          color:
            var(--ink);

        }


        .btn-large {

          min-height:
            50px;

          padding:
            0 24px;

        }


        /* =====================================
           HERO
        ===================================== */


        .hero {

          padding:
            78px 0 64px;

          display:
            grid;

          grid-template-columns:
            1.08fr 0.92fr;

          gap:
            58px;

          align-items:
            center;

        }


        .eyebrow {

          display:
            inline-flex;

          align-items:
            center;

          gap:
            7px;

          font-size:
            12px;

          text-transform:
            uppercase;

          letter-spacing:
            0.7px;

          font-weight:
            700;

          color:
            #6750a4;

          margin-bottom:
            17px;

        }


        h1,
        h2,
        h3 {

          font-family:
            "Space Grotesk",
            sans-serif;

        }


        .hero h1 {

          font-size:
            clamp(
              48px,
              6vw,
              76px
            );

          line-height:
            0.96;

          letter-spacing:
            -0.055em;

          margin:
            0;

          max-width:
            720px;

        }


        .hero p {

          font-size:
            17px;

          line-height:
            1.72;

          color:
            #66636a;

          max-width:
            630px;

          margin:
            25px 0 28px;

        }


        .hero-actions {

          display:
            flex;

          gap:
            12px;

          flex-wrap:
            wrap;

        }


        .trust-row {

          display:
            flex;

          gap:
            18px;

          flex-wrap:
            wrap;

          margin-top:
            29px;

          font-size:
            12.5px;

          color:
            #68676d;

        }


        .trust-row span {

          display:
            flex;

          align-items:
            center;

          gap:
            6px;

        }


        /* =====================================
           DASHBOARD PREVIEW
        ===================================== */


        .preview {

          background:
            #fffaf5;

          border:
            1.5px solid var(--ink);

          box-shadow:
            8px 8px 0 var(--ink);

          padding:
            22px;

          position:
            relative;

        }


        .preview-head {

          display:
            flex;

          justify-content:
            space-between;

          align-items:
            center;

          margin-bottom:
            20px;

        }


        .preview-title {

          font-family:
            "Space Grotesk";

          font-weight:
            700;

        }


        .live {

          font-size:
            11px;

          padding:
            5px 8px;

          background:
            var(--lime);

          border:
            1px solid var(--ink);

          font-weight:
            700;

        }


        .summary {

          display:
            grid;

          grid-template-columns:
            1.3fr 1fr;

          gap:
            12px;

        }


        .sum-card {

          min-height:
            132px;

          border:
            1.5px solid var(--ink);

          padding:
            17px;

          display:
            flex;

          flex-direction:
            column;

          justify-content:
            space-between;

        }


        .sum-card:first-child {

          background:
            #ffffff;

        }


        .sum-card:nth-child(2) {

          background:
            var(--violet);

        }


        .sum-label {

          font-size:
            11px;

          color:
            #4d4b50;

        }


        .sum-value {

          font:
            700 27px
            "Space Grotesk";

        }


        .sum-note {

          font-size:
            11px;

          font-weight:
            600;

        }


        .mini-list {

          margin-top:
            12px;

          display:
            grid;

          gap:
            9px;

        }


        .mini-sub {

          display:
            grid;

          grid-template-columns:
            auto 1fr auto;

          align-items:
            center;

          gap:
            11px;

          border:
            1px solid #d8d4cd;

          background:
            #ffffff;

          padding:
            11px;

        }


        .mini-logo {

          width:
            34px;

          height:
            34px;

          border:
            1px solid var(--ink);

          display:
            grid;

          place-items:
            center;

          font-weight:
            800;

        }


        .mini-logo.google {

          background:
            #e9ddff;

        }


        .mini-logo.netflix {

          background:
            #ffd9d4;

        }


        .mini-logo.spotify {

          background:
            var(--mint);

        }


        .mini-name {

          font-size:
            13px;

          font-weight:
            700;

        }


        .mini-date {

          font-size:
            10.5px;

          color:
            #777;

        }


        .mini-price {

          font-size:
            12px;

          font-weight:
            700;

        }


        /* =====================================
           SECTIONS
        ===================================== */


        .section {

          padding:
            90px 0;

        }


        .section-head {

          max-width:
            760px;

          margin-bottom:
            42px;

        }


        .section-head h2 {

          font-size:
            clamp(
              35px,
              4vw,
              54px
            );

          line-height:
            1.02;

          letter-spacing:
            -0.045em;

          margin:
            0;

        }


        .section-head p {

          color:
            #68656c;

          line-height:
            1.7;

          margin:
            16px 0 0;

        }


        /* =====================================
           FEATURES
        ===================================== */


        .features {

          display:
            grid;

          grid-template-columns:
            repeat(
              4,
              1fr
            );

          gap:
            16px;

        }


        .feature {

          min-height:
            230px;

          border:
            1.5px solid var(--ink);

          padding:
            23px;

          background:
            #fffaf5;

          box-shadow:
            4px 4px 0 var(--ink);

          transition:
            transform 0.2s ease;

        }


        .feature:hover {

          transform:
            translateY(-5px);

        }


        .feature:nth-child(2) {

          background:
            var(--lime);

        }


        .feature:nth-child(3) {

          background:
            #e9ddff;

        }


        .feature:nth-child(4) {

          background:
            var(--mint);

        }


        .feature-icon {

          width:
            42px;

          height:
            42px;

          border:
            1.5px solid var(--ink);

          background:
            #fffaf5;

          display:
            grid;

          place-items:
            center;

          margin-bottom:
            42px;

        }


        .feature h3 {

          font-size:
            19px;

          margin:
            0 0 9px;

        }


        .feature p {

          font-size:
            13px;

          line-height:
            1.6;

          color:
            #56535a;

          margin:
            0;

        }


        /* =====================================
           HOW IT WORKS
        ===================================== */


        .how {

          background:
            #fffaf5;

          border-block:
            1.5px solid var(--ink);

        }


        .steps {

          display:
            grid;

          grid-template-columns:
            repeat(
              3,
              1fr
            );

          gap:
            18px;

        }


        .step {

          border:
            1.5px solid var(--ink);

          padding:
            27px;

          background:
            #ffffff;

        }


        .step-num {

          width:
            32px;

          height:
            32px;

          display:
            grid;

          place-items:
            center;

          background:
            var(--lime);

          border:
            1.5px solid var(--ink);

          font-weight:
            800;

          margin-bottom:
            35px;

        }


        .step h3 {

          font-size:
            22px;

          margin:
            0 0 10px;

        }


        .step p {

          font-size:
            13.5px;

          color:
            #66636a;

          line-height:
            1.65;

          margin:
            0;

        }


        /* =====================================
           CTA
        ===================================== */


        .cta {

          margin:
            90px auto;

          background:
            var(--lime);

          border:
            1.5px solid var(--ink);

          box-shadow:
            8px 8px 0 var(--ink);

          padding:
            55px;

          display:
            grid;

          grid-template-columns:
            1fr auto;

          align-items:
            center;

          gap:
            30px;

        }


        .cta h2 {

          font-size:
            clamp(
              32px,
              4vw,
              50px
            );

          letter-spacing:
            -0.045em;

          line-height:
            1;

          margin:
            0;

        }


        .cta p {

          color:
            #4e4b51;

          max-width:
            650px;

          line-height:
            1.6;

          margin:
            14px 0 0;

        }


        /* =====================================
           FOOTER
        ===================================== */


        footer {

          background:
            #e9ddff;

          color:
            #15161A;

          border-top:
            1.5px solid var(--ink);

          padding:
            58px 0 25px;

        }


        footer * {

          color:
            #15161A;

        }


        .footer-grid {

          display:
            grid;

          grid-template-columns:
            1.2fr 0.7fr 1fr;

          gap:
            55px;

        }


        .footer-brand {

          display:
            inline-flex;

          align-items:
            center;

          gap:
            12px;

          color:
            #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size:
            23px;

          font-weight:
            700;

        }


        .footer-copy {

          font-size:
            13.5px;

          color:
            #15161A;

          line-height:
            1.65;

          max-width:
            360px;

        }


        .footer-col {

          display:
            flex;

          flex-direction:
            column;

          gap:
            11px;

          font-size:
            13.5px;

          color:
            #15161A;

        }


        .footer-col strong {

          font-family:
            "Space Grotesk";

          margin-bottom:
            5px;

          color:
            #15161A;

        }


        .footer-col a {

          color:
            #15161A;

        }


        .footer-col span {

          display:
            flex;

          align-items:
            center;

          gap:
            8px;

          color:
            #15161A;

        }


        .footer-bottom {

          border-top:
            1px solid #b4a6ce;

          margin-top:
            40px;

          padding-top:
            22px;

          text-align:
            center;

          font-size:
            12px;

          color:
            #15161A;

        }


        /* =====================================
           RESPONSIVE
        ===================================== */


        @media (
          max-width: 900px
        ) {

          nav {

            grid-template-columns:
              1fr auto;

          }


          .nav-links {

            display:
              none;

          }


          .hero {

            grid-template-columns:
              1fr;

          }


          .preview {

            max-width:
              650px;

          }


          .features {

            grid-template-columns:
              1fr 1fr;

          }


          .steps {

            grid-template-columns:
              1fr;

          }


          .cta {

            grid-template-columns:
              1fr;

          }


          .footer-grid {

            grid-template-columns:
              1fr 1fr;

          }

        }


        @media (
          max-width: 600px
        ) {

          .container {

            width:
              min(
                100% - 24px,
                1180px
              );

          }


          nav {

            height:
              64px;

          }


          .brand {

            font-size:
              18px;

          }


          .retainly-logo {

            transform:
              scale(0.9);

            transform-origin:
              left center;

          }


          .hero {

            padding:
              55px 0;

          }


          .hero h1 {

            font-size:
              47px;

          }


          .summary {

            grid-template-columns:
              1fr;

          }


          .features {

            grid-template-columns:
              1fr;

          }


          .section {

            padding:
              65px 0;

          }


          .cta {

            margin:
              65px auto;

            padding:
              30px;

          }


          .footer-grid {

            grid-template-columns:
              1fr;

          }

        }

      `}</style>


      {/* ======================================
          HEADER
      ====================================== */}


      <header>

        <div className="container">

          <nav>


            <Link
              className="brand"
              to="/"
            >

              <RetainlyLogo />

              <span className="brand-name">

                Retainly

              </span>

            </Link>


            <div className="nav-links">

              <a href="#home">

                Home

              </a>


              <a href="#features">

                Features

              </a>


              <a href="#how">

                How it works

              </a>


              <a href="#security">

                Security

              </a>

            </div>


            {/*
              Search icon removed.

              Only one Sign In button remains
              in the header.
            */}

            <div className="nav-actions">

              <Link
                className="btn btn-dark"
                to="/login"
              >

                Sign In

              </Link>

            </div>


          </nav>

        </div>

      </header>


      {/* ======================================
          MAIN
      ====================================== */}


      <main>


        {/* HERO */}


        <div className="container">

          <section
            className="hero"
            id="home"
          >


            <div>


              <div className="eyebrow">

                <Sparkles size={14} />

                Your inbox, decoded

              </div>


              <h1>

                Know every subscription
                before it renews.

              </h1>


              <p>

                Retainly finds recurring
                subscriptions from your Gmail
                and statements, organizes your
                spending, and helps you catch
                renewals before they quietly
                charge again.

              </p>


              {/*
                Removed the second Sign In
                button beside Start Now.
              */}

              <div className="hero-actions">

                <Link
                  className="btn btn-lime btn-large"
                  to="/signup"
                >

                  Start Now

                  <ArrowRight size={17} />

                </Link>

              </div>


              <div className="trust-row">

                <span>

                  <ShieldCheck size={15} />

                  Read-only Gmail access

                </span>


                <span>

                  <Check size={15} />

                  Revoke access anytime

                </span>


                <span>

                  <Check size={15} />

                  One clear dashboard

                </span>

              </div>


            </div>


            {/* SUBSCRIPTION PREVIEW */}


            <div className="preview">


              <div className="preview-head">

                <span className="preview-title">

                  Subscription overview

                </span>


                <span className="live">

                  LIVE PREVIEW

                </span>

              </div>


              <div className="summary">


                <div className="sum-card">

                  <span className="sum-label">

                    Monthly total

                  </span>


                  <span className="sum-value">

                    ₹4,247

                  </span>


                  <span className="sum-note">

                    9 active subscriptions

                  </span>

                </div>


                <div className="sum-card">

                  <span className="sum-label">

                    Next renewal

                  </span>


                  <span className="sum-value">

                    3 days

                  </span>


                  <span className="sum-note">

                    Google One

                  </span>

                </div>


              </div>


              <div className="mini-list">


                <div className="mini-sub">

                  <span className="mini-logo google">

                    G1

                  </span>


                  <div>

                    <div className="mini-name">

                      Google One

                    </div>

                    <div className="mini-date">

                      Renews 16 Oct

                    </div>

                  </div>


                  <span className="mini-price">

                    ₹59/mo

                  </span>

                </div>


                <div className="mini-sub">

                  <span className="mini-logo netflix">

                    N

                  </span>


                  <div>

                    <div className="mini-name">

                      Netflix

                    </div>

                    <div className="mini-date">

                      Entertainment

                    </div>

                  </div>


                  <span className="mini-price">

                    ₹649/mo

                  </span>

                </div>


                <div className="mini-sub">

                  <span className="mini-logo spotify">

                    S

                  </span>


                  <div>

                    <div className="mini-name">

                      Spotify

                    </div>

                    <div className="mini-date">

                      Music

                    </div>

                  </div>


                  <span className="mini-price">

                    ₹119/mo

                  </span>

                </div>


              </div>


            </div>


          </section>

        </div>


        {/* ======================================
            FEATURES
        ====================================== */}


        <section
          className="section"
          id="features"
        >

          <div className="container">


            <div className="section-head">


              <div className="eyebrow">

                Built for subscription clarity

              </div>


              <h2>

                Everything important,
                without digging through
                your inbox.

              </h2>


              <p>

                Connect your subscription
                sources and see recurring
                payments, upcoming renewals,
                and monthly spending in one
                organized place.

              </p>


            </div>


            <div className="features">


              <div className="feature">

                <div className="feature-icon">

                  <Mail size={20} />

                </div>


                <h3>

                  Gmail detection

                </h3>


                <p>

                  Scan receipts, renewal
                  notices and recurring-payment
                  emails to discover
                  subscriptions automatically.

                </p>

              </div>


              <div className="feature">

                <div className="feature-icon">

                  <WalletCards size={20} />

                </div>


                <h3>

                  Unified spending

                </h3>


                <p>

                  See recurring costs together
                  instead of checking separate
                  apps, emails and payment
                  records.

                </p>

              </div>


              <div className="feature">

                <div className="feature-icon">

                  <BellRing size={20} />

                </div>


                <h3>

                  Renewal alerts

                </h3>


                <p>

                  Know what is renewing next
                  so you have time to review
                  subscriptions before another
                  charge.

                </p>

              </div>


              <div className="feature">

                <div className="feature-icon">

                  <TrendingDown size={20} />

                </div>


                <h3>

                  Find wasted spend

                </h3>


                <p>

                  Surface forgotten
                  subscriptions and understand
                  where your monthly money is
                  going.

                </p>

              </div>


            </div>


          </div>

        </section>


        {/* ======================================
            HOW IT WORKS
        ====================================== */}


        <section
          className="section how"
          id="how"
        >

          <div className="container">


            <div className="section-head">


              <div className="eyebrow">

                Simple by design

              </div>


              <h2>

                From inbox to a clear
                subscription dashboard.

              </h2>


            </div>


            <div className="steps">


              <div className="step">

                <div className="step-num">

                  1

                </div>


                <h3>

                  Connect your source

                </h3>


                <p>

                  Connect Gmail with
                  read-only permission or
                  upload supported statement
                  data.

                </p>

              </div>


              <div className="step">

                <div className="step-num">

                  2

                </div>


                <h3>

                  Retainly detects patterns

                </h3>


                <p>

                  Receipts, renewal language,
                  merchant details, amounts
                  and billing cycles are
                  organized automatically.

                </p>

              </div>


              <div className="step">

                <div className="step-num">

                  3

                </div>


                <h3>

                  Track what matters

                </h3>


                <p>

                  Review costs, categories
                  and upcoming renewal dates
                  from one clear dashboard.

                </p>

              </div>


            </div>


          </div>

        </section>


        {/* ======================================
            CTA
        ====================================== */}


        <div
          className="container"
          id="security"
        >

          <section className="cta">


            <div>


              <h2>

                Stop discovering
                subscriptions after
                they charge.

              </h2>


              <p>

                Build a clearer view of
                recurring spending and stay
                ahead of upcoming renewals
                with Retainly.

              </p>


            </div>


            <Link
              className="btn btn-dark"
              to="/signup"
            >

              Get started

              <ArrowRight size={16} />

            </Link>


          </section>

        </div>


      </main>


      {/* ======================================
          FOOTER
      ====================================== */}


      <footer>

        <div className="container">


          <div className="footer-grid">


            <div>


              {/*
                New illustrated Retainly logo.

                Footer text explicitly uses
                black instead of inherited
                purple/grey.
              */}

              <Link
                className="footer-brand"
                to="/"
              >

                <RetainlyLogo />

                <span>

                  Retainly

                </span>

              </Link>


              <p className="footer-copy">

                A modern subscription tracker
                that turns scattered renewal
                information into one clear
                view of what you pay and what
                renews next.

              </p>


            </div>


            <div className="footer-col">

              <strong>

                Product

              </strong>


              <a href="#features">

                Features

              </a>


              <a href="#how">

                How it works

              </a>


              <Link to="/login">

                Sign in

              </Link>

            </div>


            <div className="footer-col">

              <strong>

                Built around clarity

              </strong>


              <span>

                <CalendarDays size={14} />

                Renewal visibility

              </span>


              <span>

                <ShieldCheck size={14} />

                Read-only Gmail access

              </span>


              <span>

                <BellRing size={14} />

                Timely reminders

              </span>


            </div>


          </div>


          <div className="footer-bottom">

            Copyright © 2026 Retainly.
            All rights reserved.

          </div>


        </div>

      </footer>


    </div>

  );

}