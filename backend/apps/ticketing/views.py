from django.conf import settings
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


def ticketing_disabled_response():
    return Response(
        {
            "success": False,
            "error": {
                "code": "FEATURE_DISABLED",
                "message": "Event ticketing is not enabled yet.",
            },
        },
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


class TicketListPlaceholderView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        if not settings.FEATURES.get("ticketing"):
            return ticketing_disabled_response()
        return Response({"tickets": []})


class TicketCheckoutPlaceholderView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        return ticketing_disabled_response()


class PaymentWebhookPlaceholderView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        return ticketing_disabled_response()
