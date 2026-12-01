
import { CheckCircle2 } from "lucide-react";

function BusinessInsights({ businessInsights }) {
  return (
    <div className="panel insights-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-kicker">
            SMART BUSINESS SUMMARY
          </span>
          <h3>Business Insights</h3>
          <p>
            Automatically generated from records in the selected date range.
          </p>
        </div>

        <CheckCircle2
          size={21}
          className="heading-icon"
        />
      </div>

      <div className="insights-list">
        {businessInsights.map((insight, index) => (
          <div className="insight-item" key={index}>
            <span className="insight-number">
              {index + 1}
            </span>
            <p>{insight}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BusinessInsights;
