"use client"

import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react"
import * as React from "react"
import { IoMailOutline, IoRefreshOutline, IoArrowBackOutline } from "react-icons/io5"

/**
 * idle: an ordinary login. checking: waiting for the answer. denied: wrong input.
 * gathering: the dots line up, one per box. splitting: the field is cut into boxes.
 * code: waiting for the digits. verifying: waiting for the code answer. rejected: wrong code.
 * joining: the boxes close into one field. done: one green field with a check mark.
 * returning: back to the initial field, with no check mark.
 */
export type SplitFieldPhase =
  | "idle"
  | "checking"
  | "denied"
  | "gathering"
  | "splitting"
  | "code"
  | "verifying"
  | "rejected"
  | "joining"
  | "done"
  | "returning"

const defaultCopy = {
  title: "Log in",
  description: "Welcome back.",
  email: "Email",
  password: "Password",
  forgot: "Forgot password?",
  submit: "Log in",
  checking: "Checking",
  missingEmail: "Enter your email.",
  missingPassword: "Enter your password.",
  wrongPassword: "Wrong password. Try again.",
  codeTitle: "Two-step verification",
  codeDescription: "Enter the code from your authenticator app.",
  code: "Verification code",
  resend: "Resend code",
  resent: "Code sent",
  verify: "Verify",
  verifying: "Verifying",
  incomplete: "Enter the full code.",
  wrongCode: "That code did not match. Try again.",
  accepted: "Code accepted.",
  verified: "Verified",
  opening: "Signing you in",
  back: "Back to password",
}

export interface SplitFieldProps {
  /** Return true, or a promise of true, when the email and password are right. */
  onPassword: (login: { email: string; password: string }) => boolean | Promise<boolean>
  /** Return true, or a promise of true, when the code is right. */
  onCode: (code: string) => boolean | Promise<boolean>
  /** Called when the boxes have joined and the check mark is drawn. */
  onDone?: () => void
  /** Called when the person presses "Forgot password?". Without it the link is not shown. */
  onForgot?: () => void
  /** Called when the person asks for a new code. */
  onResend?: () => void
  /** Number of digits in the code. */
  length?: number
  /** Email shown at the start. */
  defaultEmail?: string
  /** A logo or mark above the title. */
  logo?: React.ReactNode
  /** A line under the form, such as a sign up link. */
  footer?: React.ReactNode
  /** Makes the card a pane of frosted glass. Use it over a page with color behind it. */
  glass?: boolean
  /** Replace any of the words on the card. */
  copy?: Partial<typeof defaultCopy>
  className?: string
}

/** Height of the field. The boxes keep it, so nothing on the card moves when the field divides. */
const FIELD = 56
const RADIUS = 10
const DOT = 8
const PITCH = 13
const PAD = 16
/** Milliseconds the light needs to cross one box. */
const SWEEP = 85
/** How far the liquid reaches. Shapes closer than about this stay joined. */
const GOO = 4

const SUCCESS = "#10b981"
const mix = (color: string, percent: number) => `color-mix(in oklab, ${color} ${percent}%, transparent)`
const RIM = mix("hsl(var(--foreground))", 40)
const EASE = [0.22, 1, 0.36, 1] as const
/** A very long password runs out on the left. It fades there, so no dot is cut in half. */
const fade = "linear-gradient(90deg, transparent 4px, black 26px)"

const keyframes = `
@keyframes split-field-caret { 0%, 55% { opacity: 1 } 56%, 100% { opacity: 0 } }
@keyframes split-field-spin { to { transform: rotate(360deg) } }
@keyframes split-field-wave { 0%, 60%, 100% { opacity: 1 } 30% { opacity: 0.3 } }
@keyframes split-field-cue { 0%, 100% { opacity: 0.3 } 50% { opacity: 0.75 } }
`

const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
/** A small text button with a finger-sized area around it. */
const link = `relative rounded-sm transition-[color,opacity] duration-200 before:absolute before:-inset-x-2 before:content-[''] hover:text-foreground disabled:pointer-events-none ${focusRing}`

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true" style={{ animation: "split-field-spin 0.7s linear infinite" }}>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.75" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  )
}

/** Words that change in place: the old line leaves upward, the new one comes from below. */
export function Swap({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  const reduced = useReducedMotion() ?? false
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={id}
        className={className}
        initial={{ opacity: 0, y: reduced ? 0 : 5 }}
        animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.2, ease: EASE } }}
        exit={{ opacity: 0, y: reduced ? 0 : -4, transition: { duration: reduced ? 0 : 0.09, ease: "easeIn" } }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  )
}

/** Two lines of text in one place. The place is as tall as the taller one, so the card keeps its height. */
export function Stack({ lines, id, children }: { lines: string[]; id: string; children: React.ReactNode }) {
  return (
    <span className="grid">
      {lines.map((line, i) => (
        <span key={i} aria-hidden="true" className="invisible col-start-1 row-start-1">
          {line}
        </span>
      ))}
      <Swap id={id} className="col-start-1 row-start-1 block">
        {children}
      </Swap>
    </span>
  )
}

