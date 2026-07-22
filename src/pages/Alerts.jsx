import {
  useEffect,
  useMemo,
  useState
} from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import {
  Bell,
  BellOff,
  Trash2,
  CalendarPlus,
  Download,
  Mail,
  CheckSquare,
  Square,
  AlertTriangle
} from "lucide-react";

import { getCurrentUser } from "../api/auth";
import { getSubscriptions } from "../api/subscriptions";


const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8080/api";

const INK = "#15161A";
const LIME = "#CFF23A";
const VIOLET = "#8D6DF0";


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
   API HELPER (cookie-session, JSON)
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
   CALENDAR HELPERS

   Both work entirely in the browser - no backend needed.
========================================================= */

function toCalendarDate(dateValue) {

  // "2026-10-16" -> "20261016"
  return String(dateValue || "").replaceAll("-", "");
}


function cycleToRrule(billingCycle) {

  const cycle = String(billingCycle || "")
    .trim()
    .toLowerCase();

  if (cycle.includes("week")) {
    return "RRULE:FREQ=WEEKLY";
  }

  if (cycle.includes("quarter")) {
    return "RRULE:FREQ=MONTHLY;INTERVAL=3";
  }

  if (cycle.includes("half")) {
    return "RRULE:FREQ=MONTHLY;INTERVAL=6";
  }

  if (
    cycle.includes("year") ||
    cycle.includes("annual")
  ) {
    return "RRULE:FREQ=YEARLY";
  }

  if (cycle.includes("month")) {
    return "RRULE:FREQ=MONTHLY";
  }

  // Unknown cycle -> one-off event, no recurrence
  return null;
}


function buildGoogleCalendarUrl(subscription) {

  const date = toCalendarDate(subscription.renewsOn);

  if (!date) {
    return null;
  }

  const title = `${subscription.name} renewal`;

  const detailsParts = [
    `Subscription: ${subscription.name}`
  ];

  if (subscription.plan) {
    detailsParts.push(`Plan: ${subscription.plan}`);
  }

  if (subscription.amount != null) {
    detailsParts.push(
      `Amount: ₹${subscription.amount}${
        subscription.billingCycle
          ? ` / ${subscription.billingCycle.toLowerCase()}`
          : ""
      }`
    );
  }

  detailsParts.push("Added from Retainly");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    // all-day event: end date is exclusive, same-day is fine
    dates: `${date}/${date}`,
    details: detailsParts.join("\n")
  });

  const rrule = cycleToRrule(subscription.billingCycle);

  if (rrule) {
    params.set("recur", rrule);
  }

  return (
    "https://calendar.google.com/calendar/render?" +
    params.toString()
  );
}


