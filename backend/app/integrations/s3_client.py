"""AWS S3 client for medical report storage."""

from functools import lru_cache

import boto3

from app.core.config import get_settings


@lru_cache
def get_s3_client():
    settings = get_settings()
    return boto3.client(
        "s3",
        aws_access_key_id=settings.aws_access_key_id,
        aws_secret_access_key=settings.aws_secret_access_key,
        region_name=settings.aws_region,
    )


def upload_file(file_bytes: bytes, key: str, content_type: str = "application/pdf") -> str:
    """Upload file to S3 and return the key."""
    settings = get_settings()
    client = get_s3_client()
    client.put_object(
        Bucket=settings.aws_s3_bucket,
        Key=key,
        Body=file_bytes,
        ContentType=content_type,
        ServerSideEncryption="AES256",
    )
    return key


def generate_presigned_url(key: str, expires_in: int = 3600) -> str:
    """Generate a presigned URL for report download."""
    settings = get_settings()
    client = get_s3_client()
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.aws_s3_bucket, "Key": key},
        ExpiresIn=expires_in,
    )
