"""
backend/app/services/payment_service.py

Payment abstraction layer supporting:
  - SANDBOX mode: deterministic mock order/verify flow (no external calls)
  - LIVE mode  : Razorpay UPI integration (requires RAZORPAY_KEY_ID/SECRET in .env)

Switch between modes via PAYMENT_MODE env var.

To add a different gateway (PayU, PhonePe) later:
  1. Implement create_gateway_order() and verify_gateway_payment() for that gateway.
  2. Set PAYMENT_MODE=your_gateway.
  3. No route changes required.
"""

import uuid
import hmac
import hashlib
import logging
from datetime import datetime

from app.config import settings

logger = logging.getLogger(__name__)

# ── Sandbox helpers ───────────────────────────────────────────────────────────

def _sandbox_create_order(amount: float, order_ref: str) -> dict:
    """Simulate gateway order creation. Returns a mock gateway response."""
    gateway_order_id = f"mock_ord_{uuid.uuid4().hex[:12]}"
    logger.info(f"[SANDBOX] Created order {gateway_order_id} for ₹{amount}")
    return {
        "gateway_order_id": gateway_order_id,
        "amount": amount,
        "currency": "INR",
        "is_sandbox": True,
        "key_id": "rzp_test_sandbox_mock",  # frontend uses this to init Razorpay SDK
    }


def _sandbox_verify_payment(
    gateway_order_id: str,
    gateway_payment_id: str | None,
    simulate_status: str | None,
) -> dict:
    """Simulate payment verification. simulate_status controls the outcome."""
    status = simulate_status or "success"   # default to success in sandbox
    if gateway_payment_id is None:
        gateway_payment_id = f"mock_pay_{uuid.uuid4().hex[:12]}"
    logger.info(f"[SANDBOX] Verified payment {gateway_payment_id} → {status}")
    return {
        "verified": status == "success",
        "status": status,
        "gateway_payment_id": gateway_payment_id,
        "failure_reason": None if status == "success" else "Simulated failure",
    }


# ── Live Razorpay helpers ─────────────────────────────────────────────────────

def _razorpay_create_order(amount: float, order_ref: str) -> dict:
    try:
        import razorpay
        client = razorpay.Client(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
        )
        order = client.order.create({
            "amount": int(amount * 100),   # Razorpay expects paise
            "currency": "INR",
            "receipt": order_ref,
            "payment_capture": 1,
        })
        return {
            "gateway_order_id": order["id"],
            "amount": amount,
            "currency": "INR",
            "is_sandbox": False,
            "key_id": settings.RAZORPAY_KEY_ID,
        }
    except ImportError:
        raise RuntimeError("Install razorpay: pip install razorpay")


def _razorpay_verify_payment(
    gateway_order_id: str,
    gateway_payment_id: str | None,
    razorpay_signature: str | None = None,
    **kwargs,
) -> dict:
    """
    Verify Razorpay payment signature.
    razorpay_signature is sent by frontend after payment.
    """
    if not gateway_payment_id or not razorpay_signature:
        return {"verified": False, "status": "failed",
                "failure_reason": "Missing payment_id or signature"}
    try:
        import razorpay
        client = razorpay.Client(
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
        )
        params = {
            "razorpay_order_id":   gateway_order_id,
            "razorpay_payment_id": gateway_payment_id,
            "razorpay_signature":  razorpay_signature,
        }
        client.utility.verify_payment_signature(params)
        return {
            "verified": True,
            "status": "success",
            "gateway_payment_id": gateway_payment_id,
            "failure_reason": None,
        }
    except Exception as e:
        return {"verified": False, "status": "failed", "failure_reason": str(e)}


# ── Public API ────────────────────────────────────────────────────────────────

def create_payment_order(amount: float, order_ref: str) -> dict:
    """
    Create a payment order via the configured gateway.
    Returns dict with gateway_order_id, amount, currency, key_id, is_sandbox.
    """
    if settings.PAYMENT_MODE == "live":
        return _razorpay_create_order(amount, order_ref)
    return _sandbox_create_order(amount, order_ref)


def verify_payment(
    gateway_order_id: str,
    gateway_payment_id: str | None = None,
    simulate_status: str | None = None,
    razorpay_signature: str | None = None,
) -> dict:
    """
    Verify payment status.
    Returns dict with verified (bool), status, gateway_payment_id, failure_reason.
    """
    if settings.PAYMENT_MODE == "live":
        return _razorpay_verify_payment(
            gateway_order_id, gateway_payment_id, razorpay_signature
        )
    return _sandbox_verify_payment(gateway_order_id, gateway_payment_id, simulate_status)
