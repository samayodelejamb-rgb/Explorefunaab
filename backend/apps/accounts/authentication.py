from functools import lru_cache
import logging
import jwt
from jwt import PyJWKClient
from django.conf import settings
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from apps.accounts.models import UserProfile

logger = logging.getLogger(__name__)


@lru_cache(maxsize=4)
def get_jwks_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=3600, timeout=8)


class NeonJWTAuthentication(BaseAuthentication):
    """Verifies Neon Auth EdDSA (Ed25519) Bearer JWTs against NEON_AUTH_JWKS_URL."""

    keyword = "Bearer"

    def authenticate_header(self, request):
        return self.keyword

    def authenticate(self, request):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith(f"{self.keyword} "):
            return None

        if not settings.NEON_AUTH_JWKS_URL:
            raise AuthenticationFailed("Neon Auth JWKS URL is not configured on the server.")

        token = auth_header[len(self.keyword) + 1 :].strip()
        if not token:
            raise AuthenticationFailed("Empty Bearer token.")

        try:
            jwks_client = get_jwks_client(settings.NEON_AUTH_JWKS_URL)
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["EdDSA"],
                issuer=settings.NEON_AUTH_ISSUER or None,
                options={
                    "verify_aud": False,
                    "verify_iss": bool(settings.NEON_AUTH_ISSUER),
                    "require": ["sub", "exp"],
                },
            )
        except jwt.ExpiredSignatureError:
            raise AuthenticationFailed("Session token expired. Refresh and retry.")
        except jwt.InvalidTokenError as exc:
            raise AuthenticationFailed(f"Invalid authentication token: {exc}")
        except (jwt.PyJWTError, ValueError, OSError) as exc:
            logger.warning("Neon JWT verification error: %s", exc)
            raise AuthenticationFailed(f"Authentication verification error: {exc}")

        auth_user_id = payload["sub"]
        email = (payload.get("email") or "").lower().strip()

        profile = UserProfile.objects.filter(auth_user_id=auth_user_id).first()
        if profile is None:
            profile, _ = UserProfile.objects.get_or_create(
                auth_user_id=auth_user_id,
                defaults={
                    "email": email or f"{auth_user_id}@pending.local",
                    "full_name": payload.get("name") or (email.split("@")[0] if email else "FUNAAB User"),
                    "role": UserProfile.Role.STUDENT,
                    "status": UserProfile.Status.ACTIVE,
                },
            )

        if profile.status == UserProfile.Status.SUSPENDED:
            raise AuthenticationFailed("This account has been suspended by an administrator.")

        return (profile, payload)
