
import {
  LayoutDashboard,
  Package,
  BrainCircuit,
  ArrowLeftRight,
  ShoppingCart,
  Activity,
  HeartPulse,
  ShieldCheck,
  ClipboardList
} from "lucide-react";

const menu = [
  { name: "Command Center", icon: LayoutDashboard, id: "dashboard" },
  { name: "Inventory", icon: Package, id: "inventory" },
  { name: "Predictions", icon: BrainCircuit, id: "predictions" },
  { name: "Healthcare Network", icon: Activity, id: "network" },
  { name: "Redistribution", icon: ArrowLeftRight, id: "redistribution" },
  { name: "Procurement", icon: ShoppingCart, id: "procurement" },
  { name: "AI Insights", icon: Activity, id: "insights" }
];
export default function Sidebar({ active, setActive, isAdmin }) {
  const visibleMenu = isAdmin
  ? [
    ...menu,
        { name: "Audit Logs", icon: ClipboardList, id: "audit-logs" }
      ]
    : menu;

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <HeartPulse size={25} />
        </div>
        <div>
          <h2>MedStock <span>AI</span></h2>
          <small>SUPPLY INTELLIGENCE</small>
        </div>
      </div>

      <div className="menu-label">WORKSPACE</div>

      <nav>
        {visibleMenu.map(item => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={`nav-item ${active === item.id ? "active" : ""}`}
              onClick={() => setActive(item.id)}
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="security-card">
          <ShieldCheck size={19} />
          <div>
            <strong>System Status</strong>
            <small>Simulation environment</small>
          </div>
          <span className="online-dot"></span>
        </div>

        <small className="version">MEDSTOCK AI · MVP 1.0</small>
      </div>
    </aside>
  );
}
