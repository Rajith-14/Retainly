import {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import {
  AlertTriangle,
  ExternalLink,
  Search
} from "lucide-react";

import { getCurrentUser } from "../api/auth";

import {
  getSubscriptions,
  updateSubscriptionStatus
} from "../api/subscriptions";


const INK = "#15161A";
const LIME = "#CFF23A";
const VIOLET = "#8D6DF0";


/* =========================================================
   RETAINLY LOGO
   SAME AS ALERTS.JSX
========================================================= */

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


/* =========================================================
   BRAND CONFIGURATION

   Explicit mappings are included for:
   - ChatGPT / OpenAI
   - Amazon Prime
   - Netflix
   - Spotify
   - YouTube
   - Google
   - Apple
   - Microsoft
   - GitHub
   - Disney+
   - Claude
   - Adobe
   - Canva
   - Discord
   - Zoom
   - Dropbox
   - LinkedIn

   Logos use Simple Icons SVG CDN.
========================================================= */

const BRAND_CONFIG = [

  {
    key: "chatgpt",
    aliases: [
      "chatgpt",
      "chat gpt",
      "chatgpt plus",
      "chatgpt pro",
      "openai",
      "open ai"
    ],
    label: "ChatGPT",
    icon:
      "https://cdn.simpleicons.org/openai/000000",
    cancelUrl:
      "https://chatgpt.com/"
  },

  {
    key: "amazon-prime",
    aliases: [
      "amazon prime",
      "amazonprime",
      "prime video",
      "amazon prime video",
      "amazon video",
      "prime membership"
    ],
    label: "Amazon Prime",
    icon:
      "https://cdn.simpleicons.org/amazonprime/00A8E1",
    cancelUrl:
      "https://www.amazon.in/hz5/yourmembershipsandsubscriptions"
  },

  {
    key: "netflix",
    aliases: [
      "netflix"
    ],
    label: "Netflix",
    icon:
      "https://cdn.simpleicons.org/netflix/E50914",
    cancelUrl:
      "https://www.netflix.com/cancelplan"
  },

  {
    key: "spotify",
    aliases: [
      "spotify",
      "spotify premium"
    ],
    label: "Spotify",
    icon:
      "https://cdn.simpleicons.org/spotify/1ED760",
    cancelUrl:
      "https://www.spotify.com/account/subscription/"
  },

  {
    key: "youtube",
    aliases: [
      "youtube",
      "youtube premium",
      "youtube music"
    ],
    label: "YouTube",
    icon:
      "https://cdn.simpleicons.org/youtube/FF0000",
    cancelUrl:
      "https://www.youtube.com/paid_memberships"
  },

  {
    key: "google",
    aliases: [
      "google one",
      "google storage",
      "google play",
      "google workspace",
      "google"
    ],
    label: "Google",
    icon:
      "https://cdn.simpleicons.org/google/4285F4",
    cancelUrl:
      "https://myaccount.google.com/subscriptions"
  },

  {
    key: "apple",
    aliases: [
      "apple music",
      "apple tv",
      "apple tv+",
      "apple one",
      "icloud",
      "icloud+",
      "apple"
    ],
    label: "Apple",
    icon:
      "https://cdn.simpleicons.org/apple/000000",
    cancelUrl:
      "https://support.apple.com/billing"
  },

  {
    key: "microsoft",
    aliases: [
      "microsoft 365",
      "office 365",
      "onedrive",
      "microsoft"
    ],
    label: "Microsoft",
    icon:
      "https://cdn.simpleicons.org/microsoft/5E5E5E",
    cancelUrl:
      "https://account.microsoft.com/services"
  },

  {
    key: "github",
    aliases: [
      "github copilot",
      "github"
    ],
    label: "GitHub",
    icon:
      "https://cdn.simpleicons.org/github/181717",
    cancelUrl:
      "https://github.com/settings/billing"
  },

  {
    key: "disney",
    aliases: [
      "disney+",
      "disney plus",
      "disneyplus"
    ],
    label: "Disney+",
    icon:
      "https://cdn.simpleicons.org/disneyplus/113CCF",
    cancelUrl:
      "https://www.disneyplus.com/account"
  },

  {
    key: "claude",
    aliases: [
      "claude",
      "claude pro",
      "anthropic"
    ],
    label: "Claude",
    icon:
      "https://cdn.simpleicons.org/anthropic/191919",
    cancelUrl:
      "https://claude.ai/settings/billing"
  },

  {
    key: "adobe",
    aliases: [
      "adobe creative cloud",
      "creative cloud",
      "photoshop",
      "lightroom",
      "adobe"
    ],
    label: "Adobe",
    icon:
      "https://cdn.simpleicons.org/adobe/FF0000",
    cancelUrl:
      "https://account.adobe.com/plans"
  },

  {
    key: "canva",
    aliases: [
      "canva pro",
      "canva"
    ],
    label: "Canva",
    icon:
      "https://cdn.simpleicons.org/canva/00C4CC",
    cancelUrl:
      "https://www.canva.com/settings/billing-and-teams"
  },

  {
    key: "discord",
    aliases: [
      "discord nitro",
      "discord"
    ],
    label: "Discord",
    icon:
      "https://cdn.simpleicons.org/discord/5865F2",
    cancelUrl:
      "https://discord.com/settings/subscriptions"
  },

  {
    key: "zoom",
    aliases: [
      "zoom video",
      "zoom"
    ],
    label: "Zoom",
    icon:
      "https://cdn.simpleicons.org/zoom/0B5CFF",
    cancelUrl:
      "https://zoom.us/billing"
  },

  {
    key: "dropbox",
    aliases: [
      "dropbox plus",
      "dropbox professional",
      "dropbox"
    ],
    label: "Dropbox",
    icon:
      "https://cdn.simpleicons.org/dropbox/0061FF",
    cancelUrl:
      "https://www.dropbox.com/account/billing"
  },

  {
    key: "linkedin",
    aliases: [
      "linkedin premium",
      "linkedin"
    ],
    label: "LinkedIn",
    icon:
      "https://cdn.simpleicons.org/linkedin/0A66C2",
    cancelUrl:
      "https://www.linkedin.com/mypreferences/d/manage-premium-account"
  }

];


/* =========================================================
   HELPERS
========================================================= */

function normalizeText(value) {

  return String(value || "")
    .trim()
    .toLowerCase();

}


function normalizeStatus(value) {

  let status =
    String(value || "ACTIVE")
      .trim()
      .toUpperCase();


  if (status === "CANCELLED") {

    status = "CANCELED";

  }


  if (status === "INACTIVE") {

    status = "UNUSED";

  }


  if (
    status !== "ACTIVE" &&
    status !== "UNUSED" &&
    status !== "CANCELED"
  ) {

    return "ACTIVE";

  }


  return status;

}


/* =========================================================
   BRAND MATCHING
========================================================= */

function findBrand(name) {

  const normalized =
    normalizeText(name);


  if (!normalized) {

    return null;

  }


  /*
   * Important:
   * More specific aliases are checked first.
   *
   * Example:
   * "Amazon Prime" must match Amazon Prime,
   * not a generic Amazon fallback.
   */

  for (
    const brand of BRAND_CONFIG
  ) {

    const matched =
      brand.aliases.some(

        alias => {

          const normalizedAlias =
            normalizeText(alias);

          return (

            normalized ===
              normalizedAlias

            ||

            normalized.includes(
              normalizedAlias
            )

          );

        }

      );


    if (matched) {

      return brand;

    }

  }


  return null;

}


function initialsFor(name) {

  const words =
    String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);


  if (!words.length) {

    return "?";

  }


  return words
    .slice(0, 2)
    .map(
      word =>
        word.charAt(0)
    )
    .join("")
    .toUpperCase();

}


