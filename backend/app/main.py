import os
import json
import copy
from fastapi import FastAPI, HTTPException, Depends, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .data import (
    facilities,
    medicines,
    inventory,
    batches,
    consumption_history
)

from .engine import (
    get_stockout_predictions,
    get_expiry_alerts,
    get_redistribution_recommendations,
    get_procurement_recommendations,
    get_decision_insights,
    get_average_usage
)

from .database import Base, engine, get_db
from .models import User, AuditLog
from .auth import (
    router as auth_router,
    get_current_user,
    require_admin,
    password_hash
)


app = FastAPI(
    title="MedStock AI",
    description="Predictive Medicine Supply Intelligence Platform"
)

frontend_url = os.getenv("FRONTEND_URL")

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

if frontend_url:
    allowed_origins.append(frontend_url.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.on_event("startup")
def create_tables_and_admin():
    Base.metadata.create_all(bind=engine)

    admin_username = os.getenv("MEDSTOCK_ADMIN_USERNAME")
    admin_email = os.getenv("MEDSTOCK_ADMIN_EMAIL")
    admin_password = os.getenv("MEDSTOCK_ADMIN_PASSWORD")

    if not admin_username or not admin_email or not admin_password:
        print("Admin environment variables missing. Admin setup skipped.")
        return

    admin_username = admin_username.strip()
    admin_email = admin_email.strip().lower()

    if len(admin_username) < 3 or len(admin_password) < 8:
        raise RuntimeError("Invalid admin credentials configuration.")

    db_generator = get_db()
    db = next(db_generator)

    try:
        existing_user = db.query(User).filter(
            (User.username == admin_username) |
            (User.email == admin_email)
        ).first()

        if existing_user:
            if (
                existing_user.username == admin_username
                and existing_user.email == admin_email
                and existing_user.role == "ADMIN"
            ):
                print("Admin account already exists.")
                return

            raise RuntimeError(
                "Admin username/email already belongs to another account. "
                "Use unique admin credentials."
            )

        admin = User(
            username=admin_username,
            email=admin_email,
            hashed_password=password_hash.hash(admin_password),
            role="ADMIN",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("Initial admin account created successfully.")

    except Exception:
        db.rollback()
        raise

    finally:
        db_generator.close()

app.include_router(auth_router)


protected = APIRouter(
    dependencies=[Depends(get_current_user)]
)

transfer_proposals = []
# Store original demo data for complete reset
INITIAL_INVENTORY = copy.deepcopy(inventory)
INITIAL_CONSUMPTION_HISTORY = copy.deepcopy(consumption_history)

@app.get("/")
def home():
    return {
        "message": "MedStock AI API is running",
        "version": "1.0"
    }


@protected.get("/dashboard")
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


@protected.get("/facilities")
def get_facilities():
    return facilities


@protected.get("/inventory")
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


@protected.get("/predictions")
def predictions():
    return get_stockout_predictions()


@protected.get("/expiry")
def expiry():
    return get_expiry_alerts()


@protected.get("/redistribution")
def redistribution():
    return get_redistribution_recommendations()


@protected.get("/procurement")
def procurement():
    return get_procurement_recommendations()


@protected.get("/insights")
def insights():
    return get_decision_insights()


@protected.get("/batches")
def get_batches():
    return batches


@protected.post("/simulate")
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



@protected.post("/reset")
def reset_simulation():

    # Restore original inventory
    inventory[:] = copy.deepcopy(INITIAL_INVENTORY)

    # Restore original consumption history
    consumption_history.clear()
    consumption_history.update(
        copy.deepcopy(INITIAL_CONSUMPTION_HISTORY)
    )

    # Clear all transfer proposals
    transfer_proposals.clear()

    return {
        "message": "Demo reset successfully",
        "inventory_restored": True,
        "consumption_history_restored": True,
        "transfers_cleared": True
    }


@protected.post("/transfers")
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


@protected.get("/transfers")
def get_transfers():
    return transfer_proposals


# ADMIN ONLY: Approve transfer
@protected.post(
    "/transfers/{proposal_id}/approve",
    dependencies=[Depends(require_admin)]
)
def approve_transfer(
    proposal_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    proposal = next(
        (p for p in transfer_proposals
         if p["proposal_id"] == proposal_id),
        None
    )

    if proposal is None:
        raise HTTPException(404, "Transfer proposal not found")

    if proposal["status"] != "PENDING":
        raise HTTPException(400, "This proposal has already been processed")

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
        raise HTTPException(404, "Inventory record not found")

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
            400,
            "Transfer is no longer safe or required. Generate new proposals."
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

    audit = AuditLog(
        actor_id=user.id,
        action="TRANSFER_APPROVED",
        details=json.dumps({
            "proposal_id": proposal_id,
            "medicine": proposal["medicine"],
            "quantity": safe_quantity,
            "from_facility": proposal["from_facility"],
            "to_facility": proposal["to_facility"]
        })
    )

    db.add(audit)
    db.commit()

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


# ADMIN ONLY: Reject transfer
@protected.post(
    "/transfers/{proposal_id}/reject",
    dependencies=[Depends(require_admin)]
)
def reject_transfer(
    proposal_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    proposal = next(
        (p for p in transfer_proposals
         if p["proposal_id"] == proposal_id),
        None
    )

    if proposal is None:
        raise HTTPException(404, "Transfer proposal not found")

    if proposal["status"] != "PENDING":
        raise HTTPException(400, "This proposal has already been processed")

    proposal["status"] = "REJECTED"

    audit = AuditLog(
        actor_id=user.id,
        action="TRANSFER_REJECTED",
        details=json.dumps({
            "proposal_id": proposal_id,
            "medicine": proposal["medicine"],
            "from_facility": proposal["from_facility"],
            "to_facility": proposal["to_facility"]
        })
    )

    db.add(audit)
    db.commit()

    return {
        "message": "Transfer proposal rejected",
        "proposal_id": proposal_id,
        "status": "REJECTED"
    }


# ADMIN ONLY: Get all audit logs
@protected.get(
    "/audit-logs",
    dependencies=[Depends(require_admin)]
)
def get_audit_logs(
    db: Session = Depends(get_db)
):
    logs = (
        db.query(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .all()
    )

    results = []

    for log in logs:
        user = db.query(User).filter(
            User.id == log.actor_id
        ).first()

        results.append({
            "id": log.id,
            "actor_id": log.actor_id,
            "username": user.username if user else "Unknown",
            "action": log.action,
            "details": json.loads(log.details),
            "created_at": log.created_at.isoformat() if log.created_at else None
        })

    return {
        "total": len(results),
        "logs": results
    }


# ADMIN ONLY: Get one audit log
@protected.get(
    "/audit-logs/{log_id}",
    dependencies=[Depends(require_admin)]
)
def get_audit_log(
    log_id: int,
    db: Session = Depends(get_db)
):
    log = db.query(AuditLog).filter(
        AuditLog.id == log_id
    ).first()

    if log is None:
        raise HTTPException(404, "Audit log not found")

    user = db.query(User).filter(
        User.id == log.actor_id
    ).first()

    return {
        "id": log.id,
        "actor_id": log.actor_id,
        "username": user.username if user else "Unknown",
        "action": log.action,
        "details": json.loads(log.details),
        "created_at": log.created_at.isoformat() if log.created_at else None
    }


app.include_router(protected, prefix="/api")
