"""Database persistence for Leadsignal (PostgreSQL primary, SQLite fallback for local/tests)."""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import threading
from collections import Counter
from contextlib import contextmanager
from pathlib import Path
from typing import Any
from urllib.parse import quote_plus

PROJECT_STATUSES = ("new", "contacted", "replied", "won", "archived")


def _now_dt() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def _now_iso() -> str:
    return _now_dt().isoformat(timespec="seconds")


def _as_iso(val: Any) -> str:
    if isinstance(val, dt.datetime):
        return val.isoformat(timespec="seconds")
    return str(val or "")


def _as_json(val: Any, default: Any) -> Any:
    if val is None:
        return default
    if isinstance(val, (dict, list)):
        return val
    if isinstance(val, str):
        return json.loads(val) if val else default
    return default


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return f"{salt.hex()}:{digest.hex()}"


def _verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split(":", 1)
        expected = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 120_000)
        return hmac.compare_digest(expected.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


def build_postgres_dsn_from_env() -> str | None:
    """Return a PostgreSQL DSN from DATABASE_URL or DB_HOST/DB_NAME env vars, or None."""
    url = (os.environ.get("DATABASE_URL") or "").strip()
    if url:
        return url
    host = (os.environ.get("DB_HOST") or "").strip()
    name = (os.environ.get("DB_NAME") or "").strip()
    if not (host and name):
        return None
    port = (os.environ.get("DB_PORT") or "5432").strip()
    user = quote_plus((os.environ.get("DB_USER") or "postgres").strip())
    password = quote_plus(os.environ.get("DB_PASSWORD") or "")
    auth = f"{user}:{password}" if password else user
    return f"postgresql://{auth}@{host}:{port}/{quote_plus(name)}"


class _BaseStore:
    """Shared account, session, search-run, and pipeline persistence logic."""

    backend: str = "base"
    placeholder: str = "?"
    table_prefix: str = ""
    _integrity_error: tuple[type[BaseException], ...] = ()

    def _t(self, name: str) -> str:
        return f"{self.table_prefix}{name}"

    def _sql(self, query: str) -> str:
        """Replace '?' placeholders with the backend placeholder when needed."""
        return query if self.placeholder == "?" else query.replace("?", self.placeholder)

    @contextmanager
    def _tx(self):
        raise NotImplementedError

    def _public_account(self, row: dict | None) -> dict | None:
        if row is None:
            return None
        return {
            "id": row["id"],
            "account_type": row["account_type"],
            "company_name": row["company_name"],
            "contact_name": row["contact_name"],
            "email": row["email"],
            "specialty": row["specialty"],
            "service_offer": row["service_offer"],
            "action_keywords": row["action_keywords"],
            "action_label": row["action_label"],
            "default_city": row["default_city"],
            "country": row["country"],
            "company_size": row.get("company_size") or "",
            "industry": row.get("industry") or "",
            "company_website": row.get("company_website") or "",
            "job_title": row.get("job_title") or "",
            "phone": row.get("phone") or "",
            "target_industries": row.get("target_industries") or "",
            "target_company_size": row.get("target_company_size") or "",
            "monthly_lead_goal": int(row.get("monthly_lead_goal") or 25),
            "outreach_tone": row.get("outreach_tone") or "friendly",
            "onboarding_step": int(row.get("onboarding_step") or 1),
            "onboarding_completed": bool(row.get("onboarding_completed")),
            "onboarding_completed_at": _as_iso(row.get("onboarding_completed_at")) if row.get("onboarding_completed_at") else None,
            "plan_tier": (row.get("plan_tier") or "starter"),
            "created_at": _as_iso(row["created_at"]),
        }

    def _public_project(self, row: dict) -> dict:
        return {
            "id": row["id"],
            "job_id": row["job_id"],
            "name": row["business_name"],
            "city": row["city"],
            "website": row["website"],
            "phone": row["phone"],
            "email": row["email"],
            "score": int(row["score"]),
            "reasons": _as_json(row["reasons_json"], []),
            "opener": row["opener"],
            "status": row["status"],
            "notes": row["notes"],
            "created_at": _as_iso(row["created_at"]),
        }

    def create_account(self, *, account_type: str, company_name: str, contact_name: str = "",
                       email: str, password: str, specialty: str = "", service_offer: str = "",
                       action_keywords: str = "", action_label: str = "",
                       default_city: str = "", country: str = "in") -> dict:
        clean_email = email.strip().lower()
        clean_name = company_name.strip()
        if not clean_name:
            raise ValueError("Company or freelancer name is required.")
        if "@" not in clean_email or "." not in clean_email.split("@", 1)[-1]:
            raise ValueError("Enter a valid email address.")
        if len(password) < 6:
            raise ValueError("Password must be at least 6 characters.")
        kind = account_type if account_type in ("freelancer", "company", "enterprise") else "company"
        acct_id = secrets.token_hex(8)
        now = _now_iso()
        t_acct = self._t("accounts")
        t_mem = self._t("workspace_members")
        owner_name = (contact_name or clean_name).strip()
        with self._tx() as cur:
            try:
                cur.execute(
                    self._sql(
                        f"""INSERT INTO {t_acct}
                           (id, account_type, company_name, contact_name, email, password_hash,
                            specialty, service_offer, action_keywords, action_label, default_city, country, created_at)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"""
                    ),
                    (acct_id, kind, clean_name, contact_name.strip(), clean_email,
                     _hash_password(password), specialty.strip(), service_offer.strip(),
                     action_keywords.strip(), action_label.strip(), default_city.strip(),
                     (country.strip().lower() or "in")[:2], now),
                )
            except self._integrity_error as err:
                raise ValueError("An account with this email already exists.") from err
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_mem}
                       (id, account_id, name, email, role, status, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?)"""
                ),
                (secrets.token_hex(8), acct_id, owner_name, clean_email, "admin", "active", now),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_acct} WHERE id = ?"), (acct_id,))
            return self._public_account(cur.fetchone())  # type: ignore[return-value]

    def authenticate(self, email: str, password: str) -> dict | None:
        clean_email = email.strip().lower()
        t_acct = self._t("accounts")
        with self._tx() as cur:
            cur.execute(self._sql(f"SELECT * FROM {t_acct} WHERE email = ?"), (clean_email,))
            row = cur.fetchone()
            if not row or not _verify_password(password, row["password_hash"]):
                return None
            return self._public_account(row)

    def create_session(self, account_id: str) -> str:
        token = secrets.token_urlsafe(32)
        t_sess = self._t("sessions")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"INSERT INTO {t_sess} (token, account_id, created_at) VALUES (?, ?, ?)"),
                (token, account_id, _now_iso()),
            )
        return token

    def get_account_by_session(self, token: str | None) -> dict | None:
        if not token:
            return None
        t_acct = self._t("accounts")
        t_sess = self._t("sessions")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""SELECT a.* FROM {t_acct} a
                        JOIN {t_sess} s ON s.account_id = a.id
                        WHERE s.token = ?"""
                ),
                (token,),
            )
            return self._public_account(cur.fetchone())

    def get_account(self, account_id: str) -> dict | None:
        t_acct = self._t("accounts")
        with self._tx() as cur:
            cur.execute(self._sql(f"SELECT * FROM {t_acct} WHERE id = ?"), (account_id,))
            return self._public_account(cur.fetchone())

    def delete_session(self, token: str | None) -> None:
        if not token:
            return
        t_sess = self._t("sessions")
        with self._tx() as cur:
            cur.execute(self._sql(f"DELETE FROM {t_sess} WHERE token = ?"), (token,))

    def _clean_profile_updates(self, fields: dict) -> dict:
        allowed = (
            "account_type", "company_name", "contact_name", "specialty",
            "service_offer", "action_keywords", "action_label", "default_city", "country",
            "company_size", "industry", "company_website", "job_title", "phone",
            "target_industries", "target_company_size", "monthly_lead_goal",
            "outreach_tone",
        )
        updates: dict = {}
        for key in allowed:
            if key not in fields or fields[key] is None:
                continue
            raw = fields[key]
            if key == "monthly_lead_goal":
                try:
                    updates[key] = max(1, min(int(raw), 10000))
                except (TypeError, ValueError):
                    updates[key] = 25
                continue
            val = str(raw).strip()
            if key == "company_name" and not val:
                raise ValueError("Company or freelancer name cannot be empty.")
            if key == "account_type":
                if val not in ("freelancer", "company", "enterprise"):
                    continue
            elif key == "country":
                val = (val.lower() or "in")[:2]
            elif key == "outreach_tone":
                val = val.lower() if val.lower() in ("friendly", "consultative", "executive") else "friendly"
            updates[key] = val
        return updates

    def update_profile(self, account_id: str, **fields) -> dict | None:
        updates = self._clean_profile_updates(fields)
        t_acct = self._t("accounts")
        with self._tx() as cur:
            if updates:
                cols = ", ".join(f"{k} = {self.placeholder}" for k in updates)
                cur.execute(
                    f"UPDATE {t_acct} SET {cols} WHERE id = {self.placeholder}",
                    (*updates.values(), account_id),
                )
            cur.execute(self._sql(f"SELECT * FROM {t_acct} WHERE id = ?"), (account_id,))
            return self._public_account(cur.fetchone())

    def change_password(self, account_id: str, current_password: str, new_password: str) -> None:
        if len(new_password) < 6:
            raise ValueError("New password must be at least 6 characters.")
        t_acct = self._t("accounts")
        with self._tx() as cur:
            cur.execute(self._sql(f"SELECT password_hash FROM {t_acct} WHERE id = ?"), (account_id,))
            row = cur.fetchone()
            if not row or not _verify_password(current_password, row["password_hash"]):
                raise ValueError("Current password is incorrect.")
            cur.execute(
                self._sql(f"UPDATE {t_acct} SET password_hash = ? WHERE id = ?"),
                (_hash_password(new_password), account_id),
            )

    def delete_account(self, account_id: str, password: str) -> bool:
        t_acct = self._t("accounts")
        with self._tx() as cur:
            cur.execute(self._sql(f"SELECT password_hash FROM {t_acct} WHERE id = ?"), (account_id,))
            row = cur.fetchone()
            if not row or not _verify_password(password, row["password_hash"]):
                return False
            cur.execute(self._sql(f"DELETE FROM {t_acct} WHERE id = ?"), (account_id,))
            return True

    def record_run(self, account_id: str, job_id: str, prompt: str, niche: str, location: str,
                   listed_count: int, *, serper_requests: int = 0, plan: dict | None = None,
                   stats: dict | None = None, leads: list[dict] | None = None) -> None:
        t_runs = self._t("runs")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_runs}
                       (id, account_id, prompt, niche, location, listed_count,
                        serper_requests, plan_json, stats_json, leads_json, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                       ON CONFLICT (id) DO UPDATE SET
                           prompt = EXCLUDED.prompt,
                           niche = EXCLUDED.niche,
                           location = EXCLUDED.location,
                           listed_count = EXCLUDED.listed_count,
                           serper_requests = EXCLUDED.serper_requests,
                           plan_json = EXCLUDED.plan_json,
                           stats_json = EXCLUDED.stats_json,
                           leads_json = EXCLUDED.leads_json,
                           created_at = EXCLUDED.created_at"""
                ),
                (
                    job_id, account_id, prompt, niche, location, int(listed_count),
                    int(serper_requests), json.dumps(plan or {}), json.dumps(stats or {}),
                    json.dumps(leads or []), _now_iso(),
                ),
            )

    def list_runs(self, account_id: str, limit: int = 15) -> list[dict]:
        t_runs = self._t("runs")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""SELECT id, account_id, prompt, niche, location, listed_count, serper_requests, created_at
                        FROM {t_runs} WHERE account_id = ? ORDER BY created_at DESC LIMIT ?"""
                ),
                (account_id, limit),
            )
            return [{**r, "created_at": _as_iso(r["created_at"])} for r in cur.fetchall()]

    def get_run(self, account_id: str, run_id: str) -> dict | None:
        t_runs = self._t("runs")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_runs} WHERE id = ? AND account_id = ?"),
                (run_id, account_id),
            )
            row = cur.fetchone()
            if not row:
                return None
            return {
                "id": row["id"],
                "stage": "done",
                "prompt": row["prompt"],
                "niche": row["niche"],
                "location": row["location"],
                "serper_requests": int(row["serper_requests"]),
                "plan": _as_json(row["plan_json"], {}),
                "stats": _as_json(row["stats_json"], {}),
                "leads": _as_json(row["leads_json"], []),
                "created_at": _as_iso(row["created_at"]),
            }

    def dashboard_summary(self, account_id: str, days: int | None = None) -> dict:
        t_runs = self._t("runs")
        t_proj = self._t("saved_projects")
        cutoff_at = _now_dt() - dt.timedelta(days=days) if days else None
        cutoff = (
            cutoff_at if self.backend == "postgres" else cutoff_at.isoformat(timespec="seconds")
        ) if cutoff_at else None
        run_filter = " AND created_at >= ?" if cutoff else ""
        project_filter = " AND created_at >= ?" if cutoff else ""
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT COUNT(*) AS cnt FROM {t_runs} WHERE account_id = ?{run_filter}"),
                (account_id, cutoff) if cutoff else (account_id,),
            )
            runs_count = int(cur.fetchone()["cnt"])
            cur.execute(
                self._sql(
                    f"SELECT status, COUNT(*) AS cnt FROM {t_proj} WHERE account_id = ?{project_filter} GROUP BY status"
                ),
                (account_id, cutoff) if cutoff else (account_id,),
            )
            by_status = {st: 0 for st in PROJECT_STATUSES}
            for r in cur.fetchall():
                by_status[r["status"]] = int(r["cnt"])
            total_projects = sum(by_status.values())
            cur.execute(
                self._sql(
                    f"""SELECT id, prompt, niche, location, listed_count, serper_requests,
                               stats_json, leads_json, created_at
                        FROM {t_runs} WHERE account_id = ?{run_filter} ORDER BY created_at DESC"""
                ),
                (account_id, cutoff) if cutoff else (account_id,),
            )
            run_rows = cur.fetchall()
            recent_runs = [
                {
                    "id": r["id"],
                    "prompt": r["prompt"],
                    "niche": r["niche"],
                    "location": r["location"],
                    "listed_count": r["listed_count"],
                    "serper_requests": r["serper_requests"],
                    "created_at": _as_iso(r["created_at"]),
                }
                for r in run_rows[:5]
            ]
            runs_series = []
            signal_counts: Counter = Counter()
            for r in reversed(run_rows):
                stats = _as_json(r["stats_json"], {})
                leads = _as_json(r["leads_json"], [])
                label = (r["niche"] or r["prompt"] or "Search").strip()
                runs_series.append({
                    "id": r["id"],
                    "label": label[:24] + ("…" if len(label) > 24 else ""),
                    "listed_count": int(r["listed_count"]),
                    "checked_count": int(stats.get("total") or r["listed_count"] or 0),
                    "serper_requests": int(r["serper_requests"] or 0),
                    "created_at": _as_iso(r["created_at"]),
                })
                for lead in leads:
                    for reason in lead.get("reasons") or []:
                        signal_counts[str(reason)] += 1

            cur.execute(
                self._sql(
                    f"SELECT * FROM {t_proj} WHERE account_id = ?{project_filter} ORDER BY created_at DESC LIMIT 5"
                ),
                (account_id, cutoff) if cutoff else (account_id,),
            )
            recent_projects = [self._public_project(r) for r in cur.fetchall()]
            if not signal_counts:
                for p in recent_projects:
                    for reason in p.get("reasons") or []:
                        signal_counts[str(reason)] += 1

        top_signals = [{"label": label, "count": count} for label, count in signal_counts.most_common(6)]
        return {
            "runs_count": runs_count,
            "projects_total": total_projects,
            "by_status": by_status,
            "recent_runs": recent_runs,
            "recent_projects": recent_projects,
            "runs_series": runs_series,
            "top_signals": top_signals,
        }

    def save_project(self, account_id: str, lead: dict, job_id: str = "") -> dict:
        name = str(lead.get("name") or "").strip()
        if not name:
            raise ValueError("Project business name is required.")
        website = str(lead.get("website") or "").strip()
        phone = str(lead.get("phone") or "").strip()
        t_proj = self._t("saved_projects")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""SELECT * FROM {t_proj}
                        WHERE account_id = ? AND lower(business_name) = lower(?) AND website = ? AND phone = ?"""
                ),
                (account_id, name, website, phone),
            )
            existing = cur.fetchone()
            if existing:
                return self._public_project(existing)
            proj_id = secrets.token_hex(8)
            reasons = lead.get("reasons") if isinstance(lead.get("reasons"), list) else []
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_proj}
                       (id, account_id, job_id, business_name, city, website, phone, email,
                        score, reasons_json, opener, status, notes, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '', ?)"""
                ),
                (
                    proj_id, account_id, str(job_id or ""), name,
                    str(lead.get("city") or "").strip(), website, phone,
                    str(lead.get("email") or "").strip(), int(lead.get("score") or 0),
                    json.dumps([str(r) for r in reasons]), str(lead.get("opener") or "").strip(),
                    _now_iso(),
                ),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_proj} WHERE id = ?"), (proj_id,))
            return self._public_project(cur.fetchone())

    def list_projects(self, account_id: str) -> list[dict]:
        t_proj = self._t("saved_projects")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_proj} WHERE account_id = ? ORDER BY created_at DESC"),
                (account_id,),
            )
            return [self._public_project(r) for r in cur.fetchall()]

    def update_project(self, account_id: str, proj_id: str, *, status: str | None = None, notes: str | None = None) -> dict | None:
        updates: dict[str, str] = {}
        if status is not None:
            if status not in PROJECT_STATUSES:
                raise ValueError(f"Invalid status. Choose from: {', '.join(PROJECT_STATUSES)}")
            updates["status"] = status
        if notes is not None:
            updates["notes"] = str(notes).strip()
        t_proj = self._t("saved_projects")
        with self._tx() as cur:
            if updates:
                cols = ", ".join(f"{k} = {self.placeholder}" for k in updates)
                cur.execute(
                    f"UPDATE {t_proj} SET {cols} WHERE id = {self.placeholder} AND account_id = {self.placeholder}",
                    (*updates.values(), proj_id, account_id),
                )
            cur.execute(
                self._sql(f"SELECT * FROM {t_proj} WHERE id = ? AND account_id = ?"),
                (proj_id, account_id),
            )
            row = cur.fetchone()
            return self._public_project(row) if row else None

    def delete_project(self, account_id: str, proj_id: str) -> bool:
        t_proj = self._t("saved_projects")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"DELETE FROM {t_proj} WHERE id = ? AND account_id = ?"),
                (proj_id, account_id),
            )
            return cur.rowcount > 0

    def account_count(self) -> int:
        t_acct = self._t("accounts")
        with self._tx() as cur:
            cur.execute(f"SELECT COUNT(*) AS cnt FROM {t_acct}")
            return int(cur.fetchone()["cnt"])

    def save_onboarding(
        self,
        account_id: str,
        *,
        step: int | None = None,
        completed: bool | None = None,
        **fields,
    ) -> dict | None:
        updates = self._clean_profile_updates(fields)
        if step is not None:
            updates["onboarding_step"] = max(1, min(int(step), 4))
        if completed is not None:
            is_done = bool(completed)
            updates["onboarding_completed"] = is_done if self.backend == "postgres" else (1 if is_done else 0)
            if is_done:
                updates["onboarding_completed_at"] = _now_iso()
            else:
                updates["onboarding_completed_at"] = None if self.backend == "postgres" else ""
        t_acct = self._t("accounts")
        with self._tx() as cur:
            if updates:
                cols = ", ".join(f"{k} = {self.placeholder}" for k in updates)
                cur.execute(
                    f"UPDATE {t_acct} SET {cols} WHERE id = {self.placeholder}",
                    (*updates.values(), account_id),
                )
            cur.execute(self._sql(f"SELECT * FROM {t_acct} WHERE id = ?"), (account_id,))
            return self._public_account(cur.fetchone())

    def _public_member(self, row: dict) -> dict:
        return {
            "id": row["id"],
            "account_id": row["account_id"],
            "name": row["name"],
            "email": row["email"],
            "role": row["role"],
            "status": row["status"],
            "created_at": _as_iso(row["created_at"]),
        }

    def list_team_members(self, account_id: str) -> list[dict]:
        t_acct = self._t("accounts")
        t_mem = self._t("workspace_members")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""SELECT * FROM {t_mem}
                        WHERE account_id = ?
                        ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at ASC"""
                ),
                (account_id,),
            )
            rows = cur.fetchall()
            if not rows:
                cur.execute(
                    self._sql(f"SELECT company_name, contact_name, email FROM {t_acct} WHERE id = ?"),
                    (account_id,),
                )
                acct = cur.fetchone()
                if acct:
                    owner_name = (acct["contact_name"] or acct["company_name"]).strip()
                    member_id = secrets.token_hex(8)
                    now = _now_iso()
                    cur.execute(
                        self._sql(
                            f"""INSERT INTO {t_mem} (id, account_id, name, email, role, status, created_at)
                               VALUES (?, ?, ?, ?, ?, ?, ?)
                               ON CONFLICT (account_id, email) DO NOTHING"""
                        ),
                        (member_id, account_id, owner_name, acct["email"].lower(), "admin", "active", now),
                    )
                    cur.execute(
                        self._sql(
                            f"""SELECT * FROM {t_mem}
                                WHERE account_id = ?
                                ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at ASC"""
                        ),
                        (account_id,),
                    )
                    rows = cur.fetchall()
            return [self._public_member(r) for r in rows]

    def add_team_member(
        self,
        account_id: str,
        *,
        name: str = "",
        email: str,
        role: str = "member",
        status: str = "invited",
    ) -> dict:
        clean_email = email.strip().lower()
        if not clean_email or "@" not in clean_email or "." not in clean_email.split("@", 1)[-1]:
            raise ValueError("Enter a valid team member email address.")
        clean_role = role if role in ("admin", "manager", "member", "viewer") else "member"
        clean_status = status if status in ("active", "invited") else "invited"
        clean_name = name.strip() or clean_email.split("@")[0].replace(".", " ").title()
        member_id = secrets.token_hex(8)
        now = _now_iso()
        t_mem = self._t("workspace_members")
        with self._tx() as cur:
            try:
                cur.execute(
                    self._sql(
                        f"""INSERT INTO {t_mem}
                           (id, account_id, name, email, role, status, created_at)
                           VALUES (?, ?, ?, ?, ?, ?, ?)"""
                    ),
                    (member_id, account_id, clean_name, clean_email, clean_role, clean_status, now),
                )
            except self._integrity_error as err:
                raise ValueError("This team member is already in your workspace.") from err
            cur.execute(self._sql(f"SELECT * FROM {t_mem} WHERE id = ?"), (member_id,))
            return self._public_member(cur.fetchone())  # type: ignore[arg-type]

    def remove_team_member(self, account_id: str, member_id: str) -> bool:
        t_acct = self._t("accounts")
        t_mem = self._t("workspace_members")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_mem} WHERE id = ? AND account_id = ?"),
                (member_id, account_id),
            )
            member = cur.fetchone()
            if not member:
                return False
            cur.execute(self._sql(f"SELECT email FROM {t_acct} WHERE id = ?"), (account_id,))
            acct = cur.fetchone()
            if acct and acct["email"].lower() == member["email"].lower():
                raise ValueError("Cannot remove the primary workspace owner.")
            cur.execute(
                self._sql(f"DELETE FROM {t_mem} WHERE id = ? AND account_id = ?"),
                (member_id, account_id),
            )
            return cur.rowcount > 0

    def onboarding_checklist(self, account: dict, team_count: int = 0) -> dict:
        is_solo = account.get("account_type") == "freelancer"
        org_done = bool((account.get("company_name") or "").strip()) and (
            is_solo or bool((account.get("industry") or "").strip() and (account.get("company_size") or "").strip())
        )
        offer_done = bool((account.get("service_offer") or "").strip() and (account.get("action_keywords") or "").strip())
        icp_done = bool((account.get("default_city") or "").strip() or (account.get("target_industries") or "").strip())
        team_done = team_count >= 2 or bool(account.get("onboarding_completed"))
        items = [
            {"key": "organization", "label": "Organization profile", "done": org_done},
            {"key": "offer", "label": "Service offer & signals", "done": offer_done},
            {"key": "icp", "label": "Target ICP & AI tone", "done": icp_done},
            {"key": "team", "label": "Team & launch", "done": team_done},
        ]
        completed_count = sum(1 for item in items if item["done"])
        return {
            "items": items,
            "completed_count": completed_count,
            "total": len(items),
            "percent": round((completed_count / len(items)) * 100),
            "onboarding_completed": bool(account.get("onboarding_completed")),
            "onboarding_step": int(account.get("onboarding_step") or 1),
        }

    # -- Notification channels & webhook deliveries --------------------------

    def _public_channel(self, row: dict, include_secret: bool = False) -> dict:
        events = _as_json(row.get("events_json"), [])
        out = {
            "id": row["id"],
            "account_id": row["account_id"],
            "name": row["name"],
            "channel_type": row["channel_type"],
            "target_url": row["target_url"],
            "has_secret": bool(row.get("secret")),
            "events": events if isinstance(events, list) else [],
            "enabled": bool(row.get("enabled")),
            "created_at": _as_iso(row["created_at"]),
        }
        if include_secret:
            out["secret"] = row.get("secret") or ""
        return out

    def list_channels(self, account_id: str, include_secret: bool = False) -> list[dict]:
        t_ch = self._t("notification_channels")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_ch} WHERE account_id = ? ORDER BY created_at DESC"),
                (account_id,),
            )
            return [self._public_channel(r, include_secret=include_secret) for r in cur.fetchall()]

    def get_channel(self, account_id: str, channel_id: str, include_secret: bool = False) -> dict | None:
        t_ch = self._t("notification_channels")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_ch} WHERE id = ? AND account_id = ?"),
                (channel_id, account_id),
            )
            row = cur.fetchone()
            return self._public_channel(row, include_secret=include_secret) if row else None

    def add_channel(
        self,
        account_id: str,
        *,
        name: str,
        channel_type: str = "slack",
        target_url: str,
        secret: str = "",
        events: list[str] | None = None,
    ) -> dict:
        from urllib.parse import urlparse

        clean_name = name.strip()
        if not clean_name:
            raise ValueError("Channel name is required.")
        clean_url = target_url.strip()
        parsed = urlparse(clean_url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("Enter a valid webhook URL starting with https:// or http://.")
        kind = channel_type.strip().lower()
        if kind not in ("slack", "discord", "webhook"):
            kind = "webhook"
        allowed_events = ("run.completed", "lead.saved", "lead.replied", "lead.won")
        clean_events = [e for e in (events or []) if e in allowed_events] or ["run.completed", "lead.won"]
        chan_id = secrets.token_hex(8)
        now = _now_iso()
        t_ch = self._t("notification_channels")
        enabled_val = True if self.backend == "postgres" else 1
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_ch}
                       (id, account_id, name, channel_type, target_url, secret, events_json, enabled, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"""
                ),
                (chan_id, account_id, clean_name, kind, clean_url, secret.strip(), json.dumps(clean_events), enabled_val, now),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_ch} WHERE id = ?"), (chan_id,))
            return self._public_channel(cur.fetchone())  # type: ignore[arg-type]

    def update_channel(
        self,
        account_id: str,
        channel_id: str,
        *,
        enabled: bool | None = None,
        events: list[str] | None = None,
    ) -> dict | None:
        t_ch = self._t("notification_channels")
        updates: dict = {}
        if enabled is not None:
            is_on = bool(enabled)
            updates["enabled"] = is_on if self.backend == "postgres" else (1 if is_on else 0)
        if events is not None:
            allowed_events = ("run.completed", "lead.saved", "lead.replied", "lead.won")
            clean_events = [e for e in events if e in allowed_events]
            updates["events_json"] = json.dumps(clean_events)
        with self._tx() as cur:
            if updates:
                cols = ", ".join(f"{k} = {self.placeholder}" for k in updates)
                cur.execute(
                    f"UPDATE {t_ch} SET {cols} WHERE id = {self.placeholder} AND account_id = {self.placeholder}",
                    (*updates.values(), channel_id, account_id),
                )
            cur.execute(
                self._sql(f"SELECT * FROM {t_ch} WHERE id = ? AND account_id = ?"),
                (channel_id, account_id),
            )
            row = cur.fetchone()
            return self._public_channel(row) if row else None

    def delete_channel(self, account_id: str, channel_id: str) -> bool:
        t_ch = self._t("notification_channels")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"DELETE FROM {t_ch} WHERE id = ? AND account_id = ?"),
                (channel_id, account_id),
            )
            return cur.rowcount > 0

    def record_delivery(
        self,
        account_id: str,
        *,
        channel_id: str = "",
        channel_name: str = "",
        event_type: str,
        status: str,
        status_code: int = 0,
        detail: str = "",
    ) -> dict:
        t_del = self._t("delivery_logs")
        log_id = secrets.token_hex(8)
        now = _now_iso()
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_del}
                       (id, account_id, channel_id, channel_name, event_type, status, status_code, detail, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"""
                ),
                (log_id, account_id, channel_id, channel_name, event_type, status, int(status_code), detail[:400], now),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_del} WHERE id = ?"), (log_id,))
            row = cur.fetchone()
            return {**row, "created_at": _as_iso(row["created_at"])} if row else {}

    def list_deliveries(self, account_id: str, limit: int = 20) -> list[dict]:
        t_del = self._t("delivery_logs")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_del} WHERE account_id = ? ORDER BY created_at DESC LIMIT ?"),
                (account_id, limit),
            )
            return [{**r, "created_at": _as_iso(r["created_at"])} for r in cur.fetchall()]

    # -- Server plans, monthly lead credits & marketing add-on orders ------

    def monthly_credits_used(self, account_id: str) -> int:
        t_runs = self._t("runs")
        month_start = _now_dt().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        cutoff = month_start if self.backend == "postgres" else month_start.isoformat(timespec="seconds")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""SELECT COALESCE(SUM(CASE WHEN listed_count > 0 THEN listed_count ELSE 1 END), 0) AS used
                        FROM {t_runs}
                        WHERE account_id = ? AND created_at >= ?"""
                ),
                (account_id, cutoff),
            )
            row = cur.fetchone()
            return int(row["used"] or 0) if row else 0

    def set_plan_tier(self, account_id: str, plan_tier: str) -> dict | None:
        clean = (plan_tier or "").strip().lower()
        if clean not in ("starter", "growth", "agency"):
            raise ValueError("Choose a valid plan: starter, growth, or agency.")
        t_acct = self._t("accounts")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"UPDATE {t_acct} SET plan_tier = ? WHERE id = ?"),
                (clean, account_id),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_acct} WHERE id = ?"), (account_id,))
            return self._public_account(cur.fetchone())

    def _public_campaign_order(self, row: dict) -> dict:
        return {
            "id": row["id"],
            "account_id": row["account_id"],
            "package_id": row["package_id"],
            "package_name": row["package_name"],
            "price_label": row["price_label"],
            "target_niche": row["target_niche"],
            "target_location": row["target_location"],
            "monthly_ad_budget": row["monthly_ad_budget"],
            "channels": _as_json(row.get("channels_json"), []),
            "goal": row["goal"],
            "notes": row["notes"],
            "status": row["status"],
            "deliverable": _as_json(row.get("deliverable_json"), {}),
            "created_at": _as_iso(row["created_at"]),
            "updated_at": _as_iso(row["updated_at"]),
        }

    def list_campaign_orders(self, account_id: str) -> list[dict]:
        t_ord = self._t("campaign_orders")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_ord} WHERE account_id = ? ORDER BY created_at DESC"),
                (account_id,),
            )
            return [self._public_campaign_order(r) for r in cur.fetchall()]

    def create_campaign_order(
        self,
        account_id: str,
        *,
        package_id: str,
        package_name: str,
        price_label: str,
        target_niche: str = "",
        target_location: str = "",
        monthly_ad_budget: str = "",
        channels: list[str] | None = None,
        goal: str = "",
        notes: str = "",
        deliverable: dict | None = None,
    ) -> dict:
        order_id = secrets.token_hex(8)
        now = _now_iso()
        t_ord = self._t("campaign_orders")
        clean_channels = [str(c).strip() for c in (channels or []) if str(c).strip()] or ["Meta Ads", "Google Search"]
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_ord}
                       (id, account_id, package_id, package_name, price_label, target_niche, target_location,
                        monthly_ad_budget, channels_json, goal, notes, status, deliverable_json, created_at, updated_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?)"""
                ),
                (
                    order_id,
                    account_id,
                    package_id,
                    package_name,
                    price_label,
                    target_niche.strip(),
                    target_location.strip(),
                    monthly_ad_budget.strip(),
                    json.dumps(clean_channels),
                    goal.strip(),
                    notes.strip(),
                    json.dumps(deliverable or {}),
                    now,
                    now,
                ),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_ord} WHERE id = ?"), (order_id,))
            return self._public_campaign_order(cur.fetchone())  # type: ignore[arg-type]

    def update_campaign_order(
        self,
        account_id: str,
        order_id: str,
        *,
        status: str | None = None,
        notes: str | None = None,
    ) -> dict | None:
        t_ord = self._t("campaign_orders")
        updates: dict[str, Any] = {}
        if status is not None:
            clean_status = status.strip().lower()
            if clean_status not in ("requested", "in_progress", "delivered", "cancelled"):
                raise ValueError("Invalid campaign order status.")
            updates["status"] = clean_status
        if notes is not None:
            updates["notes"] = notes.strip()
        if updates:
            updates["updated_at"] = _now_iso()
        with self._tx() as cur:
            if updates:
                cols = ", ".join(f"{k} = {self.placeholder}" for k in updates)
                cur.execute(
                    f"UPDATE {t_ord} SET {cols} WHERE id = {self.placeholder} AND account_id = {self.placeholder}",
                    (*updates.values(), order_id, account_id),
                )
            cur.execute(
                self._sql(f"SELECT * FROM {t_ord} WHERE id = ? AND account_id = ?"),
                (order_id, account_id),
            )
            row = cur.fetchone()
            return self._public_campaign_order(row) if row else None

    # -- Shareable branded prospect audit links ----------------------------

    def _public_audit(self, row: dict) -> dict:
        token = row["token"]
        return {
            "id": row["id"],
            "token": token,
            "share_path": f"/audit/{token}",
            "project_id": row.get("project_id") or "",
            "name": row["business_name"],
            "city": row["city"],
            "website": row["website"],
            "phone": row["phone"],
            "email": row["email"],
            "score": int(row["score"]),
            "reasons": _as_json(row.get("reasons_json"), []),
            "opener": row["opener"],
            "custom_headline": row.get("custom_headline") or "",
            "custom_note": row.get("custom_note") or "",
            "agency": _as_json(row.get("agency_json"), {}),
            "views": int(row.get("views") or 0),
            "created_at": _as_iso(row["created_at"]),
        }

    def create_audit(self, account: dict, lead: dict) -> dict:
        name = str(lead.get("name") or "").strip()
        if not name:
            raise ValueError("Prospect business name is required.")
        audit_id = secrets.token_hex(8)
        token = secrets.token_urlsafe(9)
        now = _now_iso()
        reasons = lead.get("reasons") if isinstance(lead.get("reasons"), list) else []
        agency_snapshot = {
            "company_name": account.get("company_name") or "Agency Partner",
            "contact_name": account.get("contact_name") or "",
            "job_title": account.get("job_title") or "",
            "phone": account.get("phone") or "",
            "email": account.get("email") or "",
            "company_website": account.get("company_website") or "",
            "service_offer": account.get("service_offer") or "",
            "action_label": account.get("action_label") or "",
            "industry": account.get("industry") or "",
        }
        t_aud = self._t("prospect_audits")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_aud}
                       (id, token, account_id, project_id, business_name, city, website, phone, email,
                        score, reasons_json, opener, custom_headline, custom_note, agency_json, views, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)"""
                ),
                (
                    audit_id,
                    token,
                    account["id"],
                    str(lead.get("project_id") or "").strip(),
                    name,
                    str(lead.get("city") or "").strip(),
                    str(lead.get("website") or "").strip(),
                    str(lead.get("phone") or "").strip(),
                    str(lead.get("email") or "").strip(),
                    int(lead.get("score") or 0),
                    json.dumps([str(r) for r in reasons if str(r).strip()]),
                    str(lead.get("opener") or "").strip(),
                    str(lead.get("custom_headline") or "").strip(),
                    str(lead.get("custom_note") or "").strip(),
                    json.dumps(agency_snapshot),
                    now,
                ),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_aud} WHERE id = ?"), (audit_id,))
            return self._public_audit(cur.fetchone())  # type: ignore[arg-type]

    def list_audits(self, account_id: str, limit: int = 50) -> list[dict]:
        t_aud = self._t("prospect_audits")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_aud} WHERE account_id = ? ORDER BY created_at DESC LIMIT ?"),
                (account_id, limit),
            )
            return [self._public_audit(r) for r in cur.fetchall()]

    def get_audit_by_token(self, token: str, *, increment_view: bool = False) -> dict | None:
        clean_token = (token or "").strip()
        if not clean_token:
            return None
        t_aud = self._t("prospect_audits")
        with self._tx() as cur:
            if increment_view:
                cur.execute(
                    self._sql(f"UPDATE {t_aud} SET views = views + 1 WHERE token = ?"),
                    (clean_token,),
                )
            cur.execute(self._sql(f"SELECT * FROM {t_aud} WHERE token = ?"), (clean_token,))
            row = cur.fetchone()
            return self._public_audit(row) if row else None

    def delete_audit(self, account_id: str, audit_id: str) -> bool:
        t_aud = self._t("prospect_audits")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"DELETE FROM {t_aud} WHERE id = ? AND account_id = ?"),
                (audit_id, account_id),
            )
            return cur.rowcount > 0

    # -- Payment transactions (Razorpay / Stripe) -------------------------

    def _public_payment(self, row: dict) -> dict:
        return {
            "id": row["id"],
            "account_id": row["account_id"],
            "provider": row["provider"],
            "item_type": row["item_type"],
            "item_id": row["item_id"],
            "item_name": row["item_name"],
            "billing_cycle": row["billing_cycle"],
            "amount_minor": int(row["amount_minor"] or 0),
            "currency": row["currency"],
            "status": row["status"],
            "gateway_order_id": row["gateway_order_id"],
            "gateway_payment_id": row["gateway_payment_id"],
            "metadata": _as_json(row.get("metadata_json"), {}),
            "created_at": _as_iso(row["created_at"]),
            "updated_at": _as_iso(row["updated_at"]),
        }

    def create_payment_transaction(
        self,
        account_id: str,
        *,
        provider: str,
        item_type: str,
        item_id: str,
        item_name: str,
        billing_cycle: str = "monthly",
        amount_minor: int,
        currency: str,
        gateway_order_id: str = "",
        metadata: dict | None = None,
    ) -> dict:
        tx_id = secrets.token_hex(8)
        now = _now_iso()
        t_pay = self._t("payment_transactions")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"""INSERT INTO {t_pay}
                       (id, account_id, provider, item_type, item_id, item_name, billing_cycle,
                        amount_minor, currency, status, gateway_order_id, gateway_payment_id,
                        metadata_json, created_at, updated_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, '', ?, ?, ?)"""
                ),
                (
                    tx_id,
                    account_id,
                    provider,
                    item_type,
                    item_id,
                    item_name,
                    billing_cycle,
                    int(amount_minor),
                    currency.upper(),
                    gateway_order_id,
                    json.dumps(metadata or {}),
                    now,
                    now,
                ),
            )
            cur.execute(self._sql(f"SELECT * FROM {t_pay} WHERE id = ?"), (tx_id,))
            return self._public_payment(cur.fetchone())  # type: ignore[arg-type]

    def set_payment_gateway_order(self, account_id: str, tx_id: str, gateway_order_id: str) -> dict | None:
        t_pay = self._t("payment_transactions")
        with self._tx() as cur:
            cur.execute(
                self._sql(
                    f"UPDATE {t_pay} SET gateway_order_id = ?, updated_at = ? WHERE id = ? AND account_id = ?"
                ),
                (gateway_order_id, _now_iso(), tx_id, account_id),
            )
            cur.execute(
                self._sql(f"SELECT * FROM {t_pay} WHERE id = ? AND account_id = ?"),
                (tx_id, account_id),
            )
            row = cur.fetchone()
            return self._public_payment(row) if row else None

    def get_payment_transaction(self, account_id: str, tx_id: str) -> dict | None:
        t_pay = self._t("payment_transactions")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_pay} WHERE id = ? AND account_id = ?"),
                (tx_id, account_id),
            )
            row = cur.fetchone()
            return self._public_payment(row) if row else None

    def get_payment_by_gateway_order(self, gateway_order_id: str) -> dict | None:
        t_pay = self._t("payment_transactions")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_pay} WHERE gateway_order_id = ?"),
                (gateway_order_id,),
            )
            row = cur.fetchone()
            return self._public_payment(row) if row else None

    def mark_payment_paid(
        self,
        account_id: str,
        tx_id: str,
        *,
        gateway_payment_id: str = "",
        gateway_order_id: str = "",
    ) -> dict | None:
        t_pay = self._t("payment_transactions")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_pay} WHERE id = ? AND account_id = ?"),
                (tx_id, account_id),
            )
            existing = cur.fetchone()
            if not existing:
                return None
            if existing["status"] != "paid":
                cur.execute(
                    self._sql(
                        f"""UPDATE {t_pay}
                            SET status = 'paid',
                                gateway_payment_id = CASE WHEN ? != '' THEN ? ELSE gateway_payment_id END,
                                gateway_order_id = CASE WHEN ? != '' THEN ? ELSE gateway_order_id END,
                                updated_at = ?
                            WHERE id = ? AND account_id = ?"""
                    ),
                    (
                        gateway_payment_id,
                        gateway_payment_id,
                        gateway_order_id,
                        gateway_order_id,
                        _now_iso(),
                        tx_id,
                        account_id,
                    ),
                )
            cur.execute(
                self._sql(f"SELECT * FROM {t_pay} WHERE id = ? AND account_id = ?"),
                (tx_id, account_id),
            )
            row = cur.fetchone()
            return self._public_payment(row) if row else None

    def list_payment_transactions(self, account_id: str, limit: int = 25) -> list[dict]:
        t_pay = self._t("payment_transactions")
        with self._tx() as cur:
            cur.execute(
                self._sql(f"SELECT * FROM {t_pay} WHERE account_id = ? ORDER BY created_at DESC LIMIT ?"),
                (account_id, limit),
            )
            return [self._public_payment(r) for r in cur.fetchall()]