/* =========================================================
   BRAND LOGO COMPONENT
========================================================= */

function BrandLogo({
  name
}) {

  const brand =
    findBrand(name);


  const [
    failed,
    setFailed
  ] =
    useState(false);


  useEffect(
    () => {

      setFailed(false);

    },
    [name]
  );


  if (
    !brand ||
    !brand.icon ||
    failed
  ) {

    return (

      <div
        className="brand-logo fallback-logo"
        title={name}
      >

        {
          initialsFor(name)
        }

      </div>

    );

  }


  return (

    <div
      className={
        `brand-logo ${
          brand.key === "chatgpt"
            ? "chatgpt-logo"
            : ""
        } ${
          brand.key === "amazon-prime"
            ? "amazon-prime-logo"
            : ""
        }`
      }
      title={brand.label}
    >

      <img
        src={brand.icon}
        alt={`${brand.label} logo`}
        loading="lazy"
        onError={
          () =>
            setFailed(true)
        }
      />

    </div>

  );

}


/* =========================================================
   CANCEL URL
========================================================= */

function getCancelUrl(
  subscription
) {

  const source =
    normalizeText(
      subscription?.source
    );


  /*
   * If purchased through Google Play,
   * cancellation must happen there.
   */

  if (
    source.includes("google play") ||
    source.includes("play store")
  ) {

    return (
      "https://play.google.com/store/account/subscriptions"
    );

  }


  /*
   * If purchased through Apple/App Store,
   * cancellation must happen through Apple.
   */

  if (
    source.includes("app store") ||
    source.includes("apple billing")
  ) {

    return (
      "https://support.apple.com/billing"
    );

  }


  const brand =
    findBrand(
      subscription?.name
    );


  return (
    brand?.cancelUrl ||
    null
  );

}


/* =========================================================
   MONEY
========================================================= */

function money(value) {

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }
  ).format(
    Number(value || 0)
  );

}


/* =========================================================
   MONTHLY EQUIVALENT
========================================================= */

function monthlyEquivalent(
  amount,
  billingCycle
) {

  const numericAmount =
    Number(amount || 0);


  const cycle =
    normalizeText(
      billingCycle
    );


  if (
    cycle.includes("year") ||
    cycle.includes("annual")
  ) {

    return numericAmount / 12;

  }


  if (
    cycle.includes("quarter")
  ) {

    return numericAmount / 3;

  }


  if (
    cycle.includes("week")
  ) {

    return (
      numericAmount *
      52 /
      12
    );

  }


  return numericAmount;

}


/* =========================================================
   DATE HELPERS
========================================================= */

function getDaysUntil(value) {

  if (!value) {

    return null;

  }


  const target =
    new Date(value);


  if (
    Number.isNaN(
      target.getTime()
    )
  ) {

    return null;

  }


  const today =
    new Date();


  today.setHours(
    0,
    0,
    0,
    0
  );


  target.setHours(
    0,
    0,
    0,
    0
  );


  return Math.ceil(

    (
      target.getTime() -
      today.getTime()
    )

    /

    86400000

  );

}


function renewalText(value) {

  const days =
    getDaysUntil(value);


  if (days === null) {

    return "No renewal date";

  }


  if (days < 0) {

    return "Renewal date passed";

  }


  if (days === 0) {

    return "Renews today";

  }


  if (days === 1) {

    return "Renews tomorrow";

  }


  return `Renews in ${days} days`;

}


