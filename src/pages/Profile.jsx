import {
  useEffect,
  useState
} from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import {
  User as UserIcon,
  KeyRound,
  Trash2,
  Mail,
  Bell,
  CreditCard,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertTriangle,
  LogOut
} from "lucide-react";


const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api";


/* =========================================================
   RETAINLY LOGO — same mark as Dashboard header/footer
========================================================= */

function RetainlyLogo() {
  return (
    <span className="retainly-logo">
      <span className="logo-back-circle" />
      <span className="logo-card">
        <span className="logo-card-line line-one" />
        <span className="logo-card-line line-two" />
        <span className="logo-card-check">✓</span>
      </span>
      <span className="logo-dot" />
    </span>
  );
}


/* =========================================================
   API HELPER
========================================================= */

async function apiFetch(endpoint, options = {}) {

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...(options.headers || {})
      }
    }
  );

  let data = null;

  const contentType =
    response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { message: text } : {};
  }

  if (!response.ok) {
    const error = new Error(
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}.`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function Profile() {

  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  /* ------- edit name ------- */

  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameNotice, setNameNotice] = useState("");


  /* ------- change password ------- */

  const [currentPassword, setCurrentPassword] =
    useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [showPasswords, setShowPasswords] =
    useState(false);
  const [changingPassword, setChangingPassword] =
    useState(false);
  const [passwordNotice, setPasswordNotice] =
    useState("");
  const [passwordError, setPasswordError] =
    useState("");


  /* ------- delete account ------- */

  const [deletePassword, setDeletePassword] =
    useState("");
  const [deleteConfirmText, setDeleteConfirmText] =
    useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");


  /* ------- logout ------- */

  const [loggingOut, setLoggingOut] = useState(false);


  /* =====================================================
     LOAD PROFILE
  ===================================================== */

  useEffect(() => {

    async function load() {

      try {

        setLoading(true);
        setError("");

        const data = await apiFetch("/profile");

        setProfile(data);
        setName(data?.name || "");

      } catch (err) {

        console.error("Profile load error:", err);

        if (
          err.status === 401 ||
          err.status === 403
        ) {
          navigate(
            "/login?redirect=/profile",
            { replace: true }
          );
          return;
        }

        setError(
          err.message ||
          "Could not load your profile."
        );

      } finally {

        setLoading(false);
      }
    }

    load();

  }, [navigate]);


  /* =====================================================
     ACTIONS
  ===================================================== */

  async function handleSaveName(event) {

    event.preventDefault();

    if (!name.trim()) {
      setNameNotice("");
      setError("Name cannot be empty.");
      return;
    }

    try {

      setSavingName(true);
      setError("");
      setNameNotice("");

      const data = await apiFetch(
        "/profile",
        {
          method: "PUT",
          body: JSON.stringify({ name: name.trim() })
        }
      );

      setProfile(previous => ({
        ...previous,
        name: data?.name || name.trim()
      }));

      setNameNotice("Name updated.");

    } catch (err) {

      console.error("Save name error:", err);
      setError(err.message || "Could not update name.");

    } finally {

      setSavingName(false);
    }
  }


  async function handleChangePassword(event) {

    event.preventDefault();

    setPasswordNotice("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must be at least 8 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirmation do not match."
      );
      return;
    }

    try {

      setChangingPassword(true);

      const data = await apiFetch(
        "/profile/change-password",
        {
          method: "POST",
          body: JSON.stringify({
            currentPassword,
            newPassword
          })
        }
      );

      setPasswordNotice(
        data?.message ||
        "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

    } catch (err) {

      console.error("Change password error:", err);

      setPasswordError(
        err.message ||
        "Could not change password."
      );

    } finally {

      setChangingPassword(false);
    }
  }


  async function handleDeleteAccount(event) {

    event.preventDefault();

    setDeleteError("");

    if (deleteConfirmText.trim() !== "DELETE") {
      setDeleteError(
        'Type DELETE (in capitals) to confirm.'
      );
      return;
    }

    if (!deletePassword) {
      setDeleteError(
        "Enter your password to confirm deletion."
      );
      return;
    }

    const reallySure = window.confirm(
      "This permanently deletes your account, all detected " +
      "subscriptions, and all alerts. This cannot be undone. " +
      "Continue?"
    );

    if (!reallySure) {
      return;
    }

    try {

      setDeleting(true);

      await apiFetch(
        "/profile",
        {
          method: "DELETE",
          body: JSON.stringify({
            password: deletePassword
          })
        }
      );

      /*
       * Backend has invalidated the session - go home.
       */
      navigate("/", { replace: true });

    } catch (err) {

      console.error("Delete account error:", err);

      setDeleteError(
        err.message ||
        "Could not delete your account."
      );

      setDeleting(false);
    }
  }


  async function handleLogout() {

    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    /*
     * Try the app's API logout first; fall back to Spring
     * Security's default /logout path if the API route
     * doesn't exist. Either way, leave the page - even if
     * both calls fail (e.g. session already expired), the
     * user's intent is to be signed out, and the login page
     * is the right place to land.
     */

    try {

      await apiFetch(
        "/auth/logout",
        { method: "POST" }
      );

    } catch (firstError) {

      console.warn(
        "API logout failed, trying /logout:",
        firstError
      );

      try {

        await fetch(
          `${API_BASE_URL.replace(/\/api$/, "")}/logout`,
          {
            method: "POST",
            credentials: "include"
          }
        );

      } catch (secondError) {

        console.warn(
          "Fallback logout also failed:",
          secondError
        );
      }
    }

    navigate("/login", { replace: true });
  }


  /* =====================================================
     DERIVED
  ===================================================== */

  const firstName =
    profile?.name ? profile.name.split(" ")[0] : "";

  const initials =
    profile?.name
      ? profile.name
          .split(" ")
          .slice(0, 2)
          .map(part => part[0])
          .join("")
          .toUpperCase()
      : "?";


  /* =====================================================
     JSX
  ===================================================== */

  return (

    <>

      <style>{`

        /* ===== page shell / header / footer (Dashboard) ===== */

        .dash-page {
          font-family:
            -apple-system, BlinkMacSystemFont,
            "Inter", "Segoe UI", sans-serif;
          color: #15161A;
          background: #F7F3EE;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .dash-page .wrap {
          max-width: 1240px;
          width: 100%;
          margin: 0 auto;
          padding: 0 32px;
          box-sizing: border-box;
        }

        .dash-page .main-content {
          flex: 1;
          background-color: #F7F3EE;
          background-image:
            linear-gradient(
              rgba(21,22,26,.055) 1px, transparent 1px
            ),
            linear-gradient(
              90deg, rgba(21,22,26,.055) 1px, transparent 1px
            );
          background-size: 40px 40px;
        }

        .dash-header {
          background: #FFFAF5;
          border-bottom: 1.5px solid #15161A;
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .dash-header-inner {
          min-height: 74px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 24px;
        }

        .dashboard-nav {
          justify-self: center;
          display: flex;
          align-items: center;
          gap: 34px;
          height: 74px;
        }

        .dashboard-nav a {
          height: 74px;
          display: flex;
          align-items: center;
          position: relative;
          color: #66646A;
          text-decoration: none;
          font-size: 14px;
          font-weight: 650;
          transition: color .2s ease;
        }

        .dashboard-nav a:hover { color: #15161A; }

        .dashboard-nav a.active {
          color: #15161A;
          font-weight: 800;
        }

        .dashboard-nav a.active::after {
          content: "";
          position: absolute;
          left: 0; right: 0; bottom: -1.5px;
          height: 4px;
          background: #CFF23A;
          border: 1px solid #15161A;
          border-bottom: none;
        }

        .header-profile {
          justify-self: end;
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 7px 13px 7px 7px;
          background: #FFFFFF;
          color: #15161A;
          border: 1.5px solid #15161A;
          border-radius: 999px;
          text-decoration: none;
          box-shadow: 3px 3px 0 #15161A;
          transition:
            transform .18s ease,
            box-shadow .18s ease;
        }

        .header-profile:hover {
          transform: translate(-2px,-2px);
          box-shadow: 5px 5px 0 #15161A;
        }

        .profile-avatar-wrap {
          position: relative;
          flex-shrink: 0;
        }

        .profile-avatar {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          background: #9A6BEA;
          border: 1.5px solid #15161A;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #15161A;
          font-size: 13px;
          font-weight: 900;
        }

        .profile-status {
          position: absolute;
          width: 9px; height: 9px;
          right: 0; bottom: 1px;
          background: #CFF23A;
          border: 1.5px solid #15161A;
          border-radius: 50%;
        }

        .profile-copy {
          display: flex;
          flex-direction: column;
          min-width: 72px;
        }

        .profile-name {
          color: #15161A;
          font-size: 13px;
          font-weight: 800;
          line-height: 1.25;
        }

        .profile-label {
          color: #77747B;
          font-size: 10.5px;
          line-height: 1.3;
        }

        .profile-arrow {
          font-size: 14px;
          font-weight: 800;
        }

        .dash-page .brand {
          display: inline-flex;
          align-items: center;
          gap: 11px;
          color: #15161A;
          font-family: "Space Grotesk", sans-serif;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: -0.5px;
          text-decoration: none;
          flex-shrink: 0;
        }

        .dash-page .brand-name { color: #15161A; }

        .dash-page .retainly-logo {
          position: relative;
          width: 40px;
          height: 38px;
          display: inline-block;
          flex-shrink: 0;
        }

        .dash-page .logo-back-circle {
          position: absolute;
          width: 29px; height: 29px;
          left: 0; top: 2px;
          background: #8D6DF0;
          border: 1.7px solid #15161A;
          border-radius: 50%;
        }

        .dash-page .logo-card {
          position: absolute;
          width: 27px; height: 31px;
          right: 0; bottom: 0;
          background: #CFF23A;
          border: 1.7px solid #15161A;
          border-radius: 4px;
          transform: rotate(7deg);
          box-shadow: 2px 2px 0 #15161A;
        }

        .dash-page .logo-card-line {
          position: absolute;
          left: 5px;
          height: 2px;
          background: #15161A;
          border-radius: 20px;
        }

        .dash-page .line-one { width: 14px; top: 7px; }
        .dash-page .line-two { width: 10px; top: 12px; }

        .dash-page .logo-card-check {
          position: absolute;
          right: 3px; bottom: 2px;
          width: 12px; height: 12px;
          display: grid;
          place-items: center;
          background: #ffffff;
          border: 1.4px solid #15161A;
          border-radius: 50%;
          color: #15161A;
          font-size: 8px;
          font-weight: 900;
        }

        .dash-page .logo-dot {
          position: absolute;
          width: 8px; height: 8px;
          left: 2px; bottom: 1px;
          background: #8DE3D1;
          border: 1.5px solid #15161A;
          border-radius: 50%;
        }

        .retainly-footer {
          position: relative;
          overflow: hidden;
          background: #E9DDFF;
          color: #15161A;
          border-top: 1.5px solid #15161A;
          margin-top: 42px;
        }

        .footer-decoration-one,
        .footer-decoration-two {
          position: absolute;
          border: 1.5px solid #15161A;
          border-radius: 50%;
          opacity: .13;
          pointer-events: none;
          animation: footerFloat 9s ease-in-out infinite;
        }

        .footer-decoration-one {
          width: 230px; height: 230px;
          right: -80px; top: -100px;
        }

        .footer-decoration-two {
          width: 150px; height: 150px;
          right: 70px; top: -75px;
          animation-delay: -4s;
        }

        @keyframes footerFloat {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(12px) rotate(8deg); }
        }

        .footer-inner {
          max-width: 1240px;
          margin: 0 auto;
          padding: 52px 32px 26px;
          box-sizing: border-box;
          position: relative;
          z-index: 2;
        }

        .footer-grid {
          display: grid;
          grid-template-columns: 1.5fr .8fr 1fr;
          gap: 60px;
          padding-bottom: 42px;
        }

        .footer-description {
          max-width: 340px;
          color: #403C47;
          font-size: 13.5px;
          line-height: 1.7;
          margin: 0;
        }

        .footer-title {
          margin: 0 0 16px;
          color: #15161A;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: .08em;
          text-transform: uppercase;
        }

        .footer-links {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }

        .footer-links a {
          width: fit-content;
          color: #15161A;
          text-decoration: none;
          font-size: 13.5px;
          font-weight: 650;
          transition: transform .18s ease;
        }

        .footer-links a:hover { transform: translateX(4px); }

        .clarity-card {
          background: rgba(255,255,255,.42);
          border: 1.5px solid #15161A;
          padding: 18px;
          box-shadow: 4px 4px 0 #15161A;
        }

        .clarity-card strong {
          display: block;
          font-size: 14px;
          margin-bottom: 8px;
        }

        .clarity-card p {
          color: #403C47;
          font-size: 12.5px;
          line-height: 1.6;
          margin: 0;
        }

        .footer-bottom {
          border-top: 1px solid rgba(21,22,26,.35);
          padding-top: 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          color: #403C47;
          font-size: 12.5px;
        }


        /* ===== profile page ===== */

        .pf-panel {
          background: #FFFAF5;
          border: 1.5px solid #15161A;
          border-radius: 4px;
          padding: 24px;
          box-shadow: 5px 5px 0 #15161A;
        }

        .pf-panel h2 {
          font-size: 16px;
          font-weight: 800;
          margin: 0 0 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .pf-label {
          display: block;
          font-size: 12px;
          font-weight: 800;
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: .04em;
          color: #66646A;
        }

        .pf-input {
          width: 100%;
          box-sizing: border-box;
          border: 1.5px solid #15161A;
          border-radius: 2px;
          background: #FFFFFF;
          padding: 11px 13px;
          font-size: 14px;
          outline: none;
          box-shadow: 2px 2px 0 #15161A;
          font-family: inherit;
        }

        .pf-input:disabled {
          background: #EFEDE8;
          color: #77747B;
          cursor: not-allowed;
        }

        .pf-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1.5px solid #15161A;
          border-radius: 2px;
          padding: 10px 18px;
          font-size: 13.5px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 3px 3px 0 #15161A;
          background: #DDFF1F;
          color: #15161A;
          transition:
            transform .15s ease,
            box-shadow .15s ease;
        }

        .pf-btn:hover:not([disabled]) {
          transform: translate(-2px,-2px);
          box-shadow: 5px 5px 0 #15161A;
        }

        .pf-btn[disabled] {
          opacity: .6;
          cursor: not-allowed;
        }

        .pf-btn.danger {
          background: #E5484D;
          color: #FFFFFF;
        }

        .pf-btn.ghost {
          background: #FFFFFF;
          color: #15161A;
        }

        .pf-notice {
          display: flex;
          align-items: center;
          gap: 7px;
          font-size: 13px;
          font-weight: 700;
          padding: 10px 12px;
          border: 1.5px solid #15161A;
          margin-bottom: 14px;
        }

        .pf-notice.ok {
          background: #DDFF1F;
          color: #15161A;
        }

        .pf-notice.bad {
          background: #FFD8D4;
          color: #8E251C;
        }

        .pf-stat {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1.5px solid #15161A;
          border-radius: 4px;
          padding: 12px 14px;
          font-size: 13px;
          font-weight: 800;
          background: #FFFFFF;
        }

        .pf-big-avatar {
          width: 84px;
          height: 84px;
          border-radius: 50%;
          background: #9A6BEA;
          border: 1.5px solid #15161A;
          box-shadow: 4px 4px 0 #15161A;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #15161A;
          font-size: 28px;
          font-weight: 900;
        }

        .pf-eye-btn {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #66646A;
          display: flex;
        }

        .pf-danger-zone {
          border-color: #E5484D;
          box-shadow: 5px 5px 0 #8E251C;
        }

        .pf-layout {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          align-items: start;
        }

        @media (max-width: 950px) {
          .dash-header-inner { grid-template-columns: auto 1fr auto; }
          .dashboard-nav { gap: 20px; }
          .profile-copy, .profile-arrow { display: none; }
          .header-profile { padding: 6px; }
          .footer-grid { grid-template-columns: 1fr 1fr; }
          .footer-grid > div:last-child { grid-column: 1 / -1; }
          .pf-layout { grid-template-columns: 1fr; }
        }

        @media (max-width: 720px) {
          .dash-header-inner {
            display: flex;
            justify-content: space-between;
          }
          .dashboard-nav { display: none; }
        }

        @media (max-width: 560px) {
          .dash-page .wrap { padding: 0 18px; }
          .footer-inner { padding: 44px 18px 24px; }
          .footer-grid { grid-template-columns: 1fr; gap: 32px; }
          .footer-grid > div:last-child { grid-column: auto; }
          .footer-bottom {
            flex-direction: column;
            align-items: flex-start;
          }
        }

      `}</style>


      <div className="dash-page">


        {/* ============ HEADER ============ */}

        <header className="dash-header">
          <div className="wrap">
            <div className="dash-header-inner">

              <Link className="brand" to="/">
                <RetainlyLogo />
                <span className="brand-name">Retainly</span>
              </Link>

              <nav className="dashboard-nav">
                <Link to="/dashboard">Dashboard</Link>
                <Link to="/subscriptions">
                  Subscriptions
                </Link>
                <Link to="/dashboard#analytics">
                  Insights
                </Link>
                <Link to="/alerts">Alerts</Link>
              </nav>

              <Link
                to="/profile"
                className="header-profile"
              >
                <span className="profile-avatar-wrap">
                  <span className="profile-avatar">
                    {loading ? "" : initials}
                  </span>
                  <span className="profile-status"></span>
                </span>
                <span className="profile-copy">
                  <span className="profile-name">
                    {loading
                      ? ""
                      : firstName || "Account"}
                  </span>
                  <span className="profile-label">
                    My account
                  </span>
                </span>
                <span className="profile-arrow">›</span>
              </Link>

            </div>
          </div>
        </header>


        {/* ============ MAIN ============ */}

        <main className="main-content">
          <div
            className="wrap"
            style={{ padding: "44px 32px 70px" }}
          >


            <div style={{ marginBottom: 28 }}>

              <div style={{
                fontSize: 12.5,
                fontWeight: 800,
                letterSpacing: .4,
                color: "#8D6DF0",
                textTransform: "uppercase",
                marginBottom: 6
              }}>
                Account settings
              </div>

              <h1 style={{
                fontSize: "clamp(28px,3.5vw,42px)",
                fontWeight: 800,
                letterSpacing: "-.04em",
                margin: 0
              }}>
                My Account
              </h1>

            </div>


            {error && (
              <div className="pf-notice bad">
                <AlertTriangle size={15} />
                {error}
              </div>
            )}


            {loading ? (

              <div
                className="pf-panel"
                style={{
                  textAlign: "center",
                  color: "#77747B"
                }}
              >
                Loading your profile...
              </div>

            ) : profile && (

              <>

                {/* ===== identity card ===== */}

                <div
                  className="pf-panel"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    flexWrap: "wrap",
                    marginBottom: 20
                  }}
                >

                  <div className="pf-big-avatar">
                    {initials}
                  </div>

                  <div style={{ flex: 1, minWidth: 180 }}>

                    <div style={{
                      fontSize: 20,
                      fontWeight: 800
                    }}>
                      {profile.name}
                    </div>

                    <div style={{
                      fontSize: 13.5,
                      color: "#66646A",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 4
                    }}>
                      <Mail size={13} />
                      {profile.email}
                    </div>

                  </div>


                  <div style={{
                    display: "flex",
                    gap: 10,
                    flexWrap: "wrap"
                  }}>

                    <div className="pf-stat">
                      <CreditCard size={15} />
                      {profile.subscriptionCount ?? 0}
                      {" "}subscriptions
                    </div>

                    <div className="pf-stat">
                      <Bell size={15} />
                      {profile.alertCount ?? 0}
                      {" "}alerts
                    </div>

                    <div
                      className="pf-stat"
                      style={{
                        background:
                          profile.gmailConnected
                            ? "#DDFF1F"
                            : "#FFFFFF"
                      }}
                    >
                      <CheckCircle2 size={15} />
                      Gmail{" "}
                      {profile.gmailConnected
                        ? "connected"
                        : "not connected"}
                    </div>

                    <button
                      type="button"
                      className="pf-btn ghost"
                      onClick={handleLogout}
                      disabled={loggingOut}
                    >
                      <LogOut size={14} />
                      {loggingOut
                        ? "Signing out..."
                        : "Log out"}
                    </button>

                  </div>

                </div>


                <div className="pf-layout">


                  {/* ===== edit name ===== */}

                  <form
                    className="pf-panel"
                    onSubmit={handleSaveName}
                  >

                    <h2>
                      <UserIcon size={16} />
                      Profile details
                    </h2>

                    {nameNotice && (
                      <div className="pf-notice ok">
                        <CheckCircle2 size={15} />
                        {nameNotice}
                      </div>
                    )}

                    <div style={{ marginBottom: 16 }}>
                      <label className="pf-label">
                        Full name
                      </label>
                      <input
                        className="pf-input"
                        value={name}
                        onChange={event =>
                          setName(event.target.value)
                        }
                        maxLength={80}
                      />
                    </div>

                    <div style={{ marginBottom: 18 }}>
                      <label className="pf-label">
                        Email
                      </label>
                      <input
                        className="pf-input"
                        value={profile.email}
                        disabled
                      />
                      <div style={{
                        fontSize: 11.5,
                        color: "#77747B",
                        marginTop: 6
                      }}>
                        Your email is your sign-in and where
                        renewal alerts are delivered — it
                        can't be changed here.
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="pf-btn"
                      disabled={
                        savingName ||
                        name.trim() === profile.name
                      }
                    >
                      {savingName
                        ? "Saving..."
                        : "Save changes"}
                    </button>

                  </form>


                  {/* ===== change password ===== */}

                  <form
                    className="pf-panel"
                    onSubmit={handleChangePassword}
                  >

                    <h2>
                      <KeyRound size={16} />
                      Change password
                    </h2>

                    {passwordNotice && (
                      <div className="pf-notice ok">
                        <CheckCircle2 size={15} />
                        {passwordNotice}
                      </div>
                    )}

                    {passwordError && (
                      <div className="pf-notice bad">
                        <AlertTriangle size={15} />
                        {passwordError}
                      </div>
                    )}

                    <div style={{ marginBottom: 14 }}>
                      <label className="pf-label">
                        Current password
                      </label>
                      <div style={{ position: "relative" }}>
                        <input
                          className="pf-input"
                          type={
                            showPasswords
                              ? "text"
                              : "password"
                          }
                          value={currentPassword}
                          onChange={event =>
                            setCurrentPassword(
                              event.target.value
                            )
                          }
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          className="pf-eye-btn"
                          onClick={() =>
                            setShowPasswords(
                              previous => !previous
                            )
                          }
                          tabIndex={-1}
                        >
                          {showPasswords
                            ? <EyeOff size={15} />
                            : <Eye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ marginBottom: 14 }}>
                      <label className="pf-label">
                        New password
                      </label>
                      <input
                        className="pf-input"
                        type={
                          showPasswords
                            ? "text"
                            : "password"
                        }
                        value={newPassword}
                        onChange={event =>
                          setNewPassword(
                            event.target.value
                          )
                        }
                        autoComplete="new-password"
                      />
                      <div style={{
                        fontSize: 11.5,
                        color: "#77747B",
                        marginTop: 6
                      }}>
                        At least 8 characters.
                      </div>
                    </div>

                    <div style={{ marginBottom: 18 }}>
                      <label className="pf-label">
                        Confirm new password
                      </label>
                      <input
                        className="pf-input"
                        type={
                          showPasswords
                            ? "text"
                            : "password"
                        }
                        value={confirmPassword}
                        onChange={event =>
                          setConfirmPassword(
                            event.target.value
                          )
                        }
                        autoComplete="new-password"
                      />
                    </div>

                    <button
                      type="submit"
                      className="pf-btn"
                      disabled={
                        changingPassword ||
                        !currentPassword ||
                        !newPassword ||
                        !confirmPassword
                      }
                    >
                      {changingPassword
                        ? "Changing..."
                        : "Change password"}
                    </button>

                  </form>

                </div>


                {/* ===== danger zone ===== */}

                <form
                  className="pf-panel pf-danger-zone"
                  style={{ marginTop: 20 }}
                  onSubmit={handleDeleteAccount}
                >

                  <h2 style={{ color: "#8E251C" }}>
                    <Trash2 size={16} />
                    Delete account
                  </h2>

                  <p style={{
                    fontSize: 13,
                    color: "#66646A",
                    lineHeight: 1.6,
                    margin: "0 0 16px",
                    maxWidth: 640
                  }}>
                    Permanently deletes your account, every
                    detected subscription, all alerts, and
                    disconnects Gmail (Google's access tokens
                    are revoked). This cannot be undone —
                    the subscriptions themselves are NOT
                    canceled with their providers; only
                    Retainly's records are removed.
                  </p>

                  {deleteError && (
                    <div className="pf-notice bad">
                      <AlertTriangle size={15} />
                      {deleteError}
                    </div>
                  )}

                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 14,
                    maxWidth: 640,
                    marginBottom: 16
                  }}>

                    <div>
                      <label className="pf-label">
                        Type DELETE to confirm
                      </label>
                      <input
                        className="pf-input"
                        value={deleteConfirmText}
                        onChange={event =>
                          setDeleteConfirmText(
                            event.target.value
                          )
                        }
                        placeholder="DELETE"
                      />
                    </div>

                    <div>
                      <label className="pf-label">
                        Your password
                      </label>
                      <input
                        className="pf-input"
                        type="password"
                        value={deletePassword}
                        onChange={event =>
                          setDeletePassword(
                            event.target.value
                          )
                        }
                        autoComplete="current-password"
                      />
                    </div>

                  </div>

                  <button
                    type="submit"
                    className="pf-btn danger"
                    disabled={deleting}
                  >
                    <Trash2 size={14} />
                    {deleting
                      ? "Deleting account..."
                      : "Permanently delete my account"}
                  </button>

                </form>

              </>

            )}

          </div>
        </main>


        {/* ============ FOOTER ============ */}

        <footer className="retainly-footer">

          <span className="footer-decoration-one" />
          <span className="footer-decoration-two" />

          <div className="footer-inner">

            <div className="footer-grid">

              <div>
                <Link className="brand" to="/">
                  <RetainlyLogo />
                  <span className="brand-name">
                    Retainly
                  </span>
                </Link>

                <p className="footer-description">
                  A clearer way to discover, understand and
                  manage the subscriptions quietly taking
                  money from your account.
                </p>
              </div>

              <div>
                <h5 className="footer-title">Links</h5>
                <div className="footer-links">
                  <Link to="/dashboard">Dashboard</Link>
                  <Link to="/subscriptions">
                    Subscriptions
                  </Link>
                  <Link to="/dashboard#analytics">
                    Insights
                  </Link>
                  <Link to="/alerts">Alerts</Link>
                  <Link to="/profile">My account</Link>
                </div>
              </div>

              <div>
                <h5 className="footer-title">
                  Built around clarity
                </h5>

                <div className="clarity-card">
                  <strong>Your data, your rules.</strong>
                  <p>
                    Retainly only reads billing emails you
                    allow — and when you leave, everything
                    goes with you: records deleted, Google
                    access revoked.
                  </p>
                </div>
              </div>

            </div>

            <div className="footer-bottom">
              <span>
                © {new Date().getFullYear()} Retainly. All
                rights reserved.
              </span>
            </div>

          </div>

        </footer>

      </div>

    </>

  );
}