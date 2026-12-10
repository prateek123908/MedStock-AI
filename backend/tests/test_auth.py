
import os
import sys
from pathlib import Path

# Add the backend folder to Python's import path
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


def test_register_operator(client):
    response = client.post(
        "/api/auth/register",
        json={
            "username": "newoperator",
            "email": "operator@test.com",
            "password": "OperatorPass123"
        }
    )

    assert response.status_code == 200
    assert response.json()["role"] == "OPERATOR"


def test_duplicate_email_rejected(client):
    payload = {
        "username": "operatorone",
        "email": "duplicate@test.com",
        "password": "OperatorPass123"
    }

    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 200

    second = client.post(
        "/api/auth/register",
        json={
            "username": "operatortwo",
            "email": "duplicate@test.com",
            "password": "OperatorPass123"
        }
    )

    assert second.status_code == 409


def test_operator_login(client):
    client.post(
        "/api/auth/register",
        json={
            "username": "loginoperator",
            "email": "login@test.com",
            "password": "OperatorPass123"
        }
    )

    response = client.post(
        "/api/auth/login",
        data={
            "username": "loginoperator",
            "password": "OperatorPass123"
        }
    )

    assert response.status_code == 200
    assert response.json()["role"] == "OPERATOR"
    assert response.json()["access_token"]


def test_invalid_password_rejected(client):
    response = client.post(
        "/api/auth/login",
        data={
            "username": "testadmin",
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401


def test_operator_access_restrictions(client):
    client.post(
        "/api/auth/register",
        json={
            "username": "restrictedoperator",
            "email": "restricted@test.com",
            "password": "OperatorPass123"
        }
    )

    login = client.post(
        "/api/auth/login",
        data={
            "username": "restrictedoperator",
            "password": "OperatorPass123"
        }
    )

    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    dashboard = client.get("/api/dashboard", headers=headers)
    audit_logs = client.get("/api/audit-logs", headers=headers)

    assert dashboard.status_code == 200
    assert audit_logs.status_code == 403


def test_admin_access_to_audit_logs(client):
    login = client.post(
        "/api/auth/login",
        data={
            "username": "testadmin",
            "password": "AdminPass123"
        }
    )

    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/audit-logs", headers=headers)

    assert response.status_code == 200
