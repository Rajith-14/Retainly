import {
  useEffect,
  useState
} from "react";

import {
  connectGmail,
  getGmailStatus,
  scanGmail,
  disconnectGmail
} from "../api/gmail";


export default function ConnectGmail({
  onSubscriptionsUpdated
}) {

  const [connected, setConnected] =
    useState(false);

  const [checking, setChecking] =
    useState(true);

  const [connecting, setConnecting] =
    useState(false);

  const [scanning, setScanning] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");


  // ==========================================
  // CHECK CONNECTION ON PAGE LOAD
  // ==========================================

  useEffect(() => {

    checkStatus();

  }, []);


  async function checkStatus() {

    try {

      setChecking(true);

      setError("");


      const data =
        await getGmailStatus();


      setConnected(
        data.connected === true
      );

    } catch (err) {

      console.error(
        "Gmail status error:",
        err
      );

      setError(
        err.message
      );

    } finally {

      setChecking(false);
    }
  }


  // ==========================================
  // CONNECT GMAIL
  // ==========================================

  async function handleConnect() {

    try {

      setConnecting(true);

      setError("");

      setMessage("");


      const data =
        await connectGmail();


      /*
       * Backend should return:
       *
       * {
       *   "authorizationUrl":
       *   "https://accounts.google.com/..."
       * }
       */

      if (!data.authorizationUrl) {

        throw new Error(
          "Google authorization URL was not returned."
        );
      }


      // Redirect user to Google OAuth consent

      window.location.href =
        data.authorizationUrl;


    } catch (err) {

      console.error(
        "Connect Gmail error:",
        err
      );

      setError(
        err.message
      );

      setConnecting(false);
    }
  }


  // ==========================================
  // SCAN GMAIL
  // ==========================================

  async function handleScan() {

    try {

      setScanning(true);

      setError("");

      setMessage("");


      const data =
        await scanGmail();


      const count =
        data.detectedCount ??
        data.count ??
        0;


      setMessage(
        `${count} subscription${
          count === 1 ? "" : "s"
        } detected.`
      );


      /*
       * Tell Dashboard to reload subscriptions.
       */

      if (onSubscriptionsUpdated) {

        await onSubscriptionsUpdated();
      }


    } catch (err) {

      console.error(
        "Gmail scan error:",
        err
      );

      setError(
        err.message
      );

    } finally {

      setScanning(false);
    }
  }


  // ==========================================
  // DISCONNECT
  // ==========================================

  async function handleDisconnect() {

    try {

      setError("");

      setMessage("");


      await disconnectGmail();


      setConnected(false);

      setMessage(
        "Gmail disconnected successfully."
      );


    } catch (err) {

      setError(
        err.message
      );
    }
  }


  return (

    <div className="gmail-connect-card">

      <div className="gmail-connect-content">

        <div className="gmail-icon">

          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
          >

            <path
              d="M3 6.5L12 13L21 6.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <rect
              x="3"
              y="5"
              width="18"
              height="14"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.8"
            />

          </svg>

        </div>


        <div className="gmail-text">

          <h3>
            {connected
              ? "Gmail Connected"
              : "Connect Gmail"}
          </h3>


          <p>

            {connected

              ? "Gmail is connected. Scan your inbox for receipts and renewal emails to detect recurring charges."

              : "We scan for receipts and renewal emails to auto-detect every recurring charge — read-only, revocable anytime."

            }

          </p>


          {message && (

            <div className="gmail-success">

              {message}

            </div>

          )}


          {error && (

            <div className="gmail-error">

              {error}

            </div>

          )}

        </div>

      </div>


      <div className="gmail-actions">

        {checking ? (

          <button
            className="gmail-button"
            disabled
          >

            Checking...

          </button>

        ) : !connected ? (

          <button

            className="gmail-button"

            onClick={
              handleConnect
            }

            disabled={
              connecting
            }

          >

            {connecting
              ? "Connecting..."
              : "Connect Gmail"}

          </button>

        ) : (

          <>

            <button

              className="gmail-button"

              onClick={
                handleScan
              }

              disabled={
                scanning
              }

            >

              {scanning
                ? "Scanning..."
                : "Scan Gmail"}

            </button>


            <button

              className="gmail-disconnect-button"

              onClick={
                handleDisconnect
              }

            >

              Disconnect

            </button>

          </>

        )}

      </div>

    </div>
  );
}