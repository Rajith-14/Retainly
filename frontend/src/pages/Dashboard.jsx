import {
  useEffect,
  useRef,
  useState,
  useCallback
} from 'react'

import {
  Link,
  useNavigate,
  useSearchParams
} from 'react-router-dom'

import {
  getCurrentUser
} from '../api/auth'

import {
  getSubscriptions,
  getAnalytics,
  uploadStatement
} from '../api/subscriptions'


// ============================================================
// API BASE URL
// ============================================================

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8080/api'


// ============================================================
// GRID COLORS
// ============================================================

const GRID_COLORS = [
  '#CFF23A',
  '#8D6DF0',
  '#15161A',
  '#DCDAD3'
]


// ============================================================
// CARD GRID
// ============================================================

function CardGrid() {

  const cellsRef = useRef(

    Array.from(
      { length: 32 },

      () => ({

        color:
          GRID_COLORS[
            Math.floor(
              Math.random() *
              GRID_COLORS.length
            )
          ],

        opacity:
          Math.random() > 0.35
            ? 1
            : 0.18

      })
    )

  )


  return (

    <div className="rt-grid">

      {cellsRef.current.map(
        (cell, i) => (

          <div

            key={i}

            className="rt-cell"

            style={{
              background: cell.color,
              opacity: cell.opacity
            }}

          />

        )
      )}

    </div>

  )
}


// ============================================================
// STATUS LABELS
// ============================================================

const STATUS_LABEL = {

  active: 'Active',

  renewing: 'Renews soon',

  'price-hike': 'Price increased',

  unused: 'Rarely used'

}


// ============================================================
// FORMAT INR
// ============================================================

function formatINR(value) {

  const number =
    Number(value || 0)

  return `₹${number.toLocaleString(
    'en-IN',
    {
      maximumFractionDigits: 2
    }
  )}`

}


// ============================================================
// FORMAT BILLING CYCLE
// ============================================================

function formatBillingSuffix(
  billingCycle
) {

  if (!billingCycle) {

    return '/mo'

  }


  const cycle =
    String(
      billingCycle
    )
      .trim()
      .toLowerCase()


  switch (cycle) {

    case 'weekly':
      return '/week'

    case 'monthly':
      return '/mo'

    case 'bi-monthly':
    case 'bimonthly':
      return '/2 mo'

    case 'quarterly':
      return '/3 mo'

    case 'half-yearly':
    case 'half yearly':
      return '/6 mo'

    case 'yearly':
    case 'annual':
    case 'annually':
      return '/yr'

    default:
      return ''

  }

}


// ============================================================
// SAFE DATE FORMATTER
// ============================================================

function formatDate(
  dateValue
) {

  if (!dateValue) {

    return null

  }


  /*
   * Java LocalDate normally comes as:
   *
   * 2026-10-16
   *
   * Adding T00:00:00 avoids some timezone
   * display inconsistencies.
   */

  const date =
    new Date(
      `${dateValue}T00:00:00`
    )


  if (
    Number.isNaN(
      date.getTime()
    )
  ) {

    return dateValue

  }


  return date.toLocaleDateString(

    'en-IN',

    {
      month: 'short',
      day: 'numeric'
    }

  )

}


// ============================================================
// DONUT GRADIENT
// ============================================================

function buildConicGradient(
  categories,
  total
) {

  if (
    !categories?.length ||
    !total
  ) {

    return '#F1F1EE'

  }


  let acc = 0


  const stops =
    categories.map((c) => {

      const start =
        (acc / total) * 360

      acc += Number(
        c.value || 0
      )

      const end =
        (acc / total) * 360


      return `${c.color} ${start}deg ${end}deg`

    })


  return `conic-gradient(${stops.join(', ')})`

}


// ============================================================
// BAR CHART
// ============================================================

function BarChart({
  categories
}) {

  const max = Math.max(

    ...categories.map(
      c => Number(
        c.value || 0
      )
    ),

    1

  )


  return (

    <div className="bar-chart">

      {categories.map(
        (c, i) => (

          <div
            className="bar-row"
            key={i}
          >

            <span className="bar-label">

              {c.label}

            </span>


            <div className="bar-track">

              <div

                className="bar-fill"

                style={{

                  width:
                    `${
                      (
                        Number(
                          c.value || 0
                        ) /
                        max
                      ) * 100
                    }%`,

                  background:
                    c.color

                }}

              />

            </div>


            <span className="bar-value">

              {formatINR(
                c.value
              )}

            </span>

          </div>

        )
      )}

    </div>

  )

}


// ============================================================
// SKELETON
// ============================================================

function SkeletonBlock({

  height = 16,

  width = '100%',

  radius = 8,

  style

}) {

  return (

    <div

      className="skeleton"

      style={{

        height,

        width,

        borderRadius:
          radius,

        ...style

      }}

    />

  )

}


