
from datetime import datetime, timedelta, timezone
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization
import ipaddress
import os

def load_server_host():
    """Load SERVER_HOST from .env file"""
    server_host = "127.0.0.1"  # Default
    if os.path.exists(".env"):
        with open(".env", "r") as f:
            for line in f:
                line = line.strip()
                if line.startswith("SERVER_HOST="):
                    server_host = line.split("=", 1)[1].strip()
                    break
    return server_host

def generate_self_signed_cert():
    # Load SERVER_HOST from .env
    server_host = load_server_host()
    print(f"Generating certificate for SERVER_HOST: {server_host}")
    
    # Generate private key
    key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )

    # Generate certificate
    subject = issuer = x509.Name([
        x509.NameAttribute(NameOID.COUNTRY_NAME, u"US"),
        x509.NameAttribute(NameOID.STATE_OR_PROVINCE_NAME, u"California"),
        x509.NameAttribute(NameOID.LOCALITY_NAME, u"San Francisco"),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, u"DepSafe"),
        x509.NameAttribute(NameOID.COMMON_NAME, u"localhost"),
    ])

    # Build Subject Alternative Names dynamically
    san_list = [x509.DNSName(u"localhost")]
    
    # Add localhost IP
    san_list.append(x509.IPAddress(ipaddress.IPv4Address(u"127.0.0.1")))
    
    # Add SERVER_HOST if it's an IP address
    if server_host != "0.0.0.0" and server_host != "127.0.0.1":
        try:
            # Try to parse as IP address
            ip = ipaddress.IPv4Address(server_host)
            san_list.append(x509.IPAddress(ip))
            print(f"  Added IP address: {server_host}")
        except ValueError:
            # If not an IP, treat as DNS name
            san_list.append(x509.DNSName(server_host))
            print(f"  Added DNS name: {server_host}")

    cert = x509.CertificateBuilder().subject_name(
        subject
    ).issuer_name(
        issuer
    ).public_key(
        key.public_key()
    ).serial_number(
        x509.random_serial_number()
    ).not_valid_before(
        datetime.now(timezone.utc)
    ).not_valid_after(
        # 10 years expiry
        datetime.now(timezone.utc) + timedelta(days=3650)
    ).add_extension(
        x509.SubjectAlternativeName(san_list),
        critical=False,
    ).sign(key, hashes.SHA256())

    # Ensure certs dir exists
    if not os.path.exists("certs"):
        os.makedirs("certs")

    # Write key
    with open("certs/key.pem", "wb") as f:
        f.write(key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.TraditionalOpenSSL,
            encryption_algorithm=serialization.NoEncryption(),
        ))

    # Write cert
    with open("certs/cert.pem", "wb") as f:
        f.write(cert.public_bytes(serialization.Encoding.PEM))

    print("✅ Certificates generated in certs/ directory")

if __name__ == "__main__":
    generate_self_signed_cert()
