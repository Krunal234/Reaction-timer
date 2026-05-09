import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'

const COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#84cc16',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#d946ef',
  '#f43f5e',
]

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)]
}

interface BoxState {
  id: number
  size: number
  x: number
  y: number
  color: string
}

interface ScoreEntry {
  id: number
  time: number
  score: number
  timestamp: number
}

function computeScore(ms: number): number {
  if (ms <= 200) return 100
  if (ms >= 5000) return 0
  return Math.round((100 * (5000 - ms)) / 4800)
}

function ResultCard({
  elapsed,
  bestTime,
  score,
  bestScore,
}: {
  elapsed: number | null
  bestTime: number | null
  score: number | null
  bestScore: number | null
}) {
  if (elapsed == null || score == null) {
    return <div className="placeholder">Waiting for your first click…</div>
  }

  return (
    <>
      <div className="result-row">
        <span className="label">Time</span>
        <span className="value time">{elapsed.toFixed(1)} ms</span>
      </div>
      <div className="result-row">
        <span className="label">Best Time</span>
        <span className="value best">
          {bestTime != null ? `${bestTime.toFixed(1)} ms` : '-'}
        </span>
      </div>
      <div className="result-row">
        <span className="label">Score</span>
        <span className={`value score ${score === 0 ? 'zero' : ''}`}>
          {score === 0 ? 'You can do better!' : `${score} / 100`}
        </span>
      </div>
      {bestScore != null && (
        <div className="result-row">
          <span className="label">Best Score</span>
          <span className="value best-score">{bestScore} / 100</span>
        </div>
      )}
    </>
  )
}

function ScorePanel({ scores }: { scores: ScoreEntry[] }) {
  const top5 = [...scores]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return a.time - b.time
    })
    .slice(0, 5)

  return (
    <div className="score-panel">
      <h2>Top 5 Scores</h2>
      {top5.length === 0 ? (
        <p className="empty">No scores yet</p>
      ) : (
        <ol>
          {top5.map((entry, idx) => (
            <li key={entry.id} className="score-item">
              <span className="rank">{idx + 1}</span>
              <span className="item-score">{entry.score}</span>
              <span className="item-time">{entry.time.toFixed(1)} ms</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

let globalScoreId = 0

function App() {
  const [box, setBox] = useState<BoxState | null>(null)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [bestTime, setBestTime] = useState<number | null>(null)
  const [score, setScore] = useState<number | null>(null)
  const [bestScore, setBestScore] = useState<number | null>(null)
  const [scores, setScores] = useState<ScoreEntry[]>([])
  const boardRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(0)

  const spawnBox = useCallback(() => {
    const board = boardRef.current
    if (!board) return

    const rect = board.getBoundingClientRect()
    const padding = 8
    const minSize = 40
    const maxSize = 120
    const size = randomInt(minSize, maxSize)

    const maxX = Math.max(0, rect.width - size - padding * 2)
    const maxY = Math.max(0, rect.height - size - padding * 2)
    const x = randomInt(padding, padding + maxX)
    const y = randomInt(padding, padding + maxY)

    const nextId = ++idRef.current
    setBox({ id: nextId, size, x, y, color: randomColor() })
    setStartTime(performance.now())
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => spawnBox(), 500)
    return () => clearTimeout(timer)
  }, [spawnBox])

  const handleClick = useCallback(() => {
    if (startTime == null) return
    const now = performance.now()
    const time = now - startTime
    const currentScore = computeScore(time)

    setElapsed(time)
    setScore(currentScore)
    setBestTime((prev) => (prev == null ? time : Math.min(prev, time)))
    setBestScore((prev) =>
      prev == null ? currentScore : Math.max(prev, currentScore)
    )
    setScores((prev) => [
      ...prev,
      { id: ++globalScoreId, time, score: currentScore, timestamp: now },
    ])
    setStartTime(null)
    spawnBox()
  }, [startTime, spawnBox])

  return (
    <div className="game-wrapper">
      <aside className="sidebar">
        <ScorePanel scores={scores} />
      </aside>

      <main className="main-area">
        <div className="result-card">
          <ResultCard
            elapsed={elapsed}
            bestTime={bestTime}
            score={score}
            bestScore={bestScore}
          />
        </div>

        <div ref={boardRef} className="game-board">
          <div className="hud">
            <h1>Reaction Timer</h1>
            <p>Click the box as fast as you can!</p>
          </div>
          {box && (
            <button
              key={box.id}
              className="target-box"
              onClick={handleClick}
              style={{
                width: box.size,
                height: box.size,
                left: box.x,
                top: box.y,
                backgroundColor: box.color,
              }}
              aria-label="Click me"
            />
          )}
        </div>
      </main>
    </div>
  )
}

export default App
