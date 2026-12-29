import styles from "../styles/AuthExperience.module.css";

export function AuthStepIndicator({
  step,
  total = 3,
}: {
  step: number;
  total?: number;
}) {
  return (
    <div
      className={styles.stepIndicator}
      role="group"
      aria-label={`Registration step ${step} of ${total}`}
    >
      <span className={styles.stepLabel} aria-hidden="true">
        Step {step}/{total}
      </span>
      <span className={styles.stepBars} aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`${styles.stepBar}${index < step ? ` ${styles.stepBarActive}` : ""}`}
          />
        ))}
      </span>
      <span className={styles.srOnly} aria-live="polite">
        Step {step} of {total}
      </span>
    </div>
  );
}
