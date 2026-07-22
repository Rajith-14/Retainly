import {
  useEffect,
  useMemo,
  useState,
  useCallback
} from 'react'

import {
  Link,
  useNavigate
} from 'react-router-dom'

import {
  getCurrentUser
} from '../api/auth'

import {
  getSubscriptions,
  getAnalytics
} from '../api/subscriptions'


// ============================================================
// BUDGET STORAGE (client-side only — no backend endpoint for
// budget yet, so it is persisted per-browser in localStorage.
// Swap this for a real /api/profile/budget call once one
// exists; the get/set surface below is deliberately tiny so
// that swap only touches these two functions.)
// ============================================================

const BUDGET_STORAGE_KEY = 'retainly_monthly_budget'

function readStoredBudget() {

  try {

    const raw = window.localStorage.getItem(
      BUDGET_STORAGE_KEY
    )

    const value = Number(raw)

    return Number.isFinite(value) && value > 0
      ? value
      : null

  } catch (err) {

    return null

  }

}

function writeStoredBudget(value) {

  try {

    window.localStorage.setItem(
      BUDGET_STORAGE_KEY,
      String(value)
    )

  } catch (err) {

    // Storage unavailable (private mode, etc.) — the budget
    // still works for this session via React state.
  }

}


function removeStoredBudget() {

  try {

    window.localStorage.removeItem(BUDGET_STORAGE_KEY)

  } catch (err) {

    // Storage unavailable — React state is still reset.
  }

}


// ============================================================
// PRICE HISTORY STORAGE (client-side only — used to detect
// price hikes by comparing each subscription's amount against
// the amount we saw the last time this page loaded. Keyed by
// subscription id, falling back to name if no id is present.)
// ============================================================

const PRICE_HISTORY_KEY = 'retainly_price_history'

function readPriceHistory() {

  try {

    const raw = window.localStorage.getItem(PRICE_HISTORY_KEY)

    const parsed = raw ? JSON.parse(raw) : {}

    return parsed && typeof parsed === 'object' ? parsed : {}

  } catch (err) {

    return {}

  }

}

function writePriceHistory(history) {

  try {

    window.localStorage.setItem(
      PRICE_HISTORY_KEY,
      JSON.stringify(history)
    )

  } catch (err) {

    // Storage unavailable — price-hike detection just won't
    // persist across sessions this time.
  }

}

function priceHistoryKeyFor(sub) {

  return String(sub.id ?? sub._id ?? sub.name ?? '')

}

// Compares fresh subscriptions against the last-seen amounts
// in localStorage and returns the ones whose price went up.
function detectPriceHikes(subs) {

  const history = readPriceHistory()

  const nextHistory = { ...history }

  const hikes = []

  subs.forEach(s => {

    const key = priceHistoryKeyFor(s)

    if (!key) return

    const currentAmount = Number(s.amount || 0)

    const previousAmount = history[key]

    if (

      typeof previousAmount === 'number' &&

      currentAmount > previousAmount

    ) {

      const delta = currentAmount - previousAmount

      hikes.push({

        ...s,

        previousAmount,

        newAmount: currentAmount,

        delta,

        percent:
          previousAmount > 0
            ? Math.round((delta / previousAmount) * 100)
            : null

      })

    }

    nextHistory[key] = currentAmount

  })

  writePriceHistory(nextHistory)

  return hikes.sort((a, b) => b.delta - a.delta)

}


// ============================================================
// GRID / PALETTE
// ============================================================

const CATEGORY_FALLBACK_COLORS = [
  '#CFF23A',
  '#8D6DF0',
  '#8DE3D1',
  '#FF8A3D',
  '#9A6BEA',
  '#DCDAD3'
]

const STATUS_META = {

  active: {
    label: 'Active',
    color: '#DDFF1F'
  },

  renewing: {
    label: 'Renews soon',
    color: '#9A6BEA'
  },

  'price-hike': {
    label: 'Price increased',
    color: '#FF8A3D'
  },

  unused: {
    label: 'Rarely used',
    color: '#8DE3D1'
  }

}


// ============================================================
// FORMAT HELPERS
// ============================================================

function formatINR(value) {

  const number = Number(value || 0)

  return `₹${number.toLocaleString(
    'en-IN',
    { maximumFractionDigits: 2 }
  )}`

}

function formatBillingSuffix(billingCycle) {

  if (!billingCycle) return '/mo'

  const cycle = String(billingCycle).trim().toLowerCase()

  switch (cycle) {

    case 'weekly': return '/week'
    case 'monthly': return '/mo'
    case 'bi-monthly':
    case 'bimonthly': return '/2 mo'
    case 'quarterly': return '/3 mo'
    case 'half-yearly':
    case 'half yearly': return '/6 mo'
    case 'yearly':
    case 'annual':
    case 'annually': return '/yr'
    default: return ''

  }

}

function formatDate(dateValue) {

  if (!dateValue) return null

  const date = new Date(`${dateValue}T00:00:00`)

  if (Number.isNaN(date.getTime())) return dateValue

  return date.toLocaleDateString(
    'en-IN',
    { month: 'short', day: 'numeric' }
  )

}

function daysUntil(dateValue) {

  if (!dateValue) return null

  const target = new Date(`${dateValue}T00:00:00`)

  if (Number.isNaN(target.getTime())) return null

  const now = new Date()

  now.setHours(0, 0, 0, 0)

  return Math.round(
    (target.getTime() - now.getTime()) /
    (1000 * 60 * 60 * 24)
  )

}


// ============================================================
// SHARED CHART PIECES
// ============================================================

function truncateLabel(label, max = 10) {

  const text = String(label ?? '')

  return text.length > max
    ? `${text.slice(0, max - 1)}…`
    : text

}

// Gradient columns with rounded tops — used wherever a flat
// horizontal bar list used to be, e.g. "By category".
function VerticalBarChart({ rows }) {

  const max = Math.max(
    ...rows.map(r => Number(r.value || 0)),
    1
  )

  const barWidth = 36
  const gap = 26
  const chartHeight = 150
  const width = rows.length * (barWidth + gap) + gap

  return (

    <div className="ins-vbar-wrap">

      <svg

        className="ins-vbar"

        viewBox={`0 0 ${width} ${chartHeight + 54}`}

        xmlns="http://www.w3.org/2000/svg"

        preserveAspectRatio="xMidYMid meet"

      >

        <defs>

          {rows.map((r, i) => (

            <linearGradient

              id={`vbar-grad-${i}`}

              key={i}

              x1="0"

              y1="0"

              x2="0"

              y2="1"

            >

              <stop offset="0%" stopColor={r.color} />

              <stop
                offset="100%"
                stopColor={darkenColor(r.color, 0.22)}
              />

            </linearGradient>

          ))}

        </defs>

        {rows.map((r, i) => {

          const barHeight = Math.max(

            (Number(r.value || 0) / max) * chartHeight,

            4

          )

          const x = gap + i * (barWidth + gap)

          const y = chartHeight - barHeight

          return (

            <g key={i}>

              <rect

                x={x}

                y={y}

                width={barWidth}

                height={barHeight}

                rx={9}

                fill={`url(#vbar-grad-${i})`}

                stroke="#15161A"

                strokeWidth="1.3"

              >

                <title>
                  {r.label}: {r.displayValue ?? r.value}
                </title>

              </rect>

              <text

                x={x + barWidth / 2}

                y={y - 9}

                textAnchor="middle"

                fontSize="10.5"

                fontWeight="800"

                fill="#15161A"

              >

                {r.displayValue ?? r.value}

              </text>

              <text

                x={x + barWidth / 2}

                y={chartHeight + 20}

                textAnchor="middle"

                fontSize="10"

                fontWeight="700"

                fill="#66646A"

              >

                {truncateLabel(r.label)}

              </text>

            </g>

          )

        })}

      </svg>

    </div>

  )

}

