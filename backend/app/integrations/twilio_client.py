"""Twilio SMS client for critical alert notifications."""

import structlog
from twilio.rest import Client

from app.core.config import get_settings

logger = structlog.get_logger()


def send_sms(to: str, message: str) -> str | None:
    """Send SMS via Twilio. Returns message SID or None on failure."""
    settings = get_settings()
    if not settings.twilio_account_sid:
        logger.warning("twilio_not_configured", message="SMS skipped — Twilio not configured")
        return None

    try:
        client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
        msg = client.messages.create(
            body=message,
            from_=settings.twilio_from_number,
            to=to,
        )
        logger.info("sms_sent", to=to, sid=msg.sid)
        return msg.sid
    except Exception as e:
        logger.error("sms_failed", to=to, error=str(e))
        return None
