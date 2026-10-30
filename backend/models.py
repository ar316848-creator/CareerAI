from datetime import datetime
from sqlalchemy import String, Integer, DateTime, Text, ForeignKey, Boolean
from sqlalchemy.orm import Mapped, mapped_column, DeclarativeBase


class Base(DeclarativeBase):
    pass


# ============================================================
# USER
# ============================================================
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False
    )
    phone: Mapped[str | None] = mapped_column(
        String(30),
        unique=True,
        nullable=True
    )
    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )
    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )
    city: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )
    education: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True
    )
    salary_target: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )
    skills: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    experience: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    experience_years: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )
    is_premium: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )
    cv_analysis_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )
    chat_count_today: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )
    chat_count_date: Mapped[str | None] = mapped_column(
        String(10),
        nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )


# ============================================================
# JOB
# ============================================================
class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )
    company: Mapped[str] = mapped_column(
        String(200),
        nullable=False
    )
    city: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )
    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    required_skills: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    education_required: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True
    )
    min_experience_years: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )
    salary_min: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )
    salary_max: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True
    )
    job_type: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )
    posted_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True,
        index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )


# ============================================================
# APPLICATION
# ============================================================
class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )
    job_id: Mapped[int] = mapped_column(
        ForeignKey("jobs.id"),
        nullable=False,
        index=True
    )
    status: Mapped[str] = mapped_column(
        String(50),
        default="Applied",
        nullable=False
    )
    cover_letter: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )


# ============================================================
# SAVED JOB
# ============================================================
class SavedJob(Base):
    __tablename__ = "saved_jobs"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )
    job_id: Mapped[int] = mapped_column(
        ForeignKey("jobs.id"),
        nullable=False,
        index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )
