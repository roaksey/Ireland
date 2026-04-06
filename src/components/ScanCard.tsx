import { useEffect, useRef, useState } from 'react'
import { ProgressBar } from './ProgressBar'
import { randomRecommendation } from '../api/mocks'

type StepKey = 'upload' | 'scan' | 'detect' | 'decide' | 'monitor'
const SEQ: Array<{ key: StepKey; label: string; dur: number }> = [
  { key: 'upload',  label: 'Uploading…',  dur: 1200 },
  { key: 'scan',    label: 'Scanning…',   dur: 1600 },
  { key: 'detect',  label: 'Detection',   dur: 2000 },
  { key: 'decide',  label: 'Decision',    dur: 2000 },
  { key: 'monitor', label: 'Monitoring',  dur: 1800 },
]

export default function ScanCard() {
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const [activeKey, setActiveKey] = useState<StepKey | null>(null)
  const [progress, setProgress] = useState(0)
  const [reco, setReco] = useState<null | {impact:string;wentWrong:string;worked:string}>(null)
  const abortRef = useRef<{ aborted: boolean }>({ aborted: false })

  useEffect(()=>()=>{ abortRef.current.aborted = true }, [])

  async function start() {
    setRunning(true); setDone(false); setReco(null); setProgress(0); abortRef.current.aborted = false
    for (let idx = 0; idx < SEQ.length; idx++){
      if (abortRef.current.aborted) return
      const s = SEQ[idx]
      setActiveKey(s.key)
      const startPct = Math.round((idx / SEQ.length) * 100)
      const endPct   = Math.round(((idx+1) / SEQ.length) * 100)
      await animate(startPct, endPct, s.dur)
    }
    setRunning(false); setDone(true); setActiveKey(null); setProgress(100)
    setTimeout(()=> setReco(randomRecommendation()), 400)
  }

  function reset(){
    abortRef.current.aborted = true
    setRunning(false); setDone(false); setActiveKey(null); setProgress(0); setReco(null)
  }

  function animate(from: number, to: number, dur: number){
    return new Promise<void>(resolve=>{
      const t0 = performance.now()
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / dur)
        setProgress(Math.round(from + (to - from) * p))
        if (p < 1 && !abortRef.current.aborted) requestAnimationFrame(tick)
        else resolve()
      }
      requestAnimationFrame(tick)
    })
  }

  return (
    <div>

      {/* Status / progress */}
      {(running || progress>0) && (
        <>
          <div className="status-row" data-status-row>
            <span className="chip" data-chip>{done ? 'Done' : (activeKey ? SEQ.find(s=>s.key===activeKey)!.label : 'Idle')}</span>
          </div>
          <div style={{marginTop:8}}>
            <ProgressBar value={progress} animating={running} />
          </div>
          <div className="steps" style={{marginTop:10}}>
            {SEQ.map(s=>(
              <div key={s.key} className={`step ${activeKey===s.key ? 'active' : (progress >= 100 ? 'done' : '')}`}>
                <div className="head"><span className="dot"></span><strong>{s.label.replace('…','')}</strong></div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Recommendations (after completion) */}
      {reco && (
        <div className="reco" data-reco>
          <h4>Recommendations</h4>
          <ul className="muted small" style={{marginLeft:18}}>
            <li><strong>Financial impact:</strong> {reco.impact}</li>
            <li><strong>What went wrong:</strong> {reco.wentWrong}</li>
            <li><strong>What worked:</strong> {reco.worked}</li>
          </ul>
        </div>
      )}

      {/* Controls */}
      <div style={{display:'flex', gap:8, marginTop:10}}>
        <button className="btn small" onClick={start} disabled={running || done} data-start>Start</button>
        <button className="btn ghost small" onClick={reset} data-reset>Reset</button>
      </div>
    </div>
  )
}
