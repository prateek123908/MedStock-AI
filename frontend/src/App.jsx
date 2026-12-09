import HealthcareNetwork3D from "./components/HealthcareNetwork3D";
import { useEffect, useState, useCallback } from "react";
import {
  Activity, AlertTriangle, Package, Building2,
  ArrowLeftRight, Clock, Zap, ShieldCheck,
  ShoppingCart, BrainCircuit, Play, RotateCcw,
  CheckCircle2, CalendarClock, LogOut, Lock,
  User, Mail
} from "lucide-react";

import {
  ResponsiveContainer, AreaChart, Area, XAxis,
  YAxis, Tooltip, CartesianGrid
} from "recharts";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import {
  getDashboard, getInventory, getPredictions,
  getExpiry, getRedistribution, getProcurement,
  getInsights, simulateCrisis, resetSimulation,
  createTransfers, getTransfers,
  approveTransfer, rejectTransfer, getAuditLogs,
  registerUser, loginUser, getCurrentUser,
  saveAuthSession, logoutUser
} from "./services/api";

import "./App.css";


const inputStyle = {
  width: "100%",
  padding: "13px 14px",
  background: "#0b1728",
  border: "1px solid #334155",
  borderRadius: "9px",
  color: "#ffffff",
  outline: "none",
  fontSize: "14px",
  boxSizing: "border-box"
};

const authButtonStyle = {
  width: "100%",
  padding: "13px",
  background: "#0891b2",
  color: "#ffffff",
  border: "none",
  borderRadius: "9px",
  fontSize: "15px",
  fontWeight: "600",
  cursor: "pointer",
  marginTop: "8px"
};


// Authentication screen
function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      let response;

      if (mode === "register") {
        response = await registerUser({
          username,
          email,
          password
        });
      } else {
        response = await loginUser(username, password);
      }

      saveAuthSession(response.data);

      await onLogin(response.data);

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Authentication failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setPassword("");
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#07111f",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px",
      color: "#ffffff"
    }}>
      <div style={{
        width: "100%",
        maxWidth: "420px",
        background: "#111d30",
        border: "1px solid #26364d",
        borderRadius: "18px",
        padding: "32px",
        boxSizing: "border-box",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
      }}>
        <div style={{
          textAlign: "center",
          marginBottom: "28px"
        }}>
          <div style={{
            width: "58px",
            height: "58px",
            margin: "0 auto 15px",
            background: "rgba(34,211,238,0.12)",
            borderRadius: "15px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#22d3ee"
          }}>
            <Activity size={32} />
          </div>

          <h1 style={{
            fontSize: "27px",
            margin: "0 0 8px"
          }}>
            MedStock AI
          </h1>

          <p style={{
            color: "#94a3b8",
            fontSize: "13px",
            margin: 0
          }}>
            Predictive Medicine Supply Intelligence
          </p>
        </div>

        <div style={{
          display: "flex",
          background: "#0b1728",
          padding: "5px",
          borderRadius: "10px",
          marginBottom: "25px"
        }}>
          <button
            type="button"
            onClick={() => changeMode("login")}
            style={{
              flex: 1,
              padding: "10px",
              border: "none",
              borderRadius: "7px",
              background: mode === "login" ? "#1e3a50" : "transparent",
              color: mode === "login" ? "#22d3ee" : "#94a3b8",
              cursor: "pointer"
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => changeMode("register")}
            style={{
              flex: 1,
              padding: "10px",
              border: "none",
              borderRadius: "7px",
              background: mode === "register" ? "#1e3a50" : "transparent",
              color: mode === "register" ? "#22d3ee" : "#94a3b8",
              cursor: "pointer"
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={fieldLabelStyle}>Username</label>

          <div style={{ position: "relative", marginBottom: "17px" }}>
            <User
              size={17}
              color="#64748b"
              style={{
                position: "absolute",
                left: "12px",
                top: "14px"
              }}
            />
            <input
              style={{ ...inputStyle, paddingLeft: "40px" }}
              type="text"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              maxLength={50}
              required
              autoComplete="username"
            />
          </div>

          {mode === "register" && (
            <>
              <label style={fieldLabelStyle}>Email</label>

              <div style={{ position: "relative", marginBottom: "17px" }}>
                <Mail
                  size={17}
                  color="#64748b"
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "14px"
                  }}
                />
                <input
                  style={{ ...inputStyle, paddingLeft: "40px" }}
                  type="email"
                  placeholder="Enter email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </>
          )}

          <label style={fieldLabelStyle}>Password</label>

          <div style={{ position: "relative", marginBottom: "20px" }}>
            <Lock
              size={17}
              color="#64748b"
              style={{
                position: "absolute",
                left: "12px",
                top: "14px"
              }}
            />
            <input
              style={{ ...inputStyle, paddingLeft: "40px" }}
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={128}
              required
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </div>

          {mode === "register" && (
            <p style={{
              color: "#94a3b8",
              fontSize: "12px",
              marginTop: "-10px",
              marginBottom: "15px"
            }}>
              New accounts are registered with Operator access.
            </p>
          )}

          {error && (
            <div style={{
              background: "rgba(248,113,113,0.12)",
              color: "#fca5a5",
              padding: "11px",
              borderRadius: "8px",
              fontSize: "13px",
              marginBottom: "15px"
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              ...authButtonStyle,
              opacity: loading ? 0.6 : 1
            }}
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login to MedStock AI"
                : "Create Operator Account"}
          </button>
        </form>

        <p style={{
          textAlign: "center",
          fontSize: "12px",
          color: "#64748b",
          marginTop: "24px"
        }}>
          Secure Healthcare Network Access
        </p>
      </div>
    </div>
  );
}