function formatDate(value) {

  if (!value) {

    return "—";

  }


  const date =
    new Date(value);


  if (
    Number.isNaN(
      date.getTime()
    )
  ) {

    return "—";

  }


  return date.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }
  );

}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function Subscriptions() {

  const navigate =
    useNavigate();


  const [
    user,
    setUser
  ] =
    useState(null);


  const [
    subscriptions,
    setSubscriptions
  ] =
    useState([]);


  const [
    loading,
    setLoading
  ] =
    useState(true);


  const [
    error,
    setError
  ] =
    useState("");


  const [
    filter,
    setFilter
  ] =
    useState("all");


  const [
    search,
    setSearch
  ] =
    useState("");


  const [
    sort,
    setSort
  ] =
    useState("amount-desc");


  const [
    updatingStatusId,
    setUpdatingStatusId
  ] =
    useState(null);


  /* =====================================================
     LOAD USER
  ===================================================== */

  useEffect(
    () => {

      let mounted =
        true;


      getCurrentUser()

        .then(
          response => {

            if (!mounted) {

              return;

            }


            setUser(
              response?.user ||
              response ||
              null
            );

          }
        )

        .catch(
          err => {

            console.error(
              "Current user error:",
              err
            );

          }
        );


      return () => {

        mounted =
          false;

      };

    },
    []
  );


  /* =====================================================
     LOAD SUBSCRIPTIONS
  ===================================================== */

  const loadSubscriptions =
    useCallback(

      async () => {

        try {

          setLoading(true);

          setError("");


          const response =
            await getSubscriptions();


          const raw =
            Array.isArray(response)

              ? response

              : Array.isArray(
                  response?.subscriptions
                )

                ? response.subscriptions

                : [];


          const mapped =
            raw.map(

              subscription => ({

                ...subscription,

                id:
                  subscription.id,

                name:
                  subscription.name ||
                  "Unknown Subscription",

                plan:
                  subscription.plan ||
                  subscription.billingCycle ||
                  "Subscription",

                amount:
                  Number(
                    subscription.amount ??
                    subscription.price ??
                    0
                  ),

                billingCycle:
                  subscription.billingCycle ||
                  "Monthly",

                renewsOn:
                  subscription.renewsOn ||
                  null,

                category:
                  subscription.category ||
                  "Other",

                source:
                  subscription.source ||
                  "Unknown",

                previousAmount:
                  subscription.previousAmount ??
                  null,

                status:
                  normalizeStatus(
                    subscription.status
                  )

              })

            );


          setSubscriptions(
            mapped
          );

        }

        catch (err) {

          console.error(
            "Subscription load error:",
            err
          );


          if (
            err.status === 401 ||
            err.status === 403
          ) {

            navigate(
              "/login?redirect=/subscriptions",
              {
                replace: true
              }
            );

            return;

          }


          setError(

            err.message ||

            "Could not load your subscriptions."

          );

        }

        finally {

          setLoading(false);

        }

      },

      [
        navigate
      ]

    );


  useEffect(
    () => {

      loadSubscriptions();

    },
    [
      loadSubscriptions
    ]
  );


  /* =====================================================
     STATUS UPDATE
  ===================================================== */

  async function handleStatusChange(
    id,
    nextStatus
  ) {

    const normalized =
      normalizeStatus(
        nextStatus
      );


    const previous =
      subscriptions;


    try {

      setUpdatingStatusId(id);

      setError("");


      setSubscriptions(

        current =>

          current.map(

            subscription =>

              subscription.id === id

                ? {
                    ...subscription,
                    status:
                      normalized
                  }

                : subscription

          )

      );


      await updateSubscriptionStatus(
        id,
        normalized
      );


      await loadSubscriptions();

    }

    catch (err) {

      console.error(
        "Status update failed:",
        err
      );


      setSubscriptions(
        previous
      );


      if (
        err.status === 401 ||
        err.status === 403
      ) {

        navigate(
          "/login?redirect=/subscriptions",
          {
            replace: true
          }
        );

        return;

      }


      setError(

        err.message ||

        "Could not update subscription status."

      );

    }

    finally {

      setUpdatingStatusId(
        null
      );

    }

  }


  /* =====================================================
     DERIVED DATA
  ===================================================== */

  const activeSubscriptions =
    useMemo(

      () =>

        subscriptions.filter(

          subscription =>

            subscription.status ===
            "ACTIVE"

        ),

      [subscriptions]

    );


  const unusedSubscriptions =
    useMemo(

      () =>

        subscriptions.filter(

          subscription =>

            subscription.status ===
            "UNUSED"

        ),

      [subscriptions]

    );


  const canceledSubscriptions =
    useMemo(

      () =>

        subscriptions.filter(

          subscription =>

            subscription.status ===
            "CANCELED"

        ),

      [subscriptions]

    );


  const monthlyTotal =
    useMemo(

      () =>

        subscriptions

          .filter(

            subscription =>

              subscription.status !==
              "CANCELED"

          )

          .reduce(

            (
              total,
              subscription
            ) =>

              total +

              monthlyEquivalent(

                subscription.amount,

                subscription.billingCycle

              ),

            0

          ),

      [subscriptions]

    );


  const nextRenewal =
    useMemo(

      () => {

        return (

          [...subscriptions]

            .filter(

              subscription => {

                if (
                  subscription.status ===
                  "CANCELED"
                ) {

                  return false;

                }


                const days =
                  getDaysUntil(
                    subscription.renewsOn
                  );


                return (

                  days !== null &&
                  days >= 0

                );

              }

            )

            .sort(

              (
                first,
                second
              ) =>

                getDaysUntil(
                  first.renewsOn
                )

                -

                getDaysUntil(
                  second.renewsOn
                )

            )[0]

          ||

          null

        );

      },

      [subscriptions]

    );


  /* =====================================================
     FILTER + SEARCH + SORT
  ===================================================== */

  const list =
    useMemo(

      () => {

        const query =
          normalizeText(search);


        let result =
          subscriptions.filter(

            subscription => {

              if (
                filter !== "all" &&
                normalizeText(
                  subscription.status
                ) !== filter
              ) {

                return false;

              }


              if (!query) {

                return true;

              }


              const searchable =
                [

                  subscription.name,

                  subscription.plan,

                  subscription.category,

                  subscription.source

                ]
                  .join(" ")
                  .toLowerCase();


              return searchable.includes(
                query
              );

            }

          );


        result =
          [...result];


        if (
          sort === "amount-desc"
        ) {

          result.sort(

            (a, b) =>

              Number(b.amount) -
              Number(a.amount)

          );

        }


        else if (
          sort === "amount-asc"
        ) {

          result.sort(

            (a, b) =>

              Number(a.amount) -
              Number(b.amount)

          );

        }


        else if (
          sort === "name"
        ) {

          result.sort(

            (a, b) =>

              String(a.name)
                .localeCompare(
                  String(b.name)
                )

          );

        }


        else if (
          sort === "renewal"
        ) {

          result.sort(

            (a, b) =>

              (
                getDaysUntil(
                  a.renewsOn
                ) ??
                Number.MAX_SAFE_INTEGER
              )

              -

              (
                getDaysUntil(
                  b.renewsOn
                ) ??
                Number.MAX_SAFE_INTEGER
              )

          );

        }


        return result;

      },

      [
        subscriptions,
        filter,
        search,
        sort
      ]

    );


  /* =====================================================
     USER DISPLAY
  ===================================================== */

  const firstName =
    user?.name

      ? user.name.split(" ")[0]

      : "";


  const initials =
    user?.name

      ? user.name
          .split(" ")
          .slice(0, 2)
          .map(
            part =>
              part[0]
          )
          .join("")
          .toUpperCase()

      : "?";


  /* =====================================================
     JSX
  ===================================================== */

  return (

    <>

      <style>{`

        /* =================================================
           EXACT SHARED PAGE / HEADER / FOOTER FROM ALERTS
        ================================================= */

        .dash-page {
          font-family:
            -apple-system,
            BlinkMacSystemFont,
            "Inter",
            "Segoe UI",
            sans-serif;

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
              rgba(21,22,26,.055) 1px,
              transparent 1px
            ),

            linear-gradient(
              90deg,
              rgba(21,22,26,.055) 1px,
              transparent 1px
            );

          background-size:
            40px 40px;
        }


        /* =================================================
           HEADER — SAME AS ALERTS.JSX
        ================================================= */

        .dash-header {
          background: #FFFAF5;

          border-bottom:
            1.5px solid #15161A;

          position: sticky;

          top: 0;

          z-index: 100;
        }


        .dash-header-inner {
          min-height: 74px;

          display: grid;

          grid-template-columns:
            1fr auto 1fr;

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

          transition:
            color .2s ease;
        }


        .dashboard-nav a:hover {

          color: #15161A;

        }


        .dashboard-nav a.active {
          color: #15161A;

          font-weight: 800;
        }


        .dashboard-nav a.active::after {
          content: "";

          position: absolute;

          left: 0;

          right: 0;

          bottom: -1.5px;

          height: 4px;

          background: #CFF23A;

          border:
            1px solid #15161A;

          border-bottom: none;
        }


        /* =================================================
           PROFILE — SAME AS ALERTS.JSX
        ================================================= */

        .header-profile {
          justify-self: end;

          display: flex;

          align-items: center;

          gap: 11px;

          padding:
            7px 13px 7px 7px;

          background: #FFFFFF;

          color: #15161A;

          border:
            1.5px solid #15161A;

          border-radius: 999px;

          text-decoration: none;

          box-shadow:
            3px 3px 0 #15161A;

          transition:
            transform .18s ease,
            box-shadow .18s ease;
        }


        .header-profile:hover {
          transform:
            translate(-2px,-2px);

          box-shadow:
            5px 5px 0 #15161A;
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

          border:
            1.5px solid #15161A;

          display: flex;

          align-items: center;

          justify-content: center;

          color: #15161A;

          font-size: 13px;

          font-weight: 900;
        }


        .profile-status {
          position: absolute;

          width: 9px;

          height: 9px;

          right: 0;

          bottom: 1px;

          background: #CFF23A;

          border:
            1.5px solid #15161A;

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


        /* =================================================
           BRAND — SAME AS ALERTS.JSX
        ================================================= */

        .dash-page .brand {
          display: inline-flex;

          align-items: center;

          gap: 11px;

          color: #15161A;

          font-family:
            "Space Grotesk",
            sans-serif;

          font-size: 20px;

          font-weight: 700;

          letter-spacing: -0.5px;

          text-decoration: none;

          flex-shrink: 0;
        }


        .dash-page .brand-name {

          color: #15161A;

        }


        /* =================================================
           RETAINLY LOGO — SAME AS ALERTS.JSX
        ================================================= */

        .dash-page .retainly-logo {
          position: relative;

          width: 40px;

          height: 38px;

          display: inline-block;

          flex-shrink: 0;
        }


        .dash-page .logo-back-circle {
          position: absolute;

          width: 29px;

          height: 29px;

          left: 0;

          top: 2px;

          background: #8D6DF0;

          border:
            1.7px solid #15161A;

          border-radius: 50%;
        }


        .dash-page .logo-card {
          position: absolute;

          width: 27px;

          height: 31px;

          right: 0;

          bottom: 0;

          background: #CFF23A;

          border:
            1.7px solid #15161A;

          border-radius: 4px;

          transform:
            rotate(7deg);

          box-shadow:
            2px 2px 0 #15161A;
        }


        .dash-page .logo-card-line {
          position: absolute;

          left: 5px;

          height: 2px;

          background: #15161A;

          border-radius: 20px;
        }


        .dash-page .line-one {

          width: 14px;

          top: 7px;

        }


        .dash-page .line-two {

          width: 10px;

          top: 12px;

        }


        .dash-page .logo-card-check {
          position: absolute;

          right: 3px;

          bottom: 2px;

          width: 12px;

          height: 12px;

          display: grid;

          place-items: center;

          background: #FFFFFF;

          border:
            1.4px solid #15161A;

          border-radius: 50%;

          color: #15161A;

          font-size: 8px;

          font-weight: 900;
        }


        .dash-page .logo-dot {
          position: absolute;

          width: 8px;

          height: 8px;

          left: 2px;

          bottom: 1px;

          background: #8DE3D1;

          border:
            1.5px solid #15161A;

          border-radius: 50%;
        }


        /* =================================================
           SUBSCRIPTIONS MAIN
        ================================================= */

        .subscriptions-main {
          padding-top: 44px;

          padding-bottom: 70px;
        }


        .subscriptions-kicker {
          font-size: 12.5px;

          font-weight: 700;

          letter-spacing: .4px;

          color: ${VIOLET};

          text-transform: uppercase;

          margin-bottom: 6px;
        }


        .subscriptions-title {
          font-size:
            clamp(
              28px,
              3.5vw,
              42px
            );

          font-weight: 800;

          letter-spacing: -.04em;

          margin: 0;
        }


        .subscriptions-description {
          max-width: 720px;

          color: #6B6B70;

          font-size: 14.5px;

          line-height: 1.6;

          margin:
            8px 0 0;
        }


        /* =================================================
           ERROR
        ================================================= */

        .error-banner {
          display: flex;

          align-items: center;

          gap: 9px;

          margin-top: 22px;

          padding:
            12px 16px;

          background: #FFD8D4;

          color: #8E251C;

          border:
            1.5px solid #15161A;

          box-shadow:
            4px 4px 0 #15161A;

          font-size: 13.5px;

          font-weight: 700;
        }


        /* =================================================
           STATS
        ================================================= */

        .subscriptions-stats {
          display: grid;

          grid-template-columns:
            repeat(4,1fr);

          gap: 14px;

          margin-top: 30px;
        }


        .stat-card {
          min-height: 110px;

          padding: 18px;

          border:
            1.5px solid #15161A;

          box-shadow:
            4px 4px 0 #15161A;
        }


        .stat-card:nth-child(1) {

          background: #DDFF1F;

        }


        .stat-card:nth-child(2) {

          background: #E8DCFF;

        }


        .stat-card:nth-child(3) {

          background: #D8F7EF;

        }


        .stat-card:nth-child(4) {

          background: #FFD7B8;

        }


        .stat-label {
          font-size: 12px;

          font-weight: 800;
        }


        .stat-value {
          margin-top: 9px;

          font-size: 25px;

          font-weight: 900;

          letter-spacing: -.03em;
        }


        .stat-helper {
          margin-top: 4px;

          color: #555158;

          font-size: 11px;

          font-weight: 650;
        }


        /* =================================================
           TOOLBAR
        ================================================= */

        .subscriptions-toolbar {
          display: flex;

          justify-content:
            space-between;

          align-items: center;

          gap: 16px;

          flex-wrap: wrap;

          margin:
            30px 0 22px;
        }


        .filter-group {
          display: flex;

          gap: 8px;

          flex-wrap: wrap;
        }


        .filter-button {
          padding:
            8px 14px;

          background: #FFFAF5;

          color: #15161A;

          border:
            1.5px solid #15161A;

          border-radius: 999px;

          box-shadow:
            2px 2px 0 #15161A;

          font: inherit;

          font-size: 12px;

          font-weight: 800;

          cursor: pointer;
        }


        .filter-button.active {
          background: #15161A;

          color: #FFFFFF;
        }


        .subscriptions-controls {
          display: flex;

          align-items: center;

          gap: 9px;

          flex-wrap: wrap;
        }


        .search-wrapper {
          position: relative;
        }


        .search-wrapper svg {
          position: absolute;

          left: 11px;

          top: 50%;

          transform:
            translateY(-50%);

          color: #77747B;

          pointer-events: none;
        }


        .subscriptions-search {
          width: 230px;

          height: 41px;

          padding:
            8px 12px 8px 35px;

          background: #FFFFFF;

          color: #15161A;

          border:
            1.5px solid #15161A;

          border-radius: 3px;

          box-shadow:
            2px 2px 0 #15161A;

          font: inherit;

          font-size: 13px;

          outline: none;
        }


        .subscriptions-sort {
          height: 41px;

          padding:
            8px 12px;

          background: #FFFFFF;

          color: #15161A;

          border:
            1.5px solid #15161A;

          border-radius: 3px;

          box-shadow:
            2px 2px 0 #15161A;

          font: inherit;

          font-size: 13px;

          font-weight: 700;

          outline: none;
        }


        /* =================================================
           GRID
        ================================================= */

        .subscriptions-grid {
          display: grid;

          grid-template-columns:
            repeat(
              3,
              minmax(0,1fr)
            );

          gap: 18px;
        }


        .subscription-card {
          min-width: 0;

          padding: 19px;

          background: #FFFAF5;

          border:
            1.5px solid #15161A;

          border-radius: 4px;

          box-shadow:
            5px 5px 0 #15161A;

          transition:
            transform .15s ease,
            box-shadow .15s ease;
        }


        .subscription-card:nth-child(4n+1) {

          background: #FFF4E8;

        }


        .subscription-card:nth-child(4n+2) {

          background: #F1E9FF;

        }


        .subscription-card:nth-child(4n+3) {

          background: #ECFFD9;

        }


        .subscription-card:nth-child(4n+4) {

          background: #E5F9F5;

        }


        .subscription-card:hover {
          transform:
            translate(-2px,-2px);

          box-shadow:
            7px 7px 0 #15161A;
        }


        .subscription-card.canceled {

          opacity: .68;

        }


        .subscription-header {
          display: flex;

          align-items: center;

          gap: 12px;
        }


        /* =================================================
           BRAND LOGOS
        ================================================= */

        .brand-logo {
          width: 52px;

          height: 52px;

          flex-shrink: 0;

          display: flex;

          align-items: center;

          justify-content: center;

          background: #FFFFFF;

          border:
            1.5px solid #15161A;

          border-radius: 13px;

          box-shadow:
            2px 2px 0 #15161A;

          overflow: hidden;
        }


        .brand-logo img {
          width: 31px;

          height: 31px;

          display: block;

          object-fit: contain;
        }


        /*
         * ChatGPT logo gets slightly more room
         * because the OpenAI knot is visually dense.
         */

        .brand-logo.chatgpt-logo img {
          width: 33px;

          height: 33px;
        }


        /*
         * Amazon Prime word/curve icon is wider.
         */

        .brand-logo.amazon-prime-logo img {
          width: 38px;

          height: 30px;
        }


        .fallback-logo {
          background: #15161A;

          color: #DDFF1F;

          font-size: 13px;

          font-weight: 900;
        }


        .subscription-heading {
          min-width: 0;

          flex: 1;
        }


        .subscription-name {
          overflow: hidden;

          text-overflow: ellipsis;

          white-space: nowrap;

          font-size: 16px;

          font-weight: 900;
        }


        .subscription-plan {
          margin-top: 3px;

          overflow: hidden;

          text-overflow: ellipsis;

          white-space: nowrap;

          color: #77747B;

          font-size: 12px;
        }


        /* =================================================
           PRICE
        ================================================= */

        .subscription-price {
          margin-top: 19px;

          font-size: 27px;

          font-weight: 900;

          letter-spacing: -.035em;
        }


        .subscription-cycle {
          margin-left: 4px;

          color: #555158;

          font-size: 11px;

          font-weight: 700;

          letter-spacing: 0;
        }


        .price-hike {
          display: inline-block;

          margin-top: 8px;

          padding:
            5px 8px;

          background: #FFD8D4;

          color: #8E251C;

          border:
            1px solid #15161A;

          font-size: 10.5px;

          font-weight: 800;
        }


        /* =================================================
           TAGS
        ================================================= */

        .subscription-tags {
          display: flex;

          gap: 6px;

          flex-wrap: wrap;

          margin-top: 13px;
        }


        .subscription-tag {
          padding:
            4px 8px;

          background:
            rgba(
              255,
              255,
              255,
              .65
            );

          border:
            1px solid #15161A;

          font-size: 10px;

          font-weight: 800;
        }


        /* =================================================
           RENEWAL
        ================================================= */

        .renewal-text {
          margin-top: 15px;

          color: #403C47;

          font-size: 12px;

          font-weight: 800;
        }


        .renewal-date {
          margin-top: 4px;

          color: #77747B;

          font-size: 11px;
        }


        /* =================================================
           ACTIONS
        ================================================= */

        .subscription-actions {
          display: flex;

          align-items: center;

          gap: 9px;

          flex-wrap: wrap;

          margin-top: 17px;

          padding-top: 15px;

          border-top:
            1px solid
            rgba(21,22,26,.22);
        }


        .status-select {
          min-height: 39px;

          padding:
            8px 10px;

          color: #15161A;

          border:
            1.5px solid #15161A;

          border-radius: 3px;

          box-shadow:
            2px 2px 0 #15161A;

          font-family:
            inherit;

          font-size: 12px;

          font-weight: 800;

          outline: none;

          cursor: pointer;
        }


        .status-select.active {

          background: #DDFF1F;

        }


        .status-select.unused {

          background: #FFD7B8;

        }


        .status-select.canceled {

          background: #FFD8D4;

          color: #8E251C;

        }


        .status-select:disabled {

          opacity: .6;

          cursor: wait;

        }


        .cancel-button {
          min-height: 39px;

          display: inline-flex;

          align-items: center;

          justify-content: center;

          gap: 6px;

          padding:
            8px 11px;

          background: #FFD8D4;

          color: #8E251C;

          border:
            1.5px solid #15161A;

          border-radius: 3px;

          box-shadow:
            2px 2px 0 #15161A;

          text-decoration: none;

          font-size: 11px;

          font-weight: 900;

          transition:
            transform .15s ease,
            box-shadow .15s ease;
        }


        .cancel-button:hover {
          transform:
            translate(-1px,-1px);

          box-shadow:
            3px 3px 0 #15161A;
        }


        .no-cancel-link {
          font-size: 10.5px;

          color: #77747B;

          font-weight: 700;
        }


        .saving-status {
          font-size: 10px;

          color: #77747B;

          font-weight: 700;
        }


        /* =================================================
           EMPTY / LOADING
        ================================================= */

        .empty-state {
          padding:
            48px 24px;

          background: #FFFAF5;

          border:
            1.5px solid #15161A;

          border-radius: 4px;

          box-shadow:
            5px 5px 0 #15161A;

          text-align: center;

          color: #77747B;
        }


        .empty-state h3 {
          margin:
            0 0 8px;

          color: #15161A;

          font-size: 20px;
        }


        .empty-state p {
          margin:
            0 auto;

          max-width: 520px;

          line-height: 1.6;

          font-size: 13px;
        }


        .empty-dashboard-link {
          display: inline-block;

          margin-top: 16px;

          padding:
            9px 15px;

          background: #DDFF1F;

          color: #15161A;

          border:
            1.5px solid #15161A;

          box-shadow:
            3px 3px 0 #15161A;

          text-decoration: none;

          font-size: 13px;

          font-weight: 800;
        }


        /* =================================================
           FOOTER — EXACT SAME STRUCTURE AS ALERTS.JSX
        ================================================= */

        .retainly-footer {
          position: relative;

          overflow: hidden;

          background: #E9DDFF;

          color: #15161A;

          border-top:
            1.5px solid #15161A;

          margin-top: 42px;
        }


        .footer-decoration-one,
        .footer-decoration-two {
          position: absolute;

          border:
            1.5px solid #15161A;

          border-radius: 50%;

          opacity: .13;

          pointer-events: none;

          animation:
            footerFloat
            9s
            ease-in-out
            infinite;
        }


        .footer-decoration-one {
          width: 230px;

          height: 230px;

          right: -80px;

          top: -100px;
        }


        .footer-decoration-two {
          width: 150px;

          height: 150px;

          right: 70px;

          top: -75px;

          animation-delay: -4s;
        }


        @keyframes footerFloat {

          0%,
          100% {

            transform:
              translateY(0)
              rotate(0deg);

          }


          50% {

            transform:
              translateY(12px)
              rotate(8deg);

          }

        }


        .footer-inner {
          max-width: 1240px;

          margin: 0 auto;

          padding:
            52px 32px 26px;

          box-sizing: border-box;

          position: relative;

          z-index: 2;
        }


        .footer-grid {
          display: grid;

          grid-template-columns:
            1.5fr .8fr 1fr;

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
          margin:
            0 0 16px;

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

          transition:
            transform .18s ease;
        }


        .footer-links a:hover {

          transform:
            translateX(4px);

        }


        .clarity-card {
          background:
            rgba(
              255,
              255,
              255,
              .42
            );

          border:
            1.5px solid #15161A;

          padding: 18px;

          box-shadow:
            4px 4px 0 #15161A;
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
          border-top:
            1px solid
            rgba(21,22,26,.35);

          padding-top: 22px;

          display: flex;

          align-items: center;

          justify-content:
            space-between;

          gap: 20px;

          color: #403C47;

          font-size: 12.5px;
        }


        /* =================================================
           RESPONSIVE
        ================================================= */

        @media (
          max-width: 950px
        ) {

          .dash-header-inner {

            grid-template-columns:
              auto 1fr auto;

          }


          .dashboard-nav {

            gap: 20px;

          }


          .profile-copy,
          .profile-arrow {

            display: none;

          }


          .header-profile {

            padding: 6px;

          }


          .subscriptions-stats {

            grid-template-columns:
              repeat(2,1fr);

          }


          .subscriptions-grid {

            grid-template-columns:
              repeat(2,1fr);

          }


          .footer-grid {

            grid-template-columns:
              1fr 1fr;

          }


          .footer-grid > div:last-child {

            grid-column:
              1 / -1;

          }

        }


        @media (
          max-width: 720px
        ) {

          .dash-header-inner {
            display: flex;

            justify-content:
              space-between;
          }


          .dashboard-nav {

            display: none;

          }


          .subscriptions-toolbar {

            align-items: stretch;

          }


          .subscriptions-controls {

            width: 100%;

          }


          .search-wrapper {

            flex: 1;

          }


          .subscriptions-search {

            width: 100%;

          }

        }


        @media (
          max-width: 560px
        ) {

          .dash-page .wrap {

            padding:
              0 18px;

          }


          .subscriptions-main {

            padding-top: 32px;

          }


          .subscriptions-stats {

            grid-template-columns:
              1fr;

          }


          .subscriptions-grid {

            grid-template-columns:
              1fr;

          }


          .subscriptions-controls {

            flex-direction: column;

          }


          .subscriptions-sort {

            width: 100%;

          }


          .footer-inner {

            padding:
              44px 18px 24px;

          }


          .footer-grid {

            grid-template-columns:
              1fr;

            gap: 32px;

          }


          .footer-grid > div:last-child {

            grid-column: auto;

          }


          .footer-bottom {
            flex-direction: column;

            align-items: flex-start;
          }

        }

      `}</style>


      <div className="dash-page">


        {/* =================================================
            HEADER
            SAME AS ALERTS.JSX
        ================================================= */}

        <header className="dash-header">

          <div className="wrap">

            <div className="dash-header-inner">


              <Link
                className="brand"
                to="/"
              >

                <RetainlyLogo />

                <span className="brand-name">

                  Retainly

                </span>

              </Link>


              <nav className="dashboard-nav">

                <Link to="/dashboard">

                  Dashboard

                </Link>


                <Link
                  to="/subscriptions"
                  className="active"
                >

                  Subscriptions

                </Link>


                <Link to="/insights">

                  Insights

                </Link>


                <Link to="/alerts">

                  Alerts

                </Link>

              </nav>


              <Link
                to="/profile"
                className="header-profile"
              >

                <span className="profile-avatar-wrap">

                  <span className="profile-avatar">

                    {
                      loading
                        ? ""
                        : initials
                    }

                  </span>

                  <span className="profile-status" />

                </span>


                <span className="profile-copy">

                  <span className="profile-name">

                    {
                      loading
                        ? ""
                        : firstName ||
                          "Account"
                    }

                  </span>


                  <span className="profile-label">

                    My account

                  </span>

                </span>


                <span className="profile-arrow">

                  ›

                </span>

              </Link>


            </div>

          </div>

        </header>


        {/* =================================================
            MAIN
        ================================================= */}

        <main className="main-content">

          <div className="wrap subscriptions-main">


            {/* HERO */}

            <div>

              <div className="subscriptions-kicker">

                Your inbox, decoded

              </div>


              <h1 className="subscriptions-title">

                Your Subscriptions

              </h1>


              <p className="subscriptions-description">

                Every recurring charge detected
                for your account. Review what
                you're paying for, mark unused
                subscriptions and open the
                correct billing page when you
                want to cancel.

              </p>

            </div>


            {/* ERROR */}

            {
              error && (

                <div className="error-banner">

                  <AlertTriangle size={16} />

                  {error}

                </div>

              )
            }


            {/* STATS */}

            <section className="subscriptions-stats">


              <div className="stat-card">

                <div className="stat-label">

                  Monthly spend

                </div>

                <div className="stat-value">

                  {
                    money(
                      monthlyTotal
                    )
                  }

                </div>

                <div className="stat-helper">

                  Excludes canceled subscriptions

                </div>

              </div>


              <div className="stat-card">

                <div className="stat-label">

                  Active

                </div>

                <div className="stat-value">

                  {
                    activeSubscriptions.length
                  }

                </div>

                <div className="stat-helper">

                  Currently active

                </div>

              </div>


              <div className="stat-card">

                <div className="stat-label">

                  Next renewal

                </div>

                <div className="stat-value">

                  {
                    nextRenewal

                      ? getDaysUntil(
                          nextRenewal.renewsOn
                        ) === 0

                        ? "Today"

                        : `${
                            getDaysUntil(
                              nextRenewal.renewsOn
                            )
                          } days`

                      : "—"
                  }

                </div>

                <div className="stat-helper">

                  {
                    nextRenewal
                      ? nextRenewal.name
                      : "No upcoming renewal"
                  }

                </div>

              </div>


              <div className="stat-card">

                <div className="stat-label">

                  Unused

                </div>

                <div className="stat-value">

                  {
                    unusedSubscriptions.length
                  }

                </div>

                <div className="stat-helper">

                  Worth reviewing

                </div>

              </div>


            </section>


            {/* TOOLBAR */}

            <section className="subscriptions-toolbar">


              <div className="filter-group">


                <button
                  type="button"
                  className={
                    `filter-button ${
                      filter === "all"
                        ? "active"
                        : ""
                    }`
                  }
                  onClick={
                    () =>
                      setFilter("all")
                  }
                >

                  All ({
                    subscriptions.length
                  })

                </button>


                <button
                  type="button"
                  className={
                    `filter-button ${
                      filter === "active"
                        ? "active"
                        : ""
                    }`
                  }
                  onClick={
                    () =>
                      setFilter("active")
                  }
                >

                  Active ({
                    activeSubscriptions.length
                  })

                </button>


                <button
                  type="button"
                  className={
                    `filter-button ${
                      filter === "unused"
                        ? "active"
                        : ""
                    }`
                  }
                  onClick={
                    () =>
                      setFilter("unused")
                  }
                >

                  Unused ({
                    unusedSubscriptions.length
                  })

                </button>


                <button
                  type="button"
                  className={
                    `filter-button ${
                      filter === "canceled"
                        ? "active"
                        : ""
                    }`
                  }
                  onClick={
                    () =>
                      setFilter("canceled")
                  }
                >

                  Canceled ({
                    canceledSubscriptions.length
                  })

                </button>


              </div>


              <div className="subscriptions-controls">


                <div className="search-wrapper">

                  <Search size={15} />

                  <input
                    type="search"
                    className="subscriptions-search"
                    placeholder="Search subscriptions..."
                    value={search}
                    onChange={
                      event =>
                        setSearch(
                          event.target.value
                        )
                    }
                  />

                </div>


                <select
                  className="subscriptions-sort"
                  value={sort}
                  onChange={
                    event =>
                      setSort(
                        event.target.value
                      )
                  }
                >

                  <option value="amount-desc">

                    Highest cost

                  </option>

                  <option value="amount-asc">

                    Lowest cost

                  </option>

                  <option value="renewal">

                    Next renewal

                  </option>

                  <option value="name">

                    Name A–Z

                  </option>

                </select>


              </div>


            </section>


            {/* =================================================
                LOADING
            ================================================= */}

            {
              loading

                ? (

                  <div className="empty-state">

                    Loading your subscriptions...

                  </div>

                )


                /* =================================================
                   EMPTY
                ================================================= */

                : subscriptions.length === 0

                  ? (

                    <div className="empty-state">

                      <h3>

                        No subscriptions found

                      </h3>


                      <p>

                        Connect Gmail or upload
                        your transaction data from
                        the dashboard to detect
                        recurring subscriptions.

                      </p>


                      <Link
                        to="/dashboard"
                        className="empty-dashboard-link"
                      >

                        Go to Dashboard

                      </Link>

                    </div>

                  )


                  /* =================================================
                     SEARCH EMPTY
                  ================================================= */

                  : list.length === 0

                    ? (

                      <div className="empty-state">

                        <h3>

                          No matching subscriptions

                        </h3>

                        <p>

                          Try another search term
                          or change the selected
                          status filter.

                        </p>

                      </div>

                    )


                    /* =================================================
                       SUBSCRIPTION CARDS
                    ================================================= */

                    : (

                      <section className="subscriptions-grid">


                        {
                          list.map(

                            subscription => {


                              const status =
                                normalizeStatus(
                                  subscription.status
                                );


                              const isCanceled =
                                status ===
                                "CANCELED";


                              const saving =
                                updatingStatusId ===
                                subscription.id;


                              const cancelUrl =
                                getCancelUrl(
                                  subscription
                                );


                              const hasPriceHike =

                                subscription.previousAmount !==
                                  null

                                &&

                                subscription.previousAmount !==
                                  undefined

                                &&

                                Number(
                                  subscription.amount
                                )

                                >

                                Number(
                                  subscription.previousAmount
                                );


                              return (

                                <article
                                  key={
                                    subscription.id
                                  }
                                  className={
                                    `subscription-card ${
                                      isCanceled
                                        ? "canceled"
                                        : ""
                                    }`
                                  }
                                >


                                  {/* BRAND + NAME */}

                                  <div className="subscription-header">


                                    <BrandLogo
                                      name={
                                        subscription.name
                                      }
                                    />


                                    <div className="subscription-heading">


                                      <div className="subscription-name">

                                        {
                                          subscription.name
                                        }

                                      </div>


                                      <div className="subscription-plan">

                                        {
                                          subscription.plan
                                        }

                                      </div>


                                    </div>


                                  </div>


                                  {/* PRICE */}

                                  <div className="subscription-price">

                                    {
                                      money(
                                        subscription.amount
                                      )
                                    }


                                    <span className="subscription-cycle">

                                      /

                                      {
                                        String(
                                          subscription.billingCycle ||
                                          "month"
                                        )
                                          .trim()
                                          .toLowerCase()
                                      }

                                    </span>

                                  </div>


                                  {/* PRICE HIKE */}

                                  {
                                    hasPriceHike && (

                                      <div className="price-hike">

                                        Price increased from{" "}

                                        {
                                          money(
                                            subscription.previousAmount
                                          )
                                        }

                                        {" "}to{" "}

                                        {
                                          money(
                                            subscription.amount
                                          )
                                        }

                                      </div>

                                    )
                                  }


                                  {/* TAGS */}

                                  <div className="subscription-tags">


                                    <span className="subscription-tag">

                                      {
                                        subscription.category
                                      }

                                    </span>


                                    <span className="subscription-tag">

                                      {
                                        subscription.source
                                      }

                                    </span>


                                  </div>


                                  {/* RENEWAL */}

                                  <div className="renewal-text">

                                    {
                                      isCanceled

                                        ? "Subscription canceled"

                                        : renewalText(
                                            subscription.renewsOn
                                          )
                                    }

                                  </div>


                                  {
                                    subscription.renewsOn && (

                                      <div className="renewal-date">

                                        {
                                          formatDate(
                                            subscription.renewsOn
                                          )
                                        }

                                      </div>

                                    )
                                  }


                                  {/* ACTIONS */}

                                  <div className="subscription-actions">


                                    <select
                                      className={
                                        `status-select ${
                                          status === "ACTIVE"

                                            ? "active"

                                            : status === "UNUSED"

                                              ? "unused"

                                              : "canceled"
                                        }`
                                      }
                                      value={status}
                                      disabled={saving}
                                      onChange={
                                        event =>
                                          handleStatusChange(

                                            subscription.id,

                                            event.target.value

                                          )
                                      }
                                    >

                                      <option value="ACTIVE">

                                        Active

                                      </option>


                                      <option value="UNUSED">

                                        Unused

                                      </option>


                                      <option value="CANCELED">

                                        Canceled

                                      </option>


                                    </select>


                                    {
                                      !isCanceled &&

                                      cancelUrl && (

                                        <a
                                          className="cancel-button"
                                          href={cancelUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                        >

                                          Cancel subscription

                                          <ExternalLink
                                            size={13}
                                          />

                                        </a>

                                      )
                                    }


                                    {
                                      !isCanceled &&

                                      !cancelUrl && (

                                        <span className="no-cancel-link">

                                          No verified cancellation
                                          link available

                                        </span>

                                      )
                                    }


                                    {
                                      saving && (

                                        <span className="saving-status">

                                          Saving...

                                        </span>

                                      )
                                    }


                                  </div>


                                </article>

                              );

                            }

                          )
                        }


                      </section>

                    )
            }


          </div>

        </main>


        {/* =================================================
            FOOTER
            SAME AS ALERTS.JSX
        ================================================= */}

        <footer className="retainly-footer">


          <span className="footer-decoration-one" />

          <span className="footer-decoration-two" />


          <div className="footer-inner">


            <div className="footer-grid">


              {/* BRAND */}

              <div>


                <Link
                  className="brand"
                  to="/"
                >

                  <RetainlyLogo />

                  <span className="brand-name">

                    Retainly

                  </span>

                </Link>


                <p className="footer-description">

                  A clearer way to discover,
                  understand and manage the
                  subscriptions quietly taking
                  money from your account.

                </p>


              </div>


              {/* LINKS */}

              <div>


                <h5 className="footer-title">

                  Links

                </h5>


                <div className="footer-links">


                  <Link to="/dashboard">

                    Dashboard

                  </Link>


                  <Link to="/subscriptions">

                    Subscriptions

                  </Link>


                  <Link to="/insights">

                    Insights

                  </Link>


                  <Link to="/alerts">

                    Alerts

                  </Link>


                  <Link to="/profile">

                    My account

                  </Link>


                </div>


              </div>


              {/* CLARITY */}

              <div>


                <h5 className="footer-title">

                  Built around clarity

                </h5>


                <div className="clarity-card">


                  <strong>

                    Know what you're paying for.

                  </strong>


                  <p>

                    Retainly brings recurring
                    charges into one clear view,
                    so canceling what you don't
                    need takes one click, not ten
                    minutes hunting through a
                    billing menu.

                  </p>


                </div>


              </div>


            </div>


            <div className="footer-bottom">


              <span>

                © {
                  new Date()
                    .getFullYear()
                } Retainly. All rights reserved.

              </span>


            </div>


          </div>


        </footer>


      </div>

    </>

  );

}