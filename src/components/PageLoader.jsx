export default function PageLoader() {

  return (

    <>

      <style>{`

        .rt-loader-page {
          position: fixed;
          inset: 0;
          z-index: 9999;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 26px;

          background-color: #F7F3EE;

          background-image:
            linear-gradient(
              rgba(21,22,26,.045) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(21,22,26,.045) 1px,
              transparent 1px
            );

          background-size: 40px 40px;

          font-family:
            -apple-system,
            BlinkMacSystemFont,
            "Space Grotesk",
            "Inter",
            "Segoe UI",
            sans-serif;
        }


        /* ---------- brand (logo + name, once) ---------- */

        .rt-loader-brand {
          display: flex;
          align-items: center;
          gap: 12px;

          animation:
            rtLoaderRise .45s ease both;
        }

        .rt-loader-brand-name {
          color: #15161A;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }


        @keyframes rtLoaderRise {

          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }

        }


        /* ---------- the Retainly logo (same as header) ---------- */

        .rt-loader-logo {
          position: relative;
          width: 46px;
          height: 44px;
          display: inline-block;
          flex-shrink: 0;
        }

        .rt-loader-back-circle {
          position: absolute;
          width: 33px;
          height: 33px;
          left: 0;
          top: 2px;
          background: #8D6DF0;
          border: 1.7px solid #15161A;
          border-radius: 50%;
        }

        .rt-loader-card {
          position: absolute;
          width: 31px;
          height: 36px;
          right: 0;
          bottom: 0;
          background: #CFF23A;
          border: 1.7px solid #15161A;
          border-radius: 4px;
          transform: rotate(7deg);
          box-shadow: 2px 2px 0 #15161A;

          animation:
            rtLoaderCardTilt 1.6s ease-in-out infinite;
        }

        @keyframes rtLoaderCardTilt {

          0%, 100% {
            transform:
              rotate(7deg);
          }

          50% {
            transform:
              rotate(2deg)
              translateY(-2px);
          }

        }

        .rt-loader-card-line {
          position: absolute;
          left: 6px;
          height: 2px;
          background: #15161A;
          border-radius: 20px;
        }

        .rt-loader-line-one {
          width: 16px;
          top: 8px;
        }

        .rt-loader-line-two {
          width: 11px;
          top: 14px;
        }

        .rt-loader-card-check {
          position: absolute;
          right: 3px;
          bottom: 3px;
          width: 14px;
          height: 14px;
          display: grid;
          place-items: center;
          background: #ffffff;
          border: 1.4px solid #15161A;
          border-radius: 50%;
          color: #15161A;
          font-size: 9px;
          font-weight: 900;
        }

        .rt-loader-dot {
          position: absolute;
          width: 9px;
          height: 9px;
          left: 2px;
          bottom: 1px;
          background: #8DE3D1;
          border: 1.5px solid #15161A;
          border-radius: 50%;
        }


        /* ---------- one slim progress bar ---------- */

        .rt-loader-track {
          width: 168px;
          height: 8px;

          background: #FFFAF5;
          border: 1.5px solid #15161A;
          border-radius: 999px;

          overflow: hidden;

          box-shadow: 2px 2px 0 #15161A;
        }

        .rt-loader-fill {
          height: 100%;
          width: 45%;

          background: #CFF23A;
          border-right: 1.5px solid #15161A;

          animation:
            rtLoaderSlide 1s ease-in-out infinite;
        }

        @keyframes rtLoaderSlide {

          0% {
            transform:
              translateX(-110%);
          }

          100% {
            transform:
              translateX(290%);
          }

        }

      `}</style>


      <div className="rt-loader-page">

        <div className="rt-loader-brand">

          <span className="rt-loader-logo">

            <span className="rt-loader-back-circle" />

            <span className="rt-loader-card">

              <span className="rt-loader-card-line rt-loader-line-one" />

              <span className="rt-loader-card-line rt-loader-line-two" />

              <span className="rt-loader-card-check">
                ✓
              </span>

            </span>

            <span className="rt-loader-dot" />

          </span>


          <span className="rt-loader-brand-name">
            Retainly
          </span>

        </div>


        <div className="rt-loader-track">

          <div className="rt-loader-fill" />

        </div>

      </div>

    </>

  );
}