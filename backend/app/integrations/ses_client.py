"""AWS SES email client for notifications."""

import structlog
import boto3

from app.core.config import get_settings

logger = structlog.get_logger()


def send_email(to: str, subject: str, body_html: str) -> str | None:
    """Send email via AWS SES. Returns message ID or None on failure."""
    settings = get_settings()
    try:
        client = boto3.client(
            "ses",
            aws_access_key_id=settings.aws_access_key_id,
            aws_secret_access_key=settings.aws_secret_access_key,
            region_name=settings.aws_region,
        )
        response = client.send_email(
            Source=settings.ses_from_email,
            Destination={"ToAddresses": [to]},
            Message={
                "Subject": {"Data": subject},
                "Body": {"Html": {"Data": body_html}},
            },
        )
        message_id = response["MessageId"]
        logger.info("email_sent", to=to, message_id=message_id)
        return message_id
    except Exception as e:
        logger.error("email_failed", to=to, error=str(e))
        return None
