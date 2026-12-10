
import { Bell, Search, RefreshCw } from "lucide-react";

const titles = {
  dashboard: ["Command Center", "Healthcare supply network overview"],
  inventory: ["Inventory Intelligence", "Monitor medicine stock across facilities"],
  predictions: ["Stockout Predictions", "Identify shortages before they happen"],
  redistribution: ["Medicine Rescue Network", "Optimize medicine allocation"],
  procurement: ["Procurement Planner", "Plan replenishment before stock runs out"],
  insights: ["AI Decision Intelligence", "Understand risks and recommended actions"]
};

export default function Header({ active, refresh }) {
  const [title, subtitle] = titles[active] || titles.dashboard;

  return (
    <header className="topbar">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="header-actions">
        <div className="environment-badge">
          <span className="online-dot"></span>
          Demo SIMULATION
        </div>

        <button className="icon-btn" onClick={refresh} title="Refresh data">
          <RefreshCw size={18} />
        </button>

        <button className="icon-btn" title="Alerts">
          <Bell size={18} />
        </button>

        <div className="avatar">MS</div>
      </div>
    </header>
  );
}