function downloadIcsFile(subscription) {

  const date = toCalendarDate(subscription.renewsOn);

  if (!date) {
    return;
  }

  const rrule = cycleToRrule(subscription.billingCycle);

  const uid =
    `retainly-${subscription.id}-${date}@retainly`;

  const stamp =
    new Date()
      .toISOString()
      .replace(/[-:]/g, "")
      .split(".")[0] + "Z";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Retainly//Subscription Alerts//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${date}`,
    `SUMMARY:${subscription.name} renewal`,
    `DESCRIPTION:Subscription renewal reminder from Retainly${
      subscription.amount != null
        ? ` - ₹${subscription.amount}`
        : ""
    }`,
    ...(rrule ? [rrule] : []),
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${subscription.name} renews tomorrow`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ];

  const blob = new Blob(
    [lines.join("\r\n")],
    { type: "text/calendar;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download =
    `${subscription.name.replace(/[^a-z0-9]+/gi, "-")}-renewal.ics`;

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  URL.revokeObjectURL(url);
}


function formatDate(dateValue) {

  if (!dateValue) {
    return "No date";
  }

  const date = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return String(dateValue);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function Alerts() {

  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  const [subscriptions, setSubscriptions] = useState([]);

  const [alerts, setAlerts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");


  /* ------- create-alert form state ------- */

  const [selectedIds, setSelectedIds] = useState([]);

  const [daysBefore, setDaysBefore] = useState(3);

  const [emailEnabled, setEmailEnabled] = useState(true);

  const [saving, setSaving] = useState(false);


  /* =====================================================
     INITIAL LOAD
  ===================================================== */

  useEffect(() => {

    async function load() {

      try {

        setLoading(true);
        setError("");

        const [me, subsRes, alertsRes] =
          await Promise.all([
            getCurrentUser(),
            getSubscriptions(),
            apiFetch("/alerts")
          ]);

        setUser(me?.user || me);

        const subs =
          Array.isArray(subsRes)
            ? subsRes
            : subsRes?.subscriptions || [];

        setSubscriptions(subs);

        setAlerts(alertsRes?.alerts || []);

      } catch (err) {

        console.error("Alerts page load error:", err);

        if (
          err.status === 401 ||
          err.status === 403
        ) {
          navigate(
            "/login?redirect=/alerts",
            { replace: true }
          );
          return;
        }

        setError(
          err.message ||
          "Could not load your alerts."
        );

      } finally {

        setLoading(false);
      }
    }

    load();

  }, [navigate]);


  /* =====================================================
     DERIVED
  ===================================================== */

  const alertedSubscriptionIds = useMemo(
    () =>
      new Set(
        alerts.map(a => a.subscription?.id)
      ),
    [alerts]
  );

  const firstName =
    user?.name ? user.name.split(" ")[0] : "";

  const initials =
    user?.name
      ? user.name
          .split(" ")
          .slice(0, 2)
          .map(part => part[0])
          .join("")
          .toUpperCase()
      : "?";


  /* =====================================================
     ACTIONS
  ===================================================== */

  function toggleSelected(id) {

    setSelectedIds(previous =>

      previous.includes(id)
        ? previous.filter(x => x !== id)
        : [...previous, id]
    );
  }


  function selectAll() {

    setSelectedIds(
      subscriptions.map(s => s.id)
    );
  }


  function clearSelection() {
    setSelectedIds([]);
  }


  async function handleCreateAlerts() {

    if (selectedIds.length === 0) {
      setError(
        "Select at least one subscription to create alerts for."
      );
      return;
    }

    try {

      setSaving(true);
      setError("");
      setNotice("");

      const response = await apiFetch(
        "/alerts",
        {
          method: "POST",
          body: JSON.stringify({
            subscriptionIds: selectedIds,
            daysBefore,
            emailEnabled
          })
        }
      );

      /*
       * Server upserts per subscription - refresh the whole
       * list rather than trying to merge locally.
       */

      const refreshed = await apiFetch("/alerts");

      setAlerts(refreshed?.alerts || []);

      setNotice(
        response?.message ||
        "Alerts saved."
      );

      clearSelection();

    } catch (err) {

      console.error("Create alerts error:", err);

      setError(
        err.message ||
        "Could not save alerts."
      );

    } finally {

      setSaving(false);
    }
  }


  async function handleToggleAlert(alert) {

    try {

      const updated = await apiFetch(
        `/alerts/${alert.id}/toggle`,
        { method: "PATCH" }
      );

      setAlerts(previous =>
        previous.map(item =>
          item.id === alert.id ? updated : item
        )
      );

    } catch (err) {

      console.error("Toggle alert error:", err);

      setError(
        err.message ||
        "Could not update the alert."
      );
    }
  }


  async function handleDeleteAlert(alert) {

    const confirmed = window.confirm(
      `Remove the alert for ${
        alert.subscription?.name || "this subscription"
      }?`
    );

    if (!confirmed) {
      return;
    }

    try {

      await apiFetch(
        `/alerts/${alert.id}`,
        { method: "DELETE" }
      );

      setAlerts(previous =>
        previous.filter(item => item.id !== alert.id)
      );

    } catch (err) {

      console.error("Delete alert error:", err);

      setError(
        err.message ||
        "Could not delete the alert."
      );
    }
  }


  /* =====================================================
     JSX
  ===================================================== */

  return (

    <>

      <style>{`

        /* ==== shared page / header / footer (from Dashboard) ==== */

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

        @media (max-width: 950px) {
          .dash-header-inner { grid-template-columns: auto 1fr auto; }
          .dashboard-nav { gap: 20px; }
          .profile-copy, .profile-arrow { display: none; }
          .header-profile { padding: 6px; }
          .footer-grid { grid-template-columns: 1fr 1fr; }
          .footer-grid > div:last-child { grid-column: 1 / -1; }
          .alerts-layout { grid-template-columns: 1fr !important; }
        }

        @media (max-width: 720px) {
          .dash-header-inner {
            display: flex;
            justify-content: space-between;
          }
          .dashboard-nav { display: none; }
        }

        @media (max-width: 560px) {
          .footer-inner { padding: 44px 18px 24px; }
          .footer-grid { grid-template-columns: 1fr; gap: 32px; }
          .footer-grid > div:last-child { grid-column: auto; }
          .footer-bottom {
            flex-direction: column;
            align-items: flex-start;
          }
        }


        /* ==== alerts page specific ==== */

        .alerts-panel {
          background: #FFFAF5;
          border: 1.5px solid #15161A;
          border-radius: 4px;
          padding: 24px;
          box-shadow: 5px 5px 0 #15161A;
        }

        .alerts-btn {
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
          transition: transform .15s ease, box-shadow .15s ease;
        }

        .alerts-btn:hover:not([disabled]) {
          transform: translate(-2px,-2px);
          box-shadow: 5px 5px 0 #15161A;
        }

        .alerts-btn[disabled] {
          opacity: .6;
          cursor: not-allowed;
        }

        .alerts-btn.ghost {
          background: #FFFFFF;
        }

        .alerts-btn.small {
          padding: 7px 12px;
          font-size: 12.5px;
          box-shadow: 2px 2px 0 #15161A;
        }

        .sub-pick-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border: 1.5px solid #15161A;
          border-radius: 4px;
          background: #FFFFFF;
          cursor: pointer;
          user-select: none;
          transition: transform .12s ease;
        }

        .sub-pick-row:hover { transform: translateX(3px); }

        .sub-pick-row.picked {
          background: #E8DCFF;
        }

        .sub-pick-row.has-alert {
          background: #D8F7EF;
        }

        .alert-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px;
          border: 1.5px solid #15161A;
          border-radius: 4px;
          background: #FFFFFF;
          flex-wrap: wrap;
        }

        .alert-row.paused { opacity: .55; }

        .icon-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 34px;
          border: 1.5px solid #15161A;
          border-radius: 2px;
          background: #FFFFFF;
          cursor: pointer;
          box-shadow: 2px 2px 0 #15161A;
          transition: transform .12s ease;
        }

        .icon-btn:hover { transform: translate(-1px,-1px); }

        .icon-btn.danger { background: #FFD8D4; }

        .pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 1px solid #15161A;
          border-radius: 999px;
          padding: 4px 10px;
          font-size: 11.5px;
          font-weight: 800;
        }

        .pill.email { background: #DDFF1F; }
        .pill.days { background: #E8DCFF; }
        .pill.paused-pill { background: #DCDAD3; }

        .banner {
          border: 1.5px solid #15161A;
          padding: 12px 16px;
          margin-bottom: 20px;
          box-shadow: 4px 4px 0 #15161A;
          font-size: 13.5px;
          font-weight: 600;
        }

        .banner.error { background: #FFD8D4; color: #8E251C; }
        .banner.ok { background: #DDFF1F; color: #15161A; }

      `}</style>


      <div className="dash-page">


        {/* ================= HEADER ================= */}

        <header className="dash-header">
          <div className="wrap">
            <div className="dash-header-inner">

              <Link className="brand" to="/">
                <RetainlyLogo />
                <span className="brand-name">Retainly</span>
              </Link>

              <nav className="dashboard-nav">
                <Link to="/dashboard">Dashboard</Link>
                <Link to="/subscriptions">Subscriptions</Link>
                <Link to="/dashboard#analytics">Insights</Link>
                <Link to="/alerts" className="active">Alerts</Link>
              </nav>

              <Link to="/profile" className="header-profile">
                <span className="profile-avatar-wrap">
                  <span className="profile-avatar">
                    {loading ? "" : initials}
                  </span>
                  <span className="profile-status"></span>
                </span>
                <span className="profile-copy">
                  <span className="profile-name">
                    {loading ? "" : firstName || "Account"}
                  </span>
                  <span className="profile-label">My account</span>
                </span>
                <span className="profile-arrow">›</span>
              </Link>

            </div>
          </div>
        </header>


        {/* ================= MAIN ================= */}

        <main className="main-content">
          <div className="wrap" style={{ padding: "44px 32px 70px" }}>


            <div style={{ marginBottom: 28 }}>

              <div style={{
                fontSize: 12.5,
                fontWeight: 700,
                letterSpacing: .4,
                color: VIOLET,
                textTransform: "uppercase",
                marginBottom: 6
              }}>
                Never pay by surprise
              </div>

              <h1 style={{
                fontSize: "clamp(28px,3.5vw,42px)",
                fontWeight: 800,
                letterSpacing: "-.04em",
                margin: 0
              }}>
                Renewal Alerts
              </h1>

              <p style={{
                color: "#6B6B70",
                fontSize: 14.5,
                margin: "8px 0 0"
              }}>
                Pick subscriptions to watch. We'll email your Gmail
                inbox before they renew — and you can drop each
                renewal straight into your calendar.
              </p>

            </div>


            {error && (
              <div className="banner error">{error}</div>
            )}

            {notice && (
              <div className="banner ok">{notice}</div>
            )}


            {loading ? (

              <div className="alerts-panel" style={{
                textAlign: "center",
                color: "#77747B"
              }}>
                Loading your alerts...
              </div>

            ) : (

              <div
                className="alerts-layout"
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1.2fr",
                  gap: 20,
                  alignItems: "start"
                }}
              >


                {/* ========== LEFT: CREATE ALERTS ========== */}

                <div className="alerts-panel">

                  <h2 style={{
                    fontSize: 17,
                    fontWeight: 800,
                    margin: "0 0 4px",
                    display: "flex",
                    alignItems: "center",
                    gap: 8
                  }}>
                    <Bell size={17} />
                    Create alerts
                  </h2>

                  <p style={{
                    fontSize: 12.5,
                    color: "#77747B",
                    margin: "0 0 16px"
                  }}>
                    Select one subscription — or several at once.
                  </p>


                  {subscriptions.length === 0 ? (

                    <div style={{
                      fontSize: 13.5,
                      color: "#77747B",
                      lineHeight: 1.6
                    }}>
                      No subscriptions detected yet. Connect Gmail
                      or upload a statement from the{" "}
                      <Link to="/dashboard">Dashboard</Link> first.
                    </div>

                  ) : (

                    <>

                      <div style={{
                        display: "flex",
                        gap: 8,
                        marginBottom: 12
                      }}>
                        <button
                          type="button"
                          className="alerts-btn ghost small"
                          onClick={selectAll}
                        >
                          Select all
                        </button>

                        <button
                          type="button"
                          className="alerts-btn ghost small"
                          onClick={clearSelection}
                        >
                          Clear
                        </button>
                      </div>


                      <div style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        maxHeight: 320,
                        overflowY: "auto",
                        paddingRight: 4,
                        marginBottom: 18
                      }}>

                        {subscriptions.map(subscription => {

                          const picked =
                            selectedIds.includes(subscription.id);

                          const hasAlert =
                            alertedSubscriptionIds.has(
                              subscription.id
                            );

                          return (

                            <div
                              key={subscription.id}
                              className={
                                "sub-pick-row" +
                                (picked ? " picked" : "") +
                                (!picked && hasAlert
                                  ? " has-alert"
                                  : "")
                              }
                              onClick={() =>
                                toggleSelected(subscription.id)
                              }
                            >

                              {picked
                                ? <CheckSquare size={17} />
                                : <Square size={17} />
                              }

                              <div style={{ flex: 1, minWidth: 0 }}>

                                <div style={{
                                  fontSize: 13.5,
                                  fontWeight: 800,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis"
                                }}>
                                  {subscription.name}
                                </div>

                                <div style={{
                                  fontSize: 11.5,
                                  color: "#77747B"
                                }}>
                                  {subscription.renewsOn
                                    ? `Renews ${formatDate(
                                        subscription.renewsOn
                                      )}`
                                    : "No renewal date"}
                                  {hasAlert && " · alert exists"}
                                </div>

                              </div>

                              {subscription.amount != null && (
                                <div style={{
                                  fontSize: 13,
                                  fontWeight: 800
                                }}>
                                  ₹{subscription.amount}
                                </div>
                              )}

                            </div>

                          );
                        })}

                      </div>


                      {/* settings */}

                      <div style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        marginBottom: 18
                      }}>

                        <label style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                          fontSize: 13.5,
                          fontWeight: 700
                        }}>

                          Remind me

                          <select
                            value={daysBefore}
                            onChange={event =>
                              setDaysBefore(
                                Number(event.target.value)
                              )
                            }
                            style={{
                              border: "1.5px solid #15161A",
                              borderRadius: 2,
                              padding: "8px 10px",
                              fontSize: 13,
                              fontWeight: 700,
                              background: "#FFFFFF",
                              cursor: "pointer"
                            }}
                          >
                            <option value={0}>On renewal day</option>
                            <option value={1}>1 day before</option>
                            <option value={3}>3 days before</option>
                            <option value={7}>1 week before</option>
                            <option value={14}>2 weeks before</option>
                          </select>

                        </label>


                        <label style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          fontSize: 13.5,
                          fontWeight: 700,
                          cursor: "pointer"
                        }}>

                          <input
                            type="checkbox"
                            checked={emailEnabled}
                            onChange={event =>
                              setEmailEnabled(
                                event.target.checked
                              )
                            }
                            style={{
                              width: 16,
                              height: 16,
                              accentColor: INK
                            }}
                          />

                          <Mail size={15} />

                          Email me on my Gmail inbox

                        </label>

                      </div>


                      <button
                        type="button"
                        className="alerts-btn"
                        disabled={
                          saving ||
                          selectedIds.length === 0
                        }
                        onClick={handleCreateAlerts}
                        style={{ width: "100%" }}
                      >
                        {saving
                          ? "Saving..."
                          : selectedIds.length <= 1
                            ? "Create alert"
                            : `Create ${selectedIds.length} alerts`}
                      </button>

                    </>

                  )}

                </div>


                {/* ========== RIGHT: EXISTING ALERTS ========== */}

                <div className="alerts-panel">

                  <h2 style={{
                    fontSize: 17,
                    fontWeight: 800,
                    margin: "0 0 16px"
                  }}>
                    Your alerts ({alerts.length})
                  </h2>


                  {alerts.length === 0 ? (

                    <div style={{
                      fontSize: 13.5,
                      color: "#77747B",
                      lineHeight: 1.6,
                      textAlign: "center",
                      padding: "30px 10px"
                    }}>
                      <AlertTriangle
                        size={22}
                        style={{ marginBottom: 8 }}
                      />
                      <div>
                        No alerts yet. Pick subscriptions on the
                        left to start getting renewal reminders.
                      </div>
                    </div>

                  ) : (

                    <div style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12
                    }}>

                      {alerts.map(alert => {

                        const subscription =
                          alert.subscription || {};

                        const googleUrl =
                          buildGoogleCalendarUrl(subscription);

                        const isActive =
                          alert.active !== false;

                        return (

                          <div
                            key={alert.id}
                            className={
                              "alert-row" +
                              (isActive ? "" : " paused")
                            }
                          >

                            <div style={{
                              flex: 1,
                              minWidth: 150
                            }}>

                              <div style={{
                                fontSize: 14,
                                fontWeight: 800,
                                marginBottom: 5
                              }}>
                                {subscription.name ||
                                  "Unknown subscription"}
                              </div>

                              <div style={{
                                display: "flex",
                                gap: 6,
                                flexWrap: "wrap"
                              }}>

                                <span className="pill days">
                                  {alert.daysBefore === 0
                                    ? "On renewal day"
                                    : `${alert.daysBefore}d before`}
                                </span>

                                {alert.emailEnabled && (
                                  <span className="pill email">
                                    <Mail size={10} />
                                    Gmail
                                  </span>
                                )}

                                {!isActive && (
                                  <span className="pill paused-pill">
                                    Paused
                                  </span>
                                )}

                              </div>

                              <div style={{
                                fontSize: 11.5,
                                color: "#77747B",
                                marginTop: 6
                              }}>
                                {subscription.renewsOn
                                  ? `Next renewal: ${formatDate(
                                      subscription.renewsOn
                                    )}`
                                  : "No renewal date on file — email reminders need one"}
                              </div>

                            </div>


                            {/* actions */}

                            <div style={{
                              display: "flex",
                              gap: 7,
                              alignItems: "center",
                              flexWrap: "wrap"
                            }}>

                              {googleUrl && (
                                <a
                                  href={googleUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="icon-btn"
                                  title="Add to Google Calendar"
                                >
                                  <CalendarPlus size={15} />
                                </a>
                              )}

                              {subscription.renewsOn && (
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Download .ics (Apple / Outlook)"
                                  onClick={() =>
                                    downloadIcsFile(subscription)
                                  }
                                >
                                  <Download size={15} />
                                </button>
                              )}

                              <button
                                type="button"
                                className="icon-btn"
                                title={
                                  isActive
                                    ? "Pause alert"
                                    : "Resume alert"
                                }
                                onClick={() =>
                                  handleToggleAlert(alert)
                                }
                              >
                                {isActive
                                  ? <BellOff size={15} />
                                  : <Bell size={15} />
                                }
                              </button>

                              <button
                                type="button"
                                className="icon-btn danger"
                                title="Delete alert"
                                onClick={() =>
                                  handleDeleteAlert(alert)
                                }
                              >
                                <Trash2 size={15} />
                              </button>

                            </div>

                          </div>

                        );
                      })}

                    </div>

                  )}

                </div>

              </div>

            )}

          </div>
        </main>


        {/* ================= FOOTER ================= */}

        <footer className="retainly-footer">

          <span className="footer-decoration-one" />
          <span className="footer-decoration-two" />

          <div className="footer-inner">

            <div className="footer-grid">

              <div>
                <Link className="brand" to="/">
                  <RetainlyLogo />
                  <span className="brand-name">Retainly</span>
                </Link>

                <p className="footer-description">
                  A clearer way to discover, understand and manage
                  the subscriptions quietly taking money from your
                  account.
                </p>
              </div>

              <div>
                <h5 className="footer-title">Links</h5>
                <div className="footer-links">
                  <Link to="/dashboard">Dashboard</Link>
                  <Link to="/subscriptions">Subscriptions</Link>
                  <Link to="/dashboard#analytics">Insights</Link>
                  <Link to="/alerts">Alerts</Link>
                  <Link to="/profile">My account</Link>
                </div>
              </div>

              <div>
                <h5 className="footer-title">
                  Built around clarity
                </h5>

                <div className="clarity-card">
                  <strong>Renewals, on your terms.</strong>
                  <p>
                    Get a nudge in your inbox before money leaves
                    your account — with enough time to cancel if
                    you've stopped using it.
                  </p>
                </div>
              </div>

            </div>

            <div className="footer-bottom">
              <span>
                © {new Date().getFullYear()} Retainly.
                All rights reserved.
              </span>
            </div>

          </div>

        </footer>

      </div>

    </>

  );
}
