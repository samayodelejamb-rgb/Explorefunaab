"""Two-tier caching and CDN Cache-Control helpers for high-latency networks."""

from django.core.cache import cache, caches
from django.core.cache.backends.base import InvalidCacheBackendError


def _get_hot_cache():
    try:
        return caches["hot"]
    except InvalidCacheBackendError:
        return None


def hot_get(key: str, *, hot_ttl: int = 20):
    """Check fast per-worker RAM cache first, then shared DatabaseCache."""
    hot = _get_hot_cache()
    if hot is not None:
        val = hot.get(key)
        if val is not None:
            return val
    val = cache.get(key)
    if val is not None and hot is not None:
        hot.set(key, val, timeout=hot_ttl)
    return val


def hot_set(key: str, value, *, hot_ttl: int = 20, db_ttl: int = 1800) -> None:
    """Populate both fast per-worker RAM cache and shared DatabaseCache."""
    cache.set(key, value, timeout=db_ttl)
    hot = _get_hot_cache()
    if hot is not None:
        hot.set(key, value, timeout=hot_ttl)


def hot_delete(key: str) -> None:
    """Invalidate a cached key from both RAM and shared cache layers."""
    cache.delete(key)
    hot = _get_hot_cache()
    if hot is not None:
        hot.delete(key)


def apply_public_cache(response, *, max_age: int = 60, s_maxage: int = 300, swr: int = 1800):
    """Attach CDN/edge and browser Cache-Control headers on successful read responses."""
    if 200 <= getattr(response, "status_code", 500) < 300:
        response["Cache-Control"] = (
            f"public, max-age={max_age}, s-maxage={s_maxage}, stale-while-revalidate={swr}"
        )
    return response


class PublicCacheMixin:
    """Apply Cache-Control headers automatically and bypass anon read throttling on public GET/HEAD reads."""

    cache_max_age = 60
    cache_s_maxage = 300
    cache_swr = 1800

    def get_throttles(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return []
        return super().get_throttles()

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if request.method in ("GET", "HEAD"):
            apply_public_cache(
                response,
                max_age=self.cache_max_age,
                s_maxage=self.cache_s_maxage,
                swr=self.cache_swr,
            )
        return response
