
from getpass import getpass

from pwdlib import PasswordHash

from app.database import Base, engine, SessionLocal
from app.models import User

password_hash = PasswordHash.recommended()


def create_admin():
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    try:
        username = input("Enter admin username: ").strip()
        email = input("Enter admin email: ").strip().lower()

        existing = db.query(User).filter(
            (User.username == username) | (User.email == email)
        ).first()

        if existing:
            print("Username or email already exists.")
            return

        password = getpass("Enter admin password (minimum 12 characters): ")
        confirm_password = getpass("Confirm admin password: ")

        if len(password) < 12:
            print("Password must contain at least 12 characters.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        admin = User(
            username=username,
            email=email,
            hashed_password=password_hash.hash(password),
            role="ADMIN",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("\nAdmin account created successfully!")
        print("Username:", username)
        print("Role: ADMIN")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