const fieldLabelStyle = {
  display: "block",
  fontSize: "13px",
  color: "#cbd5e1",
  marginBottom: "8px"
};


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
    ACTION: "action",
    APPROVED: "low",
    REJECTED: "critical"
  }[value] || "medium";

  return <span className={`status ${color}`}>{value}</span>;
}


function Dashboard({ data, predictions, expiry, insights }) {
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
        <StatCard title="Healthcare Facilities" value={data.total_facilities} subtitle="Connected facilities" icon={Building2} color="#60a5fa" />
        <StatCard title="Medicine Types" value={data.total_medicines} subtitle="Under monitoring" icon={Package} color="#a78bfa" />
        <StatCard title="Critical Alerts" value={data.critical_alerts} subtitle="Immediate attention required" icon={AlertTriangle} color="#fb7185" />
        <StatCard title="Transfer Opportunities" value={data.transfer_opportunities} subtitle="Potential stock matches" icon={ArrowLeftRight} color="#34d399" />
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
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#253348" strokeDasharray="4 4" />
                <XAxis dataKey="name" stroke="#8291a8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#8291a8" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#111d30", border: "1px solid #334155", borderRadius: 10 }} />
                <Area type="monotone" dataKey="days" stroke="#22d3ee" fill="url(#stockGradient)" strokeWidth={3} />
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
                    style={{
                      width: `${predictions.length ? item.value / predictions.length * 100 : 0}%`
                    }}
                  />
                </div>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>

          <div className="risk-summary">
            <ShieldCheck size={20} />
            <div>
              <strong>{(data.high_risk_alerts || 0) + (data.critical_alerts || 0)} high-priority alerts</strong>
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
                  <td><Status value={item.risk} /></td>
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
            <CalendarClock size={19} color="#fbbf24" />
          </div>

          {expiry.length ? expiry.map((item, i) => (
            <div className="insight-row" key={i}>
              <div className="insight-icon warning-icon"><Clock size={18} /></div>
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
            <BrainCircuit size={20} color="#a78bfa" />
          </div>

          {insights.slice(0, 5).map((item, i) => (
            <div className="insight-row" key={i}>
              <div className="insight-icon"><Zap size={18} /></div>
              <div className="insight-content">
                <strong>{item.title}</strong>
                <p>{item.message}</p>
              </div>
              <Status value={item.severity} />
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
        <div>
          <h3>Medicine Inventory</h3>
          <p>Stock availability across healthcare facilities</p>
        </div>
        <Package color="#22d3ee" />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Facility</th>
              <th>Stock</th>
              <th>Daily Usage</th>
              <th>Safety Stock</th>
              <th>Lead Time</th>
            </tr>
          </thead>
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
        <div>
          <h3>Stockout Intelligence</h3>
          <p>Estimated stock depletion based on historical consumption</p>
        </div>
        <BrainCircuit color="#a78bfa" />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Facility</th>
              <th>Stock</th>
              <th>Daily Demand</th>
              <th>Days Remaining</th>
              <th>Risk</th>
            </tr>
          </thead>
          <tbody>
            {predictions.map((item, i) => (
              <tr key={i}>
                <td><strong>{item.medicine}</strong></td>
                <td>{item.facility}</td>
                <td>{item.stock}</td>
                <td>{item.daily_usage}</td>
                <td>{item.days_left}</td>
                <td><Status value={item.risk} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}


function RedistributionPage({
  transfers, onGenerate, onApprove, onReject, isAdmin
}) {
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

        <button
          className="primary-btn"
          onClick={() => {
            setImpact(null);
            setError("");
            onGenerate();
          }}
        >
          <ArrowLeftRight size={16} />
          Generate Proposals
        </button>
      </div>

      {!isAdmin && (
        <p className="empty">
          Operator access: You can generate and view proposals.
          Administrator approval is required to approve or reject transfers.
        </p>
      )}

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

          {item.status === "PENDING" && isAdmin && (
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
              <h3>{impact.before.donor.stock} → {impact.after.donor.stock}</h3>
              <span>{impact.from_facility}</span>
            </div>

            <div>
              <small>RECEIVER STOCK</small>
              <h3>{impact.before.receiver.stock} → {impact.after.receiver.stock}</h3>
              <span>{impact.to_facility}</span>
            </div>

            <div>
              <small>RECEIVER DAYS LEFT</small>
              <h3>{impact.before.receiver.days_left} → {impact.after.receiver.days_left}</h3>
              <span>Days of stock coverage</span>
            </div>

            <div>
              <small>CRITICAL ALERTS</small>
              <h3>{impact.before.critical_alerts} → {impact.after.critical_alerts}</h3>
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
        <div>
          <h3>Procurement Planner</h3>
          <p>Suggested replenishment quantities</p>
        </div>
        <ShoppingCart color="#34d399" />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Medicine</th>
              <th>Facility</th>
              <th>Current Stock</th>
              <th>Reorder Point</th>
              <th>Suggested Purchase</th>
            </tr>
          </thead>
          <tbody>
            {procurement.map((item, i) => (
              <tr key={i}>
                <td><strong>{item.medicine}</strong></td>
                <td>{item.facility}</td>
                <td>{item.current_stock}</td>
                <td>{item.reorder_point}</td>
                <td>{item.suggested_quantity}</td>
              </tr>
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
      <div className="panel-heading">
        <div>
          <h3>AI Decision Intelligence</h3>
          <p>Explainable recommendations generated by the intelligence engine</p>
        </div>
        <BrainCircuit color="#a78bfa" />
      </div>

      {insights.map((item, i) => (
        <div className="insight-row large-insight" key={i}>
          <div className="insight-icon"><Activity size={19} /></div>
          <div className="insight-content">
            <strong>{item.title}</strong>
            <p>{item.message}</p>
          </div>
          <Status value={item.severity} />
        </div>
      ))}

      {!insights.length && <p className="empty">No decision insights available.</p>}
    </section>
  );
}


function AuditLogsPage({ logs, loading, error, onRefresh }) {
  const formatDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
  };

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h3>Security Audit Logs</h3>
          <p>Recorded administrator actions across the healthcare network</p>
        </div>
        <button className="secondary-btn" onClick={onRefresh} disabled={loading}>
          <RotateCcw size={15} />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}

      {loading ? (
        <p className="empty">Loading audit records...</p>
      ) : logs.length === 0 ? (
        <p className="empty">No audit records found. Approve or reject a transfer to create a record.</p>
      ) : (
        <>
          <div className="small-count">{logs.length} recorded actions</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>Medicine</th>
                  <th>Transfer Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const details = log.details || {};
                  const approved = log.action === "TRANSFER_APPROVED";

                  return (
                    <tr key={log.id}>
                      <td><strong>{log.username || "Unknown"}</strong></td>
                      <td>
                        <Status value={approved ? "APPROVED" : "REJECTED"} />
                      </td>
                      <td>{details.medicine || "—"}</td>
                      <td>
                        <div>{details.from_facility || "—"}</div>
                        <small>to {details.to_facility || "—"}</small>
                        {details.quantity != null && (
                          <div><strong>{details.quantity} units</strong></div>
                        )}
                        {details.proposal_id != null && (
                          <small>Proposal #{details.proposal_id}</small>
                        )}
                      </td>
                      <td>{formatDate(log.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}


export default function App() {
  const [active, setActive] = useState("dashboard");

  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const isAdmin = authUser?.role === "ADMIN";

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState("");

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
      if (err.response?.status === 401) {
        logoutUser();
        setAuthUser(null);
        setError("Your session has expired. Please log in again.");
      } else {
        setError(
          "Cannot connect to the backend. Check that FastAPI is running on port 8000."
        );
      }

      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Verify saved login session when the app starts
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("medstock_token");

      if (!token) {
        setAuthLoading(false);
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser();
        setAuthUser(response.data);
        await refresh();
      } catch (err) {
        logoutUser();
        setAuthUser(null);
        setLoading(false);
      } finally {
        setAuthLoading(false);
      }
    };

    verifySession();
  }, [refresh]);


  // Load audit records only when an administrator opens the audit page.
  const loadAuditLogs = useCallback(async () => {
    setAuditLoading(true);
    setAuditError("");

    try {
      const response = await getAuditLogs();
      setAuditLogs(response.data.logs || []);
    } catch (err) {
      setAuditError(
        err.response?.data?.detail || "Unable to load audit logs."
      );
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active === "audit-logs" && isAdmin) {
      loadAuditLogs();
    }
  }, [active, isAdmin, loadAuditLogs]);

  // Successful login or registration
  async function handleLogin(data) {
    const response = await getCurrentUser();

    setAuthUser(response.data);
    setActive("dashboard");

    await refresh();
  }

  // Logout
  function handleLogout() {
    logoutUser();
    setAuthUser(null);
    setDashboard({});
    setInventory([]);
    setPredictions([]);
    setExpiry([]);
    setTransfers([]);
    setProcurement([]);
    setInsights([]);
    setActive("dashboard");
    setMessage("");
    setError("");
    setLoading(false);
  }

  async function runSimulation() {
    try {
      await simulateCrisis();
      setMessage("Medicine crisis simulated. Predictions recalculated.");
      await refresh();
    } catch (err) {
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
    } catch (err) {
      setMessage(
        err.response?.data?.detail ||
        "Unable to generate transfer proposals."
      );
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

  if (authLoading) {
    return (
      <div className="loading-screen">
        <Activity size={32} />
        Verifying secure session...
      </div>
    );
  }

  if (!authUser) {
    return <AuthPage onLogin={handleLogin} />;
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <Activity size={32} />
        Loading MedStock AI...
      </div>
    );
  }

  let content;

  if (active === "dashboard") {
    content = (
      <Dashboard
        data={dashboard}
        predictions={predictions}
        expiry={expiry}
        insights={insights}
      />
    );
  } else if (active === "inventory") {
    content = <InventoryPage inventory={inventory} />;
  } else if (active === "predictions") {
  content = <PredictionsPage predictions={predictions} />;
} else if (active === "network") {
  content = <HealthcareNetwork3D />;
} else if (active === "redistribution") {
    content = (
      <RedistributionPage
        transfers={transfers}
        onGenerate={generateTransfers}
        onApprove={handleApproveTransfer}
        onReject={handleRejectTransfer}
        isAdmin={isAdmin}
      />
    );
  } else if (active === "procurement") {
    content = <ProcurementPage procurement={procurement} />;
  } else if (active === "audit-logs" && isAdmin) {
    content = (
      <AuditLogsPage
        logs={auditLogs}
        loading={auditLoading}
        error={auditError}
        onRefresh={loadAuditLogs}
      />
    );
  } else if (active === "insights") {
    content = <InsightsPage insights={insights} />;
  } else {
    content = <Dashboard
      data={dashboard}
      predictions={predictions}
      expiry={expiry}
      insights={insights}
    />;
  }

  return (
    <div className="app-layout">
      <Sidebar
  active={active}
  setActive={setActive}
  isAdmin={authUser?.role === "ADMIN"}
/>

      <main className="main-content">
        <div style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "15px",
          padding: "12px 22px",
          borderBottom: "1px solid #26364d",
          flexWrap: "wrap"
        }}>
          <div style={{ textAlign: "right" }}>
            <strong style={{ color: "#e2e8f0", fontSize: "13px" }}>
              {authUser.username}
            </strong>
            <div style={{
              color: "#22d3ee",
              fontSize: "11px",
              marginTop: "3px"
            }}>
              {authUser.role}
            </div>
          </div>

          <button
            className="secondary-btn"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>

        <Header active={active} refresh={refresh} />

        <div className="page-content">
          {error && (
            <div className="error-banner">
              <AlertTriangle size={18} />
              {error}
            </div>
          )}

          <div className="action-toolbar">
            <span>
              <span className="online-dot"></span>
              SIMULATED HEALTHCARE NETWORK
            </span>

            <div>
              <button className="secondary-btn" onClick={resetDemo}>
                <RotateCcw size={15} /> Reset
              </button>

              <button className="primary-btn" onClick={runSimulation}>
                <Play size={15} /> Simulate Crisis
              </button>
            </div>
          </div>

          {message && (
            <div className="success-banner">
              <CheckCircle2 size={16} />
              {message}
              <button onClick={() => setMessage("")}>×</button>
            </div>
          )}

          {content}
        </div>

        <footer>
          MedStock AI · Predictive Medicine Supply Intelligence · Simulated Data Environment
        </footer>
      </main>
    </div>
  );
}
