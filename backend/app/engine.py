
from datetime import date
from .data import facilities, medicines, inventory, batches, consumption_history


def get_facility(facility_id):
    return next(f for f in facilities if f["id"] == facility_id)


def get_medicine(medicine_id):
    return next(m for m in medicines if m["id"] == medicine_id)


def get_average_usage(item):
    key = (item["facility_id"], item["medicine_id"])
    history = consumption_history.get(key, [])

    if not history:
        return item["daily_usage"]

    return sum(history) / len(history)


def get_stockout_predictions():
    results = []

    for item in inventory:
        usage = get_average_usage(item)

        days_left = (
            item["stock"] / usage if usage > 0 else 999
        )

        if days_left <= 7:
            risk = "CRITICAL"
        elif days_left <= 14:
            risk = "HIGH"
        elif days_left <= 30:
            risk = "MEDIUM"
        else:
            risk = "LOW"

        results.append({
            "facility": get_facility(item["facility_id"])["name"],
            "facility_id": item["facility_id"],
            "medicine": get_medicine(item["medicine_id"])["name"],
            "medicine_id": item["medicine_id"],
            "stock": item["stock"],
            "daily_usage": round(usage, 2),
            "days_left": round(days_left, 1),
            "risk": risk
        })

    return sorted(results, key=lambda x: x["days_left"])


def get_expiry_alerts():
    today = date.today()
    results = []

    for batch in batches:
        expiry = date.fromisoformat(batch["expiry_date"])
        days_left = (expiry - today).days

        item = next(
            (
                x for x in inventory
                if x["facility_id"] == batch["facility_id"]
                and x["medicine_id"] == batch["medicine_id"]
            ),
            None
        )

        if item is None:
            continue

        usage = get_average_usage(item)
        demand_before_expiry = usage * max(0, days_left)

        estimated_waste = max(
            0, batch["quantity"] - demand_before_expiry
        )

        if days_left <= 30 and estimated_waste > 0:
            results.append({
                "facility": get_facility(batch["facility_id"])["name"],
                "medicine": get_medicine(batch["medicine_id"])["name"],
                "quantity": batch["quantity"],
                "expiry_date": batch["expiry_date"],
                "days_left": days_left,
                "estimated_waste": round(estimated_waste, 1)
            })

    return results


def get_redistribution_recommendations():
    recommendations = []

    for receiver in inventory:
        receiver_usage = get_average_usage(receiver)

        if receiver_usage <= 0:
            continue

        days_left = receiver["stock"] / receiver_usage

        if days_left > 7:
            continue

        medicine_id = receiver["medicine_id"]

        target_stock = (
            receiver_usage * receiver["lead_time"]
            + receiver["safety_stock"]
        )

        required = max(0, target_stock - receiver["stock"])

        if required <= 0:
            continue

        donors = [
            x for x in inventory
            if x["medicine_id"] == medicine_id
            and x["facility_id"] != receiver["facility_id"]
        ]

        for donor in donors:
            donor_usage = get_average_usage(donor)

            donor_surplus = max(
                0,
                donor["stock"]
                - donor["safety_stock"]
                - donor_usage * 7
            )

            if donor_surplus <= 0:
                continue

            transfer_quantity = min(required, donor_surplus)

            if transfer_quantity <= 0:
                continue

            recommendations.append({
                "medicine": get_medicine(medicine_id)["name"],
                "medicine_id": medicine_id,
                "from_facility": get_facility(donor["facility_id"])["name"],
                "to_facility": get_facility(receiver["facility_id"])["name"],
                "donor_id": donor["facility_id"],
                "receiver_id": receiver["facility_id"],
                "quantity": round(transfer_quantity, 1),
                "receiver_days_left": round(days_left, 1),
                "donor_surplus": round(donor_surplus, 1),
                "reason": (
                    f"Receiver has {days_left:.1f} days of stock. "
                    f"Donor has {donor_surplus:.1f} units "
                    "available after its safety reserve and "
                    "7-day forecast demand."
                ),
                "status": "PENDING"
            })

            required -= transfer_quantity

            if required <= 0:
                break

    return recommendations


def get_procurement_recommendations():
    results = []

    for item in inventory:
        usage = get_average_usage(item)

        reorder_point = (
            usage * item["lead_time"] + item["safety_stock"]
        )

        if item["stock"] <= reorder_point:
            suggested_quantity = max(
                0,
                round(usage * 30 + item["safety_stock"] - item["stock"])
            )

            results.append({
                "facility": get_facility(item["facility_id"])["name"],
                "medicine": get_medicine(item["medicine_id"])["name"],
                "current_stock": item["stock"],
                "reorder_point": round(reorder_point, 1),
                "suggested_quantity": suggested_quantity
            })

    return results


def get_decision_insights():
    predictions = get_stockout_predictions()
    transfers = get_redistribution_recommendations()
    expiries = get_expiry_alerts()

    insights = []

    for item in predictions:
        if item["risk"] in ("CRITICAL", "HIGH"):
            insights.append({
                "type": "STOCKOUT",
                "severity": item["risk"],
                "title": f"{item['medicine']} shortage risk",
                "message": (
                    f"{item['facility']} has approximately "
                    f"{item['days_left']} days of "
                    f"{item['medicine']} remaining."
                )
            })

    for item in transfers:
        insights.append({
            "type": "REDISTRIBUTION",
            "severity": "ACTION",
            "title": f"Transfer {item['medicine']}",
            "message": (
                f"Transfer {item['quantity']} units from "
                f"{item['from_facility']} to "
                f"{item['to_facility']}."
            )
        })

    for item in expiries:
        insights.append({
            "type": "EXPIRY",
            "severity": "WARNING",
            "title": f"{item['medicine']} expiry warning",
            "message": (
                f"{item['facility']} may waste approximately "
                f"{item['estimated_waste']} units."
            )
        })

    return insights
