
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

os.environ["MEDSTOCK_SECRET_KEY"] = "test-only-secret-key-for-medstock"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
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
    db.add(admin)
    db.commit()
    db.close()

    test_client = TestClient(app)

    yield test_client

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

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


def test_inventory_api(client, admin_headers):
    response = client.get(
        "/api/inventory",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json() is not None


def test_stockout_predictions_api(client, admin_headers):
    response = client.get(
        "/api/predictions",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json() is not None


def test_expiry_alerts_api(client, admin_headers):
    response = client.get(
        "/api/expiry",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json() is not None


def test_procurement_api(client, admin_headers):
    response = client.get(
        "/api/procurement",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json() is not None


def test_dashboard_api(client, admin_headers):
    response = client.get(
        "/api/dashboard",
        headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json() is not None