class _DictCursor:
    """Normalizes sqlite3.Row results to plain dicts for shared store logic."""

    def __init__(self, cur: sqlite3.Cursor) -> None:
        self._cur = cur

    def execute(self, sql: str, params: tuple = ()) -> _DictCursor:
        self._cur.execute(sql, params)
        return self

    def fetchone(self) -> dict | None:
        row = self._cur.fetchone()
        return dict(row) if row is not None else None

    def fetchall(self) -> list[dict]:
        return [dict(r) for r in self._cur.fetchall()]

    @property
    def rowcount(self) -> int:
        return self._cur.rowcount


class SqliteStore(_BaseStore):
    """Local SQLite fallback store (used in unit tests or when no Postgres env is set)."""

    backend = "sqlite"
    placeholder = "?"
    table_prefix = ""
    _integrity_error = (sqlite3.IntegrityError,)

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._init_schema()

    @contextmanager
    def _tx(self):
        with self._lock:
            conn = sqlite3.connect(self.db_path, check_same_thread=False)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON")
            try:
                yield _DictCursor(conn.cursor())
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                conn.close()

    def _init_schema(self) -> None:
        with self._lock:
            conn = sqlite3.connect(self.db_path, check_same_thread=False)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON")
            try:
                conn.executescript(
                    """
                    CREATE TABLE IF NOT EXISTS accounts (
                        id TEXT PRIMARY KEY,
                        account_type TEXT NOT NULL,
                        company_name TEXT NOT NULL,
                        contact_name TEXT NOT NULL DEFAULT '',
                        email TEXT NOT NULL UNIQUE,
                        password_hash TEXT NOT NULL,
                        specialty TEXT NOT NULL DEFAULT '',
                        service_offer TEXT NOT NULL DEFAULT '',
                        action_keywords TEXT NOT NULL DEFAULT '',
                        action_label TEXT NOT NULL DEFAULT '',
                        default_city TEXT NOT NULL DEFAULT '',
                        country TEXT NOT NULL DEFAULT 'in',
                        company_size TEXT NOT NULL DEFAULT '',
                        industry TEXT NOT NULL DEFAULT '',
                        company_website TEXT NOT NULL DEFAULT '',
                        job_title TEXT NOT NULL DEFAULT '',
                        phone TEXT NOT NULL DEFAULT '',
                        target_industries TEXT NOT NULL DEFAULT '',
                        target_company_size TEXT NOT NULL DEFAULT '',
                        monthly_lead_goal INTEGER NOT NULL DEFAULT 25,
                        outreach_tone TEXT NOT NULL DEFAULT 'friendly',
                        onboarding_step INTEGER NOT NULL DEFAULT 1,
                        onboarding_completed INTEGER NOT NULL DEFAULT 0,
                        onboarding_completed_at TEXT NOT NULL DEFAULT '',
                        plan_tier TEXT NOT NULL DEFAULT 'starter',
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS workspace_members (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        name TEXT NOT NULL DEFAULT '',
                        email TEXT NOT NULL,
                        role TEXT NOT NULL DEFAULT 'member',
                        status TEXT NOT NULL DEFAULT 'invited',
                        created_at TEXT NOT NULL,
                        UNIQUE (account_id, email)
                    );
                    CREATE TABLE IF NOT EXISTS sessions (
                        token TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS runs (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        prompt TEXT NOT NULL,
                        niche TEXT NOT NULL DEFAULT '',
                        location TEXT NOT NULL DEFAULT '',
                        listed_count INTEGER NOT NULL DEFAULT 0,
                        serper_requests INTEGER NOT NULL DEFAULT 0,
                        plan_json TEXT NOT NULL DEFAULT '{}',
                        stats_json TEXT NOT NULL DEFAULT '{}',
                        leads_json TEXT NOT NULL DEFAULT '[]',
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS saved_projects (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        job_id TEXT NOT NULL DEFAULT '',
                        business_name TEXT NOT NULL,
                        city TEXT NOT NULL DEFAULT '',
                        website TEXT NOT NULL DEFAULT '',
                        phone TEXT NOT NULL DEFAULT '',
                        email TEXT NOT NULL DEFAULT '',
                        score INTEGER NOT NULL DEFAULT 0,
                        reasons_json TEXT NOT NULL DEFAULT '[]',
                        opener TEXT NOT NULL DEFAULT '',
                        status TEXT NOT NULL DEFAULT 'new',
                        notes TEXT NOT NULL DEFAULT '',
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS notification_channels (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        name TEXT NOT NULL,
                        channel_type TEXT NOT NULL DEFAULT 'slack',
                        target_url TEXT NOT NULL,
                        secret TEXT NOT NULL DEFAULT '',
                        events_json TEXT NOT NULL DEFAULT '[]',
                        enabled INTEGER NOT NULL DEFAULT 1,
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS delivery_logs (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        channel_id TEXT NOT NULL DEFAULT '',
                        channel_name TEXT NOT NULL DEFAULT '',
                        event_type TEXT NOT NULL,
                        status TEXT NOT NULL DEFAULT 'sent',
                        status_code INTEGER NOT NULL DEFAULT 0,
                        detail TEXT NOT NULL DEFAULT '',
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS campaign_orders (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        package_id TEXT NOT NULL,
                        package_name TEXT NOT NULL,
                        price_label TEXT NOT NULL DEFAULT '',
                        target_niche TEXT NOT NULL DEFAULT '',
                        target_location TEXT NOT NULL DEFAULT '',
                        monthly_ad_budget TEXT NOT NULL DEFAULT '',
                        channels_json TEXT NOT NULL DEFAULT '[]',
                        goal TEXT NOT NULL DEFAULT '',
                        notes TEXT NOT NULL DEFAULT '',
                        status TEXT NOT NULL DEFAULT 'requested',
                        deliverable_json TEXT NOT NULL DEFAULT '{}',
                        created_at TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS prospect_audits (
                        id TEXT PRIMARY KEY,
                        token TEXT NOT NULL UNIQUE,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        project_id TEXT NOT NULL DEFAULT '',
                        business_name TEXT NOT NULL,
                        city TEXT NOT NULL DEFAULT '',
                        website TEXT NOT NULL DEFAULT '',
                        phone TEXT NOT NULL DEFAULT '',
                        email TEXT NOT NULL DEFAULT '',
                        score INTEGER NOT NULL DEFAULT 0,
                        reasons_json TEXT NOT NULL DEFAULT '[]',
                        opener TEXT NOT NULL DEFAULT '',
                        custom_headline TEXT NOT NULL DEFAULT '',
                        custom_note TEXT NOT NULL DEFAULT '',
                        agency_json TEXT NOT NULL DEFAULT '{}',
                        views INTEGER NOT NULL DEFAULT 0,
                        created_at TEXT NOT NULL
                    );
                    CREATE TABLE IF NOT EXISTS payment_transactions (
                        id TEXT PRIMARY KEY,
                        account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
                        provider TEXT NOT NULL,
                        item_type TEXT NOT NULL,
                        item_id TEXT NOT NULL,
                        item_name TEXT NOT NULL,
                        billing_cycle TEXT NOT NULL DEFAULT 'monthly',
                        amount_minor INTEGER NOT NULL DEFAULT 0,
                        currency TEXT NOT NULL DEFAULT 'USD',
                        status TEXT NOT NULL DEFAULT 'pending',
                        gateway_order_id TEXT NOT NULL DEFAULT '',
                        gateway_payment_id TEXT NOT NULL DEFAULT '',
                        metadata_json TEXT NOT NULL DEFAULT '{}',
                        created_at TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    );
                    """
                )
                acct_cols = {r["name"] for r in conn.execute("PRAGMA table_info(accounts)").fetchall()}
                for name, ddl in (
                    ("company_size", "TEXT NOT NULL DEFAULT ''"),
                    ("industry", "TEXT NOT NULL DEFAULT ''"),
                    ("company_website", "TEXT NOT NULL DEFAULT ''"),
                    ("job_title", "TEXT NOT NULL DEFAULT ''"),
                    ("phone", "TEXT NOT NULL DEFAULT ''"),
                    ("target_industries", "TEXT NOT NULL DEFAULT ''"),
                    ("target_company_size", "TEXT NOT NULL DEFAULT ''"),
                    ("monthly_lead_goal", "INTEGER NOT NULL DEFAULT 25"),
                    ("outreach_tone", "TEXT NOT NULL DEFAULT 'friendly'"),
                    ("onboarding_step", "INTEGER NOT NULL DEFAULT 1"),
                    ("onboarding_completed", "INTEGER NOT NULL DEFAULT 0"),
                    ("onboarding_completed_at", "TEXT NOT NULL DEFAULT ''"),
                    ("plan_tier", "TEXT NOT NULL DEFAULT 'starter'"),
                ):
                    if name not in acct_cols:
                        conn.execute(f"ALTER TABLE accounts ADD COLUMN {name} {ddl}")
                cols = {r["name"] for r in conn.execute("PRAGMA table_info(runs)").fetchall()}
                for name, ddl in (
                    ("serper_requests", "INTEGER NOT NULL DEFAULT 0"),
                    ("plan_json", "TEXT NOT NULL DEFAULT '{}'"),
                    ("stats_json", "TEXT NOT NULL DEFAULT '{}'"),
                    ("leads_json", "TEXT NOT NULL DEFAULT '[]'"),
                ):
                    if name not in cols:
                        conn.execute(f"ALTER TABLE runs ADD COLUMN {name} {ddl}")
                conn.commit()
            finally:
                conn.close()


