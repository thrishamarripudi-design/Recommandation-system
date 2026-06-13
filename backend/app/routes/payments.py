"""
backend/app/routes/payments.py
Order creation, payment verification, transaction history.
"""

import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth.jwt_handler import get_current_user
from app.database import get_db
from app.models.models import User, Order, Payment, OrderStatus, PaymentStatus, Product
from app.schemas.schemas import (
    OrderCreateRequest, OrderResponse,
    PaymentVerifyRequest, PaymentStatusResponse, TransactionHistoryResponse
)
from app.services.payment_service import create_payment_order, verify_payment

router = APIRouter()


@router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(
    payload: OrderCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new order and initialise a payment with the gateway."""
    # Validate product exists
    product = db.query(Product).filter(Product.product_id == payload.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    order_ref = f"ORD-{uuid.uuid4().hex[:10].upper()}"

    # Call gateway (sandbox or live)
    gw = create_payment_order(amount=payload.amount, order_ref=order_ref)

    # Persist order
    order = Order(
        user_id=current_user.id,
        order_ref=order_ref,
        product_id=payload.product_id,
        product_title=product.product_title,
        amount=payload.amount,
        status=OrderStatus.PENDING,
    )
    db.add(order)
    db.flush()

    payment = Payment(
        order_id=order.id,
        gateway_order_id=gw["gateway_order_id"],
        upi_vpa=payload.upi_vpa,
        amount=payload.amount,
        status=PaymentStatus.INITIATED,
        is_sandbox=gw["is_sandbox"],
    )
    db.add(payment)
    db.commit()

    return OrderResponse(
        order_ref=order_ref,
        gateway_order_id=gw["gateway_order_id"],
        amount=payload.amount,
        currency=gw["currency"],
        status=OrderStatus.PENDING.value,
        is_sandbox=gw["is_sandbox"],
    )


@router.post("/verify", response_model=PaymentStatusResponse)
def verify_payment_status(
    payload: PaymentVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Verify payment with gateway and update order status."""
    order = db.query(Order).filter(
        Order.order_ref == payload.order_ref,
        Order.user_id == current_user.id
    ).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    payment = order.payment
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")

    result = verify_payment(
        gateway_order_id=payment.gateway_order_id,
        gateway_payment_id=payload.gateway_payment_id,
        simulate_status=payload.simulate_status,
    )

    # Update payment record
    payment.gateway_payment_id = result.get("gateway_payment_id")
    payment.status = (
        PaymentStatus.SUCCESS if result["verified"] else
        PaymentStatus.PENDING  if result["status"] == "pending" else
        PaymentStatus.FAILED
    )
    payment.failure_reason = result.get("failure_reason")

    order.status = (
        OrderStatus.PAID     if result["verified"] else
        OrderStatus.PENDING  if result["status"] == "pending" else
        OrderStatus.FAILED
    )
    db.commit()
    db.refresh(order)

    return PaymentStatusResponse(
        order_ref=order.order_ref,
        status=order.status.value,
        amount=order.amount,
        product_id=order.product_id,
        product_title=order.product_title,
        created_at=order.created_at,
        payment_status=payment.status.value,
    )


@router.get("/history", response_model=TransactionHistoryResponse)
def transaction_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    transactions = [
        PaymentStatusResponse(
            order_ref=o.order_ref,
            status=o.status.value,
            amount=o.amount,
            product_id=o.product_id,
            product_title=o.product_title,
            created_at=o.created_at,
            payment_status=o.payment.status.value if o.payment else None,
        )
        for o in orders
    ]
    return TransactionHistoryResponse(total=len(transactions), transactions=transactions)
