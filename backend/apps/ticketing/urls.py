from django.urls import path
from apps.ticketing.views import (
    PaymentWebhookPlaceholderView,
    TicketCheckoutPlaceholderView,
    TicketListPlaceholderView,
)

urlpatterns = [
    path("tickets/", TicketListPlaceholderView.as_view(), name="ticketing-tickets-placeholder"),
    path("checkout/", TicketCheckoutPlaceholderView.as_view(), name="ticketing-checkout-placeholder"),
    path("webhooks/payment/", PaymentWebhookPlaceholderView.as_view(), name="ticketing-webhook-placeholder"),
]
