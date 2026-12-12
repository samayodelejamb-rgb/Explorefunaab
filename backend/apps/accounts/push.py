import base64
import json
import logging
import os
import sys
import threading
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from django.db import transaction
from py_vapid import Vapid02
from pywebpush import WebPushException, webpush
from apps.accounts.models import PushSubscription, PushVapidConfig

logger = logging.getLogger(__name__)

VAPID_SUBJECT = os.getenv("VAPID_SUBJECT", "mailto:support@explorefunaab.vercel.app").strip()


def _clean_env(name: str) -> str:
    val = os.getenv(name, "").strip()
    if len(val) >= 2 and val[0] == val[-1] and val[0] in ('"', "'"):
        val = val[1:-1].strip()
    return val


def get_vapid_keys() -> tuple[str, str]:
    """
    Returns (public_key_b64url, private_key_or_pem).
    Prefers explicit VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY env vars;
    falls back to a persisted DB singleton so mobile push works out of the box.
    """
    env_pub = _clean_env("VAPID_PUBLIC_KEY")
    env_priv = _clean_env("VAPID_PRIVATE_KEY").replace("\\n", "\n")
    if env_pub and env_priv:
        return env_pub, env_priv

    cfg = PushVapidConfig.objects.filter(pk=1).first()
    if cfg and cfg.public_key and cfg.private_pem:
        return cfg.public_key, cfg.private_pem

    with transaction.atomic():
        cfg = PushVapidConfig.objects.filter(pk=1).first()
        if cfg and cfg.public_key and cfg.private_pem:
            return cfg.public_key, cfg.private_pem
        vapid = Vapid02()
        vapid.generate_keys()
        raw_pub = vapid.public_key.public_bytes(
            encoding=Encoding.X962,
            format=PublicFormat.UncompressedPoint,
        )
        public_b64 = base64.urlsafe_b64encode(raw_pub).rstrip(b"=").decode("ascii")
        private_pem = vapid.private_pem().decode("utf-8")
        cfg, _ = PushVapidConfig.objects.update_or_create(
            pk=1,
            defaults={"public_key": public_b64, "private_pem": private_pem},
        )
        return cfg.public_key, cfg.private_pem


def _build_vapid_signer(private_key: str) -> Vapid02:
    """Builds a Vapid02 signer from either a PEM block or raw base64url key string."""
    if "BEGIN" in private_key:
        return Vapid02.from_pem(private_key.encode("utf-8"))
    return Vapid02.from_string(private_key)


def _deliver_batch(sub_rows: list[dict], payload: dict) -> dict:
    """Sends Web Push payloads and deactivates gone/unsubscribed endpoints."""
    if not sub_rows:
        return {"sent": 0, "failed": 0, "removed": 0, "last_error": ""}

    _, private_key = get_vapid_keys()
    vapid_signer = _build_vapid_signer(private_key)
    body = json.dumps(payload)
    sent = 0
    failed = 0
    last_error = ""
    stale_ids = []

    for sub in sub_rows:
        try:
            webpush(
                subscription_info={
                    "endpoint": sub["endpoint"],
                    "keys": {"p256dh": sub["p256dh"], "auth": sub["auth"]},
                },
                data=body,
                vapid_private_key=vapid_signer,
                vapid_claims={"sub": VAPID_SUBJECT},
                ttl=3600,
                timeout=8,
            )
            sent += 1
        except WebPushException as exc:
            status_code = getattr(getattr(exc, "response", None), "status_code", None)
            if status_code in (404, 410):
                stale_ids.append(sub["id"])
            else:
                failed += 1
                last_error = f"Push service returned HTTP {status_code or 'error'}."
                logger.warning("WebPush delivery failed (%s): %s", status_code, exc)
        except Exception as exc:
            failed += 1
            last_error = str(exc)
            logger.warning("WebPush error: %s", exc)

    if stale_ids:
        PushSubscription.objects.filter(id__in=stale_ids).update(is_active=False)

    return {"sent": sent, "failed": failed, "removed": len(stale_ids), "last_error": last_error}


def _dispatch_async(sub_rows: list[dict], payload: dict) -> None:
    if not sub_rows:
        return
    if "test" in sys.argv:
        _deliver_batch(sub_rows, payload)
        return
    thread = threading.Thread(target=_deliver_batch, args=(sub_rows, payload), daemon=True)
    thread.start()


def send_cohort_push(
    college_id: str,
    department: str,
    level: str,
    *,
    title: str,
    body: str,
    url: str = "/academics",
    tag: str = "funaab-class-alert",
    exclude_user_id=None,
) -> None:
    """Sends a push notification to all subscribed devices in one (College, Dept, Level) cohort."""
    if not (college_id and department and level):
        return
    qs = PushSubscription.objects.filter(
        is_active=True,
        college_id=college_id.strip().upper(),
        department__iexact=department.strip(),
        level__iexact=level.strip().upper(),
    )
    if exclude_user_id:
        qs = qs.exclude(user_id=exclude_user_id)

    rows = list(qs.values("id", "endpoint", "p256dh", "auth")[:250])
    _dispatch_async(
        rows,
        {
            "title": title[:120],
            "body": body[:240],
            "url": url,
            "tag": tag,
        },
    )


def send_user_push(user_id, *, title: str, body: str, url: str = "/", tag: str = "funaab-account") -> dict:
    """Sends a push notification directly to all active devices of one user."""
    rows = list(
        PushSubscription.objects.filter(user_id=user_id, is_active=True).values(
            "id", "endpoint", "p256dh", "auth"
        )[:20]
    )
    if not rows:
        return {"sent": 0, "failed": 0, "removed": 0}
    if "test" in sys.argv or tag == "funaab-test":
        return _deliver_batch(rows, {"title": title[:120], "body": body[:240], "url": url, "tag": tag})
    _dispatch_async(rows, {"title": title[:120], "body": body[:240], "url": url, "tag": tag})
    return {"sent": len(rows), "failed": 0, "removed": 0}
