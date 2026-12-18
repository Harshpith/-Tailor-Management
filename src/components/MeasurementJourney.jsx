import { motion } from "motion/react";
import {
  UserRound,
  Shirt,
  Ruler,
  CheckCircle2,
  Circle,
  Sparkles,
} from "lucide-react";
import "./MeasurementJourney.css";

function MeasurementJourney({
  customerSelected,
  garmentSelected,
  completedFieldCount,
  totalFieldCount,
  requiredFieldCount,
  missingRequiredFieldCount,
  invalidMeasurementCount,
  isReadyToSave,
  shouldReduceMotion,
}) {
  const measurementsComplete =
    totalFieldCount > 0 &&
    missingRequiredFieldCount === 0 &&
    invalidMeasurementCount === 0;

  const steps = [
    {
      label: "Client selected",
      detail: "Choose the customer whose measurements are being recorded.",
      complete: customerSelected,
      icon: UserRound,
    },
    {
      label: "Garment defined",
      detail: "Select a garment type or an existing garment template.",
      complete: garmentSelected,
      icon: Shirt,
    },
    {
      label: "Measurements captured",
      detail: `${completedFieldCount} of ${totalFieldCount} measurement fields entered.`,
      complete: measurementsComplete,
      icon: Ruler,
    },
    {
      label: "Ready for review",
      detail: isReadyToSave
        ? "All required values are valid. The record is ready to save."
        : invalidMeasurementCount > 0
          ? `${invalidMeasurementCount} value${invalidMeasurementCount === 1 ? "" : "s"} need${invalidMeasurementCount === 1 ? "s" : ""} attention.`
          : `${missingRequiredFieldCount} required field${missingRequiredFieldCount === 1 ? "" : "s"} remaining.`,
      complete: isReadyToSave,
      icon: CheckCircle2,
    },
  ];

  const completedSteps = steps.filter((step) => step.complete).length;
  const journeyProgress = Math.round((completedSteps / steps.length) * 100);
  const activeIndex = steps.findIndex((step) => !step.complete);

  return (
    <section className="measurement-journey" aria-label="Measurement journey">
      <div className="measurement-journey-heading">
        <span className="measurement-journey-emblem" aria-hidden="true">
          <Sparkles size={17} strokeWidth={1.7} />
        </span>
        <div className="measurement-journey-title">
          <span className="measurement-journey-eyebrow">THE FITTING ROOM</span>
          <h4>Your measurement journey</h4>
          <p>A guided view of each step before the record is saved.</p>
        </div>
        <div className="measurement-journey-score">
          <strong>{journeyProgress}%</strong>
          <span>{completedSteps} of 4 steps</span>
        </div>
      </div>

      <div
        className="measurement-journey-progress"
        role="progressbar"
        aria-label="Measurement journey steps completed"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={completedSteps}
      >
        <motion.span
          initial={false}
          animate={{ width: `${journeyProgress}%` }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.38,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </div>

      <ol className="measurement-journey-steps">
        {steps.map((step, index) => {
          const StepIcon = step.icon;
          const isActive = !step.complete && index === activeIndex;

          return (
            <motion.li
              className={[
                "measurement-journey-step",
                step.complete ? "is-complete" : "",
                isActive ? "is-active" : "",
              ].filter(Boolean).join(" ")}
              key={step.label}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.22,
                delay: shouldReduceMotion ? 0 : index * 0.035,
              }}
            >
              <span className="measurement-journey-step-icon">
                {step.complete ? <CheckCircle2 size={16} /> : <StepIcon size={15} />}
              </span>
              <span className="measurement-journey-step-copy">
                <strong>{step.label}</strong>
                <small>{step.detail}</small>
              </span>
              <span className="measurement-journey-step-state">
                {step.complete ? "COMPLETE" : isActive ? "NEXT STEP" : <Circle size={7} />}
              </span>
            </motion.li>
          );
        })}
      </ol>

      <div className="measurement-journey-footer">
        <span>{requiredFieldCount} required measurement fields</span>
        <span>
          {isReadyToSave
            ? "Ready to save"
            : `${Math.max(missingRequiredFieldCount, 0)} required remaining`}
        </span>
      </div>
    </section>
  );
}

export default MeasurementJourney;
