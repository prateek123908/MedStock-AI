
from datetime import date, timedelta

facilities = [
    {
        "id": 1,
        "name": "City General Hospital",
        "location": "Kanpur Central",
        "latitude": 26.4499,
        "longitude": 80.3319
    },
    {
        "id": 2,
        "name": "Community Health Center",
        "location": "Kalyanpur",
        "latitude": 26.5123,
        "longitude": 80.2329
    },
    {
        "id": 3,
        "name": "District Medical Center",
        "location": "Govind Nagar",
        "latitude": 26.4310,
        "longitude": 80.3050
    }
]

medicines = [
    {"id": 1, "name": "Paracetamol", "unit": "Tablets"},
    {"id": 2, "name": "Amoxicillin", "unit": "Capsules"},
    {"id": 3, "name": "ORS", "unit": "Packets"},
    {"id": 4, "name": "Insulin", "unit": "Vials"},
    {"id": 5, "name": "Azithromycin", "unit": "Tablets"}
]

inventory = [
    {"facility_id": 1, "medicine_id": 1, "stock": 5, "daily_usage": 2, "safety_stock": 5, "lead_time": 5},
    {"facility_id": 2, "medicine_id": 1, "stock": 100, "daily_usage": 1, "safety_stock": 15, "lead_time": 4},
    {"facility_id": 3, "medicine_id": 1, "stock": 20, "daily_usage": 2, "safety_stock": 8, "lead_time": 3},

    {"facility_id": 1, "medicine_id": 2, "stock": 80, "daily_usage": 5, "safety_stock": 15, "lead_time": 5},
    {"facility_id": 2, "medicine_id": 2, "stock": 10, "daily_usage": 3, "safety_stock": 10, "lead_time": 4},
    {"facility_id": 3, "medicine_id": 2, "stock": 15, "daily_usage": 2, "safety_stock": 8, "lead_time": 3},

    {"facility_id": 1, "medicine_id": 3, "stock": 20, "daily_usage": 4, "safety_stock": 10, "lead_time": 4},
    {"facility_id": 2, "medicine_id": 3, "stock": 70, "daily_usage": 2, "safety_stock": 12, "lead_time": 3},
    {"facility_id": 3, "medicine_id": 3, "stock": 15, "daily_usage": 3, "safety_stock": 10, "lead_time": 5},

    {"facility_id": 1, "medicine_id": 4, "stock": 50, "daily_usage": 2, "safety_stock": 10, "lead_time": 5},
    {"facility_id": 2, "medicine_id": 4, "stock": 15, "daily_usage": 1, "safety_stock": 8, "lead_time": 4},
    {"facility_id": 3, "medicine_id": 4, "stock": 60, "daily_usage": 2, "safety_stock": 10, "lead_time": 3},

    {"facility_id": 1, "medicine_id": 5, "stock": 30, "daily_usage": 3, "safety_stock": 10, "lead_time": 4},
    {"facility_id": 2, "medicine_id": 5, "stock": 50, "daily_usage": 2, "safety_stock": 10, "lead_time": 3},
    {"facility_id": 3, "medicine_id": 5, "stock": 8, "daily_usage": 2, "safety_stock": 8, "lead_time": 5}
]

batches = [
    {
        "facility_id": 2,
        "medicine_id": 1,
        "quantity": 40,
        "expiry_date": (date.today() + timedelta(days=8)).isoformat()
    },
    {
        "facility_id": 2,
        "medicine_id": 3,
        "quantity": 25,
        "expiry_date": (date.today() + timedelta(days=12)).isoformat()
    },
    {
        "facility_id": 3,
        "medicine_id": 5,
        "quantity": 8,
        "expiry_date": (date.today() + timedelta(days=20)).isoformat()
    }
]

consumption_history = {}

for item in inventory:
    key = (item["facility_id"], item["medicine_id"])
    usage = item["daily_usage"]

    consumption_history[key] = [
        max(0, usage + ((i % 5) - 2))
        for i in range(30)
    ]
