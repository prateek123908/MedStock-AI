
import os
import sys
import copy
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

os.environ["MEDSTOCK_SECRET_KEY"] = "test-only-secret-key-for-medstock"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app, transfer_proposals
from app.data import inventory
from app.database import Base, get_db
from app.models import User
from app.auth import password_hash


@pytest.fixture
def client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    TestSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine
    )

    Base.metadata.create_all(bind=test_engine)

    original_inventory = copy.deepcopy(inventory)

    def override_get_db():
        db = TestSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    db = TestSessionLocal()

    admin = User(
        username="testadmin",
        email="admin@test.com",
        hashed_password=password_hash.hash("AdminPass123"),
        role="ADMIN",
        is_active=True
    )

    operator = User(
        username="testoperator",
        email="operator@test.com",
        hashed_password=password_hash.hash("OperatorPass123"),
        role="OPERATOR",
        is_active=True
    )

    db.add_all([admin, operator])
    db.commit()
    db.close()

    transfer_proposals.clear()

    test_client = TestClient(app)

    yield test_client

    inventory[:] = original_inventory
    transfer_proposals.clear()
    app.dependency_overrides.clear()
    test_engine.dispose()


@pytest.fixture
def admin_headers(client):
    response = client.post(
        "/api/auth/login",
        data={
            "username": "testadmin",
            "password": "AdminPass123"
        }
    )

    assert response.status_code == 200

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def operator_headers(client):
    response = client.post(
        "/api/auth/login",
        data={
            "username": "testoperator",
            "password": "OperatorPass123"
        }
    )

    assert response.status_code == 200

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


def test_redistribution_api(client, admin_headers):
    response = client.get(
        "/api/redistribution",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json() is not None


def test_transfer_list_requires_authentication(client):
    response = client.get("/api/transfers")

    assert response.status_code == 401


def test_operator_cannot_approve_transfer(client, operator_headers):
    response = client.post(
        "/api/transfers/1/approve",
        headers=operator_headers
    )

    assert response.status_code == 403


def test_operator_cannot_reject_transfer(client, operator_headers):
    response = client.post(
        "/api/transfers/1/reject",
        headers=operator_headers
    )

    assert response.status_code == 403


def test_admin_can_access_audit_logs(client, admin_headers):
    response = client.get(
        "/api/audit-logs",
        headers=admin_headers
    )

    assert response.status_code == 200


def test_admin_can_approve_transfer(client, admin_headers):
    generated = client.post(
        "/api/transfers",
        headers=admin_headers
    )

    assert generated.status_code == 200

    proposals = generated.json()["proposals"]
    assert len(proposals) > 0

    proposal = proposals[0]

    donor = next(
        item for item in inventory
        if item["facility_id"] == proposal["donor_id"]
        and item["medicine_id"] == proposal["medicine_id"]
    )

    receiver = next(
        item for item in inventory
        if item["facility_id"] == proposal["receiver_id"]
        and item["medicine_id"] == proposal["medicine_id"]
    )

    donor_before = donor["stock"]
    receiver_before = receiver["stock"]

    response = client.post(
        f"/api/transfers/{proposal['proposal_id']}/approve",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json()["quantity_transferred"] > 0

    assert donor["stock"] < donor_before
    assert receiver["stock"] > receiver_before

    transfers = client.get(
        "/api/transfers",
        headers=admin_headers
    ).json()

    approved = next(
        item for item in transfers
        if item["proposal_id"] == proposal["proposal_id"]
    )

    assert approved["status"] == "APPROVED"

    logs = client.get(
        "/api/audit-logs",
        headers=admin_headers
    )
   

    assert logs.status_code == 200
    assert any(
    item["action"] == "TRANSFER_APPROVED"
    for item in logs.json()["logs"]
)


def test_admin_can_reject_transfer(client, admin_headers):
    generated = client.post(
        "/api/transfers",
        headers=admin_headers
    )

    assert generated.status_code == 200

    proposals = generated.json()["proposals"]
    assert len(proposals) > 0

    proposal = proposals[0]

    donor = next(
        item for item in inventory
        if item["facility_id"] == proposal["donor_id"]
        and item["medicine_id"] == proposal["medicine_id"]
    )

    receiver = next(
        item for item in inventory
        if item["facility_id"] == proposal["receiver_id"]
        and item["medicine_id"] == proposal["medicine_id"]
    )

    donor_before = donor["stock"]
    receiver_before = receiver["stock"]

    response = client.post(
        f"/api/transfers/{proposal['proposal_id']}/reject",
        headers=admin_headers
    )

    assert response.status_code == 200

    assert donor["stock"] == donor_before
    assert receiver["stock"] == receiver_before

    transfers = client.get(
        "/api/transfers",
        headers=admin_headers
    ).json()

    rejected = next(
        item for item in transfers
        if item["proposal_id"] == proposal["proposal_id"]
    )

    assert rejected["status"] == "REJECTED"

    logs = client.get(
        "/api/audit-logs",
        headers=admin_headers
    )
    

    assert logs.status_code == 200
    assert any(
    item["action"] == "TRANSFER_REJECTED"
    for item in logs.json()["logs"]
)