// Concentric partial rings, one per row, sized by share of
// the total — used for "By billing cycle" instead of bars.
function RadialRingsChart({ rows }) {

  const total =

    rows.reduce(
      (sum, r) => sum + Number(r.value || 0),
      0
    ) || 1

  const cx = 100
  const cy = 100
  const baseRadius = 26
  const ringGap = 15
  const strokeWidth = 11

  return (

    <div className="ins-radial-wrap">

      <svg

        className="ins-radial"

        viewBox="0 0 200 200"

        xmlns="http://www.w3.org/2000/svg"

      >

        {rows.map((r, i) => (

          <circle

            key={`track-${i}`}

            cx={cx}

            cy={cy}

            r={baseRadius + i * ringGap}

            fill="none"

            stroke="#EFEEE9"

            strokeWidth={strokeWidth}

          />

        ))}

        {rows.map((r, i) => {

          const radius = baseRadius + i * ringGap

          const circumference = 2 * Math.PI * radius

          const fraction =
            Number(r.value || 0) / total

          const dash = circumference * fraction

          return (

            <circle

              key={`fg-${i}`}

              cx={cx}

              cy={cy}

              r={radius}

              fill="none"

              stroke={r.color}

              strokeWidth={strokeWidth}

              strokeLinecap="round"

              strokeDasharray={
                `${dash} ${circumference - dash}`
              }

              transform={`rotate(-90 ${cx} ${cy})`}

            >

              <title>
                {r.label}: {r.displayValue ?? r.value}
              </title>

            </circle>

          )

        })}

      </svg>

      <div className="ins-legend">

        {rows.map((r, i) => (

          <div className="ins-legend-item" key={i}>

            <span
              className="ins-legend-swatch"
              style={{ background: r.color }}
            />

            {r.label}

            <span className="ins-stacked-legend-value">
              {r.displayValue ?? r.value}
            </span>

          </div>

        ))}

      </div>

    </div>

  )

}

// Circles sized by value — a friendlier alternative to a
// bar list for a short "top N" ranking.
function BubbleChart({ rows }) {

  const max = Math.max(
    ...rows.map(r => Number(r.value || 0)),
    1
  )

  return (

    <div className="ins-bubble-grid">

      {rows.map((r, i) => {

        const t = Math.sqrt(
          Number(r.value || 0) / max
        )

        const size = 54 + t * 62

        return (

          <div

            className="ins-bubble"

            key={i}

            style={{

              width: size,

              height: size,

              background: r.color

            }}

            title={`${r.label}: ${r.displayValue ?? r.value}`}

          >

            <span className="ins-bubble-label">
              {truncateLabel(r.label, 11)}
            </span>

            <span className="ins-bubble-value">
              {r.displayValue ?? r.value}
            </span>

          </div>

        )

      })}

    </div>

  )

}

function darkenColor(hex, amount = 0.28) {

  const clean = String(hex || '').replace('#', '')

  if (clean.length !== 6) return hex

  const num = parseInt(clean, 16)

  const r = Math.max(0, Math.floor(((num >> 16) & 255) * (1 - amount)))
  const g = Math.max(0, Math.floor(((num >> 8) & 255) * (1 - amount)))
  const b = Math.max(0, Math.floor((num & 255) * (1 - amount)))

  return `#${[r, g, b]
    .map(c => c.toString(16).padStart(2, '0'))
    .join('')}`

}

// Point on an ellipse for a given angle, where 0deg is the top
// (12 o'clock) and angles increase clockwise.
function ellipsePoint(cx, cy, rx, ry, angleDeg) {

  const rad = ((angleDeg - 90) * Math.PI) / 180

  return {
    x: cx + rx * Math.cos(rad),
    y: cy + ry * Math.sin(rad)
  }

}

// Clips an [start,end] angle range down to whatever part of it
// falls on the near/front side of the ellipse (90deg-270deg,
// i.e. the lower half as drawn on screen) — that's the only
// part of a 3D pie slice that needs a visible "wall".
function clipToFrontArc(start, end) {

  const from = Math.max(start, 90)
  const to = Math.min(end, 270)

  return from < to ? [from, to] : null

}

function Pie3DChart({ slices, total, centerLabel, centerSub }) {

  const cx = 110
  const cy = 92
  const rx = 100
  const ry = 62
  const depth = 22

  let acc = 0

  const wedges = slices.map((s) => {

    const startAngle = total ? (acc / total) * 360 : 0

    acc += Number(s.value || 0)

    const endAngle = total ? (acc / total) * 360 : 0

    return { ...s, startAngle, endAngle }

  })

  return (

    <div className="ins-donut-wrap">

      <svg

        className="ins-pie3d"

        viewBox={`0 0 220 ${cy + ry + depth + 12}`}

        xmlns="http://www.w3.org/2000/svg"

      >

        {/* base shadow ellipse, gives the pie a floor */}

        <ellipse

          cx={cx}

          cy={cy + depth}

          rx={rx}

          ry={ry}

          fill="#DAD6CC"

          stroke="#15161A"

          strokeWidth="1.5"

        />

        {/* front-facing side walls, one per wedge */}

        {wedges.map((w, i) => {

          const front = clipToFrontArc(w.startAngle, w.endAngle)

          if (!front) return null

          const [s, e] = front

          const p1 = ellipsePoint(cx, cy, rx, ry, s)
          const p2 = ellipsePoint(cx, cy, rx, ry, e)
          const p1d = { x: p1.x, y: p1.y + depth }
          const p2d = { x: p2.x, y: p2.y + depth }

          const largeArc = e - s > 180 ? 1 : 0

          const path = [

            `M ${p1.x} ${p1.y}`,
            `A ${rx} ${ry} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
            `L ${p2d.x} ${p2d.y}`,
            `A ${rx} ${ry} 0 ${largeArc} 0 ${p1d.x} ${p1d.y}`,
            'Z'

          ].join(' ')

          return (

            <path

              key={`wall-${i}`}

              d={path}

              fill={darkenColor(w.color)}

              stroke="#15161A"

              strokeWidth="1.2"

            />

          )

        })}

        {/* top face wedges */}

        {wedges.map((w, i) => {

          const p1 = ellipsePoint(cx, cy, rx, ry, w.startAngle)
          const p2 = ellipsePoint(cx, cy, rx, ry, w.endAngle)

          const largeArc =
            w.endAngle - w.startAngle > 180 ? 1 : 0

          const path = [

            `M ${cx} ${cy}`,
            `L ${p1.x} ${p1.y}`,
            `A ${rx} ${ry} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
            'Z'

          ].join(' ')

          return (

            <path

              key={`top-${i}`}

              d={path}

              fill={w.color}

              stroke="#15161A"

              strokeWidth="1.2"

            />

          )

        })}

      </svg>

      <div className="ins-pie3d-total">

        <strong>{centerLabel}</strong>

        <span>{centerSub}</span>

      </div>

      <div className="ins-legend">

        {slices.map((s, i) => (

          <div className="ins-legend-item" key={i}>

            <span
              className="ins-legend-swatch"
              style={{ background: s.color }}
            />

            {s.label}

          </div>

        ))}

      </div>

    </div>

  )

}

// A single bar split into proportional, color-coded segments —
// used where a full pie is overkill but a plain list of bars
// doesn't show the "share of whole" relationship either.
function StackedBarChart({ rows }) {

  const total = rows.reduce(
    (sum, r) => sum + Number(r.value || 0),
    0
  ) || 1

  return (

    <div className="ins-stacked-chart">

      <div className="ins-stacked-track">

        {rows.map((r, i) => (

          <div

            key={i}

            className="ins-stacked-segment"

            style={{

              width: `${(Number(r.value || 0) / total) * 100}%`,

              background: r.color

            }}

            title={`${r.label}: ${r.displayValue ?? r.value}`}

          />

        ))}

      </div>

      <div className="ins-stacked-legend">

        {rows.map((r, i) => (

          <div className="ins-legend-item" key={i}>

            <span
              className="ins-legend-swatch"
              style={{ background: r.color }}
            />

            {r.label}

            <span className="ins-stacked-legend-value">
              {r.displayValue ?? r.value}
            </span>

          </div>

        ))}

      </div>

    </div>

  )

}


