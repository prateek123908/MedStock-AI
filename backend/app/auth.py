
import os
import re
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .database import get_db
from .models import User

load_dotenv()

SECRET_KEY = os.getenv("MEDSTOCK_SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError("MEDSTOCK_SECRET_KEY is missing from backend/.env")

ALGORITHM = "HS256"
ACCESS_TOKEN_MINUTES = 60

password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def validate_username(cls, value):
        value = value.strip().lower()

        if len(value) < 3:
            raise ValueError("Username must contain at least 3 characters")

        if not re.fullmatch(r"[a-z0-9_.-]+", value):
            raise ValueError(
                "Username can contain only letters, numbers, dots, underscores and hyphens"
            )

        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()

        pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

        if not re.fullmatch(pattern, value):
            raise ValueError("Enter a valid email address")

        return value


def make_token(user):
    payload = {
        "sub": str(user.id),
        "exp": datetime.now(timezone.utc)
        + timedelta(minutes=ACCESS_TOKEN_MINUTES)
    }

    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):

    existing = db.query(User).filter(
        (User.username == data.username)
        | (User.email == data.email)
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Username or email already registered"
        )

    user = User(
        username=data.username,
        email=data.email,
        hashed_password=password_hash.hash(data.password),
        role="OPERATOR",
        is_active=True
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Username or email already registered"
        )

    return {
        "access_token": make_token(user),
        "token_type": "bearer",
        "username": user.username,
        "role": user.role
    }


@router.post("/login")
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):

    identity = form.username.strip().lower()

    user = db.query(User).filter(
        (User.username == identity)
        | (User.email == identity)
    ).first()

    if not user or not password_hash.verify(
        form.password,
        user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is disabled"
        )

    return {
        "access_token": make_token(user),
        "token_type": "bearer",
        "username": user.username,
        "role": user.role
    }


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, KeyError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session",
            headers={"WWW-Authenticate": "Bearer"}
        )

    user = db.query(User).filter(User.id == user_id).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User account unavailable"
        )

    return user


def require_admin(user=Depends(get_current_user)):

    if user.role != "ADMIN":
        raise HTTPException(
            status_code=403,
            detail="Administrator permission required"
        )

    return user


@router.get("/me")
def current_user_details(user=Depends(get_current_user)):

    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    }
