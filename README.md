=> MedStock AI 💊
 - Predictive Medicine Supply Intelligence Platform

**MedStock AI** is a healthcare supply management platform that helps identify medicine shortages, reduce potential wastage, and improve medicine distribution between healthcare facilities.

Our project focuses on making medicine inventory management more proactive. Instead of waiting until a medicine runs out, the system analyzes available stock and consumption patterns to highlight possible problems and recommend actions.

## 1. Chosen Vertical: Healthcare

We chose the **Healthcare vertical**, focusing on medicine inventory and supply chain management.

One problem healthcare facilities can face is that one hospital may have excess stock of a particular medicine while another hospital is running low on the same medicine. At the same time, medicines can expire before they are used.

This creates two problems:
- Patients may face difficulties because essential medicines are unavailable when needed.
- Available medicines may be wasted because inventory is not distributed efficiently.

We wanted to build a solution that connects these problems and helps healthcare facilities make better inventory decisions.

## 2. Our Approach and Logic

Our approach is based on monitoring medicine inventory, estimating future requirements, and recommending actions before a shortage becomes critical.

The system follows four main steps:

**1. Monitor inventory**

We maintain medicine stock information for multiple healthcare facilities. The system considers current stock, daily consumption, safety stock, and lead time.

**2. Identify potential risks**

The intelligence engine uses stock levels and consumption information to estimate how many days the available stock may last. It classifies inventory into different risk levels, such as Critical, High, Medium, and Low.

It also checks expiry-related information to estimate potential medicine wastage.

**3. Recommend actions**

Based on the identified risks, the system generates:
- Redistribution proposals when one facility has surplus stock and another needs it.
- Procurement recommendations when additional stock may be required.
- Decision insights to help administrators understand the situation.

**4. Track decisions**

An administrator can approve or reject a proposed transfer. When a transfer is approved, the donor's stock decreases and the receiver's stock increases. The action is recorded in the audit logs.

## 3. How the Solution Works

MedStock AI provides a web-based dashboard connected to a Python backend.

The working flow is:

```text
Healthcare Facility Data
          |
          v
   Inventory Monitoring
          |
          v
   Risk Identification
          |
          v
   Intelligence Engine
          |
     -------------
     |     |     |
     v     v     v
Stockout Expiry Procurement
Forecast  Risk   Planning
     |
     v
Redistribution Proposals
     |
     v
Administrator Review
     |
     v
Approve / Reject
     |
     v
Inventory Update
     |
     v
Audit Log
```

### Main Modules

- **Command Center:** Displays overall network status, critical alerts, and stockout forecasts.
- **Inventory:** Shows medicine availability across healthcare facilities.
- **Predictions:** Displays estimated days of stock remaining and risk classifications.
- **Healthcare Network:** Provides an interactive 3D visualization of connected facilities.
- **Redistribution:** Generates and manages medicine transfer proposals.
- **Procurement:** Suggests replenishment quantities.
- **AI Insights:** Displays recommendations based on current inventory conditions.
- **Audit Logs:** Records administrator transfer decisions.

### Technology Used

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| Data Processing | NumPy, Pandas |
| Authentication | JWT, Argon2 |
| Charts | Recharts |
| 3D Network | Three.js, React Three Fiber |
| Deployment | Vercel, Render |
| Testing | Pytest |

## 4. Assumptions Made

To develop and demonstrate the solution within the hackathon timeline, we made the following assumptions:

1. **Simulated healthcare network:** We use sample healthcare facilities and medicine inventory data instead of connecting to real hospital databases.

2. **Availability of inventory information:** Each facility is assumed to provide reasonably accurate information about its current medicine stock.

3. **Consumption patterns:** Daily medicine consumption is estimated using the available historical sample data.

4. **Prediction estimates:** Stockout and expiry results are estimates based on the available information. They are intended to support decisions, not guarantee future outcomes.

5. **Redistribution feasibility:** A proposed transfer assumes that the donor facility can spare the recommended quantity without creating another shortage.

6. **Administrator authority:** Only administrators can approve or reject medicine transfer proposals, while operators can view inventory and generate proposals.

7. **Demonstration environment:** The current version uses simulated data and a heuristic-based intelligence engine. It does not depend on a trained machine learning model or live hospital integrations.

## 5. Expected Impact

MedStock AI aims to help healthcare facilities:

- Identify possible medicine shortages earlier.
- Make better use of medicine already available in the network.
- Reduce potential wastage due to expiry.
- Plan procurement requirements in advance.
- Maintain accountability through role-based access and audit logs.

## 6. Live Project

- **Frontend:** https://med-stock-ai.vercel.app/
- **Backend:** https://medstock-ai-backend.onrender.com
- **GitHub:** https://github.com/prateek123908/MedStock-AI

---

**MedStock AI — Making medicine supply management smarter, more connected, and more responsive.**
