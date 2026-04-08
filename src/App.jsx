import { useEffect, useMemo, useRef, useState } from 'react'

// Mode constants keep labels and keys in one place.
const MODES = [
  { key: 'focus', label: 'Focus' },
  { key: 'short', label: 'Short Break' },
  { key: 'long', label: 'Long Break' },
]

function App() {
  // Duration settings (minutes) and session count settings.
  const [focusMinutes, setFocusMinutes] = useState(25)
  const [shortBreakMinutes, setShortBreakMinutes] = useState(5)
  const [longBreakMinutes, setLongBreakMinutes] = useState(15)
  const [totalSessions, setTotalSessions] = useState(4)

  // Core timer/session state.
  const [mode, setMode] = useState('focus')
  const [timeLeft, setTimeLeft] = useState(focusMinutes * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [completedFocusSessions, setCompletedFocusSessions] = useState(0)

  // UI helper state.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const intervalRef = useRef(null)

  // Build a dynamic duration map from settings.
  const durationsInSeconds = useMemo(
    () => ({
      focus: focusMinutes * 60,
      short: shortBreakMinutes * 60,
      long: longBreakMinutes * 60,
    }),
    [focusMinutes, shortBreakMinutes, longBreakMinutes],
  )

  // Keep timer in sync whenever settings or active mode changes.
  useEffect(() => {
    setTimeLeft((current) => {
      const maxForMode = durationsInSeconds[mode]
      return current > maxForMode ? maxForMode : current
    })
  }, [durationsInSeconds, mode])

  // Stop timer on unmount to avoid leaked intervals.
  useEffect(() => {
    return () => clearInterval(intervalRef.current)
  }, [])

  // Main countdown loop using useRef-managed interval.
  useEffect(() => {
    if (!isRunning) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
      return
    }

    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current)
          intervalRef.current = null
          setIsRunning(false)
          requestAnimationFrame(() => handleTransition(mode))
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(intervalRef.current)
  }, [isRunning, mode])

  // Lightweight toast auto-dismiss.
  useEffect(() => {
    if (!toastMessage) return undefined
    const timeoutId = setTimeout(() => setToastMessage(''), 2200)
    return () => clearTimeout(timeoutId)
  }, [toastMessage])

  // Transition rules for focus/break cycles.
  const handleTransition = (fromMode) => {
    if (fromMode === 'focus') {
      const newCompleted = completedFocusSessions + 1
      setCompletedFocusSessions(newCompleted)

      if (newCompleted >= totalSessions) {
        setMode('long')
        setTimeLeft(durationsInSeconds.long)
        setToastMessage('Focus block complete. Starting Long Break.')
      } else {
        setMode('short')
        setTimeLeft(durationsInSeconds.short)
        setToastMessage(`Session ${newCompleted} complete. Starting Short Break.`)
      }
      return
    }

    setMode('focus')
    setTimeLeft(durationsInSeconds.focus)
    setToastMessage(fromMode === 'long' ? 'Long Break done. Back to Focus.' : 'Short Break done. Back to Focus.')
  }

  // Manual mode switching tab behavior.
  const switchMode = (nextMode) => {
    setMode(nextMode)
    setTimeLeft(durationsInSeconds[nextMode])
    setIsRunning(false)
  }

  // Button behaviors.
  const toggleStartPause = () => setIsRunning((prev) => !prev)
  const resetCurrent = () => {
    setIsRunning(false)
    setTimeLeft(durationsInSeconds[mode])
  }
  const skipCurrent = () => {
    setIsRunning(false)
    handleTransition(mode)
  }

  // Derived timer text and ring progress.
  const currentDuration = durationsInSeconds[mode]
  const progress = currentDuration ? timeLeft / currentDuration : 0
  const radius = 138
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)
  const minutes = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const seconds = String(timeLeft % 60).padStart(2, '0')
  const startPauseLabel = !isRunning && timeLeft === currentDuration ? 'Start' : isRunning ? 'Pause' : 'Resume'

  return (
    <main className="min-h-screen bg-stone-950 text-stone-100">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-6 sm:py-10">
        <h1 className="mb-6 text-center text-2xl font-semibold tracking-wide sm:mb-8 sm:text-3xl">Pomodoro Tracker</h1>

        {/* Mode tabs */}
        <div className="mb-7 grid w-full grid-cols-3 gap-2 rounded-full bg-stone-900 p-1 sm:mb-8">
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => switchMode(item.key)}
              className={`rounded-full px-2 py-2 text-xs font-medium transition sm:text-sm ${
                mode === item.key ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' : 'text-stone-300 hover:bg-stone-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Circular progress ring with centered timer */}
        <div className="relative mb-7 flex h-[290px] w-[290px] items-center justify-center sm:mb-8 sm:h-[320px] sm:w-[320px]">
          <svg viewBox="0 0 320 320" className="h-full w-full -rotate-90">
            <circle cx="160" cy="160" r={radius} fill="none" stroke="#292524" strokeWidth="14" />
            <circle
              cx="160"
              cy="160"
              r={radius}
              fill="none"
              stroke="#f97316"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-1000 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-xs uppercase tracking-[0.22em] text-stone-400">{MODES.find((m) => m.key === mode)?.label}</p>
            <p className="font-mono text-5xl font-semibold sm:text-6xl">{minutes}:{seconds}</p>
          </div>
        </div>

        {/* Main control buttons */}
        <div className="mb-7 flex items-center justify-center gap-3 sm:mb-8">
          <button
            type="button"
            onClick={resetCurrent}
            aria-label="Reset timer"
            className="rounded-full border border-stone-700 bg-stone-900 p-3 text-stone-200 transition hover:border-stone-500 hover:bg-stone-800"
          >
            ↺
          </button>
          <button
            type="button"
            onClick={toggleStartPause}
            className="min-w-36 rounded-full bg-orange-500 px-7 py-3 text-sm font-semibold text-white transition hover:bg-orange-400 sm:min-w-40 sm:text-base"
          >
            {startPauseLabel}
          </button>
          <button
            type="button"
            onClick={skipCurrent}
            aria-label="Skip timer"
            className="rounded-full border border-stone-700 bg-stone-900 p-3 text-stone-200 transition hover:border-stone-500 hover:bg-stone-800"
          >
            ⏭
          </button>
        </div>

        {/* Session tracker dots */}
        <div className="mb-6 flex items-center gap-2 sm:mb-7">
          {Array.from({ length: totalSessions }).map((_, idx) => {
            const isDone = idx < completedFocusSessions
            return (
              <span
                key={`session-dot-${idx + 1}`}
                className={`h-3 w-3 rounded-full border ${
                  isDone ? 'border-orange-500 bg-orange-500' : 'border-stone-500 bg-transparent'
                }`}
              />
            )
          })}
        </div>

        {/* Collapsible settings panel */}
        <section className="w-full rounded-2xl border border-stone-800 bg-stone-900/80 p-4">
          <button
            type="button"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-sm font-semibold uppercase tracking-wider text-stone-300">Settings</span>
            <span className="text-stone-300">{isSettingsOpen ? '▴' : '▾'}</span>
          </button>

          {isSettingsOpen && (
            <div className="mt-4 space-y-4">
              <SliderRow label="Focus Duration" value={focusMinutes} min={5} max={60} onChange={setFocusMinutes} unit="min" />
              <SliderRow label="Short Break" value={shortBreakMinutes} min={1} max={15} onChange={setShortBreakMinutes} unit="min" />
              <SliderRow label="Long Break" value={longBreakMinutes} min={5} max={30} onChange={setLongBreakMinutes} unit="min" />
              <SliderRow label="Sessions" value={totalSessions} min={2} max={8} onChange={setTotalSessions} unit="" />
            </div>
          )}
        </section>
      </div>

      {/* Toast notification */}
      {toastMessage && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 rounded-lg bg-stone-800 px-4 py-2 text-sm text-stone-100 shadow-lg shadow-black/40">
          {toastMessage}
        </div>
      )}
    </main>
  )
}

// Reusable slider row for settings controls.
function SliderRow({ label, value, min, max, onChange, unit }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between text-sm text-stone-300">
        <span>{label}</span>
        <span className="font-medium text-stone-100">
          {value}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-stone-700 accent-orange-500"
      />
    </label>
  )
}

export default App