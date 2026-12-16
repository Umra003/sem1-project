
from py_vapid import Vapid
from py_vapid.utils import b64urlencode
from cryptography.hazmat.primitives import serialization

# Generate a new VAPID key pair
vapid = Vapid()
vapid.generate_keys()

# Save the private key securely
with open("vapid_private.pem", "wb") as file:
    file.write(vapid.private_pem())

# Generate the public application server key
public_bytes = vapid.public_key.public_bytes(
    encoding=serialization.Encoding.X962,
    format=serialization.PublicFormat.UncompressedPoint
)

# b64urlencode already returns a string
application_server_key = b64urlencode(public_bytes)

print("\nVAPID keys generated successfully!")
print("\nYOUR PUBLIC APPLICATION SERVER KEY:")
print(application_server_key)

print("\nPrivate key saved in vapid_private.pem")
print("Do not share your private key.")
