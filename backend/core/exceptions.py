from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return response

    detail = response.data
    if isinstance(detail, dict) and "detail" in detail:
        message = str(detail["detail"])
    elif isinstance(detail, dict):
        first_val = next(iter(detail.values()), "Validation error.")
        message = str(first_val[0] if isinstance(first_val, list) else first_val)
    elif isinstance(detail, list) and detail:
        message = str(detail[0])
    else:
        message = "Request failed."

    response.data = {
        "success": False,
        "error": {
            "code": getattr(exc, "default_code", "error"),
            "message": message,
            "details": detail if isinstance(detail, dict) else None,
        },
    }
    return response
