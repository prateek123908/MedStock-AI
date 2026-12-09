
import { useEffect, useState, useCallback } from "react";
import {
  Activity, AlertTriangle, Package, Building2,
  ArrowLeftRight, TrendingUp, Clock, RefreshCw,
  Zap, ShieldCheck, ShoppingCart, BrainCircuit,
  Play, RotateCcw, CheckCircle2, CalendarClock
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis,
  YAxis, Tooltip, CartesianGrid, BarChart, Bar
} from "recharts";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import {
  getDashboard, getInventory, getPredictions,
  getExpiry, getRedistribution, getProcurement,
  getInsights, simulateCrisis, resetSimulation,
  createTransfers, getTransfers,
  approveTransfer, rejectTransfer
} from "./services/api";

import "./App.css";

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon" style={{ color }}>
          <Icon size={20} />
        </div>
      </div>
      <h2>{value ?? "—"}</h2>
      <p>{subtitle}</p>
    </div>
  );
}

function Status({ value }) {
  const color = {
    CRITICAL: "critical",
    HIGH: "high",
    MEDIUM: "medium",
    LOW: "low",
    WARNING: "warning",
    ACTION: "action"
  }[value] || "medium";

  return <span className={`status ${color}`}>{value}</span>;
}

function Dashboard({ data, predictions, expiry, transfers, insights, inventory }) {
  const chartData = predictions.slice(0, 7).map(item => ({
    name: item.medicine,
    days: item.days_left
  }));

  const riskData = [
    { name: "Critical", value: predictions.filter(x => x.risk === "CRITICAL").length },
    { name: "High", value: predictions.filter(x => x.risk === "HIGH").length },
    { name: "Medium", value: predictions.filter(x => x.risk === "MEDIUM").length },
    { name: "Low", value: predictions.filter(x => x.risk === "LOW").length }
  ];

  return (
    <>
      <div className="welcome-row">
        <div>
          <h2>Healthcare Supply Overview</h2>
          <p>Monitor shortages, expiry risks and redistribution opportunities.</p>
        </div>
        <span className="date-label">
          <Activity size={15} /> Network monitoring active
        </span>
      </div>

      <div className="stats-grid">
        <StatCard title="Healthcare Facilities" value={data.total_facilities} subtitle="Connected facilities" icon={Building2} color="#60a5fa"/>
        <StatCard title="Medicine Types" value={data.total_medicines} subtitle="Under monitoring" icon={Package} color="#a78bfa"/>
        <StatCard title="Critical Alerts" value={data.critical_alerts} subtitle="Immediate attention required" icon={AlertTriangle} color="#fb7185"/>
        <StatCard title="Transfer Opportunities" value={data.transfer_opportunities} subtitle="Potential stock matches" icon={ArrowLeftRight} color="#34d399"/>
      </div>

      <div className="content-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Medicine Stockout Forecast</h3>
              <p>Estimated days of stock remaining</p>
            </div>
            <span className="chart-tag">CURRENT PROJECTION</span>
          </div>

          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={270}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="stockGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#253348" strokeDasharray="4 4"/>
                <XAxis dataKey="name" stroke="#8291a8" tick={{fontSize: 11}}/>
                <YAxis stroke="#8291a8" tick={{fontSize: 11}}/>
                <Tooltip contentStyle={{background:"#111d30",border:"1px solid #334155",borderRadius:10}}/>
                <Area type="monotone" dataKey="days" stroke="#22d3ee" fill="url(#stockGradient)" strokeWidth={3}/>
              </AreaChart>
            </ResponsiveContainer>
          ) : <p className="empty">No forecast data available.</p>}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Network Risk Distribution</h3>
              <p>Medicine-facility risk categories</p>
            </div>
          </div>
          <div className="risk-bars">
            {riskData.map(item => (
              <div className="risk-bar-row" key={item.name}>
                <span>{item.name}</span>
                <div className="risk-track">
                  <div
                    className={`risk-fill ${item.name.toLowerCase()}`}
                    style={{width: `${predictions.length ? item.value / predictions.length * 100 : 0}%`}}
                  />
                </div>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
          <div className="risk-summary">
            <ShieldCheck size={20}/>
            <div>
              <strong>{data.high_risk_alerts + data.critical_alerts} high-priority alerts</strong>
              <p>Across all monitored facilities</p>
            </div>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Priority Medicine Alerts</h3>
            <p>Facilities with the lowest stock coverage</p>
          </div>
          <span className="small-count">{predictions.length} records</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Healthcare Facility</th>
                <th>Available Stock</th>
                <th>Daily Usage</th>
                <th>Days Remaining</th>
                <th>Risk Level</th>
              </tr>
            </thead>
            <tbody>
              {predictions.slice(0, 8).map((item, index) => (
                <tr key={index}>
                  <td><strong>{item.medicine}</strong></td>
                  <td>{item.facility}</td>
                  <td>{item.stock}</td>
                  <td>{item.daily_usage}</td>
                  <td>{item.days_left} days</td>
                  <td><Status value={item.risk}/></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Expiry Intelligence</h3>
              <p>Potential medicine wastage</p>
            </div>
            <CalendarClock size={19} color="#fbbf24"/>
          </div>
          {expiry.length ? expiry.map((item, i) => (
            <div className="insight-row" key={i}>
              <div className="insight-icon warning-icon"><Clock size={18}/></div>
              <div className="insight-content">
                <strong>{item.medicine}</strong>
                <p>{item.facility} · {item.days_left} days to expiry</p>
                <small>Estimated waste: {item.estimated_waste} units</small>
              </div>
            </div>
          )) : <p className="empty">No potential expiry wastage detected.</p>}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>AI Decision Insights</h3>
              <p>Recommended actions based on current data</p>
            </div>
            <BrainCircuit size={20} color="#a78bfa"/>
          </div>
          {insights.slice(0, 5).map((item, i) => (
            <div className="insight-row" key={i}>
              <div className="insight-icon"><Zap size={18}/></div>
              <div className="insight-content">
                <strong>{item.title}</strong>
                <p>{item.message}</p>
              </div>
              <Status value={item.severity}/>
            </div>
          ))}
          {!insights.length && <p className="empty">No new insights.</p>}
        </section>
      </div>
    </>
  );
}

function InventoryPage({ inventory }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div><h3>Medicine Inventory</h3><p>Stock availability across healthcare facilities</p></div>
        <Package color="#22d3ee"/>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Medicine</th><th>Facility</th><th>Stock</th><th>Daily Usage</th><th>Safety Stock</th><th>Lead Time</th></tr></thead>
          <tbody>
            {inventory.map((item, i) => (
              <tr key={i}>
                <td><strong>{item.medicine}</strong></td>
                <td>{item.facility}</td>
                <td>{item.stock}</td>
                <td>{item.daily_usage}</td>
                <td>{item.safety_stock}</td>
                <td>{item.lead_time} days</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PredictionsPage({ predictions }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div><h3>Stockout Intelligence</h3><p>Estimated stock depletion based on historical consumption</p></div>
        <BrainCircuit color="#a78bfa"/>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Medicine</th><th>Facility</th><th>Stock</th><th>Daily Demand</th><th>Days Remaining</th><th>Risk</th></tr></thead>
          <tbody>
            {predictions.map((item, i) => (
              <tr key={i}>
                <td><strong>{item.medicine}</strong></td><td>{item.facility}</td>
                <td>{item.stock}</td><td>{item.daily_usage}</td>
                <td>{item.days_left}</td><td><Status value={item.risk}/></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}


function RedistributionPage({ transfers, onGenerate, onApprove, onReject }) {
  const [impact, setImpact] = useState(null);
  const [processing, setProcessing] = useState(null);
  const [error, setError] = useState("");

  const handleApprove = async (id) => {
    setProcessing(id);
    setError("");
    setImpact(null);

    try {
      const result = await onApprove(id);
      setImpact(result);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to approve transfer."
      );
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (id) => {
    setProcessing(id);
    setError("");

    try {
      await onReject(id);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to reject transfer."
      );
    } finally {
      setProcessing(null);
    }
  };

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Medicine Rescue Network</h3>
          <p>Potential donor-to-receiver stock matches</p>
        </div>

        <button className="primary-btn" onClick={() => {
          setImpact(null);
          setError("");
          onGenerate();
        }}>
          <ArrowLeftRight size={16} />
          Generate Proposals
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      {transfers.length ? transfers.map((item) => (
        <div className="transfer-card" key={item.proposal_id}>
          <div className="transfer-medicine">
            <Package size={20} />
            <strong>{item.medicine}</strong>
            <Status value={item.status} />
          </div>

          <div className="transfer-route">
            <div>
              <small>DONOR FACILITY</small>
              <strong>{item.from_facility}</strong>
            </div>

            <ArrowLeftRight color="#22d3ee" size={22} />

            <div>
              <small>RECEIVER FACILITY</small>
              <strong>{item.to_facility}</strong>
            </div>
          </div>

          <div className="transfer-bottom">
            <strong>{item.quantity} units recommended</strong>
            <span>
              {item.receiver_days_left} days of stock remaining at receiver
            </span>
          </div>

          <p>{item.reason}</p>

          {item.status === "PENDING" && (
            <div className="transfer-actions">
              <button
                className="primary-btn"
                disabled={processing !== null}
                onClick={() => handleApprove(item.proposal_id)}
              >
                {processing === item.proposal_id
                  ? "Processing..."
                  : "Approve Transfer"}
              </button>

              <button
                className="secondary-btn"
                disabled={processing !== null}
                onClick={() => handleReject(item.proposal_id)}
              >
                Reject
              </button>
            </div>
          )}

          {item.status === "APPROVED" && (
            <p className="success-message">
              Transfer completed: {item.approved_quantity ?? item.quantity} units transferred.
            </p>
          )}

          {item.status === "REJECTED" && (
            <p className="error-message">This proposal was rejected.</p>
          )}
        </div>
      )) : (
        <p className="empty">No transfer proposals generated yet.</p>
      )}

      {impact && (
        <div className="impact-panel">
          <h3>Transfer Impact Report</h3>
          <p>
            {impact.quantity_transferred} units of {impact.medicine} transferred successfully.
          </p>

          <div className="impact-grid">
            <div>
              <small>DONOR STOCK</small>
              <h3>
                {impact.before.donor.stock} → {impact.after.donor.stock}
              </h3>
              <span>{impact.from_facility}</span>
            </div>

            <div>
              <small>RECEIVER STOCK</small>
              <h3>
                {impact.before.receiver.stock} → {impact.after.receiver.stock}
              </h3>
              <span>{impact.to_facility}</span>
            </div>

            <div>
              <small>RECEIVER DAYS LEFT</small>
              <h3>
                {impact.before.receiver.days_left} → {impact.after.receiver.days_left}
              </h3>
              <span>Days of stock coverage</span>
            </div>

            <div>
              <small>CRITICAL ALERTS</small>
              <h3>
                {impact.before.critical_alerts} → {impact.after.critical_alerts}
              </h3>
              <span>Across all facilities</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}


function ProcurementPage({ procurement }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div><h3>Procurement Planner</h3><p>Suggested replenishment quantities</p></div>
        <ShoppingCart color="#34d399"/>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Medicine</th><th>Facility</th><th>Current Stock</th><th>Reorder Point</th><th>Suggested Purchase</th></tr></thead>
          <tbody>
            {procurement.map((item, i) => (
              <tr key={i}><td><strong>{item.medicine}</strong></td><td>{item.facility}</td><td>{item.current_stock}</td><td>{item.reorder_point}</td><td>{item.suggested_quantity}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function InsightsPage({ insights }) {
  return (
    <section className="panel">
      <div className="panel-heading"><div><h3>AI Decision Intelligence</h3><p>Explainable recommendations generated by the intelligence engine</p></div><BrainCircuit color="#a78bfa"/></div>
      {insights.map((item, i) => (
        <div className="insight-row large-insight" key={i}>
          <div className="insight-icon"><Activity size={19}/></div>
          <div className="insight-content"><strong>{item.title}</strong><p>{item.message}</p></div>
          <Status value={item.severity}/>
        </div>
      ))}
      {!insights.length && <p className="empty">No decision insights available.</p>}
    </section>
  );
}

export default function App() {
  const [active, setActive] = useState("dashboard");
  const [dashboard, setDashboard] = useState({});
  const [inventory, setInventory] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [expiry, setExpiry] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [procurement, setProcurement] = useState([]);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
  try {
    setError("");

    const results = await Promise.all([
      getDashboard(),
      getInventory(),
      getPredictions(),
      getExpiry(),
      getTransfers(),
      getProcurement(),
      getInsights()
    ]);

    setDashboard(results[0].data);
    setInventory(results[1].data);
    setPredictions(results[2].data);
    setExpiry(results[3].data);
    setTransfers(results[4].data);
    setProcurement(results[5].data);
    setInsights(results[6].data);

  } catch (err) {
    setError("Cannot connect to the backend. Check that FastAPI is running on port 8000.");
    console.error(err);
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function runSimulation() {
    try {
      await simulateCrisis();
      setMessage("Medicine crisis simulated. Predictions recalculated.");
      await refresh();
    } catch {
      setMessage("Simulation failed. Check the backend.");
    }
  }

  async function resetDemo() {
    try {
      await resetSimulation();
      setMessage("Simulation reset successfully.");
      await refresh();
    } catch {
      setMessage("Reset failed.");
    }
  }

  async function generateTransfers() {
    try {
      const response = await createTransfers();
      setTransfers(response.data.proposals);
      setMessage("Transfer proposals generated successfully.");
    } catch {
      setMessage("Unable to generate transfer proposals.");
    }
  }

  async function handleApproveTransfer(id) {
  const response = await approveTransfer(id);

  await refresh();

  setMessage("Transfer approved and inventory updated.");

  return response.data;
}

async function handleRejectTransfer(id) {
  await rejectTransfer(id);

  await refresh();

  setMessage("Transfer proposal rejected successfully.");
}

  let content;

  if (active === "dashboard") {
    content = <Dashboard data={dashboard} predictions={predictions} expiry={expiry} transfers={transfers} insights={insights} inventory={inventory}/>;
  } else if (active === "inventory") {
    content = <InventoryPage inventory={inventory}/>;
  } else if (active === "predictions") {
    content = <PredictionsPage predictions={predictions}/>;
  } else if (active === "redistribution") {
    content = (
  <RedistributionPage
    transfers={transfers}
    onGenerate={generateTransfers}
    onApprove={handleApproveTransfer}
    onReject={handleRejectTransfer}
  />
);
  } else if (active === "procurement") {
    content = <ProcurementPage procurement={procurement}/>;
  } else {
    content = <InsightsPage insights={insights}/>;
  }

  if (loading) {
    return <div className="loading-screen"><Activity size={32}/> Loading MedStock AI...</div>;
  }

  return (
    <div className="app-layout">
      <Sidebar active={active} setActive={setActive}/>
      <main className="main-content">
        <Header active={active} refresh={refresh}/>
        <div className="page-content">
          {error && <div className="error-banner"><AlertTriangle size={18}/>{error}</div>}

          <div className="action-toolbar">
            <span><span className="online-dot"></span> SIMULATED HEALTHCARE NETWORK</span>
            <div>
              <button className="secondary-btn" onClick={resetDemo}><RotateCcw size={15}/> Reset</button>
              <button className="primary-btn" onClick={runSimulation}><Play size={15}/> Simulate Crisis</button>
            </div>
          </div>

          {message && <div className="success-banner"><CheckCircle2 size={16}/>{message}<button onClick={() => setMessage("")}>×</button></div>}

          {content}
        </div>
        <footer>MedStock AI · Predictive Medicine Supply Intelligence · Simulated Data Environment</footer>
      </main>
    </div>
  );
}
