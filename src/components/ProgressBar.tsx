export function ProgressBar({ value, animating }: { value: number; animating?: boolean }) {
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <div className={`bar ${animating ? 'is-animating' : ''}`} style={{ width: `${value}%` }} />
    </div>
  )
}
