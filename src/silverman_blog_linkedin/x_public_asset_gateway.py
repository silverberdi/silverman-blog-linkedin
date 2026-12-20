"""Read-only public gateway for Buffer-readable X image assets."""

from __future__ import annotations

import logging

from fastapi import FastAPI, HTTPException, Request
from starlette.responses import Response

from silverman_blog_linkedin.x_public_assets import (
    X_PUBLIC_ASSET_CONFIG_INVALID,
    fetch_x_public_asset,
)

LOGGER = logging.getLogger(__name__)

app = FastAPI(
    title="Silverman X Public Assets",
    description="Read-only public image gateway for generated X publication media.",
    version="0.1.0",
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "healthy", "service": "silverman-x-public-assets"}


@app.get("/x/{campaign_id}/{x_post_id}.png")
@app.head("/x/{campaign_id}/{x_post_id}.png")
def get_x_public_image(campaign_id: str, x_post_id: str, request: Request) -> Response:
    object_path = f"x/{campaign_id}/{x_post_id}.png"
    method = "HEAD" if request.method == "HEAD" else "GET"
    try:
        upstream = fetch_x_public_asset(object_path, method=method)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="asset_not_found") from exc
    except RuntimeError as exc:
        if str(exc) == X_PUBLIC_ASSET_CONFIG_INVALID:
            raise HTTPException(status_code=503, detail="asset_gateway_not_configured") from exc
        raise
    except Exception as exc:  # pragma: no cover - defensive network boundary.
        LOGGER.warning("x public asset gateway failed: %s", exc)
        raise HTTPException(status_code=502, detail="asset_gateway_upstream_failed") from exc

    if upstream.status_code == 404:
        raise HTTPException(status_code=404, detail="asset_not_found")
    if upstream.status_code < 200 or upstream.status_code >= 300:
        raise HTTPException(status_code=502, detail="asset_gateway_upstream_failed")

    headers = {
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
    }
    if method == "HEAD":
        return Response(status_code=200, headers=headers, media_type="image/png")
    return Response(
        content=upstream.content,
        status_code=200,
        headers=headers,
        media_type=upstream.headers.get("content-type") or "image/png",
    )
