import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Clock3,
  FileText,
  Scissors,
  CheckCircle2,
  Truck,
  Sparkles,
} from "lucide-react";
import "./AtelierJourney.css";

const stages = [
  {
    label: "Order received",
    description: "Your order has been recorded in the workroom.",
    icon: FileText,
  },
  {
    label: "In production",
    description: "The garment is being prepared by the atelier.",
    icon: Scissors,
  },
  {
    label: "Ready for collection",
    description: "The garment is ready for its final handover.",
    icon: CheckCircle2,
  },
  {
    label: "Delivered",
    description: "The completed order has been handed to the customer.",
    icon: Truck,
  },
];

const statusIndex = {
  Pending: 0,
  "In Progress": 1,
  Ready: 2,
  Delivered: 3,
};

function AtelierJourney({ status, orderReference, shouldReduceMotion }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const currentIndex = statusIndex[status] ?? 0;
  const progress = (currentIndex / (stages.length - 1)) * 100;

  return (
    <section className="atelier-journey" aria-label="Atelier journey">
      <button
        className="atelier-journey-trigger"
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((current) => !current)}
      >
        <span className="atelier-journey-emblem" aria-hidden="true">
          <Sparkles size={17} strokeWidth={1.7} />
        </span>

        <span className="atelier-journey-trigger-copy">
          <span className="atelier-journey-eyebrow">THE ATELIER JOURNEY</span>
          <strong>Follow this garment's journey</strong>
          <small>
            {stages[currentIndex].label}
            <span aria-hidden="true"> · </span>
            {currentIndex + 1} of {stages.length} milestones
          </small>
        </span>

        <span className="atelier-journey-trigger-end">
          <span>{isExpanded ? "Close journey" : "Explore journey"}</span>
          <motion.span
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
          >
            <ChevronDown size={17} />
          </motion.span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            className="atelier-journey-content"
            initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { height: 0, opacity: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.32,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div className="atelier-journey-inner">
              <div className="atelier-journey-summary">
                <span>WORKROOM PROGRESS</span>
                <strong>{Math.round(progress)}%</strong>
              </div>

              <div
                className="atelier-journey-track"
                role="img"
                aria-label={`${Math.round(progress)} percent of the four order milestones reached`}
              >
                <span
                  className="atelier-journey-track-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <ol className="atelier-journey-stages">
                {stages.map((stage, index) => {
                  const StageIcon = stage.icon;
                  const isComplete = index <= currentIndex;
                  const isCurrent = index === currentIndex;

                  return (
                    <motion.li
                      className={[
                        "atelier-journey-stage",
                        isComplete ? "is-complete" : "",
                        isCurrent ? "is-current" : "",
                      ].filter(Boolean).join(" ")}
                      key={stage.label}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 7 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: shouldReduceMotion ? 0 : 0.24,
                        delay: shouldReduceMotion ? 0 : index * 0.055,
                      }}
                    >
                      <span className="atelier-journey-stage-marker">
                        {isComplete && index < currentIndex ? (
                          <Check size={14} />
                        ) : (
                          <StageIcon size={14} />
                        )}
                      </span>
                      <span className="atelier-journey-stage-copy">
                        <strong>{stage.label}</strong>
                        <small>{stage.description}</small>
                      </span>
                      {isCurrent && (
                        <span className="atelier-journey-current">CURRENT</span>
                      )}
                    </motion.li>
                  );
                })}
              </ol>

              <p className="atelier-journey-footnote">
                <Clock3 size={13} />
                Progress reflects the order's saved status. Individual milestone
                dates are not recorded.
              </p>
              <span className="atelier-journey-reference">
                ORDER {String(orderReference || "").toUpperCase()}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default AtelierJourney;