class PostgresStore(_BaseStore):
    """PostgreSQL store (defaults to public schema in a dedicated database)."""

    backend = "postgres"
    placeholder = "%s"

    def __init__(self, dsn: str, schema: str = "public") -> None:
        import psycopg
        from psycopg.rows import dict_row

        if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", schema):
            raise ValueError(f"Invalid schema name: {schema!r}")
        self._psycopg = psycopg
        self._dict_row = dict_row
        self._integrity_error = (psycopg.IntegrityError,)
        self.dsn = dsn
        self.schema = schema
        self.table_prefix = f"{schema}."
        self._lock = threading.Lock()
        self._init_schema()

    @contextmanager
    def _tx(self):
        with self._lock:
            with self._psycopg.connect(self.dsn, row_factory=self._dict_row) as conn:
                with conn.cursor() as cur:
                    yield cur

    def _init_schema(self) -> None:
        s = self.schema
        with self._tx() as cur:
            cur.execute(f"CREATE SCHEMA IF NOT EXISTS {s}")
            cur.execute(
                f"""
                CREATE TABLE IF NOT EXISTS {s}.accounts (
                    id TEXT PRIMARY KEY,
                    account_type TEXT NOT NULL,
                    company_name TEXT NOT NULL,
                    contact_name TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    specialty TEXT NOT NULL DEFAULT '',
                    service_offer TEXT NOT NULL DEFAULT '',
                    action_keywords TEXT NOT NULL DEFAULT '',
                    action_label TEXT NOT NULL DEFAULT '',
                    default_city TEXT NOT NULL DEFAULT '',
                    country TEXT NOT NULL DEFAULT 'in',
                    company_size TEXT NOT NULL DEFAULT '',
                    industry TEXT NOT NULL DEFAULT '',
                    company_website TEXT NOT NULL DEFAULT '',
                    job_title TEXT NOT NULL DEFAULT '',
                    phone TEXT NOT NULL DEFAULT '',
                    target_industries TEXT NOT NULL DEFAULT '',
                    target_company_size TEXT NOT NULL DEFAULT '',
                    monthly_lead_goal INTEGER NOT NULL DEFAULT 25,
                    outreach_tone TEXT NOT NULL DEFAULT 'friendly',
                    onboarding_step INTEGER NOT NULL DEFAULT 1,
                    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
                    onboarding_completed_at TIMESTAMPTZ NULL,
                    plan_tier TEXT NOT NULL DEFAULT 'starter',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE TABLE IF NOT EXISTS {s}.workspace_members (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    name TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'member',
                    status TEXT NOT NULL DEFAULT 'invited',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    UNIQUE (account_id, email)
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_members_acct ON {s}.workspace_members (account_id);
                CREATE TABLE IF NOT EXISTS {s}.sessions (
                    token TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_sessions_acct ON {s}.sessions (account_id);
                CREATE TABLE IF NOT EXISTS {s}.runs (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    prompt TEXT NOT NULL,
                    niche TEXT NOT NULL DEFAULT '',
                    location TEXT NOT NULL DEFAULT '',
                    listed_count INTEGER NOT NULL DEFAULT 0,
                    serper_requests INTEGER NOT NULL DEFAULT 0,
                    plan_json JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    stats_json JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    leads_json JSONB NOT NULL DEFAULT '[]'::jsonb,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_runs_acct_created ON {s}.runs (account_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS {s}.saved_projects (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    job_id TEXT NOT NULL DEFAULT '',
                    business_name TEXT NOT NULL,
                    city TEXT NOT NULL DEFAULT '',
                    website TEXT NOT NULL DEFAULT '',
                    phone TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL DEFAULT '',
                    score INTEGER NOT NULL DEFAULT 0,
                    reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
                    opener TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'new',
                    notes TEXT NOT NULL DEFAULT '',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_projects_acct_created ON {s}.saved_projects (account_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS {s}.notification_channels (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    name TEXT NOT NULL,
                    channel_type TEXT NOT NULL DEFAULT 'slack',
                    target_url TEXT NOT NULL,
                    secret TEXT NOT NULL DEFAULT '',
                    events_json JSONB NOT NULL DEFAULT '[]'::jsonb,
                    enabled BOOLEAN NOT NULL DEFAULT TRUE,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_channels_acct ON {s}.notification_channels (account_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS {s}.delivery_logs (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    channel_id TEXT NOT NULL DEFAULT '',
                    channel_name TEXT NOT NULL DEFAULT '',
                    event_type TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'sent',
                    status_code INTEGER NOT NULL DEFAULT 0,
                    detail TEXT NOT NULL DEFAULT '',
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_deliveries_acct_created ON {s}.delivery_logs (account_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS {s}.campaign_orders (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    package_id TEXT NOT NULL,
                    package_name TEXT NOT NULL,
                    price_label TEXT NOT NULL DEFAULT '',
                    target_niche TEXT NOT NULL DEFAULT '',
                    target_location TEXT NOT NULL DEFAULT '',
                    monthly_ad_budget TEXT NOT NULL DEFAULT '',
                    channels_json JSONB NOT NULL DEFAULT '[]'::jsonb,
                    goal TEXT NOT NULL DEFAULT '',
                    notes TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'requested',
                    deliverable_json JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_campaign_orders_acct ON {s}.campaign_orders (account_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS {s}.prospect_audits (
                    id TEXT PRIMARY KEY,
                    token TEXT NOT NULL UNIQUE,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    project_id TEXT NOT NULL DEFAULT '',
                    business_name TEXT NOT NULL,
                    city TEXT NOT NULL DEFAULT '',
                    website TEXT NOT NULL DEFAULT '',
                    phone TEXT NOT NULL DEFAULT '',
                    email TEXT NOT NULL DEFAULT '',
                    score INTEGER NOT NULL DEFAULT 0,
                    reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
                    opener TEXT NOT NULL DEFAULT '',
                    custom_headline TEXT NOT NULL DEFAULT '',
                    custom_note TEXT NOT NULL DEFAULT '',
                    agency_json JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    views INTEGER NOT NULL DEFAULT 0,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_prospect_audits_acct ON {s}.prospect_audits (account_id, created_at DESC);
                CREATE TABLE IF NOT EXISTS {s}.payment_transactions (
                    id TEXT PRIMARY KEY,
                    account_id TEXT NOT NULL REFERENCES {s}.accounts(id) ON DELETE CASCADE,
                    provider TEXT NOT NULL,
                    item_type TEXT NOT NULL,
                    item_id TEXT NOT NULL,
                    item_name TEXT NOT NULL,
                    billing_cycle TEXT NOT NULL DEFAULT 'monthly',
                    amount_minor INTEGER NOT NULL DEFAULT 0,
                    currency TEXT NOT NULL DEFAULT 'USD',
                    status TEXT NOT NULL DEFAULT 'pending',
                    gateway_order_id TEXT NOT NULL DEFAULT '',
                    gateway_payment_id TEXT NOT NULL DEFAULT '',
                    metadata_json JSONB NOT NULL DEFAULT '{{}}'::jsonb,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_{s}_payments_acct ON {s}.payment_transactions (account_id, created_at DESC);
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS company_size TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS industry TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS company_website TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS job_title TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS target_industries TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS target_company_size TEXT NOT NULL DEFAULT '';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS monthly_lead_goal INTEGER NOT NULL DEFAULT 25;
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS outreach_tone TEXT NOT NULL DEFAULT 'friendly';
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS onboarding_step INTEGER NOT NULL DEFAULT 1;
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ NULL;
                ALTER TABLE {s}.accounts ADD COLUMN IF NOT EXISTS plan_tier TEXT NOT NULL DEFAULT 'starter';
                """
            )


# Keep Store alias for existing callers/tests importing Store
Store = SqliteStore


def create_store(out_root: str | Path, dsn: str | None = None, schema: str | None = None) -> SqliteStore | PostgresStore:
    """Create PostgresStore when DATABASE_URL or DB_HOST/DB_NAME is set, else SqliteStore."""
    resolved_dsn = dsn or build_postgres_dsn_from_env()
    if resolved_dsn:
        target_schema = (schema or os.environ.get("DB_SCHEMA") or "public").strip()
        return PostgresStore(resolved_dsn, schema=target_schema)
    return SqliteStore(Path(out_root) / "leadsignal.db")
