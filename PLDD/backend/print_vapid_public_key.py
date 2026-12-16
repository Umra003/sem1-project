import base64
from cryptography.hazmat.primitives import serialization

with open("vapid_private.pem", "rb") as file:
    private_key = serialization.load_pem_private_key(
        file.read(),
        password=None
    )

public_bytes = private_key.public_key().public_bytes(
    encoding=serialization.Encoding.X962,
    format=serialization.PublicFormat.UncompressedPoint
)

public_key = base64.urlsafe_b64encode(public_bytes).rstrip(b"=").decode("ascii")

print("\nYOUR PUBLIC VAPID KEY:\n")
print(public_key)