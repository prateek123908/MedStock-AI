
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .data import facilities, medicines, inventory, batches, consumption_history
from .engine import (
    get_stockout_predictions,
    get_expiry_alerts,
    get_redistribution_recommendations,
    get_procurement_recommendations,
    get_decision_insights,
    get_average_usage
)

app = FastAPI(
    title="MedStock AI",
    description="Predictive Medicine Supply Intelligence Platform"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

transfer_proposals = []


@app.get("/")
def home():
    return {
        "message": "MedStock AI API is running",
        "version": "1.0"
    }


@app.get("/api/dashboard")
def dashboard():

    predictions = get_stockout_predictions()
    expiry = get_expiry_alerts()
    transfers = get_redistribution_recommendations()

    return {
        "total_facilities": len(facilities),
        "total_medicines": len(medicines),
        "total_inventory_records": len(inventory),
        "critical_alerts": sum(
            x["risk"] == "CRITICAL" for x in predictions
        ),
        "high_risk_alerts": sum(
            x["risk"] == "HIGH" for x in predictions
        ),
        "expiry_alerts": len(expiry),
        "transfer_opportunities": len(transfers),
        "total_stock_units": sum(x["stock"] for x in inventory)
    }


@app.get("/api/facilities")
def get_facilities():
    return facilities


@app.get("/api/inventory")
def get_inventory():

    results = []

    for item in inventory:
        results.append({
            **item,
            "facility": next(
                f["name"] for f in facilities
                if f["id"] == item["facility_id"]
            ),
            "medicine": next(
                m["name"] for m in medicines
                if m["id"] == item["medicine_id"]
            )
        })

    return results


@app.get("/api/predictions")
def predictions():
    return get_stockout_predictions()


@app.get("/api/expiry")
def expiry():
    return get_expiry_alerts()


@app.get("/api/redistribution")
def redistribution():
    return get_redistribution_recommendations()


@app.get("/api/procurement")
def procurement():
    return get_procurement_recommendations()


@app.get("/api/insights")
def insights():
    return get_decision_insights()


@app.get("/api/batches")
def get_batches():
    return batches


@app.post("/api/simulate")
def simulate_crisis():

    target = next(
        x for x in inventory
        if x["facility_id"] == 1 and x["medicine_id"] == 1
    )

    target["daily_usage"] = max(
        1, target["daily_usage"] * 2
    )

    key = (target["facility_id"], target["medicine_id"])

    consumption_history[key] = [
        max(0, value * 2)
        for value in consumption_history[key]
    ]

    return {
        "message": "Medicine crisis simulated",
        "new_daily_usage": target["daily_usage"],
        "predictions": get_stockout_predictions(),
        "recommendations": get_redistribution_recommendations()
    }


@app.post("/api/reset")
def reset_simulation():

    target = next(
        x for x in inventory
        if x["facility_id"] == 1 and x["medicine_id"] == 1
    )

    target["daily_usage"] = 2

    consumption_history[(1, 1)] = [
        max(0, 2 + ((i % 5) - 2))
        for i in range(30)
    ]

    return {"message": "Simulation reset"}



@app.post("/api/transfers")
def create_transfers():
    proposals = get_redistribution_recommendations()

    transfer_proposals.clear()

    for proposal in proposals:
        transfer_proposals.append({
            **proposal,
            "proposal_id": len(transfer_proposals) + 1,
            "status": "PENDING"
        })

    return {
        "message": "Transfer proposals generated",
        "proposals": transfer_proposals
    }


@app.get("/api/transfers")
def get_transfers():
    return transfer_proposals


@app.post("/api/transfers/{proposal_id}/approve")
def approve_transfer(proposal_id: int):

    proposal = next(
        (p for p in transfer_proposals
         if p["proposal_id"] == proposal_id),
        None
    )

    if proposal is None:
        raise HTTPException(status_code=404, detail="Transfer proposal not found")

    if proposal["status"] != "PENDING":
        raise HTTPException(status_code=400, detail="This proposal has already been processed")

    donor = next(
        (x for x in inventory
         if x["facility_id"] == proposal["donor_id"]
         and x["medicine_id"] == proposal["medicine_id"]),
        None
    )

    receiver = next(
        (x for x in inventory
         if x["facility_id"] == proposal["receiver_id"]
         and x["medicine_id"] == proposal["medicine_id"]),
        None
    )

    if donor is None or receiver is None:
        raise HTTPException(status_code=404, detail="Inventory record not found")

    donor_usage = get_average_usage(donor)
    donor_safe_limit = donor["safety_stock"] + donor_usage * 7
    available_stock = donor["stock"] - donor_safe_limit

    receiver_usage = get_average_usage(receiver)
    receiver_target = (
        receiver_usage * receiver["lead_time"]
        + receiver["safety_stock"]
    )
    receiver_need = receiver_target - receiver["stock"]

    quantity = int(proposal["quantity"])
    safe_quantity = min(
        quantity,
        int(max(0, available_stock)),
        int(max(0, receiver_need))
    )

    if safe_quantity <= 0:
        raise HTTPException(
            status_code=400,
            detail="Transfer is no longer safe or required. Generate new proposals."
        )

    before_predictions = get_stockout_predictions()

    before_critical = sum(
        p["risk"] == "CRITICAL" for p in before_predictions
    )

    donor["stock"] -= safe_quantity
    receiver["stock"] += safe_quantity

    after_predictions = get_stockout_predictions()

    after_critical = sum(
        p["risk"] == "CRITICAL" for p in after_predictions
    )

    donor_before = next(
        p for p in before_predictions
        if p["facility_id"] == donor["facility_id"]
        and p["medicine_id"] == donor["medicine_id"]
    )

    receiver_before = next(
        p for p in before_predictions
        if p["facility_id"] == receiver["facility_id"]
        and p["medicine_id"] == receiver["medicine_id"]
    )

    donor_after = next(
        p for p in after_predictions
        if p["facility_id"] == donor["facility_id"]
        and p["medicine_id"] == donor["medicine_id"]
    )

    receiver_after = next(
        p for p in after_predictions
        if p["facility_id"] == receiver["facility_id"]
        and p["medicine_id"] == receiver["medicine_id"]
    )

    proposal["status"] = "APPROVED"
    proposal["approved_quantity"] = safe_quantity

    return {
        "message": "Transfer approved and inventory updated",
        "medicine": proposal["medicine"],
        "quantity_transferred": safe_quantity,
        "from_facility": proposal["from_facility"],
        "to_facility": proposal["to_facility"],
        "before": {
            "donor": donor_before,
            "receiver": receiver_before,
            "critical_alerts": before_critical
        },
        "after": {
            "donor": donor_after,
            "receiver": receiver_after,
            "critical_alerts": after_critical
        }
    }


@app.post("/api/transfers/{proposal_id}/reject")
def reject_transfer(proposal_id: int):

    proposal = next(
        (p for p in transfer_proposals
         if p["proposal_id"] == proposal_id),
        None
    )

    if proposal is None:
        raise HTTPException(status_code=404, detail="Transfer proposal not found")

    if proposal["status"] != "PENDING":
        raise HTTPException(status_code=400, detail="This proposal has already been processed")

    proposal["status"] = "REJECTED"

    return {
        "message": "Transfer proposal rejected",
        "proposal_id": proposal_id,
        "status": "REJECTED"
    }