function HorizontalBarChart({ rows }) {
  const safeRows = Array.isArray(rows) ? rows : []
  const max = Math.max(...safeRows.map(r => Number(r.value || 0)), 1)

  return (
    <div className="clean-bars">
      {safeRows.map((row, index) => {
        const value = Number(row.value || 0)
        const width = Math.max((value / max) * 100, value > 0 ? 4 : 0)

        return (
          <div className="clean-bar-row" key={`${row.label}-${index}`}>
            <div className="clean-bar-head">
              <span className="clean-bar-label">{row.label}</span>
              <span className="clean-bar-value">
                {row.displayValue ?? row.value}
              </span>
            </div>

            <div className="clean-bar-track">
              <div
                className="clean-bar-fill"
                style={{
                  width: `${width}%`,
                  background: row.color
                }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

function CompactColumnChart({ rows }) {
  const safeRows = Array.isArray(rows) ? rows : []
  const max = Math.max(...safeRows.map(r => Number(r.value || 0)), 1)

  return (
    <div className="compact-columns">
      {safeRows.map((row, index) => {
        const value = Number(row.value || 0)
        const height = Math.max((value / max) * 150, value > 0 ? 12 : 0)

        return (
          <div className="compact-column-item" key={`${row.label}-${index}`}>
            <div className="compact-column-value">
              {row.displayValue ?? row.value}
            </div>

            <div className="compact-column-stage">
              <div
                className="compact-column"
                style={{
                  height: `${height}px`,
                  background: row.color
                }}
                title={`${row.label}: ${row.displayValue ?? row.value}`}
              />
            </div>

            <div className="compact-column-label">{row.label}</div>
          </div>
        )
      })}
    </div>
  )
}

function SkeletonBlock({
  height = 16,
  width = '100%',
  radius = 8,
  style
}) {

  return (

    <div

      className="ins-skeleton"

      style={{ height, width, borderRadius: radius, ...style }}

    />

  )

}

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

  )

}


// ============================================================
// INSIGHTS PAGE
// ============================================================

export default function Insights() {

  const navigate = useNavigate()

  const [user, setUser] = useState(null)

  const [subscriptions, setSubscriptions] = useState([])

  const [categories, setCategories] = useState([])

  const [totalSpend, setTotalSpend] = useState(0)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [priceHikes, setPriceHikes] = useState([])


  // ==========================================================
  // BUDGET STATE
  // ==========================================================

  const [budget, setBudget] = useState(null)

  const [budgetInput, setBudgetInput] = useState('')

  const [editingBudget, setEditingBudget] = useState(false)

  const [budgetSaved, setBudgetSaved] = useState(false)


  useEffect(() => {

    const stored = readStoredBudget()

    if (stored) {

      setBudget(stored)

      setBudgetInput(String(stored))

    } else {

      setEditingBudget(true)

    }

  }, [])


  const handleSaveBudget = (e) => {

    e.preventDefault()

    const value = Number(budgetInput)

    if (!Number.isFinite(value) || value <= 0) {

      return

    }

    setBudget(value)

    writeStoredBudget(value)

    setEditingBudget(false)

    setBudgetSaved(true)

    window.setTimeout(
      () => setBudgetSaved(false),
      2400
    )

  }



  const handleResetBudget = () => {

    removeStoredBudget()

    setBudget(null)
    setBudgetInput('')
    setEditingBudget(true)
    setBudgetSaved(false)

  }


  // ==========================================================
  // LOAD DATA
  // ==========================================================

  const loadData = useCallback(async () => {

    setLoading(true)

    setError('')

    try {

      const [me, subsRes, analyticsRes] = await Promise.all([

        getCurrentUser(),

        getSubscriptions(),

        getAnalytics()

      ])

      setUser(me?.user || me)

      const subs =

        subsRes?.subscriptions ||

        (Array.isArray(subsRes) ? subsRes : [])

      setSubscriptions(subs)

      setPriceHikes(detectPriceHikes(subs))

      const calculatedTotal = subs.reduce(

        (sum, item) => sum + Number(item.amount || 0),

        0

      )

      setTotalSpend(subsRes?.totalSpend ?? calculatedTotal)

      const categoryData =

        analyticsRes?.categories ||

        (Array.isArray(analyticsRes) ? analyticsRes : [])

      setCategories(categoryData)

    } catch (err) {

      if (err.status === 401) {

        navigate('/login?redirect=/insights', { replace: true })

        return

      }

      console.error('Insights load error:', err)

      setError(

        err.message ||
        'Could not load your insights. Please try again.'

      )

    } finally {

      setLoading(false)

    }

  }, [navigate])


  useEffect(() => {

    loadData()

  }, [loadData])


  // ==========================================================
  // DERIVED INSIGHTS
  // ==========================================================

  const categorySlices = useMemo(

    () => categories.map((c, i) => ({

      label: c.label,

      value: Number(c.value || 0),

      color:
        c.color ||
        CATEGORY_FALLBACK_COLORS[
          i % CATEGORY_FALLBACK_COLORS.length
        ]

    })),

    [categories]

  )

  const categoryTotal = useMemo(

    () => categorySlices.reduce(
      (sum, c) => sum + c.value,
      0
    ),

    [categorySlices]

  )


  const statusCounts = useMemo(() => {

    const counts = {}

    subscriptions.forEach(s => {

      const key = s.status || 'active'

      counts[key] = (counts[key] || 0) + 1

    })

    return Object.keys(STATUS_META)

      .filter(key => counts[key])

      .map(key => ({

        label: STATUS_META[key].label,

        value: counts[key],

        color: STATUS_META[key].color,

        displayValue: counts[key]

      }))

  }, [subscriptions])


  const billingCycleRows = useMemo(() => {

    const totals = {}

    subscriptions.forEach(s => {

      const key = (s.billingCycle || 'Unspecified')
        .toString()

      totals[key] = (totals[key] || 0) + Number(s.amount || 0)

    })

    return Object.entries(totals)

      .sort((a, b) => b[1] - a[1])

      .map(([label, value], i) => ({

        label,

        value,

        color:
          CATEGORY_FALLBACK_COLORS[
            i % CATEGORY_FALLBACK_COLORS.length
          ],

        displayValue: formatINR(value)

      }))

  }, [subscriptions])


  const topSubscriptions = useMemo(

    () => [...subscriptions]

      .sort(
        (a, b) => Number(b.amount || 0) - Number(a.amount || 0)
      )

      .slice(0, 6)

      .map((s, i) => ({

        label: s.name || 'Unknown',

        value: Number(s.amount || 0),

        color:
          CATEGORY_FALLBACK_COLORS[
            i % CATEGORY_FALLBACK_COLORS.length
          ],

        displayValue: formatINR(s.amount)

      })),

    [subscriptions]

  )


  const upcomingRenewals = useMemo(

    () => subscriptions

      .filter(s => s.renewsOn)

      .map(s => ({
        ...s,
        _days: daysUntil(s.renewsOn)
      }))

      .filter(s => s._days !== null && s._days >= 0 && s._days <= 30)

      .sort((a, b) => a._days - b._days),

    [subscriptions]

  )


  const spendStats = useMemo(() => {

    if (subscriptions.length === 0) {

      return { average: 0, highest: null, lowest: null }

    }

    const amounts = subscriptions.map(
      s => Number(s.amount || 0)
    )

    const highest = subscriptions.reduce(

      (max, s) =>
        Number(s.amount || 0) > Number(max?.amount || 0)
          ? s
          : max,

      subscriptions[0]

    )

    const lowest = subscriptions.reduce(

      (min, s) =>
        Number(s.amount || 0) < Number(min?.amount || 0)
          ? s
          : min,

      subscriptions[0]

    )

    const average =
      amounts.reduce((sum, v) => sum + v, 0) / amounts.length

    return { average, highest, lowest }

  }, [subscriptions])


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


  // ==========================================================
  // BUDGET DERIVATIONS
  // ==========================================================

  const percentUsed =

    budget && budget > 0
      ? Math.round((totalSpend / budget) * 100)
      : 0

  const isOverBudget = budget != null && totalSpend > budget

  const isNearBudget =
    budget != null && !isOverBudget && percentUsed >= 85

  const remaining =
    budget != null ? budget - totalSpend : null


  // ==========================================================
  // JSX
  // ==========================================================

  return (

  <>

    <style>{`

      .ins-page {
        font-family:
          -apple-system, BlinkMacSystemFont,
          "Inter", "Segoe UI", sans-serif;

        color: #15161A;
        background: #F7F3EE;

        min-height: 100vh;

        display: flex;
        flex-direction: column;
      }

      .ins-page .wrap {
        max-width: 1240px;
        width: 100%;
        margin: 0 auto;
        padding: 0 32px;
        box-sizing: border-box;
      }

      .ins-page .main-content {
        flex: 1;
        background-color: #F7F3EE;
        background-image:
          linear-gradient(rgba(21,22,26,.055) 1px, transparent 1px),
          linear-gradient(90deg, rgba(21,22,26,.055) 1px, transparent 1px);
        background-size: 40px 40px;
      }

      .ins-header {
        background: #FFFAF5;
        border-bottom: 1.5px solid #15161A;
        position: sticky;
        top: 0;
        z-index: 100;
      }

      .ins-header-inner {
        min-height: 74px;
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 24px;
      }

      .ins-page .brand {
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

      .ins-page .retainly-logo {
        position: relative;
        width: 40px;
        height: 38px;
        display: inline-block;
        flex-shrink: 0;
      }

      .ins-page .logo-back-circle {
        position: absolute;
        width: 29px;
        height: 29px;
        left: 0;
        top: 2px;
        background: #8D6DF0;
        border: 1.7px solid #15161A;
        border-radius: 50%;
      }

      .ins-page .logo-card {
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

      .ins-page .logo-card-line {
        position: absolute;
        left: 5px;
        height: 2px;
        background: #15161A;
        border-radius: 20px;
      }

      .ins-page .line-one { width: 14px; top: 7px; }
      .ins-page .line-two { width: 10px; top: 12px; }

      .ins-page .logo-card-check {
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

      .ins-page .logo-dot {
        position: absolute;
        width: 8px;
        height: 8px;
        left: 2px;
        bottom: 1px;
        background: #8DE3D1;
        border: 1.5px solid #15161A;
        border-radius: 50%;
      }

      .ins-nav {
        justify-self: center;
        display: flex;
        align-items: center;
        gap: 34px;
        height: 74px;
      }

      .ins-nav a {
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

      .ins-nav a:hover { color: #15161A; }

      .ins-nav a.active {
        color: #15161A;
        font-weight: 800;
      }

      .ins-nav a.active::after {
        content: "";
        position: absolute;
        left: 0; right: 0; bottom: -1.5px;
        height: 4px;
        background: #CFF23A;
        border: 1px solid #15161A;
        border-bottom: none;
      }

      .ins-profile-link {
        justify-self: end;
        display: flex;
        align-items: center;
        gap: 7px;
        color: #15161A;
        text-decoration: none;
        font-size: 13.5px;
        font-weight: 700;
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
        transition: transform .18s ease, box-shadow .18s ease;
      }

      .header-profile:hover {
        transform: translate(-2px,-2px);
        box-shadow: 5px 5px 0 #15161A;
      }

      .profile-avatar-wrap { position: relative; flex-shrink: 0; }

      .profile-avatar {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: #9A6BEA;
        border: 1.5px solid #15161A;
        display: flex;
        align-items: center;
        justify-content: center;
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
        border: 1.5px solid #15161A;
        border-radius: 50%;
      }

      .profile-copy { display: flex; flex-direction: column; min-width: 72px; }
      .profile-name { font-size: 13px; font-weight: 800; line-height: 1.25; }
      .profile-label { color: #77747B; font-size: 10.5px; line-height: 1.3; }
      .profile-arrow { font-size: 14px; font-weight: 800; }

      .ins-hero-card {
        margin-top: 42px;
        padding: 34px 36px;
        background: linear-gradient(135deg, #E9DDFF 0%, #F5EEFF 55%, #E7F7B6 100%);
        border: 1.5px solid #15161A;
        border-radius: 6px;
        box-shadow: 7px 7px 0 #15161A;
        position: relative;
        overflow: hidden;
      }

      .ins-hero-card::after {
        content: "";
        position: absolute;
        width: 180px;
        height: 180px;
        right: -65px;
        top: -85px;
        border: 1.5px solid rgba(21,22,26,.25);
        border-radius: 50%;
      }

      .ins-eyebrow {
        color: #6E4BC7;
        font-size: 12px;
        font-weight: 900;
        letter-spacing: .08em;
        text-transform: uppercase;
        margin-bottom: 8px;
      }

      .retainly-footer {
        position: relative;
        overflow: hidden;
        background: #E9DDFF;
        color: #15161A;
        border-top: 1.5px solid #15161A;
        margin-top: 48px;
      }

      .footer-decoration-one,
      .footer-decoration-two {
        position: absolute;
        border: 1.5px solid #15161A;
        border-radius: 50%;
        opacity: .13;
        pointer-events: none;
      }

      .footer-decoration-one { width: 230px; height: 230px; right: -80px; top: -100px; }
      .footer-decoration-two { width: 150px; height: 150px; right: 70px; top: -75px; }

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
        margin: 14px 0 0;
      }

      .footer-title {
        margin: 0 0 16px;
        font-size: 12px;
        font-weight: 900;
        letter-spacing: .08em;
        text-transform: uppercase;
      }

      .footer-links { display: flex; flex-direction: column; gap: 11px; }
      .footer-links a { width: fit-content; color: #15161A; text-decoration: none; font-size: 13.5px; font-weight: 650; }
      .footer-links a:hover { text-decoration: underline; }

      .clarity-card {
        background: rgba(255,255,255,.45);
        border: 1.5px solid #15161A;
        padding: 18px;
        box-shadow: 4px 4px 0 #15161A;
      }

      .clarity-card strong { display: block; font-size: 14px; margin-bottom: 8px; }
      .clarity-card p { color: #403C47; font-size: 12.5px; line-height: 1.6; margin: 0; }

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

      .ins-hero {
        padding: 48px 0 8px;
      }

      .ins-hero h1 {
        font-size: clamp(30px, 3.6vw, 44px);
        font-weight: 800;
        letter-spacing: -.045em;
        margin: 0 0 8px;
      }

      .ins-hero .ins-sub {
        color: #6B6B70;
        font-size: 14.5px;
        margin: 0;
      }

      section.ins-section {
        padding: 30px 0;
      }

      .ins-sec-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-bottom: 18px;
        gap: 12px;
      }

      .ins-sec-head h2 {
        font-size: 19px;
        font-weight: 800;
        margin: 0;
      }

      .ins-sec-head .ins-sec-sub {
        font-size: 13px;
        color: #77747B;
      }

      /* ---------- BUDGET PANEL ---------- */

      .budget-panel {
        border: 1.5px solid #15161A;
        border-radius: 4px;
        background: #FFFAF5;
        box-shadow: 6px 6px 0 #15161A;
        padding: 26px;
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 24px;
        align-items: center;
      }

      .budget-panel.over {
        background: #FFD8D4;
      }

      .budget-panel.near {
        background: #FFEAC2;
      }

      .budget-top-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-bottom: 12px;
        flex-wrap: wrap;
        gap: 8px;
      }

      .budget-figures {
        display: flex;
        align-items: baseline;
        gap: 10px;
        flex-wrap: wrap;
      }

      .budget-figures .spent {
        font-size: 26px;
        font-weight: 800;
      }

      .budget-figures .of-total {
        font-size: 14px;
        color: #66646A;
        font-weight: 600;
      }

      .budget-edit-link {
        border: none;
        background: none;
        color: #15161A;
        font-weight: 700;
        font-size: 12.5px;
        text-decoration: underline;
        cursor: pointer;
        padding: 0;
      }

      .budget-actions {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      .budget-reset-link {
        border: none;
        background: none;
        color: #8E251C;
        font-weight: 800;
        font-size: 12.5px;
        text-decoration: underline;
        cursor: pointer;
        padding: 0;
      }

      .budget-reset-link:hover,
      .budget-edit-link:hover {
        text-decoration-thickness: 2px;
      }

      .budget-track {
        height: 14px;
        background: #FFFFFF;
        border: 1.5px solid #15161A;
        border-radius: 999px;
        overflow: hidden;
        position: relative;
      }

      .budget-fill {
        height: 100%;
        background: #CFF23A;
        transition: width .3s ease;
      }

      .budget-fill.near { background: #FF8A3D; }
      .budget-fill.over { background: #8E251C; }

      .budget-meta-row {
        display: flex;
        justify-content: space-between;
        margin-top: 8px;
        font-size: 12px;
        color: #66646A;
        font-weight: 600;
      }

      .budget-alert {
        margin-top: 14px;
        display: flex;
        gap: 9px;
        align-items: flex-start;
        background: #FFFAF5;
        border: 1.5px solid #15161A;
        border-radius: 2px;
        padding: 11px 13px;
        font-size: 13px;
        font-weight: 650;
        box-shadow: 3px 3px 0 #15161A;
      }

      .budget-alert.over { color: #8E251C; }
      .budget-alert.near { color: #7A4B00; }

      .budget-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-width: 220px;
      }

      .budget-form label {
        font-size: 12.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: .04em;
        color: #66646A;
      }

      .budget-input-row {
        display: flex;
        gap: 8px;
      }

      .budget-input-row input {
        flex: 1;
        border: 1.5px solid #15161A;
        border-radius: 2px;
        padding: 10px 12px;
        font-size: 14px;
        font-weight: 700;
        background: #FFFFFF;
        color: #15161A;
      }

      .budget-input-row input:focus {
        outline: 2px solid #8D6DF0;
        outline-offset: 1px;
      }

      .budget-save-btn {
        border: 1.5px solid #15161A;
        border-radius: 2px;
        background: #CFF23A;
        color: #15161A;
        font-weight: 800;
        font-size: 13px;
        padding: 0 16px;
        cursor: pointer;
        box-shadow: 3px 3px 0 #15161A;
      }

      .budget-saved-toast {
        font-size: 12px;
        font-weight: 700;
        color: #15161A;
        background: #DDFF1F;
        border: 1px solid #15161A;
        border-radius: 2px;
        padding: 5px 9px;
        width: fit-content;
      }

      /* ---------- STAT CHIPS ---------- */

      .ins-stat-row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 14px;
      }

      .ins-stat-chip {
        border: 1.5px solid #15161A;
        border-radius: 4px;
        padding: 17px 18px;
        box-shadow: 5px 5px 0 #15161A;
      }

      .ins-stat-chip:nth-child(1) { background: #E8DCFF; }
      .ins-stat-chip:nth-child(2) { background: #D8F7EF; }
      .ins-stat-chip:nth-child(3) { background: #FFF0DF; }

      .ins-stat-chip .k {
        font-size: 12.5px;
        font-weight: 700;
        margin-bottom: 7px;
        color: #15161A;
      }

      .ins-stat-chip .v {
        font-size: 19px;
        font-weight: 800;
      }

      .ins-stat-chip .v-sub {
        font-size: 11.5px;
        color: #55535A;
        font-weight: 600;
        margin-top: 2px;
      }

      /* ---------- PANEL / CHART GRID ---------- */

      .ins-grid-2 {
        display: grid;
        grid-template-columns: 1.15fr .85fr;
        gap: 20px;
      }

      .ins-grid-2.equal {
        grid-template-columns: 1fr 1fr;
      }

      .ins-panel {
        background: #FFFAF5;
        border: 1.5px solid #15161A;
        border-radius: 4px;
        padding: 24px;
        box-shadow: 5px 5px 0 #15161A;
      }

      .ins-panel h3 {
        font-size: 15px;
        font-weight: 800;
        margin: 0 0 18px;
      }

      .ins-donut-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 18px;
      }

      .ins-donut {
        width: 168px;
        height: 168px;
        border-radius: 50%;
        border: 1.5px solid #15161A;
        position: relative;
      }

      .ins-donut::after {
        content: "";
        position: absolute;
        inset: 26px;
        background: #E8DCFF;
        border: 1.5px solid #15161A;
        border-radius: 50%;
      }

      .ins-donut-center {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }

      .ins-donut-center strong {
        font-size: 18px;
        font-weight: 800;
      }

      .ins-donut-center span {
        font-size: 11px;
        color: #66646A;
      }

      .ins-legend {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 10px 18px;
      }

      .ins-legend-item {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 12.5px;
        font-weight: 700;
      }

      .ins-legend-swatch {
        width: 9px;
        height: 9px;
        border: 1px solid #15161A;
        flex-shrink: 0;
      }

      /* ---------- 3D PIE CHART ---------- */

      .ins-pie3d {
        width: 100%;
        max-width: 240px;
        height: auto;
        overflow: visible;
      }

      .ins-pie3d-total {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-top: -6px;
      }

      .ins-pie3d-total strong {
        font-size: 18px;
        font-weight: 800;
      }

      .ins-pie3d-total span {
        font-size: 11px;
        color: #66646A;
      }

      /* ---------- STACKED BAR CHART ---------- */

      .ins-stacked-chart {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .ins-stacked-track {
        display: flex;
        height: 26px;
        width: 100%;
        border: 1.5px solid #15161A;
        border-radius: 6px;
        overflow: hidden;
      }

      .ins-stacked-segment {
        height: 100%;
        border-right: 1.5px solid #15161A;
      }

      .ins-stacked-segment:last-child {
        border-right: none;
      }

      .ins-stacked-legend {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .ins-stacked-legend .ins-legend-item {
        justify-content: space-between;
      }

      .ins-stacked-legend-value {
        margin-left: auto;
        font-weight: 800;
      }

      /* ---------- BUBBLE CHART ---------- */

      .ins-bubble-grid {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 14px;
        padding: 6px 0;
      }

      .ins-bubble {
        border: 1.5px solid #15161A;
        border-radius: 50%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        flex-shrink: 0;
        box-shadow: 3px 3px 0 #15161A;
        padding: 6px;
      }

      .ins-bubble-label {
        font-size: 10.5px;
        font-weight: 800;
        color: #15161A;
        line-height: 1.15;
      }

      .ins-bubble-value {
        font-size: 10px;
        font-weight: 700;
        color: #15161A;
        opacity: 0.75;
        margin-top: 2px;
      }

      /* ---------- PRICE HIKE LIST ---------- */

      .price-hike-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .price-hike-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 13px 15px;
        border: 1.5px solid #15161A;
        border-radius: 4px;
        background: #FFEAC2;
        box-shadow: 4px 4px 0 #15161A;
      }

      .ph-name {
        font-size: 13.5px;
        font-weight: 800;
        margin-bottom: 4px;
      }

      .ph-amounts {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 700;
        color: #66646A;
      }

      .ph-old {
        text-decoration: line-through;
      }

      .ph-arrow {
        color: #15161A;
      }

      .ph-new {
        color: #8E251C;
      }

      .price-hike-pill {
        font-size: 12px;
        font-weight: 800;
        padding: 5px 11px;
        border: 1px solid #15161A;
        border-radius: 999px;
        background: #FF8A3D;
        white-space: nowrap;
      }

      /* ---------- RENEWALS LIST ---------- */

      .renewal-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .renewal-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 13px;
        border: 1.5px solid #15161A;
        border-radius: 2px;
        background: #FFFFFF;
      }

      .renewal-row .r-name {
        font-size: 13px;
        font-weight: 800;
      }

      .renewal-row .r-date {
        font-size: 11.5px;
        color: #66646A;
        font-weight: 600;
      }

      .renewal-pill {
        font-size: 11px;
        font-weight: 800;
        padding: 4px 9px;
        border: 1px solid #15161A;
        border-radius: 999px;
        background: #CFF23A;
        white-space: nowrap;
      }

      .renewal-pill.soon {
        background: #FF8A3D;
      }

      /* ---------- EMPTY / ERROR ---------- */

      .ins-empty-state {
        background: #FFFAF5;
        border: 1.5px solid #15161A;
        border-radius: 4px;
        padding: 36px 24px;
        text-align: center;
        box-shadow: 5px 5px 0 #15161A;
        color: #6B6B70;
      }

      .ins-empty-state h4 {
        color: #15161A;
        margin: 8px 0 6px;
      }

      .ins-empty-state p {
        margin: 0;
        font-size: 13.5px;
      }

      .ins-error-banner {
        display: flex;
        gap: 9px;
        background: #FFD8D4;
        border: 1.5px solid #15161A;
        color: #8E251C;
        padding: 12px 16px;
        margin: 24px 0;
        box-shadow: 4px 4px 0 #15161A;
      }

      .ins-error-banner button {
        margin-left: auto;
        background: #FFFAF5;
        border: 1px solid #15161A;
        padding: 6px 12px;
        font-weight: 700;
        cursor: pointer;
      }



      /* =========================================================
         RETAINLY THEME ALIGNMENT — matches Alerts/Dashboard
         ========================================================= */

      .ins-page .main-content {
        flex: 1;
        background-color: #F7F3EE;
        background-image:
          linear-gradient(rgba(21,22,26,.055) 1px, transparent 1px),
          linear-gradient(90deg, rgba(21,22,26,.055) 1px, transparent 1px);
        background-size: 40px 40px;
      }

      .ins-page .main-content > .wrap {
        padding-top: 0;
        padding-bottom: 34px;
      }

      .ins-hero.ins-hero-card,
      .ins-hero-card {
        margin-top: 42px;
        padding: 34px 36px;
        background: linear-gradient(135deg, #E9DDFF 0%, #F5EEFF 55%, #E7F7B6 100%);
        border: 1.5px solid #15161A;
        border-radius: 6px;
        box-shadow: 7px 7px 0 #15161A;
        position: relative;
        overflow: hidden;
      }

      .ins-hero.ins-hero-card::after,
      .ins-hero-card::after {
        display: block;
        content: "";
        position: absolute;
        width: 180px;
        height: 180px;
        right: -65px;
        top: -85px;
        border: 1.5px solid rgba(21,22,26,.25);
        border-radius: 50%;
        pointer-events: none;
      }

      section.ins-section {
        padding: 30px 0;
      }

      .ins-sec-head {
        margin-bottom: 18px;
      }

      .ins-sec-head h2 {
        font-size: 19px;
        font-weight: 800;
      }

      .ins-panel,
      .budget-panel,
      .ins-empty-state {
        background: #FFFAF5;
        border: 1.5px solid #15161A;
        border-radius: 4px;
        box-shadow: 5px 5px 0 #15161A;
      }

      .ins-panel {
        padding: 24px;
        transition: transform .16s ease, box-shadow .16s ease;
      }

      .ins-panel:hover {
        transform: translate(-2px, -2px);
        box-shadow: 7px 7px 0 #15161A;
      }

      .ins-panel h3 {
        margin-bottom: 22px;
        font-size: 14px;
        font-weight: 850;
      }

      .ins-grid-2,
      .ins-grid-2.equal {
        gap: 20px;
      }

      .ins-stat-row {
        gap: 16px;
      }

      .ins-stat-chip {
        border: 1.5px solid #15161A;
        border-radius: 4px;
        box-shadow: 4px 4px 0 #15161A;
        padding: 20px;
        transition: transform .15s ease, box-shadow .15s ease;
      }

      .ins-stat-chip:hover {
        transform: translate(-2px, -2px);
        box-shadow: 6px 6px 0 #15161A;
      }

      .ins-stat-chip:nth-child(1) { background: #E8DCFF; }
      .ins-stat-chip:nth-child(2) { background: #D8F7EF; }
      .ins-stat-chip:nth-child(3) { background: #FFEAC2; }

      .budget-panel {
        padding: 26px;
        box-shadow: 6px 6px 0 #15161A;
      }

      .budget-panel.over { background: #FFD8D4; }
      .budget-panel.near { background: #FFEAC2; }

      .budget-track {
        height: 14px;
        background: #FFFFFF;
        border: 1.5px solid #15161A;
        border-radius: 999px;
      }

      .budget-fill {
        background: #CFF23A;
      }

      .budget-save-btn {
        border: 1.5px solid #15161A;
        border-radius: 2px;
        background: #DDFF1F;
        box-shadow: 3px 3px 0 #15161A;
      }

      .budget-input-row input {
        border: 1.5px solid #15161A;
        border-radius: 2px;
        background: #FFFFFF;
      }

      .price-hike-row,
      .renewal-row {
        border: 1.5px solid #15161A;
        border-radius: 4px;
        box-shadow: 3px 3px 0 #15161A;
        background: #FFFFFF;
      }

      .price-hike-row {
        background: #FFEAC2;
      }

      /* Ranked horizontal bars in Retainly visual language */

      .clean-bars {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }

      .clean-bar-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        margin-bottom: 7px;
      }

      .clean-bar-label {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: #15161A;
        font-size: 12.5px;
        font-weight: 800;
      }

      .clean-bar-value {
        flex-shrink: 0;
        color: #15161A;
        font-size: 12.5px;
        font-weight: 900;
      }

      .clean-bar-track {
        width: 100%;
        height: 12px;
        overflow: hidden;
        border: 1.5px solid #15161A;
        border-radius: 999px;
        background: #FFFFFF;
      }

      .clean-bar-fill {
        height: 100%;
        border-right: 1.5px solid #15161A;
        border-radius: 999px;
        transition: width .35s ease;
      }

      /* Status counts — compact columns with outlined chart baseline */

      .compact-columns {
        min-height: 225px;
        display: flex;
        align-items: flex-end;
        justify-content: space-around;
        gap: 18px;
        padding: 12px 6px 0;
      }

      .compact-column-item {
        flex: 1;
        min-width: 58px;
        max-width: 100px;
        text-align: center;
      }

      .compact-column-value {
        margin-bottom: 8px;
        font-size: 13px;
        font-weight: 900;
      }

      .compact-column-stage {
        height: 150px;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        border-bottom: 1.5px solid #15161A;
      }

      .compact-column {
        width: min(48px, 70%);
        border: 1.5px solid #15161A;
        border-bottom: 0;
        border-radius: 6px 6px 0 0;
        box-shadow: 3px 0 0 rgba(21,22,26,.16);
        transition: height .35s ease;
      }

      .compact-column-label {
        margin-top: 9px;
        color: #66646A;
        font-size: 11.5px;
        font-weight: 800;
        line-height: 1.3;
      }

      .ins-pie3d {
        max-width: 280px;
      }

      .ins-donut-wrap {
        gap: 14px;
      }

      .ins-legend-item {
        font-weight: 750;
      }

      .ins-legend-swatch {
        border: 1px solid #15161A;
      }

      .ins-empty-state {
        padding: 30px;
      }

      @media (max-width: 720px) {
        .ins-hero.ins-hero-card,
        .ins-hero-card {
          margin-top: 26px;
          padding: 28px 22px;
          box-shadow: 5px 5px 0 #15161A;
        }

        .ins-panel,
        .budget-panel,
        .ins-empty-state {
          box-shadow: 4px 4px 0 #15161A;
        }
      }

      .ins-skeleton {
        background: linear-gradient(
          90deg, #EFEEE9 25%, #F6F5F1 37%, #EFEEE9 63%
        );
        background-size: 400% 100%;
        animation: ins-shimmer 1.4s ease infinite;
      }

      @keyframes ins-shimmer {
        0% { background-position: 100% 0; }
        100% { background-position: 0 0; }
      }

      @media (max-width: 950px) {

        .ins-grid-2,
        .ins-grid-2.equal {
          grid-template-columns: 1fr;
        }

        .ins-stat-row {
          grid-template-columns: 1fr;
        }

        .budget-panel {
          grid-template-columns: 1fr;
        }

      }


      @media (max-width: 950px) {
        .profile-copy, .profile-arrow { display: none; }
        .header-profile { padding: 6px; }
        .footer-grid { grid-template-columns: 1fr 1fr; }
        .footer-grid > div:last-child { grid-column: 1 / -1; }
      }

      @media (max-width: 720px) {

        .ins-header-inner {
          display: flex;
          justify-content: space-between;
        }

        .ins-nav { display: none; }

      }


      @media (max-width: 560px) {
        .footer-inner { padding: 44px 18px 24px; }
        .footer-grid { grid-template-columns: 1fr; gap: 32px; }
        .footer-grid > div:last-child { grid-column: auto; }
        .footer-bottom { flex-direction: column; align-items: flex-start; }
      }

      @media (max-width: 560px) {

        .ins-page .wrap { padding: 0 18px; }

      }

    `}</style>


    <div className="ins-page">

      {/* ================================================
          HEADER
      ================================================ */}

      <header className="ins-header">

        <div className="wrap">

          <div className="ins-header-inner">

            <Link className="brand" to="/">

              <RetainlyLogo />

              <span>Retainly</span>

            </Link>

            <nav className="ins-nav">

              <Link to="/dashboard">Dashboard</Link>

              <Link to="/subscriptions">Subscriptions</Link>

              <Link to="/insights" className="active">
                Insights
              </Link>

              <Link to="/alerts">Alerts</Link>

            </nav>

            <Link to="/profile" className="header-profile">

              <span className="profile-avatar-wrap">
                <span className="profile-avatar">
                  {loading ? "" : initials}
                </span>
                <span className="profile-status" />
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


      {/* ================================================
          MAIN
      ================================================ */}

      <main className="main-content">

        <div className="wrap">

          {error && (

            <div className="ins-error-banner">

              <span>{error}</span>

              <button type="button" onClick={loadData}>
                Retry
              </button>

            </div>

          )}


          <div className="ins-hero ins-hero-card">

            <div className="ins-eyebrow">Understand every recurring rupee</div>

            <h1>Insights</h1>

            <p className="ins-sub">
              A closer look at where your money is going,
              month over month.
            </p>

          </div>


          {/* ============================================
              BUDGET TRACKER
          ============================================ */}

          <section className="ins-section">

            <div className="ins-sec-head">

              <h2>Monthly budget</h2>

              <span className="ins-sec-sub">
                Set a ceiling, get warned before you cross it
              </span>

            </div>

            {loading ? (

              <div className="budget-panel">

                <SkeletonBlock height={70} />

              </div>

            ) : editingBudget || budget == null ? (

              <div className="budget-panel">

                <div>

                  <div className="k" style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    marginBottom: 6
                  }}>

                    {budget == null

                      ? "You haven't set a monthly budget yet."

                      : 'Update your monthly budget.'
                    }

                  </div>

                  <p style={{
                    margin: 0,
                    fontSize: 12.5,
                    color: '#66646A'
                  }}>

                    You're currently spending{' '}
                    <strong>{formatINR(totalSpend)}</strong>{' '}
                    per month across{' '}
                    {subscriptions.length} subscription
                    {subscriptions.length === 1 ? '' : 's'}.

                  </p>

                </div>

                <form
                  className="budget-form"
                  onSubmit={handleSaveBudget}
                >

                  <label htmlFor="budget-input">
                    Monthly budget (₹)
                  </label>

                  <div className="budget-input-row">

                    <input

                      id="budget-input"

                      type="number"

                      min="1"

                      step="1"

                      placeholder="e.g. 3000"

                      value={budgetInput}

                      onChange={
                        e => setBudgetInput(e.target.value)
                      }

                    />

                    <button
                      type="submit"
                      className="budget-save-btn"
                    >
                      Save
                    </button>

                  </div>

                </form>

              </div>

            ) : (

              <div

                className={
                  `budget-panel ${
                    isOverBudget
                      ? 'over'
                      : isNearBudget
                        ? 'near'
                        : ''
                  }`
                }

              >

                <div>

                  <div className="budget-top-row">

                    <div className="budget-figures">

                      <span className="spent">
                        {formatINR(totalSpend)}
                      </span>

                      <span className="of-total">
                        of {formatINR(budget)} budget
                      </span>

                    </div>

                    <div className="budget-actions">

                      <button
                        type="button"
                        className="budget-edit-link"
                        onClick={() => setEditingBudget(true)}
                      >
                        Edit budget
                      </button>

                      <button
                        type="button"
                        className="budget-reset-link"
                        onClick={handleResetBudget}
                      >
                        Reset budget
                      </button>

                    </div>

                  </div>

                  <div className="budget-track">

                    <div

                      className={
                        `budget-fill ${
                          isOverBudget
                            ? 'over'
                            : isNearBudget
                              ? 'near'
                              : ''
                        }`
                      }

                      style={{
                        width: `${Math.min(percentUsed, 100)}%`
                      }}

                    />

                  </div>

                  <div className="budget-meta-row">

                    <span>{percentUsed}% used</span>

                    <span>

                      {isOverBudget

                        ? `${formatINR(Math.abs(remaining))} over budget`

                        : `${formatINR(remaining)} remaining`
                      }

                    </span>

                  </div>

                  {isOverBudget && (

                    <div className="budget-alert over">

                      ⚠️

                      <span>

                        You've gone over your{' '}
                        {formatINR(budget)} monthly budget
                        by {formatINR(Math.abs(remaining))}.
                        Consider reviewing your subscriptions
                        below, especially the ones marked as
                        rarely used.

                      </span>

                    </div>

                  )}

                  {isNearBudget && (

                    <div className="budget-alert near">

                      ⚠️

                      <span>

                        You're at {percentUsed}% of your
                        monthly budget — {formatINR(remaining)}
                        {' '}left before you go over.

                      </span>

                    </div>

                  )}

                  {budgetSaved && (

                    <div
                      className="budget-saved-toast"
                      style={{ marginTop: 12 }}
                    >
                      Budget saved
                    </div>

                  )}

                </div>

              </div>

            )}

          </section>


          {/* ============================================
              PRICE HIKE DETECTION
          ============================================ */}

          <section className="ins-section">

            <div className="ins-sec-head">

              <h2>Price hikes detected</h2>

              <span className="ins-sec-sub">
                We compare each subscription's price to what
                we saw last time you visited
              </span>

            </div>

            {loading ? (

              <SkeletonBlock height={70} />

            ) : priceHikes.length === 0 ? (

              <div className="ins-empty-state">

                <h4>No price changes detected yet</h4>

                <p>
                  Nothing has gone up since we last checked.
                  Come back after your next renewal cycle and
                  we'll flag anything that increased.
                </p>

              </div>

            ) : (

              <div className="price-hike-list">

                {priceHikes.map(s => (

                  <div
                    className="price-hike-row"
                    key={s.id || s.name}
                  >

                    <div className="price-hike-info">

                      <div className="ph-name">
                        {s.name}
                      </div>

                      <div className="ph-amounts">

                        <span className="ph-old">
                          {formatINR(s.previousAmount)}
                        </span>

                        <span className="ph-arrow">→</span>

                        <span className="ph-new">
                          {formatINR(s.newAmount)}
                        </span>

                        {formatBillingSuffix(s.billingCycle)}

                      </div>

                    </div>

                    <span className="price-hike-pill">

                      +{formatINR(s.delta)}
                      {s.percent != null ? ` (${s.percent}%)` : ''}

                    </span>

                  </div>

                ))}

              </div>

            )}

          </section>


          {/* ============================================
              QUICK STATS
          ============================================ */}

          <section className="ins-section">

            <div className="ins-sec-head">

              <h2>At a glance</h2>

            </div>

            {loading ? (

              <div className="ins-stat-row">

                <SkeletonBlock height={80} />

                <SkeletonBlock height={80} />

                <SkeletonBlock height={80} />

              </div>

            ) : subscriptions.length === 0 ? (

              <div className="ins-empty-state">

                <h4>No subscriptions to analyze yet</h4>

                <p>

                  Connect Gmail or upload a statement from
                  your dashboard and insights will appear
                  here automatically.

                </p>

              </div>

            ) : (

              <div className="ins-stat-row">

                <div className="ins-stat-chip">

                  <div className="k">Average per subscription</div>

                  <div className="v">
                    {formatINR(spendStats.average)}
                  </div>

                </div>

                <div className="ins-stat-chip">

                  <div className="k">Most expensive</div>

                  <div className="v">
                    {spendStats.highest
                      ? formatINR(spendStats.highest.amount)
                      : '—'
                    }
                  </div>

                  <div className="v-sub">
                    {spendStats.highest?.name || ''}
                  </div>

                </div>

                <div className="ins-stat-chip">

                  <div className="k">Renewing in 30 days</div>

                  <div className="v">
                    {upcomingRenewals.length}
                  </div>

                  <div className="v-sub">
                    {formatINR(
                      upcomingRenewals.reduce(
                        (sum, s) => sum + Number(s.amount || 0),
                        0
                      )
                    )} combined
                  </div>

                </div>

              </div>

            )}

          </section>


          {/* ============================================
              CATEGORY BREAKDOWN
          ============================================ */}

          <section className="ins-section">

            <div className="ins-sec-head">

              <h2>Spend by category</h2>

              <span className="ins-sec-sub">
                Where your monthly total is coming from
              </span>

            </div>

            {loading ? (

              <div className="ins-grid-2">

                <div className="ins-panel">
                  <SkeletonBlock height={160} />
                </div>

                <div className="ins-panel">
                  <SkeletonBlock height={160} />
                </div>

              </div>

            ) : categorySlices.length === 0 ? (

              <div className="ins-empty-state">

                <h4>No category data yet</h4>

                <p>
                  Once subscriptions are detected, this
                  breaks down spend by category automatically.
                </p>

              </div>

            ) : (

              <div className="ins-grid-2">

                <div className="ins-panel">

                  <h3>By category</h3>

                  <HorizontalBarChart
                    rows={categorySlices
                      .map(c => ({
                        ...c,
                        displayValue: formatINR(c.value)
                      }))
                      .sort((a, b) => b.value - a.value)}
                  />

                </div>

                <div className="ins-panel">

                  <h3>Category share</h3>

                  <Pie3DChart

                    slices={categorySlices}

                    total={categoryTotal}

                    centerLabel={formatINR(categoryTotal)}

                    centerSub="total / mo"

                  />

                </div>

              </div>

            )}

          </section>


          {/* ============================================
              STATUS + BILLING CYCLE
          ============================================ */}

          <section className="ins-section">

            <div className="ins-sec-head">

              <h2>Subscription health</h2>

              <span className="ins-sec-sub">
                Status and billing cadence across your list
              </span>

            </div>

            {loading ? (

              <div className="ins-grid-2 equal">

                <div className="ins-panel">
                  <SkeletonBlock height={140} />
                </div>

                <div className="ins-panel">
                  <SkeletonBlock height={140} />
                </div>

              </div>

            ) : subscriptions.length === 0 ? (

              <div className="ins-empty-state">

                <h4>Nothing to show yet</h4>

                <p>
                  Status and billing-cycle insights will
                  appear once subscriptions are detected.
                </p>

              </div>

            ) : (

              <div className="ins-grid-2 equal">

                <div className="ins-panel">

                  <h3>By status</h3>

                  <CompactColumnChart rows={statusCounts} />

                </div>

                <div className="ins-panel">

                  <h3>By billing cycle</h3>

                  <HorizontalBarChart rows={billingCycleRows} />

                </div>

              </div>

            )}

          </section>


          {/* ============================================
              TOP SUBSCRIPTIONS + UPCOMING RENEWALS
          ============================================ */}

          <section className="ins-section">

            <div className="ins-sec-head">

              <h2>Top spend and what's due soon</h2>

              <span className="ins-sec-sub">
                Your biggest charges, and renewals in the
                next 30 days
              </span>

            </div>

            {loading ? (

              <div className="ins-grid-2 equal">

                <div className="ins-panel">
                  <SkeletonBlock height={160} />
                </div>

                <div className="ins-panel">
                  <SkeletonBlock height={160} />
                </div>

              </div>

            ) : subscriptions.length === 0 ? (

              <div className="ins-empty-state">

                <h4>Nothing detected yet</h4>

                <p>
                  Top subscriptions and upcoming renewals
                  will show up here once we find some.
                </p>

              </div>

            ) : (

              <div className="ins-grid-2 equal">

                <div className="ins-panel">

                  <h3>Top subscriptions</h3>

                  <HorizontalBarChart rows={topSubscriptions} />

                </div>

                <div className="ins-panel">

                  <h3>Renewing in the next 30 days</h3>

                  {upcomingRenewals.length === 0 ? (

                    <p style={{
                      fontSize: 13,
                      color: '#66646A',
                      margin: 0
                    }}>
                      Nothing renewing soon — you're clear
                      for the next month.
                    </p>

                  ) : (

                    <div className="renewal-list">

                      {upcomingRenewals.map(s => (

                        <div
                          className="renewal-row"
                          key={s.id || s.name}
                        >

                          <div>

                            <div className="r-name">
                              {s.name}
                            </div>

                            <div className="r-date">
                              {formatDate(s.renewsOn)}
                              {' · '}
                              {formatINR(s.amount)}
                              {formatBillingSuffix(s.billingCycle)}
                            </div>

                          </div>

                          <span
                            className={
                              `renewal-pill ${
                                s._days <= 3 ? 'soon' : ''
                              }`
                            }
                          >

                            {s._days === 0
                              ? 'Today'
                              : `${s._days}d`
                            }

                          </span>

                        </div>

                      ))}

                    </div>

                  )}

                </div>

              </div>

            )}

          </section>

        </div>

      </main>


      <footer className="retainly-footer">
        <div className="footer-decoration-one" />
        <div className="footer-decoration-two" />

        <div className="footer-inner">
          <div className="footer-grid">

            <div>
              <Link className="brand" to="/">
                <RetainlyLogo />
                <span>Retainly</span>
              </Link>
              <p className="footer-description">
                See where your recurring money goes, catch price changes,
                track renewals, and make smarter subscription decisions.
              </p>
            </div>

            <div>
              <h3 className="footer-title">Explore</h3>
              <div className="footer-links">
                <Link to="/dashboard">Dashboard</Link>
                <Link to="/subscriptions">Subscriptions</Link>
                <Link to="/insights">Insights</Link>
                <Link to="/alerts">Alerts</Link>
              </div>
            </div>

            <div>
              <h3 className="footer-title">Stay in control</h3>
              <div className="clarity-card">
                <strong>Clarity before the next charge.</strong>
                <p>
                  Review spending patterns, watch your monthly budget,
                  and use renewal alerts before subscriptions charge again.
                </p>
              </div>
            </div>

          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Retainly</span>
            <span>Built for clearer subscription decisions.</span>
          </div>
        </div>
      </footer>

    </div>

  </>

  )

}