// ============================================================
// DASHBOARD
// ============================================================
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
  )
}
export default function Dashboard() {


  const navigate =
    useNavigate()


  const [searchParams] =
    useSearchParams()


  // ==========================================================
  // USER + DASHBOARD STATE
  // ==========================================================

  const [user, setUser] =
    useState(null)


  const [
    subscriptions,
    setSubscriptions
  ] = useState([])


  const [
    totalSpend,
    setTotalSpend
  ] = useState(0)


  const [
    categories,
    setCategories
  ] = useState([])


  // ==========================================================
  // GMAIL STATE
  // ==========================================================

  const [
    gmail,
    setGmail
  ] = useState({

    connected: false,

    email: null

  })


  const [
    connectingGmail,
    setConnectingGmail
  ] = useState(false)


  const [
    scanningGmail,
    setScanningGmail
  ] = useState(false)


  const [
    gmailMessage,
    setGmailMessage
  ] = useState('')


  const [
    gmailError,
    setGmailError
  ] = useState('')


  // ==========================================================
  // GENERAL STATE
  // ==========================================================

  const [
    loading,
    setLoading
  ] = useState(true)


  const [
    error,
    setError
  ] = useState('')


  // ==========================================================
  // UPLOAD STATE
  // ==========================================================

  const [
    uploading,
    setUploading
  ] = useState(false)


  const [
    uploadProgress,
    setUploadProgress
  ] = useState(0)


  const [
    uploadDone,
    setUploadDone
  ] = useState(false)


  const [
    uploadError,
    setUploadError
  ] = useState('')


  const fileInputRef =
    useRef(null)


  // ==========================================================
  // GENERIC FETCH HELPER
  // ==========================================================

  const apiFetch =
    useCallback(

      async (
        endpoint,
        options = {}
      ) => {


        console.log(
          '[API REQUEST]',
          endpoint,
          options.method || 'GET'
        )


        const response =
          await fetch(

            `${API_BASE_URL}${endpoint}`,

            {

              ...options,

              credentials:
                'include',

              headers: {

                Accept:
                  'application/json',

                ...(options.headers || {})

              }

            }

          )


        console.log(
          '[API RESPONSE]',
          endpoint,
          response.status
        )


        if (
          response.status === 401
        ) {

          const authError =
            new Error(
              'Your session has expired. Please sign in again.'
            )

          authError.status =
            401

          throw authError

        }


        let data = null


        const contentType =
          response.headers.get(
            'content-type'
          ) || ''


        if (
          contentType.includes(
            'application/json'
          )
        ) {

          data =
            await response.json()

        } else {

          const text =
            await response.text()

          data =
            text
              ? { message: text }
              : {}

        }


        console.log(
          '[API DATA]',
          endpoint,
          data
        )


        if (!response.ok) {

          const requestError =
            new Error(

              data?.message ||
              data?.error ||
              `Request failed with status ${response.status}.`

            )

          requestError.status =
            response.status

          requestError.data =
            data

          throw requestError

        }


        return data

      },

      []

    )


  // ==========================================================
  // GET GMAIL STATUS
  // ==========================================================

  const loadGmailStatus =
    useCallback(

      async () => {


        console.log(
          '[GMAIL] Loading connection status...'
        )


        const data =
          await apiFetch(
            '/gmail/status'
          )


        console.log(
          '[GMAIL] Status response:',
          data
        )


        setGmail({

          connected:
            data?.connected === true,

          email:
            data?.email || null

        })


        return data

      },

      [apiFetch]

    )


  // ==========================================================
  // NORMALIZE SUBSCRIPTION RESPONSE
  // ==========================================================

  const applySubscriptionData =
    useCallback(

      (
        subsRes,
        analyticsRes
      ) => {


        const subs =

          subsRes?.subscriptions ||

          (
            Array.isArray(
              subsRes
            )

              ? subsRes

              : []
          )


        console.log(
          '[DASHBOARD] Subscriptions received:',
          subs
        )


        setSubscriptions(
          subs
        )


        const calculatedTotal =

          subs.reduce(

            (sum, item) =>

              sum +
              Number(
                item.amount || 0
              ),

            0

          )


        setTotalSpend(

          subsRes?.totalSpend ??

          calculatedTotal

        )


        const categoryData =

          analyticsRes?.categories ||

          (
            Array.isArray(
              analyticsRes
            )

              ? analyticsRes

              : []
          )


        setCategories(
          categoryData
        )

      },

      []

    )


  // ==========================================================
  // LOAD SUBSCRIPTIONS + ANALYTICS
  // ==========================================================

  const refreshSubscriptionData =
    useCallback(

      async () => {


        console.log(
          '[DASHBOARD] Refreshing subscriptions and analytics...'
        )


        const [
          subsRes,
          analyticsRes
        ] = await Promise.all([

          getSubscriptions(),

          getAnalytics()

        ])


        applySubscriptionData(
          subsRes,
          analyticsRes
        )


        console.log(
          '[DASHBOARD] Subscription refresh complete.'
        )


        return {

          subsRes,

          analyticsRes

        }

      },

      [
        applySubscriptionData
      ]

    )


  // ==========================================================
  // LOAD COMPLETE DASHBOARD
  // ==========================================================

  const loadData =
    useCallback(

      async () => {


        setLoading(true)

        setError('')


        try {


          console.log(
            '[DASHBOARD] Initial dashboard load started.'
          )


          const [
            me,
            subsRes,
            analyticsRes,
            gmailRes
          ] = await Promise.all([

            getCurrentUser(),

            getSubscriptions(),

            getAnalytics(),

            apiFetch(
              '/gmail/status'
            )

          ])


          setUser(

            me?.user ||
            me

          )


          applySubscriptionData(
            subsRes,
            analyticsRes
          )


          setGmail({

            connected:
              gmailRes?.connected === true,

            email:
              gmailRes?.email || null

          })


          console.log(
            '[DASHBOARD] Initial dashboard load completed.'
          )


        } catch (err) {


          if (
            err.status === 401
          ) {

            navigate(

              '/login?redirect=/dashboard',

              {
                replace: true
              }

            )

            return

          }


          console.error(

            'Dashboard load error:',

            err

          )


          setError(

            err.message ||

            'Could not load your dashboard. Please try again.'

          )


        } finally {


          setLoading(false)

        }

      },

      [
        apiFetch,
        navigate,
        applySubscriptionData
      ]

    )


  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {

    loadData()

  }, [loadData])


  // ==========================================================
  // HANDLE RETURN FROM GMAIL OAUTH
  // ==========================================================

  useEffect(() => {


    const gmailResult =
      searchParams.get(
        'gmail'
      )


    if (
      gmailResult ===
      'connected'
    ) {


      setGmailMessage(

        'Gmail connected successfully. You can now scan for subscriptions.'

      )


      loadGmailStatus()

        .catch(
          error => {

            console.error(
              '[GMAIL] Could not refresh Gmail status:',
              error
            )

          }
        )


      navigate(

        '/dashboard',

        {
          replace: true
        }

      )

    }


    if (
      gmailResult ===
      'error'
    ) {


      setGmailError(

        'Gmail connection failed. Please try again.'

      )


      navigate(

        '/dashboard',

        {
          replace: true
        }

      )

    }


  }, [

    searchParams,

    loadGmailStatus,

    navigate

  ])


  // ==========================================================
  // CONNECT GMAIL
  // ==========================================================

  const handleConnectGmail =
    async () => {


      try {


        setConnectingGmail(
          true
        )


        setGmailError('')

        setGmailMessage('')


        console.log(
          '[GMAIL] Starting Gmail connection...'
        )


        const data =
          await apiFetch(
            '/gmail/connect'
          )


        console.log(
          '[GMAIL] Connect response:',
          data
        )


        if (
          data?.connected === true
        ) {


          setGmail({

            connected: true,

            email:
              data?.email || null

          })


          setGmailMessage(

            'Gmail is already connected.'

          )


          setConnectingGmail(
            false
          )


          return

        }


        if (
          !data?.authorizationUrl
        ) {

          throw new Error(

            'Google authorization URL was not returned by the server.'

          )

        }


        console.log(
          '[GMAIL] Redirecting to Google authorization...'
        )


        window.location.assign(

          data.authorizationUrl

        )


      } catch (err) {


        console.error(

          'Connect Gmail error:',

          err

        )


        if (
          err.status === 401
        ) {


          navigate(

            '/login?redirect=/dashboard',

            {
              replace: true
            }

          )


          return

        }


        if (
          err.status === 409
        ) {

          /*
           * See the matching 409 handling in handleScanGmail
           * for the full explanation. Included here too in
           * case a stale connection is detected while trying
           * to (re)connect.
           */

          setGmail({

            connected: false,

            email: null

          })


          setGmailError(

            err.message ||

            'Your Gmail connection has expired or was revoked. Please try connecting again.'

          )


          setConnectingGmail(
            false
          )


          return

        }


        setGmailError(

          err.message ||

          'Unable to connect Gmail.'

        )


        setConnectingGmail(
          false
        )

      }

    }


  // ==========================================================
  // SCAN GMAIL
  // ==========================================================

  const handleScanGmail =
    async () => {


      if (scanningGmail) {

        return

      }


      try {


        setScanningGmail(
          true
        )


        setGmailError('')

        setGmailMessage(

          'Scanning Gmail for subscription receipts and renewal emails...'

        )


        console.log(
          '=========================================='
        )

        console.log(
          '[GMAIL SCAN] Starting Gmail scan'
        )

        console.log(
          '=========================================='
        )


        const data =
          await apiFetch(

            '/gmail/scan',

            {
              method: 'POST'
            }

          )


        console.log(
          '[GMAIL SCAN] Backend response:',
          data
        )


        /*
         * Supports several possible backend response names.
         *
         * Recommended backend:
         *
         * {
         *   "detectedCount": 1,
         *   "message": "Gmail scan completed"
         * }
         */

        const detectedCount =

          Number(

            data?.detectedCount ??

            data?.count ??

            data?.subscriptionsDetected ??

            data?.detected ??

            0

          )


        console.log(
          '[GMAIL SCAN] Detected count:',
          detectedCount
        )


        /*
         * IMPORTANT:
         *
         * Refresh subscriptions regardless of detectedCount.
         *
         * GmailService may update an existing subscription,
         * so the dashboard should always reload database data.
         */

        const refreshResult =
          await refreshSubscriptionData()


        const refreshedSubs =

          refreshResult
            ?.subsRes
            ?.subscriptions

          ||

          (
            Array.isArray(
              refreshResult?.subsRes
            )

              ? refreshResult.subsRes

              : []
          )


        console.log(
          '[GMAIL SCAN] Subscriptions after refresh:',
          refreshedSubs
        )


        if (
          data?.message &&
          typeof data.message === 'string'
        ) {


          setGmailMessage(
            data.message
          )


        } else if (
          detectedCount > 0
        ) {


          setGmailMessage(

            `${detectedCount} subscription${
              detectedCount === 1
                ? ''
                : 's'
            } detected or updated from Gmail.`

          )


        } else {


          /*
           * Do not say "No new subscriptions"
           * because an existing subscription may
           * have been updated.
           */

          setGmailMessage(

            'Gmail scan completed. Your subscription data has been refreshed.'

          )

        }


        console.log(
          '[GMAIL SCAN] Scan completed successfully.'
        )


      } catch (err) {


        console.error(

          '[GMAIL SCAN] Error:',

          err

        )


        if (
          err.status === 401
        ) {


          navigate(

            '/login?redirect=/dashboard',

            {
              replace: true
            }

          )


          return

        }


        if (
          err.status === 409
        ) {

          /*
           * BACKEND CONTRACT:
           *
           * The backend returns 409 when Google rejected our
           * stored refresh token with invalid_grant ("Token
           * has been expired or revoked") - see
           * GmailReauthRequiredException on the server. In
           * that case the server has ALREADY cleared the dead
           * tokens and marked the connection as disconnected
           * in the database.
           *
           * Reset local state to match, so the Gmail card
           * flips back to "Connect Gmail" instead of showing
           * a "Scan Gmail" button that will just fail forever
           * with the same raw Google error.
           */

          console.warn(
            '[GMAIL SCAN] Gmail reauthorization required - resetting connection state.'
          )


          setGmail({

            connected: false,

            email: null

          })


          setGmailMessage('')


          setGmailError(

            err.message ||

            'Your Gmail connection has expired or was revoked. Please reconnect Gmail.'

          )


          setScanningGmail(
            false
          )


          return

        }


        setGmailMessage('')


        setGmailError(

          err.message ||

          'Unable to scan Gmail.'

        )


      } finally {


        setScanningGmail(
          false
        )


        console.log(
          '=========================================='
        )

        console.log(
          '[GMAIL SCAN] Finished'
        )

        console.log(
          '=========================================='
        )

      }

    }


  // ==========================================================
  // DISCONNECT GMAIL
  // ==========================================================

  const handleDisconnectGmail =
    async () => {


      const confirmed =
        window.confirm(

          'Disconnect Gmail from Retainly? Previously detected subscriptions will remain in your dashboard.'

        )


      if (!confirmed) {

        return

      }


      try {


        setGmailError('')

        setGmailMessage('')


        await apiFetch(

          '/gmail/disconnect',

          {
            method: 'DELETE'
          }

        )


        setGmail({

          connected: false,

          email: null

        })


        setGmailMessage(

          'Gmail disconnected successfully.'

        )


      } catch (err) {


        console.error(

          'Disconnect Gmail error:',

          err

        )


        setGmailError(

          err.message ||

          'Unable to disconnect Gmail.'

        )

      }

    }


  // ==========================================================
  // STATEMENT UPLOAD
  // ==========================================================

  const handleUploadClick =
    () =>

      fileInputRef
        .current
        ?.click()


  const handleFileChange =
    async (e) => {


      const file =
        e.target.files?.[0]


      if (!file) {

        return

      }


      setUploading(true)

      setUploadError('')

      setUploadDone(false)

      setUploadProgress(0)


      try {


        console.log(
          '[STATEMENT] Uploading:',
          file.name
        )


        await uploadStatement(

          file,

          setUploadProgress

        )


        setUploadDone(true)


        await refreshSubscriptionData()


        console.log(
          '[STATEMENT] Upload and refresh complete.'
        )


      } catch (err) {


        console.error(

          'Statement upload error:',

          err

        )


        setUploadError(

          err.message ||

          'Upload failed. Please try a different file.'

        )


      } finally {


        setUploading(false)


        e.target.value = ''

      }

    }


  // ==========================================================
  // DERIVED VALUES
  // ==========================================================

  const catTotal =

    categories.reduce(

      (sum, category) =>

        sum +
        Number(
          category.value || 0
        ),

      0

    )


  const firstName =

    user?.name

      ? user.name
          .split(' ')[0]

      : ''


  const initials =

    user?.name

      ? user.name

          .split(' ')

          .slice(0, 2)

          .map(
            part =>
              part[0]
          )

          .join('')

          .toUpperCase()

      : '?'


  const nextRenewal =

    subscriptions

      .filter(
        subscription =>
          subscription.renewsOn
      )

      .sort(

        (a, b) =>

          String(
            a.renewsOn
          )
            .localeCompare(
              String(
                b.renewsOn
              )
            )

      )[0]


  // ==========================================================
  // JSX
  // ==========================================================

  return (

  <>

    <style>{`

      /* =====================================================
         PAGE
      ===================================================== */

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



      /* =====================================================
         NEW HOME-STYLE HEADER
      ===================================================== */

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


      /* LOGO */

      .brand-link {
        justify-self: start;

        display: inline-flex;

        align-items: center;

        gap: 11px;

        color: #15161A;

        text-decoration: none;

        font-size: 20px;

        font-weight: 800;

        letter-spacing: -0.03em;
      }


      .dash-page .logo,
.dash-page .foot-logo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 18px;
  letter-spacing: -0.02em;
}

.dash-page .logo-mark {
  position: relative;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: #15161A;
  display: inline-flex;
  flex-shrink: 0;
}

.dash-page .logo-mark span:nth-child(1) {
  width: 7px;
  height: 7px;
  border-radius: 2px;
  background: #CFF23A;
  position: absolute;
  top: 4px;
  left: 4px;
}

.dash-page .logo-mark span:nth-child(2) {
  width: 5px;
  height: 5px;
  border-radius: 2px;
  background: #8D6DF0;
  position: absolute;
  bottom: 4px;
  right: 4px;
}



      /* CENTER NAVIGATION */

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



      /* PROFILE */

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

      /* ==========================================
   RETAINLY LOGO — SAME AS HOME PAGE
========================================== */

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

.dash-page .brand-name {
  color: #15161A;
}

.dash-page .retainly-logo {
  position: relative;
  width: 40px;
  height: 38px;
  display: inline-block;
  flex-shrink: 0;
}

/* Purple background circle */

.dash-page .logo-back-circle {
  position: absolute;
  width: 29px;
  height: 29px;
  left: 0;
  top: 2px;
  background: #8D6DF0;
  border: 1.7px solid #15161A;
  border-radius: 50%;
}

/* Lime subscription card */

.dash-page .logo-card {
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

/* Card lines */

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

/* Checkmark circle */

.dash-page .logo-card-check {
  position: absolute;
  right: 3px;
  bottom: 2px;

  width: 12px;
  height: 12px;

  display: grid;
  place-items: center;

  background: #ffffff;
  border: 1.4px solid #15161A;
  border-radius: 50%;

  color: #15161A;
  font-size: 8px;
  font-weight: 900;
}

/* Small mint dot */

.dash-page .logo-dot {
  position: absolute;

  width: 8px;
  height: 8px;

  left: 2px;
  bottom: 1px;

  background: #8DE3D1;

  border: 1.5px solid #15161A;
  border-radius: 50%;
}

      /* =====================================================
         HERO
      ===================================================== */

      .dash-hero {
        padding: 52px 0 18px;

        display: grid;

        grid-template-columns: 1fr;

        gap: 28px;
      }


      .dash-hero h1 {
        font-size:
          clamp(32px,4vw,50px);

        font-weight: 800;

        letter-spacing: -.045em;

        margin: 0 0 8px;
      }


      .dash-hero .greet-sub {
        color: #6B6B70;

        font-size: 14.5px;

        margin: 0 0 24px;
      }


      .stat-row {
        display: flex;

        gap: 14px;

        flex-wrap: wrap;
      }


      .stat-chip {
        flex: 1;

        min-width: 150px;

        border:
          1.5px solid #15161A;

        border-radius: 4px;

        padding: 17px 18px;

        box-shadow:
          5px 5px 0 #15161A;
      }


      .stat-chip:nth-child(1) {
        background: #DDFF1F;
      }


      .stat-chip:nth-child(2) {
        background: #9A6BEA;
      }


      .stat-chip:nth-child(3) {
        background: #8DE3D1;
      }


      .stat-chip .k {
        font-size: 12.5px;

        color: #15161A;

        font-weight: 700;

        margin-bottom: 7px;
      }


      .stat-chip .v {
        font-size: 21px;

        font-weight: 800;

        color: #15161A;
      }


      .stat-chip .v.accent {
        color: #15161A;
      }



      /* =====================================================
         SECTION
      ===================================================== */

      section.dash-section {
        padding: 36px 0;
      }


      .sec-head {
        display: flex;

        align-items: baseline;

        justify-content:
          space-between;

        margin-bottom: 20px;
      }


      .sec-head h2 {
        font-size: 20px;

        font-weight: 800;

        margin: 0;
      }


      .sec-head .sec-sub {
        font-size: 13.5px;

        color: #77747B;
      }



      /* =====================================================
         CONNECT CARDS
      ===================================================== */

      .connect-grid {
        display: grid;

        grid-template-columns:
          1fr 1fr;

        gap: 18px;
      }


      .connect-card {
        border:
          1.5px solid #15161A;

        border-radius: 4px;

        padding: 24px;

        display: flex;

        flex-direction: column;

        gap: 14px;

        box-shadow:
          5px 5px 0 #15161A;

        transition:
          transform .2s,
          box-shadow .2s;
      }


      .connect-card:first-child {
        background: #9A6BEA;
      }


      .connect-card:nth-child(2) {
        background: #FF8A3D;
      }


      .connect-card:hover {
        transform:
          translate(-2px,-2px);

        box-shadow:
          8px 8px 0 #15161A;
      }


      .connect-icon {
        width: 46px;

        height: 46px;

        border-radius: 50%;

        border:
          1.5px solid #15161A;

        background: #FFFAF5 !important;

        display: flex;

        align-items: center;

        justify-content: center;
      }


      .connect-card h3 {
        font-size: 17px;

        margin: 0;

        font-weight: 800;
      }


      .connect-card p {
        font-size: 13.5px;

        color: #29272C;

        margin: 0;

        line-height: 1.6;

        flex: 1;
      }


      .connect-btn {
        align-self: flex-start;

        display: flex;

        align-items: center;

        justify-content: center;

        gap: 8px;

        border:
          1.5px solid #15161A;

        border-radius: 2px;

        padding:
          10px 18px;

        font-size: 13.5px;

        font-weight: 800;

        cursor: pointer;

        box-shadow:
          3px 3px 0 #15161A;
      }


      .connect-btn.lime,
      .connect-btn.done {
        background: #DDFF1F;

        color: #15161A;
      }


      .connect-btn.dark {
        background: #15161A;

        color: #FFFFFF;
      }


      .connect-btn.secondary {
        background: #8DE3D1;

        color: #15161A;
      }


      .connect-btn.disconnect {
        background: #FFFAF5;

        color: #15161A;
      }


      .connect-btn[disabled] {
        opacity: .6;

        cursor: not-allowed;
      }


      .gmail-actions {
        display: flex;

        gap: 9px;

        flex-wrap: wrap;
      }


      .gmail-success {
        padding: 10px 12px;

        background: #DDFF1F;

        color: #15161A;

        border:
          1.5px solid #15161A;

        border-radius: 2px;

        font-size: 12.5px;
      }


      .connect-error {
        color: #8E251C;

        font-size: 12.5px;

        font-weight: 600;
      }


      .connect-sub {
        font-size: 12px;

        color: #29272C;
      }


      .progress-track {
        height: 7px;

        background: #FFFAF5;

        border:
          1px solid #15161A;

        overflow: hidden;
      }


      .progress-fill {
        height: 100%;

        background: #CFF23A;

        transition:
          width .15s;
      }



      /* =====================================================
         SUBSCRIPTIONS
      ===================================================== */

      .sub-grid {
        display: grid;

        grid-template-columns:
          repeat(3,1fr);

        gap: 16px;
      }


      .sub-card {
        background: #FFFAF5;

        border:
          1.5px solid #15161A;

        border-radius: 4px;

        padding: 18px;

        box-shadow:
          5px 5px 0 #15161A;

        transition:
          transform .2s,
          box-shadow .2s;
      }


      .sub-card:nth-child(4n+2) {
        background: #E8DCFF;
      }


      .sub-card:nth-child(4n+3) {
        background: #D8F7EF;
      }


      .sub-card:nth-child(4n+4) {
        background: #FFF0DF;
      }


      .sub-card:hover {
        transform:
          translate(-2px,-2px);

        box-shadow:
          8px 8px 0 #15161A;
      }


      .sub-top {
        display: flex;

        align-items: center;

        gap: 11px;

        margin-bottom: 14px;
      }


      .sub-badge {
        width: 38px;

        height: 38px;

        border-radius: 50%;

        border:
          1.5px solid #15161A;

        background: #DDFF1F !important;

        color: #15161A;

        display: flex;

        align-items: center;

        justify-content: center;

        font-weight: 800;

        font-size: 13px;
      }


      .sub-name {
        font-size: 14.5px;

        font-weight: 800;
      }


      .sub-plan {
        font-size: 12px;

        color: #77747B;
      }


      .sub-amount {
        font-size: 21px;

        font-weight: 800;

        margin-bottom: 4px;
      }


      .sub-renew {
        font-size: 12.5px;

        color: #77747B;

        margin-bottom: 12px;
      }


      .sub-status {
        display: inline-flex;

        align-items: center;

        gap: 6px;

        padding: 5px 10px;

        border:
          1px solid #15161A;

        border-radius: 2px;

        font-size: 11.5px;

        font-weight: 800;
      }


      .sub-status.active {
        background: #DDFF1F;

        color: #15161A;
      }


      .sub-status.renewing {
        background: #9A6BEA;

        color: #15161A;
      }


      .sub-status.price-hike {
        background: #FF8A3D;

        color: #15161A;
      }


      .sub-status.unused {
        background: #8DE3D1;

        color: #15161A;
      }


      .sub-status .dot {
        width: 5px;

        height: 5px;

        border-radius: 50%;

        background: currentColor;
      }


      .sub-price-hike-note {
        font-size: 11.5px;

        font-weight: 700;

        color: #8E251C;

        margin-top: 6px;
      }



      /* =====================================================
         ANALYTICS
      ===================================================== */

      .analytics-grid {
        display: grid;

        grid-template-columns:
          1.15fr .85fr;

        gap: 20px;
      }


      .panel {
        background: #FFFAF5;

        border:
          1.5px solid #15161A;

        border-radius: 4px;

        padding: 24px;

        box-shadow:
          5px 5px 0 #15161A;
      }


      .analytics-grid
      .panel:last-child {
        background: #E8DCFF;
      }


      .panel h3 {
        font-size: 15px;

        font-weight: 800;

        margin: 0 0 18px;
      }


      .bar-chart {
        display: flex;

        flex-direction: column;

        gap: 14px;
      }


      .bar-row {
        display: grid;

        grid-template-columns:
          108px 1fr 66px;

        align-items: center;

        gap: 12px;
      }


      .bar-label {
        font-size: 12.5px;

        font-weight: 700;
      }


      .bar-track {
        height: 9px;

        background: #FFFAF5;

        border:
          1px solid #15161A;

        overflow: hidden;
      }


      .bar-fill {
        height: 100%;
      }


      .bar-value {
        font-size: 12.5px;

        font-weight: 800;

        text-align: right;
      }


      .donut-wrap {
        display: flex;

        flex-direction: column;

        align-items: center;

        gap: 18px;
      }


      .donut {
        width: 168px;

        height: 168px;

        border-radius: 50%;

        border:
          1.5px solid #15161A;

        position: relative;
      }


      .donut::after {
        content: "";

        position: absolute;

        inset: 26px;

        background: #E8DCFF;

        border:
          1.5px solid #15161A;

        border-radius: 50%;
      }


      .donut-center {
        position: absolute;

        inset: 0;

        z-index: 2;

        display: flex;

        flex-direction: column;

        align-items: center;

        justify-content: center;
      }


      .donut-center strong {
        font-size: 18px;

        font-weight: 800;
      }


      .donut-center span {
        font-size: 11px;

        color: #66646A;
      }


      .legend {
        display: flex;

        flex-wrap: wrap;

        justify-content: center;

        gap: 10px 18px;
      }


      .legend-item {
        display: flex;

        align-items: center;

        gap: 7px;

        font-size: 12.5px;

        font-weight: 700;
      }


      .legend-swatch {
        width: 9px;

        height: 9px;

        border:
          1px solid #15161A;
      }



      /* =====================================================
         SKELETON / EMPTY / ERROR
      ===================================================== */

      .skeleton {
        background:
          linear-gradient(
            90deg,
            #EFEEE9 25%,
            #F6F5F1 37%,
            #EFEEE9 63%
          );

        background-size:
          400% 100%;

        animation:
          shimmer 1.4s ease infinite;
      }


      @keyframes shimmer {

        0% {
          background-position:
            100% 0;
        }

        100% {
          background-position:
            0 0;
        }

      }


      .empty-state {
        background: #FFFAF5;

        border:
          1.5px solid #15161A;

        border-radius: 4px;

        padding: 40px 24px;

        text-align: center;

        box-shadow:
          5px 5px 0 #15161A;

        color: #6B6B70;
      }


      .empty-state h4 {
        color: #15161A;

        margin: 10px 0 6px;
      }


      .empty-state p {
        margin: 0;

        font-size: 13.5px;
      }


      .error-banner {
        display: flex;

        gap: 9px;

        background: #FFD8D4;

        border:
          1.5px solid #15161A;

        color: #8E251C;

        padding: 12px 16px;

        margin: 24px 0;

        box-shadow:
          4px 4px 0 #15161A;
      }


      .error-banner button {
        margin-left: auto;

        background: #FFFAF5;

        border:
          1px solid #15161A;

        padding: 6px 12px;

        font-weight: 700;

        cursor: pointer;
      }



      /* =====================================================
         NEW LIGHT PURPLE FOOTER
      ===================================================== */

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
          footerFloat 9s ease-in-out infinite;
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


      .footer-brand-link {
        display: inline-flex;

        align-items: center;

        gap: 11px;

        color: #15161A;

        text-decoration: none;

        font-size: 20px;

        font-weight: 900;

        margin-bottom: 16px;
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

        transition:
          transform .18s ease;
      }


      .footer-links a:hover {
        transform:
          translateX(4px);
      }


      .clarity-card {
        background:
          rgba(255,255,255,.42);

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


      .footer-status {
        display: flex;

        align-items: center;

        gap: 7px;

        color: #15161A;

        font-weight: 700;
      }


      .footer-status-dot {
        width: 8px;

        height: 8px;

        background: #CFF23A;

        border:
          1px solid #15161A;

        border-radius: 50%;

        animation:
          statusPulse 2s ease infinite;
      }


      @keyframes statusPulse {

        50% {
          transform:
            scale(1.35);
        }

      }



      /* =====================================================
         RESPONSIVE
      ===================================================== */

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


        .connect-grid,
        .analytics-grid {
          grid-template-columns: 1fr;
        }


        .sub-grid {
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

      }


      @media (
        max-width: 560px
      ) {

        .dash-page .wrap {
          padding:
            0 18px;
        }


        .brand-link {
          font-size: 18px;
        }


        .retainly-logo-art {
          width: 36px;

          height: 36px;
        }


        .sub-grid {
          grid-template-columns: 1fr;
        }


        .sec-head {
          align-items:
            flex-start;

          flex-direction: column;

          gap: 5px;
        }


        .gmail-actions {
          flex-direction: column;

          align-items: stretch;
        }


        .gmail-actions
        .connect-btn {
          width: 100%;
        }


        .footer-inner {
          padding:
            44px 18px 24px;
        }


        .footer-grid {
          grid-template-columns: 1fr;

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


      {/* =====================================================
          HEADER
      ===================================================== */}

      <header className="dash-header">

  <div className="wrap">

    <div className="dash-header-inner">

      {/* EXACT LOGO FROM HOME PAGE */}

      <Link
  className="brand"
  to="/"
>
  <RetainlyLogo />

  <span className="brand-name">
    Retainly
  </span>
</Link>


      {/* CENTER NAVIGATION */}

      <nav className="dashboard-nav">

        <Link
          to="/dashboard"
          className="active"
        >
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

      </nav>


      {/* ENHANCED PROFILE — NO SEARCH ICON */}

      <Link
        to="/profile"
        className="header-profile"
      >

        <span className="profile-avatar-wrap">

          <span className="profile-avatar">

            {loading
              ? ''
              : initials
            }

          </span>

          <span className="profile-status"></span>

        </span>


        <span className="profile-copy">

          <span className="profile-name">

            {loading
              ? ''
              : firstName || 'Account'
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



      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="main-content">

        <div className="wrap">


          {error && (

            <div className="error-banner">

              <span>
                {error}
              </span>

              <button
                type="button"
                onClick={loadData}
              >
                Retry
              </button>

            </div>

          )}



          {/* HERO */}

          <div className="dash-hero">

            <div>

              {loading ? (

                <>

                  <SkeletonBlock
                    height={38}
                    width={280}
                    radius={4}
                    style={{
                      marginBottom: 12
                    }}
                  />

                  <SkeletonBlock
                    height={14}
                    width={340}
                    radius={4}
                    style={{
                      marginBottom: 24
                    }}
                  />

                </>

              ) : (

                <>

                  <h1>

                    Welcome back

                    {firstName
                      ? `, ${firstName}`
                      : ''
                    }

                  </h1>

                  <p className="greet-sub">

                    Here's what's happening
                    across your subscriptions
                    this month.

                  </p>

                </>

              )}


              <div className="stat-row">


                <div className="stat-chip">

                  <div className="k">
                    Monthly spend
                  </div>

                  <div className="v">

                    {loading

                      ? (

                        <SkeletonBlock
                          height={21}
                          width={90}
                        />

                      )

                      : formatINR(
                          totalSpend
                        )
                    }

                  </div>

                </div>


                <div className="stat-chip">

                  <div className="k">
                    Active subscriptions
                  </div>

                  <div className="v">

                    {loading

                      ? (

                        <SkeletonBlock
                          height={21}
                          width={40}
                        />

                      )

                      : subscriptions.length
                    }

                  </div>

                </div>


                <div className="stat-chip">

                  <div className="k">
                    Next renewal
                  </div>

                  <div className="v accent">

                    {loading

                      ? (

                        <SkeletonBlock
                          height={21}
                          width={80}
                        />

                      )

                      : nextRenewal

                        ? `${nextRenewal.name} · ${
                            formatDate(
                              nextRenewal.renewsOn
                            )
                          }`

                        : '—'
                    }

                  </div>

                </div>

              </div>

            </div>

          </div>



          {/* =================================================
              CONNECT ACCOUNTS
          ================================================= */}

          <section className="dash-section">

            <div className="sec-head">

              <h2>
                Connect your accounts
              </h2>

              <span className="sec-sub">
                More sources, better detection
              </span>

            </div>


            <div className="connect-grid">


              {/* GMAIL */}

              <div className="connect-card">

                <div className="connect-icon">

                  <svg
                    width="22"
                    height="16"
                    viewBox="0 0 22 16"
                    fill="none"
                  >

                    <rect
                      x="1"
                      y="1"
                      width="20"
                      height="14"
                      rx="2"
                      stroke="#15161A"
                      strokeWidth="1.5"
                    />

                    <path
                      d="M1.5 2 11 9l9.5-7"
                      stroke="#15161A"
                      strokeWidth="1.5"
                    />

                  </svg>

                </div>


                <h3>

                  {gmail.connected
                    ? 'Gmail connected'
                    : 'Connect Gmail'
                  }

                </h3>


                <p>

                  {gmail.connected

                    ? 'Gmail is connected. Scan your receipts and renewal emails to detect recurring subscriptions.'

                    : 'We scan for receipts and renewal emails to auto-detect every recurring charge — read-only, revocable anytime.'
                  }

                </p>


                {gmailMessage && (

                  <div className="gmail-success">

                    {gmailMessage}

                  </div>

                )}


                {gmailError && (

                  <div className="connect-error">

                    {gmailError}

                  </div>

                )}


                {!gmail.connected ? (

                  <button

                    type="button"

                    className="connect-btn lime"

                    disabled={
                      loading ||
                      connectingGmail
                    }

                    onClick={
                      handleConnectGmail
                    }

                  >

                    {connectingGmail
                      ? 'Connecting…'
                      : 'Connect Gmail'
                    }

                  </button>

                ) : (

                  <div className="gmail-actions">

                    <button

                      type="button"

                      className="connect-btn done"

                      disabled

                    >

                      ✓

                      {gmail.email

                        ? `Connected · ${gmail.email}`

                        : 'Connected'
                      }

                    </button>


                    <button

                      type="button"

                      className="connect-btn secondary"

                      disabled={
                        scanningGmail
                      }

                      onClick={
                        handleScanGmail
                      }

                    >

                      {scanningGmail
                        ? 'Scanning Gmail…'
                        : 'Scan Gmail'
                      }

                    </button>


                    <button

                      type="button"

                      className="connect-btn disconnect"

                      disabled={
                        scanningGmail
                      }

                      onClick={
                        handleDisconnectGmail
                      }

                    >

                      Disconnect

                    </button>

                  </div>

                )}

              </div>



              {/* BANK STATEMENT */}

              <div className="connect-card">

                <div className="connect-icon">

                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                  >

                    <path
                      d="M10 13V3M10 3l-4 4M10 3l4 4"
                      stroke="#15161A"
                      strokeWidth="1.5"
                    />

                    <path
                      d="M2 14v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                      stroke="#15161A"
                      strokeWidth="1.5"
                    />

                  </svg>

                </div>


                <h3>
                  Upload bank statements
                </h3>


                <p>

                  Don't use Gmail for receipts?
                  Upload a PDF or CSV statement
                  and we'll match recurring
                  charges directly.

                </p>


                <input

                  ref={fileInputRef}

                  type="file"

                  accept=".pdf,.csv"

                  style={{
                    display: 'none'
                  }}

                  onChange={
                    handleFileChange
                  }

                />


                {uploading ? (

                  <div
                    style={{
                      width: '100%'
                    }}
                  >

                    <div className="progress-track">

                      <div

                        className="progress-fill"

                        style={{
                          width:
                            `${uploadProgress}%`
                        }}

                      />

                    </div>

                    <div
                      className="connect-sub"
                      style={{
                        marginTop: 7
                      }}
                    >

                      Uploading…
                      {' '}
                      {uploadProgress}%

                    </div>

                  </div>

                ) : uploadDone ? (

                  <button

                    type="button"

                    className="connect-btn done"

                    onClick={
                      handleUploadClick
                    }

                  >

                    ✓ Statement uploaded

                  </button>

                ) : (

                  <button

                    type="button"

                    className="connect-btn dark"

                    disabled={loading}

                    onClick={
                      handleUploadClick
                    }

                  >

                    Upload statement

                  </button>

                )}


                {uploadError && (

                  <span className="connect-error">

                    {uploadError}

                  </span>

                )}

              </div>

            </div>

          </section>



          {/* =================================================
              SUBSCRIPTIONS
          ================================================= */}

          <section className="dash-section">

            <div className="sec-head">

              <h2>
                Your subscriptions
              </h2>

              <span className="sec-sub">

                {loading
                  ? ''
                  : `${subscriptions.length} detected · ${formatINR(totalSpend)}/mo`
                }

              </span>

            </div>


            {loading ? (

              <div className="sub-grid">

                {Array.from({
                  length: 6
                }).map(
                  (_, i) => (

                    <div
                      className="sub-card"
                      key={i}
                    >

                      <SkeletonBlock
                        height={120}
                      />

                    </div>

                  )
                )}

              </div>

            ) : subscriptions.length === 0 ? (

              <div className="empty-state">

                <h4>
                  No subscriptions detected yet
                </h4>

                <p>

                  Connect Gmail or upload
                  a bank statement above and
                  we'll surface every recurring
                  charge here.

                </p>

              </div>

            ) : (

              <div className="sub-grid">

                {subscriptions.map(
                  s => (

                    <div

                      className="sub-card"

                      key={
                        s.id ||
                        `${s.name}-${s.source}`
                      }

                    >

                      <div className="sub-top">

                        <div className="sub-badge">

                          {s.initial ||
                           s.name?.[0] ||
                           '?'
                          }

                        </div>


                        <div>

                          <div className="sub-name">

                            {s.name ||
                             'Unknown subscription'
                            }

                          </div>

                          <div className="sub-plan">

                            {s.plan

                              ? `${s.plan}${
                                  s.billingCycle
                                    ? ` · ${s.billingCycle}`
                                    : ''
                                }`

                              : s.billingCycle || ''
                            }

                          </div>

                        </div>

                      </div>


                      <div className="sub-amount">

                        {s.amount != null
                          ? formatINR(s.amount)
                          : '—'
                        }

                        {s.amount != null && (

                          <span
                            style={{
                              fontSize: 12,
                              marginLeft: 2,
                              fontWeight: 600
                            }}
                          >

                            {formatBillingSuffix(
                              s.billingCycle
                            )}

                          </span>

                        )}

                      </div>


                      <div className="sub-renew">

                        {s.renewsOn

                          ? `Renews ${formatDate(
                              s.renewsOn
                            )}`

                          : 'No renewal date on file'
                        }

                      </div>


                      <span

                        className={
                          `sub-status ${
                            s.status ||
                            'active'
                          }`
                        }

                      >

                        <span className="dot" />

                        {
                          STATUS_LABEL[
                            s.status
                          ]

                          ||

                          s.status

                          ||

                          'Active'
                        }

                      </span>

                      {s.status === 'price-hike' &&
                        s.previousAmount != null && (

                        <div className="sub-price-hike-note">

                          Price increased from{' '}
                          {formatINR(s.previousAmount)}{' '}
                          to {formatINR(s.amount)}

                        </div>

                      )}

                    </div>

                  )
                )}

              </div>

            )}

          </section>



          {/* =================================================
              ANALYTICS
          ================================================= */}

          <section
            className="dash-section"
            id="analytics"
          >

            <div className="sec-head">

              <h2>
                Spending analytics
              </h2>

              <span className="sec-sub">
                By category, this month
              </span>

            </div>


            {loading ? (

              <div className="analytics-grid">

                <div className="panel">

                  <SkeletonBlock
                    height={160}
                  />

                </div>

                <div className="panel">

                  <SkeletonBlock
                    height={160}
                  />

                </div>

              </div>

            ) : categories.length === 0 ? (

              <div className="empty-state">

                <h4>
                  No analytics yet
                </h4>

                <p>

                  Once we detect subscriptions,
                  spending by category will
                  show up here.

                </p>

              </div>

            ) : (

              <div className="analytics-grid">


                <div className="panel">

                  <h3>
                    Spend by category
                  </h3>

                  <BarChart
                    categories={categories}
                  />

                </div>


                <div className="panel">

                  <h3>
                    Category breakdown
                  </h3>


                  <div className="donut-wrap">

                    <div

                      className="donut"

                      style={{

                        background:
                          buildConicGradient(
                            categories,
                            catTotal
                          )

                      }}

                    >

                      <div className="donut-center">

                        <strong>

                          {formatINR(
                            catTotal
                          )}

                        </strong>

                        <span>
                          total / mo
                        </span>

                      </div>

                    </div>


                    <div className="legend">

                      {categories.map(
                        (c, i) => (

                          <div
                            className="legend-item"
                            key={i}
                          >

                            <span

                              className="legend-swatch"

                              style={{
                                background:
                                  c.color
                              }}

                            />

                            {c.label}

                          </div>

                        )
                      )}

                    </div>

                  </div>

                </div>

              </div>

            )}

          </section>


          {/* Alerts anchor for header navigation */}

          <div id="alerts" />

        </div>

      </main>



      {/* =====================================================
          NEW HOME-STYLE FOOTER
      ===================================================== */}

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



            {/* PRODUCT */}

            <div>

              <h5 className="footer-title">
                Links
              </h5>

              <div className="footer-links">

                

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
                  so forgotten subscriptions
                  are easier to spot before
                  they cost you again.

                </p>

              </div>

            </div>

          </div>



          <div className="footer-bottom">

            <span>

              © {new Date().getFullYear()}
              {' '}
              Retainly.
              {' '}
              All rights reserved.

            </span>


            

          </div>

        </div>

      </footer>

    </div>

  </>

)      

}