export function SplitField({
  onPassword,
  onCode,
  onDone,
  onForgot,
  onResend,
  length = 6,
  defaultEmail = "",
  logo,
  footer,
  glass = false,
  copy: words,
  className = "",
}: SplitFieldProps) {
  const copy = { ...defaultCopy, ...words }
  const n = Math.max(3, Math.min(8, Math.round(length)))
  const reduced = useReducedMotion() ?? false
  const id = React.useId()

  const [phase, setPhaseState] = React.useState<SplitFieldPhase>("idle")
  const phaseRef = React.useRef<SplitFieldPhase>("idle")
  /** The phase right now, also inside a function that started earlier. */
  const now = (): SplitFieldPhase => phaseRef.current
  const setPhase = (next: SplitFieldPhase) => {
    phaseRef.current = next
    setPhaseState(next)
  }
  const [email, setEmail] = React.useState(defaultEmail)
  const [password, setPassword] = React.useState("")
  const [code, setCodeState] = React.useState("")
  const codeRef = React.useRef("")
  const setCode = (next: string) => {
    codeRef.current = next
    setCodeState(next)
  }
  const [peek, setPeek] = React.useState(-1)
  const [message, setMessage] = React.useState("")
  const [focused, setFocused] = React.useState<"password" | "code" | null>(null)
  const [resent, setResent] = React.useState(false)
  const [width, setWidth] = React.useState(328)

  const track = React.useRef<HTMLDivElement>(null)
  const emailInput = React.useRef<HTMLInputElement>(null)
  const passwordInput = React.useRef<HTMLInputElement>(null)
  const codeInput = React.useRef<HTMLInputElement>(null)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])
  const peekTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const wipeTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  /** A short "no", just before the reaction. */
  const shake = () => {
    if (!reduced && track.current) animate(track.current, { x: [0, -7, 6, -4, 3, 0] }, { duration: 0.34, ease: "easeOut" })
  }
  /** `stay` marks a pause for reading. Reduced motion skips the moves, not the pauses. */
  const later = (ms: number, run: () => void, stay = false) => {
    const timer = setTimeout(run, reduced && !stay ? 0 : ms)
    timers.current.push(timer)
    return timer
  }
  React.useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      clearTimeout(peekTimer.current)
      clearTimeout(wipeTimer.current)
    },
    []
  )

  React.useLayoutEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => setWidth(el.offsetWidth)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const gathering = phase === "gathering"
  const split = phase === "splitting" || phase === "code" || phase === "verifying" || phase === "rejected"
  const closing = phase === "joining" || phase === "returning"
  const accepted = phase === "joining" || phase === "done"
  const step = split || accepted ? "code" : "login"
  const said = gathering || step === "code" ? "code" : "login"
  const busy = phase === "checking" || gathering || phase === "splitting" || phase === "verifying" || closing || phase === "done"
  const error = phase === "denied" || phase === "rejected"

  const gap = width / n < 44 ? 6 : 10
  const boxWidth = Math.floor((width - (n - 1) * gap) / n)
  const inset = Math.floor((width - (n * boxWidth + (n - 1) * gap)) / 2)
  const edge = (j: number) => Math.round((j * width) / n)
  const boxLeft = (j: number) => inset + j * (boxWidth + gap)
  const slot = (j: number) => (edge(j) + edge(j + 1)) / 2 - DOT / 2
  const digitSize = Math.max(16, Math.min(28, Math.round(boxWidth * 0.62)))

  const reach = (j: number) => (edge(j) / Math.max(1, width)) * ((n * SWEEP) / 1000)
  const close = (j: number) => Math.max(0, Math.min(j, n - j) - 1) * 0.055
  const side = (seam: number) =>
    reduced
      ? { duration: 0 }
      : split
        ? { type: "spring" as const, stiffness: 430, damping: 23, mass: 0.8, delay: reach(seam) }
        : phase === "joining"
          ? { type: "spring" as const, stiffness: 360, damping: 30, delay: close(seam) }
          : phase === "returning"
            ? { type: "spring" as const, stiffness: 320, damping: 28 }
            : { duration: 0 }
  const boxMove = (j: number) => ({ left: side(j), right: side(j + 1) })

  const coarse = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches
  const moveFocus = (from: HTMLInputElement | null, to: HTMLInputElement | null) => {
    if (document.activeElement === from || !coarse()) to?.focus({ preventScroll: true })
  }

  const submitPassword = async () => {
    if (now() !== "idle" && now() !== "denied") return
    clearTimeout(wipeTimer.current)
    if (!email.trim() || !password) {
      setMessage(!email.trim() ? copy.missingEmail : copy.missingPassword)
      ;(!email.trim() ? emailInput.current : passwordInput.current)?.focus()
      return
    }
    setMessage("")
    setPeek(-1)
    setPhase("checking")
    let right = false
    try {
      right = await onPassword({ email: email.trim(), password })
    } catch {
      right = false
    }
    if (now() !== "checking") return
    if (!right) {
      setPhase("denied")
      shake()
      setMessage(copy.wrongPassword)
      wipeTimer.current = later(520, () => setPassword(""), true)
      return
    }
    setPhase("gathering")
    later(320, () => {
      moveFocus(passwordInput.current, codeInput.current)
      setPhase("splitting")
      setPassword("")
      setCode("")
    })
    later(320 + n * SWEEP + 300, () => {
      setPhase("code")
      if (codeRef.current.length === n) void submitCode(codeRef.current)
    })
  }

  const submitCode = async (digits: string) => {
    if (now() !== "code") return
    if (digits.length < n) {
      setMessage(copy.incomplete)
      codeInput.current?.focus({ preventScroll: true })
      return
    }
    setMessage("")
    setPhase("verifying")
    let right = false
    try {
      right = await onCode(digits)
    } catch {
      right = false
    }
    if (now() !== "verifying") return
    if (!right) {
      setPhase("rejected")
      shake()
      setMessage(copy.wrongCode)
      later(
        620,
        () => {
          setCode("")
          setPhase("code")
        },
        true
      )
      return
    }
    setPhase("joining")
    later(520, () => setPhase("done"))
    later(520 + 400, () => onDone?.(), true)
  }

  const goBack = () => {
    if (now() !== "code") return
    const from = document.activeElement === codeInput.current ? codeInput.current : null
    setMessage("")
    setCode("")
    setPhase("returning")
    later(480, () => {
      setPhase("idle")
      moveFocus(from, passwordInput.current)
    })
  }

  const chars = Array.from(password)
  const count = chars.length

  const typePassword = (value: string) => {
    let before = count
    if (now() === "denied") {
      clearTimeout(wipeTimer.current)
      if (value.length > password.length && value.startsWith(password)) {
        value = value.slice(password.length)
        before = 0
      }
      setPhase("idle")
    }
    if (now() !== "idle") return
    setMessage("")
    clearTimeout(peekTimer.current)
    const next = Array.from(value).length
    if (next === before + 1) {
      setPeek(next - 1)
      peekTimer.current = setTimeout(() => setPeek(-1), 650)
    } else setPeek(-1)
    setPassword(value)
  }

  const typeCode = (value: string) => {
    if (now() !== "code" && now() !== "splitting") return
    const digits = value.replace(/\D/g, "").slice(0, n)
    setMessage("")
    setCode(digits)
    if (digits.length === n && now() === "code") void submitCode(digits)
  }

  const keepCaretAtEnd = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    const all = el.selectionStart === 0 && el.selectionEnd === el.value.length
    if (!all && el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length)
  }

  const showPassword = phase === "idle" || phase === "checking" || phase === "denied" || gathering
  const overflow = Math.min(0, width - PAD - (PAD + count * PITCH + 6))
  const spring = { type: "spring" as const, stiffness: 520, damping: 40 }
  const rim = accepted ? SUCCESS : error ? "hsl(var(--destructive))" : phase === "splitting" ? mix("hsl(var(--ring))", 85) : RIM
  const well = accepted ? mix(SUCCESS, 20) : mix("hsl(var(--foreground))", 9)
  const soft = glass ? "text-foreground/80" : "text-muted-foreground"

  const buttonLabel =
    phase === "checking" ? copy.checking : phase === "verifying" ? copy.verifying : accepted ? copy.opening : said === "code" ? copy.verify : copy.submit
  const spinning = phase === "checking" || phase === "verifying" || accepted
  const status =
    phase === "checking"
      ? copy.checking
      : phase === "splitting" || phase === "code"
        ? `${copy.codeTitle}. ${copy.codeDescription}`
        : phase === "verifying"
          ? copy.verifying
          : accepted
            ? copy.verified
            : ""

  return (
    <form
      noValidate
      data-phase={phase}
      onSubmit={(e) => {
        e.preventDefault()
        if (step === "login") void submitPassword()
        else void submitCode(code)
      }}
      style={
        glass
          ? {
              backgroundColor: mix("hsl(var(--card))", 55),
              backgroundImage: `linear-gradient(140deg, ${mix("hsl(var(--foreground))", 11)} 0%, transparent 34%, transparent 72%, ${mix("hsl(var(--foreground))", 4)} 100%)`,
              backdropFilter: "blur(28px) saturate(1.6)",
              WebkitBackdropFilter: "blur(28px) saturate(1.6)",
              borderColor: mix("hsl(var(--foreground))", 16),
            }
          : undefined
      }
      className={`w-full max-w-sm rounded-3xl border border-border bg-card p-7 text-card-foreground shadow-[inset_0_1px_0_0_color-mix(in_oklab,hsl(var(--foreground))_20%,transparent),0_2px_6px_0_rgb(0_0_0/0.18),0_36px_80px_-28px_rgb(0_0_0/0.55)] transition-[opacity,transform,filter] duration-300 ease-out selection:bg-primary selection:text-primary-foreground max-[380px]:p-5 ${className}`}
    >
      <style>{keyframes}</style>
      <p role="status" className="sr-only">
        {status}
      </p>
      {logo && <div className="mb-5">{logo}</div>}

      <h2 className="text-2xl leading-8 font-semibold tracking-[-0.02em]">
        <Stack lines={[copy.title, copy.codeTitle]} id={said}>
          {said === "code" ? copy.codeTitle : copy.title}
        </Stack>
      </h2>
      <p className={`mt-1.5 text-[15px] leading-5 text-pretty ${soft}`}>
        <Stack lines={[copy.description, copy.codeDescription]} id={said + String(accepted)}>
          {accepted ? copy.accepted : said === "code" ? copy.codeDescription : copy.description}
        </Stack>
      </p>

      <label htmlFor={`${id}-email`} className="mt-5 block text-sm font-medium">
        {copy.email}
      </label>
      <input
        ref={emailInput}
        id={`${id}-email`}
        type="email"
        name="email"
        autoComplete="username"
        value={email}
        disabled={said === "code" || busy}
        onChange={(e) => {
          setEmail(e.target.value)
          setMessage("")
        }}
        style={{ height: FIELD, borderColor: said === "code" ? "transparent" : RIM }}
        className="mt-2 block w-full rounded-xl border-[1.5px] bg-foreground/[0.09] px-4 text-[15px] transition-[border-color,background-color,box-shadow,color] duration-300 outline-none placeholder:text-muted-foreground enabled:hover:bg-foreground/[0.12] focus-visible:!border-ring focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,hsl(var(--ring))_28%,transparent)] disabled:bg-foreground/[0.06] disabled:text-foreground/80"
      />

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-2 text-sm">
        <label htmlFor={said === "code" ? `${id}-code` : `${id}-password`} className="col-start-1 row-start-1 font-medium">
          <Swap id={said} className="block">
            {said === "code" ? copy.code : copy.password}
          </Swap>
        </label>

        <div ref={track} className="relative col-span-2 row-start-2" style={{ height: FIELD }}>
          <svg aria-hidden="true" className="pointer-events-none absolute size-0">
            <filter id={`${id}-goo`} x="-10%" y="-45%" width="120%" height="190%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceAlpha" stdDeviation={GOO} result="soft" />
              <feColorMatrix in="soft" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10" result="shape" />
              <feMorphology in="shape" operator="erode" radius="1.5" result="inside" />
              <feComposite in="shape" in2="inside" operator="out" result="edge" />
              <feFlood style={{ floodColor: rim, transition: "flood-color 240ms ease-out" }} result="rim-color" />
              <feComposite in="rim-color" in2="edge" operator="in" result="rim" />
              <feFlood style={{ floodColor: well, transition: "flood-color 240ms ease-out" }} result="well-color" />
              <feComposite in="well-color" in2="inside" operator="in" result="well" />
              <feMerge>
                <feMergeNode in="well" />
                <feMergeNode in="rim" />
              </feMerge>
            </filter>
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              filter: `url(#${id}-goo)${accepted ? ` drop-shadow(0 0 18px ${mix(SUCCESS, 42)})` : ""}`,
              transition: "filter 300ms ease-out",
            }}
          >
            {Array.from({ length: n }, (_, j) => {
              const lap = RADIUS + 2
              const left = edge(j) - (j > 0 ? lap : 0)
              const right = edge(j + 1) + (j < n - 1 ? lap : 0)
              return (
                <motion.span
                  key={j}
                  className="absolute inset-y-0 bg-foreground"
                  style={{ borderRadius: RADIUS }}
                  initial={false}
                  animate={{ left: split ? boxLeft(j) : left, right: width - (split ? boxLeft(j) + boxWidth : right) }}
                  transition={boxMove(j)}
                />
              )
            })}
          </div>

          {phase === "splitting" && !reduced && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: RADIUS + 2 }}>
              {Array.from({ length: n - 1 }, (_, k) => (
                <motion.span
                  key={k}
                  className="absolute inset-y-0 w-7 mix-blend-plus-lighter"
                  style={{ left: edge(k + 1) - 14, background: `radial-gradient(closest-side, ${mix("hsl(var(--ring))", 85)}, transparent)` }}
                  initial={{ opacity: 0, scaleY: 0.5 }}
                  animate={{ opacity: [0, 1, 0], scaleY: [0.5, 1.15, 1.15] }}
                  transition={{ duration: 0.42, delay: reach(k + 1), times: [0, 0.25, 1], ease: "easeOut" }}
                />
              ))}
              <motion.span
                className="absolute inset-y-0 left-0 w-[3px] rounded-full bg-ring"
                style={{ boxShadow: `0 0 16px 4px ${mix("hsl(var(--ring))", 80)}` }}
                initial={{ x: 0, opacity: 0 }}
                animate={{ x: width, opacity: [0, 1, 1, 0] }}
                transition={{ duration: (n * SWEEP) / 1000, ease: "linear", times: [0, 0.08, 0.9, 1] }}
              />
            </div>
          )}

          {accepted && !reduced && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: RADIUS + 2 }}>
              <motion.span
                className="absolute inset-y-0 left-0 w-2/5 mix-blend-plus-lighter"
                style={{ background: `linear-gradient(90deg, transparent, ${mix(SUCCESS, 30)}, transparent)` }}
                initial={{ x: -width * 0.4 }}
                animate={{ x: width }}
                transition={{ duration: 0.75, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
          )}

          {Array.from({ length: n }, (_, j) => {
            const digit = code[j]
            const here = j === Math.min(code.length, n - 1)
            const active = phase === "code" && focused === "code" && here
            const cue = phase === "code" && focused !== "code" && here
            const waiting = split && !digit && !active
            return (
              <motion.div
                key={j}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0"
                initial={false}
                animate={{ left: split ? boxLeft(j) : edge(j), right: width - (split ? boxLeft(j) + boxWidth : edge(j + 1)) }}
                transition={boxMove(j)}
              >
                <span
                  className="absolute inset-0"
                  style={{
                    borderRadius: RADIUS + 2,
                    opacity: active ? 1 : 0,
                    transition: active ? "opacity 160ms ease-out" : "none",
                    boxShadow: `inset 0 0 0 1.5px hsl(var(--ring)), 0 0 0 4px ${mix("hsl(var(--ring))", 26)}`,
                  }}
                />
                {cue && (
                  <span
                    className="absolute inset-0"
                    style={{
                      borderRadius: RADIUS + 2,
                      boxShadow: `inset 0 0 0 1.5px hsl(var(--ring))`,
                      opacity: 0.6,
                      animation: reduced ? undefined : "split-field-cue 1.6s ease-in-out infinite",
                    }}
                  />
                )}
                <span
                  className="absolute top-1/2 left-1/2 rounded-full"
                  style={{
                    width: DOT,
                    height: DOT,
                    margin: -DOT / 2,
                    opacity: waiting ? 1 : 0,
                    transform: phase === "splitting" ? "scale(1)" : "scale(0.7)",
                    transition:
                      phase === "splitting" || reduced
                        ? "none"
                        : `background-color 500ms ease-out, transform 500ms ease-out, opacity ${waiting ? "160ms ease-out 160ms" : "0ms"}`,
                    backgroundColor: phase === "splitting" ? "hsl(var(--foreground))" : mix("hsl(var(--foreground))", 26),
                  }}
                />
                {active && !digit && (
                  <span
                    className="absolute top-1/2 left-1/2 -mt-3.5 -ml-px h-7 w-0.5 rounded-full bg-ring"
                    style={{ animation: reduced ? undefined : "split-field-caret 1.1s step-end infinite" }}
                  />
                )}
                <AnimatePresence initial={false} custom={accepted}>
                  {digit && split && (
                    <motion.span
                      key={digit + j}
                      custom={accepted}
                      className={`absolute inset-0 grid place-items-center leading-none font-semibold tabular-nums transition-colors duration-200 ${phase === "rejected" ? "text-destructive" : ""}`}
                      style={{ fontSize: digitSize }}
                      variants={{
                        from: { opacity: 0, y: reduced ? 0 : 12, scale: reduced ? 1 : 0.7, filter: reduced ? "blur(0px)" : "blur(4px)" },
                        shown: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
                        gone: (join: boolean) =>
                          join && !reduced
                            ? {
                                x: width / 2 - (boxLeft(j) + boxWidth / 2),
                                opacity: 0,
                                scale: 0.3,
                                filter: "blur(3px)",
                                transition: { duration: 0.3, delay: Math.min(j, n - 1 - j) * 0.03, ease: [0.5, 0, 0.75, 0.3] },
                              }
                            : { opacity: 0, scale: reduced ? 1 : 0.6, transition: { duration: reduced ? 0 : 0.16 } },
                      }}
                      initial="from"
                      animate="shown"
                      exit="gone"
                      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 26 }}
                    >
                      <span style={phase === "verifying" && !reduced ? { animation: `split-field-wave 0.9s ease-in-out ${j * 0.08}s infinite` } : undefined}>
                        {digit}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-[opacity,box-shadow] duration-200"
            style={{
              borderRadius: RADIUS + 2,
              opacity: showPassword && !gathering && (focused === "password" || phase === "denied") ? 1 : 0,
              boxShadow: `inset 0 0 0 1.5px ${phase === "denied" ? "hsl(var(--destructive))" : "hsl(var(--ring))"}, 0 0 0 4px ${mix(phase === "denied" ? "hsl(var(--destructive))" : "hsl(var(--ring))", 26)}`,
            }}
          />

          {showPassword && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
              style={overflow < 0 && !gathering ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
            >
              <div className="absolute inset-y-0 left-0 transition-transform duration-200" style={{ transform: `translateX(${gathering ? 0 : overflow}px)` }}>
                <AnimatePresence initial={false}>
                  {chars.map((letter, i) => {
                    const home = PAD + i * PITCH
                    const extra = gathering && i >= n
                    return (
                      <motion.span
                        key={i}
                        className="absolute top-1/2 left-0"
                        style={{ width: DOT, height: DOT, marginTop: -DOT / 2 }}
                        initial={{ x: home, opacity: 0 }}
                        animate={{ x: gathering && i < n ? slot(i) : home, opacity: extra ? 0 : 1 }}
                        exit={{ opacity: 0, scale: 0.4, transition: { duration: reduced ? 0 : 0.18, delay: reduced ? 0 : Math.min(i, n) * 0.012 } }}
                        transition={reduced ? { duration: 0 } : extra ? { duration: 0.1 } : gathering ? { ...spring, delay: i * 0.024 } : { duration: 0.12 }}
                      >
                        <span
                          className={`absolute inset-0 rounded-full transition-[transform,background-color] duration-150 ${phase === "denied" ? "bg-destructive" : "bg-foreground"}`}
                          style={{ transform: peek === i ? "scale(0)" : "scale(1)" }}
                        />
                        <span
                          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[15px] leading-none transition-opacity duration-150"
                          style={{ opacity: peek === i ? 1 : 0 }}
                        >
                          {peek === i ? letter : ""}
                        </span>
                      </motion.span>
                    )
                  })}
                </AnimatePresence>
                {gathering &&
                  Array.from({ length: Math.max(0, n - count) }, (_, k) => {
                    const j = count + k
                    return (
                      <motion.span
                        key={`fill-${j}`}
                        className="absolute top-1/2 left-0 rounded-full bg-foreground"
                        style={{ width: DOT, height: DOT, marginTop: -DOT / 2, x: slot(j) }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={reduced ? { duration: 0 } : { ...spring, delay: 0.1 + k * 0.03 }}
                      />
                    )
                  })}
                {focused === "password" && (phase === "idle" || phase === "denied") && (
                  <span
                    className="absolute top-1/2 left-0 -mt-2.5 h-5 w-px bg-foreground"
                    style={{ transform: `translateX(${PAD + count * PITCH - 1}px)`, animation: reduced ? undefined : "split-field-caret 1.1s step-end infinite" }}
                  />
                )}
              </div>
            </div>
          )}

          {accepted && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-base font-semibold"
              style={{ color: SUCCESS }}
              initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={reduced ? { duration: 0 } : { duration: 0.26, delay: 0.24, ease: EASE }}
            >
              <svg viewBox="0 0 16 16" className="size-[22px]" fill="none">
                <motion.path
                  d="M3.2 8.4l3.1 3.1 6.5-7"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: reduced ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : 0.28, ease: [0.3, 0, 0.1, 1] }}
                />
              </svg>
              {copy.verified}
            </motion.div>
          )}

          <input
            ref={passwordInput}
            id={`${id}-password`}
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            tabIndex={step === "login" ? undefined : -1}
            aria-hidden={step === "login" ? undefined : true}
            aria-invalid={phase === "denied"}
            aria-describedby={message && step === "login" ? `${id}-message` : undefined}
            onChange={(e) => typePassword(e.target.value)}
            onSelect={keepCaretAtEnd}
            onFocus={() => setFocused("password")}
            onBlur={() => setFocused((f) => (f === "password" ? null : f))}
            className={`absolute inset-0 size-full cursor-text rounded-xl bg-transparent px-4 text-transparent caret-transparent focus-visible:outline-none selection:bg-transparent selection:text-transparent ${step === "login" ? "" : "pointer-events-none"}`}
          />
          <input
            ref={codeInput}
            id={`${id}-code`}
            type="text"
            name="code"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            value={code}
            tabIndex={split ? undefined : -1}
            aria-hidden={split ? undefined : true}
            aria-invalid={phase === "rejected"}
            aria-describedby={message && step === "code" ? `${id}-message` : undefined}
            onChange={(e) => typeCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") goBack()
            }}
            onSelect={keepCaretAtEnd}
            onFocus={() => setFocused("code")}
            onBlur={() => setFocused((f) => (f === "code" ? null : f))}
            className={`absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent focus-visible:outline-none selection:bg-transparent selection:text-transparent ${split ? "" : "pointer-events-none"}`}
          />
        </div>

        <div className={`col-start-2 row-start-1 ${soft}`}>
          {said === "code" ? (
            <button
              type="button"
              disabled={phase !== "code" || resent}
              onClick={() => {
                onResend?.()
                setResent(true)
                later(2400, () => setResent(false), true)
                if (!coarse()) codeInput.current?.focus({ preventScroll: true })
              }}
              style={{ opacity: accepted ? 0 : 1 }}
              className={`${link} before:-top-4 before:-bottom-2`}
            >
              <Swap id={String(resent)} className="block">
                {resent ? copy.resent : copy.resend}
              </Swap>
            </button>
          ) : (
            onForgot && (
              <button type="button" onClick={onForgot} className={`${link} before:-top-4 before:-bottom-2`}>
                {copy.forgot}
              </button>
            )
          )}
        </div>
      </div>

      <div id={`${id}-message`} role="alert" className="min-h-7">
        <AnimatePresence initial={false}>
          {message && (
            <motion.p
              key={message}
              className="pt-1.5 text-[13px] leading-5 text-destructive"
              initial={{ opacity: 0, y: reduced ? 0 : -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <button
        type="submit"
        disabled={busy || phase === "rejected"}
        style={{ height: FIELD }}
        className={`flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-[15px] font-semibold transition-[background-color,color,box-shadow,filter] duration-300 disabled:pointer-events-none ${focusRing} ${
          said === "code"
            ? "bg-foreground/10 text-foreground/85 shadow-[inset_0_0_0_1px_color-mix(in_oklab,hsl(var(--foreground))_10%,transparent)] hover:bg-foreground/15 active:bg-foreground/20"
            : "bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.5),0_8px_24px_-8px_color-mix(in_oklab,hsl(var(--primary))_60%,transparent)] hover:brightness-95 active:brightness-90"
        }`}
      >
        <Swap id={buttonLabel} className="flex items-center gap-2">
          {spinning && <Spinner />}
          {buttonLabel}
        </Swap>
      </button>

      <div className={`mt-5 flex min-h-5 justify-center text-sm ${soft} ${phase === "returning" ? "pointer-events-none" : ""}`}>
        <Swap id={said} className="block">
          {said === "code" ? (
            <button
              type="button"
              disabled={phase !== "code"}
              onClick={goBack}
              style={{ opacity: phase === "code" ? 1 : accepted ? 0 : 0.5 }}
              className={`${link} before:-inset-y-3`}
            >
              {copy.back}
            </button>
          ) : (
            footer
          )}
        </Swap>
      </div>
    </form>
  )
}

export interface SplitEmailOtpFieldProps {
  email: string
  onEmailChange: (value: string) => void
  onEmailBlur?: () => void
  emailSuggestion?: string | null
  onAcceptSuggestion?: () => void
  onRequestOtp: (email: string) => Promise<{ ok: boolean; error?: string }>
  onVerifyOtp: (code: string) => Promise<{ ok: boolean; error?: string }>
  onDone: () => void
  onReturnToEmail?: () => void
  onPhaseChange?: (phase: SplitFieldPhase) => void
  canSubmitEmail: boolean
  isDark: boolean
  countdownText?: string
  countdownExpired?: boolean
  showCountdown?: boolean
  externalError?: string | null
  turnstileNode?: React.ReactNode
  extraFieldsNode?: React.ReactNode
  onResendOtp?: () => Promise<boolean> | void
  resendLabel?: string
  resendDisabled?: boolean
  autoSubmit?: boolean
  emailLabel?: string
  emailPlaceholder?: string
  codeLabel?: string
  submitLabel?: string
  submittingLabel?: string
  verifyLabel?: string
  verifyingLabel?: string
  verifiedLabel?: string
  backLabel?: string
  beforeEmailSubmit?: () => boolean
  length?: number
  initialPhase?: "idle" | "code"
}

/**
 * Email-to-OTP SplitField adaptation:
 * Step 1 renders the Email input inside the gooey field + Turnstile below.
 * On send-otp success, Turnstile collapses smoothly while the Email field itself
 * gathers into 6 dots and splits via a light-beam sweep into 6 OTP boxes.
 * On verify-otp success, the boxes join into a single green "Verified" field
 * before invoking onDone().
 */
export function SplitEmailOtpField({
  email,
  onEmailChange,
  onEmailBlur,
  emailSuggestion,
  onAcceptSuggestion,
  onRequestOtp,
  onVerifyOtp,
  onDone,
  onReturnToEmail,
  onPhaseChange,
  canSubmitEmail,
  isDark,
  countdownText = "",
  countdownExpired = false,
  showCountdown = true,
  externalError,
  turnstileNode,
  extraFieldsNode,
  onResendOtp,
  resendLabel = "Resend code",
  resendDisabled = false,
  autoSubmit = true,
  emailLabel = "Email Address",
  emailPlaceholder = "recruiter@company.com or personal email",
  codeLabel = "6-Digit Verification Code",
  submitLabel = "Continue",
  submittingLabel = "Sending code...",
  verifyLabel = "View Resume",
  verifyingLabel = "Verifying...",
  verifiedLabel = "Opening resume...",
  backLabel = "Change email",
  beforeEmailSubmit,
  length = 6,
  initialPhase = "idle",
}: SplitEmailOtpFieldProps) {
  const n = Math.max(3, Math.min(8, Math.round(length)))
  const reduced = useReducedMotion() ?? false
  const id = React.useId()

  const [phase, setPhaseState] = React.useState<SplitFieldPhase>(initialPhase)
  const phaseRef = React.useRef<SplitFieldPhase>(initialPhase)
  const now = (): SplitFieldPhase => phaseRef.current
  const setPhase = (next: SplitFieldPhase) => {
    phaseRef.current = next
    setPhaseState(next)
    onPhaseChange?.(next)
  }

  React.useEffect(() => {
    if (initialPhase === "code" && phaseRef.current === "idle") {
      emailInput.current?.blur()
      phaseRef.current = "code"
      setPhaseState("code")
      onPhaseChange?.("code")
      const focusTimer = setTimeout(() => codeInput.current?.focus(), 60)
      return () => clearTimeout(focusTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPhase])

  const [code, setCodeState] = React.useState("")
  const codeRef = React.useRef("")
  const setCode = (next: string) => {
    codeRef.current = next
    setCodeState(next)
  }

  const [message, setMessage] = React.useState("")
  const [focused, setFocused] = React.useState<"email" | "code" | null>(null)
  const [width, setWidth] = React.useState(328)
  const [resending, setResending] = React.useState(false)

  const track = React.useRef<HTMLDivElement>(null)
  const emailInput = React.useRef<HTMLInputElement>(null)
  const codeInput = React.useRef<HTMLInputElement>(null)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])

  const shake = () => {
    if (!reduced && track.current) animate(track.current, { x: [0, -7, 6, -4, 3, 0] }, { duration: 0.34, ease: "easeOut" })
  }

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  const later = (ms: number, run: () => void, stay = false) => {
    const timer = setTimeout(run, reduced && !stay ? 0 : ms)
    timers.current.push(timer)
    return timer
  }

  React.useEffect(
    () => () => {
      clearTimers()
    },
    []
  )

  React.useLayoutEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => setWidth(el.offsetWidth)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  React.useEffect(() => {
    if (externalError && (phase === "idle" || phase === "denied")) {
      setMessage(externalError)
    } else if (!externalError && phase === "idle") {
      setMessage("")
    }
  }, [externalError, phase])

  const gathering = phase === "gathering"
  const split = phase === "splitting" || phase === "code" || phase === "verifying" || phase === "rejected"
  const closing = phase === "joining" || phase === "returning"
  const accepted = phase === "joining" || phase === "done"
  const step = split || accepted ? "code" : "email"
  const said = gathering || step === "code" ? "code" : "email"
  const busy = phase === "checking" || gathering || phase === "splitting" || phase === "verifying" || closing || phase === "done"
  const error = phase === "denied" || phase === "rejected"

  const gap = width / n < 44 ? 6 : 10
  const boxWidth = Math.floor((width - (n - 1) * gap) / n)
  const inset = Math.floor((width - (n * boxWidth + (n - 1) * gap)) / 2)
  const edge = (j: number) => Math.round((j * width) / n)
  const boxLeft = (j: number) => inset + j * (boxWidth + gap)
  const slot = (j: number) => (edge(j) + edge(j + 1)) / 2 - DOT / 2
  const digitSize = Math.max(16, Math.min(28, Math.round(boxWidth * 0.62)))

  const reach = (j: number) => (edge(j) / Math.max(1, width)) * ((n * SWEEP) / 1000)
  const close = (j: number) => Math.max(0, Math.min(j, n - j) - 1) * 0.055
  const side = (seam: number) =>
    reduced
      ? { duration: 0 }
      : split
        ? { type: "spring" as const, stiffness: 430, damping: 23, mass: 0.8, delay: reach(seam) }
        : phase === "joining"
          ? { type: "spring" as const, stiffness: 360, damping: 30, delay: close(seam) }
          : phase === "returning"
            ? { type: "spring" as const, stiffness: 320, damping: 28 }
            : { duration: 0 }
  const boxMove = (j: number) => ({ left: side(j), right: side(j + 1) })

  const coarse = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches
  const moveFocus = (from: HTMLInputElement | null, to: HTMLInputElement | null) => {
    if (document.activeElement === from || !coarse()) to?.focus({ preventScroll: true })
  }

  const submitEmail = async () => {
    if (now() !== "idle" && now() !== "denied") return
    if (beforeEmailSubmit && !beforeEmailSubmit()) {
      return
    }
    const trimmed = email.trim()
    if (!trimmed || !trimmed.includes("@")) {
      setPhase("denied")
      shake()
      setMessage("Please enter a valid email address.")
      emailInput.current?.focus()
      return
    }

    setMessage("")
    setPhase("checking")
    let res: { ok: boolean; error?: string } = { ok: false }
    try {
      res = await onRequestOtp(trimmed)
    } catch (err: unknown) {
      res = { ok: false, error: err instanceof Error ? err.message : "Failed to send code." }
    }
    if (now() !== "checking") return
    if (!res.ok) {
      setPhase("denied")
      shake()
      setMessage(res.error || "Unable to send verification code. Please try again.")
      return
    }

    setPhase("gathering")
    later(320, () => {
      moveFocus(emailInput.current, codeInput.current)
      setPhase("splitting")
      setCode("")
    })
    later(320 + n * SWEEP + 300, () => {
      setPhase("code")
      if (autoSubmit && codeRef.current.length === n) void submitCode(codeRef.current)
    })
  }

  const submitCode = async (digits: string) => {
    if (now() !== "code") return
    if (digits.length < n) {
      setMessage("Enter the full 6-digit code.")
      codeInput.current?.focus({ preventScroll: true })
      return
    }
    if (countdownExpired) {
      setPhase("rejected")
      shake()
      setMessage("Code expired. Please request a new code.")
      later(620, () => setPhase("code"), true)
      return
    }

    setMessage("")
    setPhase("verifying")
    let res: { ok: boolean; error?: string } = { ok: false }
    try {
      res = await onVerifyOtp(digits)
    } catch (err: unknown) {
      res = { ok: false, error: err instanceof Error ? err.message : "Verification failed." }
    }
    if (now() !== "verifying") return
    if (!res.ok) {
      setPhase("rejected")
      shake()
      setMessage(res.error || "Invalid code. Please try again.")
      later(
        620,
        () => {
          setCode("")
          setPhase("code")
          codeInput.current?.focus({ preventScroll: true })
        },
        true
      )
      return
    }

    setPhase("joining")
    later(520, () => setPhase("done"))
    later(520 + 400, () => onDone(), true)
  }

  const goBackToEmail = () => {
    if (now() !== "code" && now() !== "rejected") return
    clearTimers()
    const from = document.activeElement === codeInput.current ? codeInput.current : null
    setMessage("")
    setCode("")
    setPhase("returning")
    later(480, () => {
      setPhase("idle")
      onReturnToEmail?.()
      moveFocus(from, emailInput.current)
    })
  }

  const typeCode = (value: string) => {
    if (now() !== "code" && now() !== "splitting") return
    const digits = value.replace(/\D/g, "").slice(0, n)
    setMessage("")
    setCode(digits)
    if (autoSubmit && digits.length === n && now() === "code") void submitCode(digits)
  }

  const keepCaretAtEnd = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    const all = el.selectionStart === 0 && el.selectionEnd === el.value.length
    if (!all && el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length)
  }

  const showEmailField = phase === "idle" || phase === "checking" || phase === "denied" || gathering || phase === "returning"
  const errorHex = isDark ? "#F87171" : "#EF4444"
  const ringColor = accepted
    ? SUCCESS
    : error
      ? errorHex
      : phase === "splitting"
        ? mix("hsl(var(--ring))", 85)
        : isDark
          ? "rgba(255, 255, 255, 0.16)"
          : "rgba(15, 23, 42, 0.18)"
  const wellColor = accepted
    ? mix(SUCCESS, 20)
    : isDark
      ? "rgba(255, 255, 255, 0.04)"
      : "rgba(15, 23, 42, 0.045)"

  const handleResendClick = async () => {
    if (phase !== "code" || resending || resendDisabled) return
    if (!onResendOtp) {
      goBackToEmail()
      return
    }
    setMessage("")
    setResending(true)
    try {
      const result = await onResendOtp()
      if (result !== false) {
        setCode("")
        codeInput.current?.focus({ preventScroll: true })
      }
    } finally {
      setResending(false)
    }
  }

  const buttonLabel =
    phase === "checking"
      ? submittingLabel
      : phase === "verifying"
        ? verifyingLabel
        : accepted
          ? verifiedLabel
          : said === "code"
            ? verifyLabel
            : submitLabel

  const spinning = phase === "checking" || phase === "verifying" || accepted
  const submitDisabled =
    busy ||
    phase === "rejected" ||
    (said === "email" && !canSubmitEmail) ||
    (said === "code" && (code.length < n || countdownExpired))

  return (
    <form
      noValidate
      data-phase={phase}
      onSubmit={(e) => {
        e.preventDefault()
        if (step === "email") void submitEmail()
        else void submitCode(code)
      }}
      className="space-y-3"
    >
      <style>{keyframes}</style>

      {/* Extra Step 1 Fields Slot (Smoothly collapses on Step 1 -> Step 2) */}
      <AnimatePresence initial={false}>
        {said === "email" && extraFieldsNode && (
          <motion.div
            key="extra-fields-slot"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: EASE }}
            className="overflow-hidden"
          >
            {extraFieldsNode}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Label Row */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <label
          htmlFor={said === "code" ? `${id}-code` : `${id}-email`}
          style={{ color: isDark ? "#E2E8F0" : "#334155" }}
          className="font-semibold tracking-wide"
        >
          <Swap id={said} className="block">
            {said === "code" ? codeLabel : emailLabel}
          </Swap>
        </label>

        {said === "email" && emailSuggestion && onAcceptSuggestion && (
          <button
            type="button"
            onClick={() => {
              if (now() === "denied") setPhase("idle")
              setMessage("")
              onAcceptSuggestion()
            }}
            style={{ color: isDark ? "#ff4d1f" : "#7C3AED" }}
            className="text-[11px] font-medium hover:underline cursor-pointer transition-colors"
          >
            Did you mean {emailSuggestion}?
          </button>
        )}

        {said === "code" && showCountdown && (
          <span
            style={{ color: isDark ? "#94A3B8" : "#64748B", opacity: accepted ? 0 : 1 }}
            className="flex items-center gap-1.5 text-[11px] transition-opacity duration-200"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${countdownExpired ? "bg-red-500" : "bg-emerald-500 animate-pulse"}`} />
            {countdownExpired ? (
              <strong className="font-mono font-semibold text-red-500">Expired</strong>
            ) : (
              <>
                Expires in{" "}
                <strong style={{ color: isDark ? "#F1F5F9" : "#0F172A" }} className="font-mono font-semibold">
                  {countdownText}
                </strong>
              </>
            )}
          </span>
        )}
      </div>

      {/* Morphing Field Track */}
      <div ref={track} className="relative w-full" style={{ height: FIELD }}>
        {/* Gooey SVG filter */}
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <filter id={`${id}-goo`} x="-10%" y="-45%" width="120%" height="190%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation={GOO} result="soft" />
            <feColorMatrix in="soft" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10" result="shape" />
            <feMorphology in="shape" operator="erode" radius="1.5" result="inside" />
            <feComposite in="shape" in2="inside" operator="out" result="edge" />
            <feFlood style={{ floodColor: ringColor, transition: "flood-color 240ms ease-out" }} result="rim-color" />
            <feComposite in="rim-color" in2="edge" operator="in" result="rim" />
            <feFlood style={{ floodColor: wellColor, transition: "flood-color 240ms ease-out" }} result="well-color" />
            <feComposite in="well-color" in2="inside" operator="in" result="well" />
            <feMerge>
              <feMergeNode in="well" />
              <feMergeNode in="rim" />
            </feMerge>
          </filter>
        </svg>

        {/* Gooey Shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            filter: `url(#${id}-goo)${accepted ? ` drop-shadow(0 0 18px ${mix(SUCCESS, 42)})` : ""}`,
            transition: "filter 300ms ease-out",
          }}
        >
          {Array.from({ length: n }, (_, j) => {
            const lap = RADIUS + 2
            const left = edge(j) - (j > 0 ? lap : 0)
            const right = edge(j + 1) + (j < n - 1 ? lap : 0)
            return (
              <motion.span
                key={j}
                className="absolute inset-y-0 bg-foreground"
                style={{ borderRadius: RADIUS }}
                initial={false}
                animate={{ left: split ? boxLeft(j) : left, right: width - (split ? boxLeft(j) + boxWidth : right) }}
                transition={boxMove(j)}
              />
            )
          })}
        </div>

        {/* Light-beam split sweep */}
        {phase === "splitting" && !reduced && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: RADIUS + 2 }}>
            {Array.from({ length: n - 1 }, (_, k) => (
              <motion.span
                key={k}
                className="absolute inset-y-0 w-7 mix-blend-plus-lighter"
                style={{ left: edge(k + 1) - 14, background: `radial-gradient(closest-side, ${mix("hsl(var(--ring))", 85)}, transparent)` }}
                initial={{ opacity: 0, scaleY: 0.5 }}
                animate={{ opacity: [0, 1, 0], scaleY: [0.5, 1.15, 1.15] }}
                transition={{ duration: 0.42, delay: reach(k + 1), times: [0, 0.25, 1], ease: "easeOut" }}
              />
            ))}
            <motion.span
              className="absolute inset-y-0 left-0 w-[3px] rounded-full bg-ring"
              style={{ boxShadow: `0 0 16px 4px ${mix("hsl(var(--ring))", 80)}` }}
              initial={{ x: 0, opacity: 0 }}
              animate={{ x: width, opacity: [0, 1, 1, 0] }}
              transition={{ duration: (n * SWEEP) / 1000, ease: "linear", times: [0, 0.08, 0.9, 1] }}
            />
          </div>
        )}

        {/* Green pass sweep on accepted */}
        {accepted && !reduced && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: RADIUS + 2 }}>
            <motion.span
              className="absolute inset-y-0 left-0 w-2/5 mix-blend-plus-lighter"
              style={{ background: `linear-gradient(90deg, transparent, ${mix(SUCCESS, 30)}, transparent)` }}
              initial={{ x: -width * 0.4 }}
              animate={{ x: width }}
              transition={{ duration: 0.75, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
            />
          </div>
        )}

        {/* 6-box placeholders, dots, caret, and digits */}
        {Array.from({ length: n }, (_, j) => {
          const digit = code[j]
          const here = j === Math.min(code.length, n - 1)
          const active = phase === "code" && focused === "code" && here
          const cue = phase === "code" && focused !== "code" && here
          const waiting = split && !digit && !active
          return (
            <motion.div
              key={j}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0"
              initial={false}
              animate={{ left: split ? boxLeft(j) : edge(j), right: width - (split ? boxLeft(j) + boxWidth : edge(j + 1)) }}
              transition={boxMove(j)}
            >
              <span
                className="absolute inset-0"
                style={{
                  borderRadius: RADIUS + 2,
                  opacity: active ? 1 : 0,
                  transition: active ? "opacity 160ms ease-out" : "none",
                  boxShadow: `inset 0 0 0 1.5px hsl(var(--ring)), 0 0 0 4px ${mix("hsl(var(--ring))", 26)}`,
                }}
              />
              {cue && (
                <span
                  className="absolute inset-0"
                  style={{
                    borderRadius: RADIUS + 2,
                    boxShadow: `inset 0 0 0 1.5px hsl(var(--ring))`,
                    opacity: 0.6,
                    animation: reduced ? undefined : "split-field-cue 1.6s ease-in-out infinite",
                  }}
                />
              )}
              <span
                className="absolute top-1/2 left-1/2 rounded-full"
                style={{
                  width: DOT,
                  height: DOT,
                  margin: -DOT / 2,
                  opacity: waiting ? 1 : 0,
                  transform: phase === "splitting" ? "scale(1)" : "scale(0.7)",
                  transition:
                    phase === "splitting" || reduced
                      ? "none"
                      : `background-color 500ms ease-out, transform 500ms ease-out, opacity ${waiting ? "160ms ease-out 160ms" : "0ms"}`,
                  backgroundColor:
                    phase === "splitting"
                      ? isDark
                        ? "#F8FAFC"
                        : "#0F172A"
                      : isDark
                        ? "rgba(255, 255, 255, 0.28)"
                        : "rgba(15, 23, 42, 0.26)",
                }}
              />
              {active && !digit && (
                <span
                  className="absolute top-1/2 left-1/2 -mt-3.5 -ml-px h-7 w-0.5 rounded-full bg-ring"
                  style={{ animation: reduced ? undefined : "split-field-caret 1.1s step-end infinite" }}
                />
              )}
              <AnimatePresence initial={false} custom={accepted}>
                {digit && split && (
                  <motion.span
                    key={digit + j}
                    custom={accepted}
                    className={`absolute inset-0 grid place-items-center leading-none font-mono font-bold tabular-nums transition-colors duration-200 ${
                      phase === "rejected"
                        ? isDark
                          ? "text-red-400"
                          : "text-red-600"
                        : isDark
                          ? "text-white"
                          : "text-slate-900"
                    }`}
                    style={{ fontSize: digitSize }}
                    variants={{
                      from: { opacity: 0, y: reduced ? 0 : 12, scale: reduced ? 1 : 0.7, filter: reduced ? "blur(0px)" : "blur(4px)" },
                      shown: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
                      gone: (join: boolean) =>
                        join && !reduced
                          ? {
                              x: width / 2 - (boxLeft(j) + boxWidth / 2),
                              opacity: 0,
                              scale: 0.3,
                              filter: "blur(3px)",
                              transition: { duration: 0.3, delay: Math.min(j, n - 1 - j) * 0.03, ease: [0.5, 0, 0.75, 0.3] },
                            }
                          : { opacity: 0, scale: reduced ? 1 : 0.6, transition: { duration: reduced ? 0 : 0.16 } },
                    }}
                    initial="from"
                    animate="shown"
                    exit="gone"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 26 }}
                  >
                    <span style={phase === "verifying" && !reduced ? { animation: `split-field-wave 0.9s ease-in-out ${j * 0.08}s infinite` } : undefined}>
                      {digit}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}

        {/* Focus & error ring for the unified email field */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-[opacity,box-shadow] duration-200"
          style={{
            borderRadius: RADIUS + 2,
            opacity: showEmailField && !gathering && (focused === "email" || phase === "denied") ? 1 : 0,
            boxShadow: `inset 0 0 0 1.5px ${phase === "denied" ? errorHex : "hsl(var(--ring))"}, 0 0 0 4px ${mix(
              phase === "denied" ? errorHex : "hsl(var(--ring))",
              22
            )}`,
          }}
        />

        {/* Gathering dots animation while email fades out before light-beam split */}
        {gathering && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
            {Array.from({ length: n }, (_, j) => (
              <motion.span
                key={`gather-${j}`}
                className="absolute top-1/2 left-0 rounded-full"
                style={{ width: DOT, height: DOT, marginTop: -DOT / 2, backgroundColor: isDark ? "#F8FAFC" : "#0F172A" }}
                initial={{ x: PAD + j * PITCH, opacity: 0, scale: 0.5 }}
                animate={{ x: slot(j), opacity: 1, scale: 1 }}
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 36, delay: j * 0.025 }}
              />
            ))}
          </div>
        )}

        {/* Green Verified checkmark */}
        {accepted && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-base font-semibold"
            style={{ color: SUCCESS }}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduced ? { duration: 0 } : { duration: 0.26, delay: 0.24, ease: EASE }}
          >
            <svg viewBox="0 0 16 16" className="size-[22px]" fill="none">
              <motion.path
                d="M3.2 8.4l3.1 3.1 6.5-7"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : 0.28, ease: [0.3, 0, 0.1, 1] }}
              />
            </svg>
            Verified
          </motion.div>
        )}

        {/* Email Input (Step 1) */}
        <div
          className={`absolute inset-0 flex items-center transition-opacity duration-200 ${
            step === "email" && !gathering && phase !== "returning" ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <IoMailOutline
            style={{
              color: error
                ? isDark
                  ? "#F87171"
                  : "#EF4444"
                : focused === "email"
                  ? isDark
                    ? "#ff4d1f"
                    : "#7C3AED"
                  : isDark
                    ? "#64748B"
                    : "#94A3B8",
            }}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-colors"
          />
          <input
            ref={emailInput}
            id={`${id}-email`}
            type="email"
            name="email"
            autoComplete="email"
            autoFocus
            value={email}
            tabIndex={step === "email" ? undefined : -1}
            aria-hidden={step === "email" ? undefined : true}
            aria-invalid={phase === "denied"}
            placeholder={emailPlaceholder}
            disabled={busy}
            onChange={(e) => {
              if (now() === "denied") setPhase("idle")
              setMessage("")
              onEmailChange(e.target.value)
            }}
            onBlur={() => {
              setFocused((f) => (f === "email" ? null : f))
              onEmailBlur?.()
            }}
            onFocus={() => setFocused("email")}
            style={{ color: isDark ? "#FFFFFF" : "#0F172A" }}
            className="size-full rounded-xl bg-transparent pl-10 pr-4 text-sm placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />
        </div>

        {/* Hidden OTP Input (Step 2) */}
        <input
          ref={codeInput}
          id={`${id}-code`}
          type="text"
          name="code"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          value={code}
          tabIndex={split ? undefined : -1}
          aria-hidden={split ? undefined : true}
          aria-invalid={phase === "rejected"}
          onChange={(e) => typeCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") goBackToEmail()
          }}
          onSelect={keepCaretAtEnd}
          onFocus={() => setFocused("code")}
          onBlur={() => setFocused((f) => (f === "code" ? null : f))}
          className={`absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent focus-visible:outline-none selection:bg-transparent selection:text-transparent ${
            split ? "" : "pointer-events-none"
          }`}
        />
      </div>

      {/* Cloudflare Turnstile Slot (Smoothly collapses on Step 1 -> Step 2) */}
      <AnimatePresence initial={false}>
        {said === "email" && turnstileNode && (
          <motion.div
            key="turnstile-slot"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: EASE }}
            className="overflow-hidden pt-1"
          >
            {turnstileNode}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reserved Error Message Slot */}
      <div id={`${id}-message`} role="alert" className="min-h-5">
        <AnimatePresence initial={false}>
          {message && (
            <motion.p
              key={message}
              className={`text-[12px] leading-4 font-medium ${isDark ? "text-red-400" : "text-red-600"}`}
              initial={{ opacity: 0, y: reduced ? 0 : -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Submit Action */}
      <button
        type="submit"
        disabled={submitDisabled}
        style={{
          height: FIELD,
          backgroundColor: !submitDisabled
            ? isDark
              ? "#FFFFFF"
              : "#0F172A"
            : isDark
              ? "#1E1D2A"
              : "#F1F5F9",
          color: !submitDisabled
            ? isDark
              ? "#0F172A"
              : "#FFFFFF"
            : isDark
              ? "#71717A"
              : "#94A3B8",
          boxShadow: !submitDisabled
            ? isDark
              ? "0 4px 16px -2px rgba(255, 255, 255, 0.2), 0 2px 6px -1px rgba(255, 255, 255, 0.1)"
              : "0 4px 16px -2px rgba(15, 23, 42, 0.25), 0 2px 6px -1px rgba(15, 23, 42, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.15)"
            : "none",
          border: !submitDisabled
            ? "none"
            : isDark
              ? "1px solid rgba(255, 255, 255, 0.06)"
              : "1px solid #E2E8F0",
        }}
        className={`flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed ${focusRing}`}
      >
        <Swap id={buttonLabel} className="flex items-center gap-2">
          {spinning && <Spinner />}
          <span>{buttonLabel}</span>
        </Swap>
      </button>

      {/* Step 2 Footer Actions: Resend Code & Change Email */}
      <AnimatePresence initial={false}>
        {said === "code" && (
          <motion.div
            key="otp-footer-actions"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="flex items-center justify-between pt-1 px-1 text-xs">
              <button
                type="button"
                disabled={phase !== "code"}
                onClick={goBackToEmail}
                style={{ color: isDark ? "#94A3B8" : "#64748B", opacity: accepted ? 0 : 1 }}
                className="inline-flex items-center gap-1 hover:underline transition-colors cursor-pointer disabled:pointer-events-none"
              >
                <IoArrowBackOutline className="w-3 h-3" />
                <span>{backLabel}</span>
              </button>

              <button
                type="button"
                disabled={phase !== "code" || resending || resendDisabled}
                onClick={() => void handleResendClick()}
                style={{ color: isDark ? "#ff4d1f" : "#7C3AED", opacity: accepted ? 0 : resendDisabled ? 0.5 : 1 }}
                className="inline-flex items-center gap-1 hover:underline font-medium transition-colors cursor-pointer disabled:pointer-events-none"
              >
                <IoRefreshOutline className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
                <span>{resending ? "Sending..." : resendLabel}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  )
}

export interface SplitOtpOnlyFieldProps {
  onVerifyOtp: (code: string) => Promise<{ ok: boolean; error?: string }>
  onDone: () => void
  onResendOtp?: () => Promise<boolean> | void
  resendLabel?: string
  resendDisabled?: boolean
  onBack?: () => void
  backLabel?: string
  isDark?: boolean
  autoSubmit?: boolean
  autoFocus?: boolean
  disabled?: boolean
  countdownText?: string
  countdownExpired?: boolean
  showCountdown?: boolean
  externalError?: string | null
  codeLabel?: string
  verifyLabel?: string
  verifyingLabel?: string
  verifiedLabel?: string
  length?: number
}

/**
 * OTP-Only SplitField adaptation:
 * Starts directly in `"code"` phase with the 6 gooey boxes.
 * Supports shake on `rejected`, wave on `verifying`, green `"Verified"` join sweep
 * on `joining`/`done`, `autoSubmit` on 6th digit, and `isDark` theme support.
 */
export function SplitOtpOnlyField({
  onVerifyOtp,
  onDone,
  onResendOtp,
  resendLabel = "Resend code",
  resendDisabled = false,
  onBack,
  backLabel = "Back",
  isDark = false,
  autoSubmit = true,
  autoFocus = true,
  disabled = false,
  countdownText = "",
  countdownExpired = false,
  showCountdown = false,
  externalError,
  codeLabel = "6-Digit Verification Code",
  verifyLabel = "Verify Code",
  verifyingLabel = "Verifying...",
  verifiedLabel = "Verified",
  length = 6,
}: SplitOtpOnlyFieldProps) {
  const n = Math.max(3, Math.min(8, Math.round(length)))
  const reduced = useReducedMotion() ?? false
  const id = React.useId()

  const [phase, setPhaseState] = React.useState<SplitFieldPhase>("code")
  const phaseRef = React.useRef<SplitFieldPhase>("code")
  const now = (): SplitFieldPhase => phaseRef.current
  const setPhase = (next: SplitFieldPhase) => {
    phaseRef.current = next
    setPhaseState(next)
  }

  const [code, setCodeState] = React.useState("")
  const codeRef = React.useRef("")
  const setCode = (next: string) => {
    codeRef.current = next
    setCodeState(next)
  }

  const [message, setMessage] = React.useState("")
  const [focused, setFocused] = React.useState(false)
  const [width, setWidth] = React.useState(328)
  const [resending, setResending] = React.useState(false)

  const track = React.useRef<HTMLDivElement>(null)
  const codeInput = React.useRef<HTMLInputElement>(null)
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([])

  const shake = () => {
    if (!reduced && track.current) animate(track.current, { x: [0, -7, 6, -4, 3, 0] }, { duration: 0.34, ease: "easeOut" })
  }

  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  const later = (ms: number, run: () => void, stay = false) => {
    const timer = setTimeout(run, reduced && !stay ? 0 : ms)
    timers.current.push(timer)
    return timer
  }

  React.useEffect(
    () => () => {
      clearTimers()
    },
    []
  )

  React.useLayoutEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => setWidth(el.offsetWidth)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  React.useEffect(() => {
    if (autoFocus && !disabled) {
      const t = setTimeout(() => {
        codeInput.current?.focus({ preventScroll: true })
      }, 50)
      return () => clearTimeout(t)
    }
  }, [autoFocus, disabled])

  React.useEffect(() => {
    if (externalError) {
      setMessage(externalError)
    } else if (phase === "code") {
      setMessage("")
    }
  }, [externalError, phase])

  const split = phase === "code" || phase === "verifying" || phase === "rejected"
  const accepted = phase === "joining" || phase === "done"
  const busy = phase === "verifying" || accepted
  const error = phase === "rejected"

  const gap = width / n < 44 ? 6 : 10
  const boxWidth = Math.floor((width - (n - 1) * gap) / n)
  const inset = Math.floor((width - (n * boxWidth + (n - 1) * gap)) / 2)
  const edge = (j: number) => Math.round((j * width) / n)
  const boxLeft = (j: number) => inset + j * (boxWidth + gap)
  const digitSize = Math.max(16, Math.min(28, Math.round(boxWidth * 0.62)))

  const close = (j: number) => Math.max(0, Math.min(j, n - j) - 1) * 0.055
  const side = (seam: number) =>
    reduced
      ? { duration: 0 }
      : phase === "joining"
        ? { type: "spring" as const, stiffness: 360, damping: 30, delay: close(seam) }
        : { duration: 0 }
  const boxMove = (j: number) => ({ left: side(j), right: side(j + 1) })

  const submitCode = async (digits: string) => {
    if (now() !== "code" || disabled) return
    if (digits.length < n) {
      setMessage(`Enter the full ${n}-digit code.`)
      codeInput.current?.focus({ preventScroll: true })
      return
    }
    if (countdownExpired) {
      setPhase("rejected")
      shake()
      setMessage("Code expired. Please request a new code.")
      later(620, () => setPhase("code"), true)
      return
    }

    setMessage("")
    setPhase("verifying")
    let res: { ok: boolean; error?: string } = { ok: false }
    try {
      res = await onVerifyOtp(digits)
    } catch (err: unknown) {
      res = { ok: false, error: err instanceof Error ? err.message : "Verification failed." }
    }
    if (now() !== "verifying") return
    if (!res.ok) {
      setPhase("rejected")
      shake()
      setMessage(res.error || "Invalid code. Please try again.")
      later(
        620,
        () => {
          setCode("")
          setPhase("code")
          codeInput.current?.focus({ preventScroll: true })
        },
        true
      )
      return
    }

    setPhase("joining")
    later(520, () => setPhase("done"))
    later(520 + 400, () => onDone(), true)
  }

  const typeCode = (value: string) => {
    if (now() !== "code" || disabled) return
    const digits = value.replace(/\D/g, "").slice(0, n)
    setMessage("")
    setCode(digits)
    if (autoSubmit && digits.length === n && now() === "code") void submitCode(digits)
  }

  const keepCaretAtEnd = (e: React.SyntheticEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    const all = el.selectionStart === 0 && el.selectionEnd === el.value.length
    if (!all && el.selectionStart !== el.value.length) el.setSelectionRange(el.value.length, el.value.length)
  }

  const handleResendClick = async () => {
    if (phase !== "code" || resending || resendDisabled || disabled || !onResendOtp) return
    setMessage("")
    setResending(true)
    try {
      const result = await onResendOtp()
      if (result !== false) {
        setCode("")
        codeInput.current?.focus({ preventScroll: true })
      }
    } finally {
      setResending(false)
    }
  }

  const errorHex = isDark ? "#F87171" : "#EF4444"
  const ringColor = accepted
    ? SUCCESS
    : error
      ? errorHex
      : isDark
        ? "rgba(255, 255, 255, 0.16)"
        : "rgba(15, 23, 42, 0.18)"
  const wellColor = accepted
    ? mix(SUCCESS, 20)
    : isDark
      ? "rgba(255, 255, 255, 0.04)"
      : "rgba(15, 23, 42, 0.045)"

  const buttonLabel =
    phase === "verifying" ? verifyingLabel : accepted ? verifiedLabel : verifyLabel
  const spinning = phase === "verifying" || accepted
  const submitDisabled = busy || disabled || phase === "rejected" || code.length < n || countdownExpired

  return (
    <form
      noValidate
      data-phase={phase}
      onSubmit={(e) => {
        e.preventDefault()
        void submitCode(code)
      }}
      className="space-y-3"
    >
      <style>{keyframes}</style>

      {/* Label Row */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <label
          htmlFor={`${id}-code`}
          style={{ color: isDark ? "#E2E8F0" : "#334155" }}
          className="font-semibold tracking-wide"
        >
          {codeLabel}
        </label>

        {showCountdown && (
          <span
            style={{ color: isDark ? "#94A3B8" : "#64748B", opacity: accepted ? 0 : 1 }}
            className="flex items-center gap-1.5 text-[11px] transition-opacity duration-200"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${countdownExpired ? "bg-red-500" : "bg-emerald-500 animate-pulse"}`} />
            {countdownExpired ? (
              <strong className="font-mono font-semibold text-red-500">Expired</strong>
            ) : (
              <>
                Expires in{" "}
                <strong style={{ color: isDark ? "#F1F5F9" : "#0F172A" }} className="font-mono font-semibold">
                  {countdownText}
                </strong>
              </>
            )}
          </span>
        )}
      </div>

      {/* Gooey 6-Box Track */}
      <div ref={track} className="relative w-full" style={{ height: FIELD }}>
        <svg aria-hidden="true" className="pointer-events-none absolute size-0">
          <filter id={`${id}-goo`} x="-10%" y="-45%" width="120%" height="190%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceAlpha" stdDeviation={GOO} result="soft" />
            <feColorMatrix in="soft" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10" result="shape" />
            <feMorphology in="shape" operator="erode" radius="1.5" result="inside" />
            <feComposite in="shape" in2="inside" operator="out" result="edge" />
            <feFlood style={{ floodColor: ringColor, transition: "flood-color 240ms ease-out" }} result="rim-color" />
            <feComposite in="rim-color" in2="edge" operator="in" result="rim" />
            <feFlood style={{ floodColor: wellColor, transition: "flood-color 240ms ease-out" }} result="well-color" />
            <feComposite in="well-color" in2="inside" operator="in" result="well" />
            <feMerge>
              <feMergeNode in="well" />
              <feMergeNode in="rim" />
            </feMerge>
          </filter>
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            filter: `url(#${id}-goo)${accepted ? ` drop-shadow(0 0 18px ${mix(SUCCESS, 42)})` : ""}`,
            transition: "filter 300ms ease-out",
          }}
        >
          {Array.from({ length: n }, (_, j) => {
            const lap = RADIUS + 2
            const left = edge(j) - (j > 0 ? lap : 0)
            const right = edge(j + 1) + (j < n - 1 ? lap : 0)
            return (
              <motion.span
                key={j}
                className="absolute inset-y-0 bg-foreground"
                style={{ borderRadius: RADIUS }}
                initial={false}
                animate={{ left: split ? boxLeft(j) : left, right: width - (split ? boxLeft(j) + boxWidth : right) }}
                transition={boxMove(j)}
              />
            )
          })}
        </div>

        {/* Green pass sweep on accepted */}
        {accepted && !reduced && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: RADIUS + 2 }}>
            <motion.span
              className="absolute inset-y-0 left-0 w-2/5 mix-blend-plus-lighter"
              style={{ background: `linear-gradient(90deg, transparent, ${mix(SUCCESS, 30)}, transparent)` }}
              initial={{ x: -width * 0.4 }}
              animate={{ x: width }}
              transition={{ duration: 0.75, delay: 0.3, ease: [0.4, 0, 0.2, 1] }}
            />
          </div>
        )}

        {/* 6-box placeholders, dots, caret, and digits */}
        {Array.from({ length: n }, (_, j) => {
          const digit = code[j]
          const here = j === Math.min(code.length, n - 1)
          const active = phase === "code" && focused && !disabled && here
          const cue = phase === "code" && !focused && !disabled && here
          const waiting = split && !digit && !active
          return (
            <motion.div
              key={j}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0"
              initial={false}
              animate={{ left: split ? boxLeft(j) : edge(j), right: width - (split ? boxLeft(j) + boxWidth : edge(j + 1)) }}
              transition={boxMove(j)}
            >
              <span
                className="absolute inset-0"
                style={{
                  borderRadius: RADIUS + 2,
                  opacity: active ? 1 : 0,
                  transition: active ? "opacity 160ms ease-out" : "none",
                  boxShadow: `inset 0 0 0 1.5px hsl(var(--ring)), 0 0 0 4px ${mix("hsl(var(--ring))", 26)}`,
                }}
              />
              {cue && (
                <span
                  className="absolute inset-0"
                  style={{
                    borderRadius: RADIUS + 2,
                    boxShadow: `inset 0 0 0 1.5px hsl(var(--ring))`,
                    opacity: 0.6,
                    animation: reduced ? undefined : "split-field-cue 1.6s ease-in-out infinite",
                  }}
                />
              )}
              <span
                className="absolute top-1/2 left-1/2 rounded-full"
                style={{
                  width: DOT,
                  height: DOT,
                  margin: -DOT / 2,
                  opacity: waiting ? 1 : 0,
                  transform: "scale(0.7)",
                  transition: reduced
                    ? "none"
                    : `background-color 500ms ease-out, transform 500ms ease-out, opacity ${waiting ? "160ms ease-out 160ms" : "0ms"}`,
                  backgroundColor: isDark ? "rgba(255, 255, 255, 0.28)" : "rgba(15, 23, 42, 0.26)",
                }}
              />
              {active && !digit && (
                <span
                  className="absolute top-1/2 left-1/2 -mt-3.5 -ml-px h-7 w-0.5 rounded-full bg-ring"
                  style={{ animation: reduced ? undefined : "split-field-caret 1.1s step-end infinite" }}
                />
              )}
              <AnimatePresence initial={false} custom={accepted}>
                {digit && split && (
                  <motion.span
                    key={digit + j}
                    custom={accepted}
                    className={`absolute inset-0 grid place-items-center leading-none font-mono font-bold tabular-nums transition-colors duration-200 ${
                      phase === "rejected"
                        ? isDark
                          ? "text-red-400"
                          : "text-red-600"
                        : isDark
                          ? "text-white"
                          : "text-slate-900"
                    }`}
                    style={{ fontSize: digitSize }}
                    variants={{
                      from: { opacity: 0, y: reduced ? 0 : 12, scale: reduced ? 1 : 0.7, filter: reduced ? "blur(0px)" : "blur(4px)" },
                      shown: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
                      gone: (join: boolean) =>
                        join && !reduced
                          ? {
                              x: width / 2 - (boxLeft(j) + boxWidth / 2),
                              opacity: 0,
                              scale: 0.3,
                              filter: "blur(3px)",
                              transition: { duration: 0.3, delay: Math.min(j, n - 1 - j) * 0.03, ease: [0.5, 0, 0.75, 0.3] },
                            }
                          : { opacity: 0, scale: reduced ? 1 : 0.6, transition: { duration: reduced ? 0 : 0.16 } },
                    }}
                    initial="from"
                    animate="shown"
                    exit="gone"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 26 }}
                  >
                    <span style={phase === "verifying" && !reduced ? { animation: `split-field-wave 0.9s ease-in-out ${j * 0.08}s infinite` } : undefined}>
                      {digit}
                    </span>
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          )
        })}

        {/* Green Verified checkmark */}
        {accepted && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-base font-semibold"
            style={{ color: SUCCESS }}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduced ? { duration: 0 } : { duration: 0.26, delay: 0.24, ease: EASE }}
          >
            <svg viewBox="0 0 16 16" className="size-[22px]" fill="none">
              <motion.path
                d="M3.2 8.4l3.1 3.1 6.5-7"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduced ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reduced ? 0 : 0.34, delay: reduced ? 0 : 0.28, ease: [0.3, 0, 0.1, 1] }}
              />
            </svg>
            {verifiedLabel}
          </motion.div>
        )}

        {/* Hidden OTP Input */}
        <input
          ref={codeInput}
          id={`${id}-code`}
          type="text"
          name="code"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          value={code}
          disabled={disabled || busy}
          tabIndex={split ? undefined : -1}
          aria-hidden={split ? undefined : true}
          aria-invalid={phase === "rejected"}
          onChange={(e) => typeCode(e.target.value)}
          onSelect={keepCaretAtEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent focus-visible:outline-none selection:bg-transparent selection:text-transparent ${
            split && !disabled ? "" : "pointer-events-none"
          }`}
        />
      </div>

      {/* Reserved Error Message Slot */}
      <div id={`${id}-message`} role="alert" className="min-h-5">
        <AnimatePresence initial={false}>
          {message && (
            <motion.p
              key={message}
              className={`text-[12px] leading-4 font-medium ${isDark ? "text-red-400" : "text-red-600"}`}
              initial={{ opacity: 0, y: reduced ? 0 : -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
            >
              {message}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Submit Action */}
      <button
        type="submit"
        disabled={submitDisabled}
        style={{
          height: FIELD,
          backgroundColor: !submitDisabled
            ? isDark
              ? "#FFFFFF"
              : "#0F172A"
            : isDark
              ? "#1E1D2A"
              : "#F1F5F9",
          color: !submitDisabled
            ? isDark
              ? "#0F172A"
              : "#FFFFFF"
            : isDark
              ? "#71717A"
              : "#94A3B8",
          boxShadow: !submitDisabled
            ? isDark
              ? "0 4px 16px -2px rgba(255, 255, 255, 0.2), 0 2px 6px -1px rgba(255, 255, 255, 0.1)"
              : "0 4px 16px -2px rgba(15, 23, 42, 0.25), 0 2px 6px -1px rgba(15, 23, 42, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.15)"
            : "none",
          border: !submitDisabled
            ? "none"
            : isDark
              ? "1px solid rgba(255, 255, 255, 0.06)"
              : "1px solid #E2E8F0",
        }}
        className={`flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed ${focusRing}`}
      >
        <Swap id={buttonLabel} className="flex items-center gap-2">
          {spinning && <Spinner />}
          <span>{buttonLabel}</span>
        </Swap>
      </button>

      {/* Footer Actions: Back & In-place Resend */}
      {(onBack || onResendOtp) && (
        <div className="flex items-center justify-between pt-1 px-1 text-xs">
          {onBack ? (
            <button
              type="button"
              disabled={phase !== "code" || disabled}
              onClick={onBack}
              style={{ color: isDark ? "#94A3B8" : "#64748B", opacity: accepted ? 0 : 1 }}
              className="inline-flex items-center gap-1 hover:underline transition-colors cursor-pointer disabled:pointer-events-none"
            >
              <IoArrowBackOutline className="w-3 h-3" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <span />
          )}

          {onResendOtp && (
            <button
              type="button"
              disabled={phase !== "code" || resending || resendDisabled || disabled}
              onClick={() => void handleResendClick()}
              style={{ color: isDark ? "#C084FC" : "#7C3AED", opacity: accepted ? 0 : resendDisabled ? 0.5 : 1 }}
              className="inline-flex items-center gap-1 hover:underline font-medium transition-colors cursor-pointer disabled:pointer-events-none"
            >
              <IoRefreshOutline className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
              <span>{resending ? "Sending..." : resendLabel}</span>
            </button>
          )}
        </div>
      )}
    </form>
  )
}

export default SplitField
