/**
 * ProgressBar rendered exclusively with semantic HTML and plain CSS.
 */
export default function ProgressBar({
  label,
  percentage = 0,
  completed = 0,
  total = 0,
  variant = 'coverage', // 'coverage' | 'revision' | 'behind'
  unitLabel = 'topics',
}) {
  const safePercent = Math.max(0, Math.min(100, Number(percentage) || 0));

  return (
    <div className="progress-block">
      <div className="progress-header">
        <span className="progress-label">{label}</span>
        <span className="progress-meta">
          <strong>{safePercent}%</strong>
          <span className="progress-count">
            ({completed}/{total} {unitLabel})
          </span>
        </span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`progress-fill progress-fill--${variant}`}
          style={{ width: `${safePercent}%` }}
        />
      </div>
    </div>
  );
}
