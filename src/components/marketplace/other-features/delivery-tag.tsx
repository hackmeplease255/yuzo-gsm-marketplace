/** Speed bars + label, mirroring the reference's delivery indicator. */
export function DeliveryTag({ time, className = "" }: { time: string; className?: string }) {
  const normalized = time.toLowerCase();
  const lit = normalized.includes("instant")
    ? 4
    : normalized.includes("min")
      ? 3
      : normalized.includes("hour")
        ? 2
        : 1;

  return (
    <span className={`delivery-tag ${className}`.trim()}>
      <span className="delivery-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <i key={index} className={index < lit ? "is-on" : undefined} />
        ))}
      </span>
      <span className="delivery-label">{time}</span>
    </span>
  );
}
