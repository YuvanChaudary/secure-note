import pyotp
import qrcode
from io import BytesIO
import base64

def generate_mfa_secret() -> tuple:
    """
    Generate TOTP secret and QR code.
    Returns: (secret, qr_code_base64)
    """
    secret = pyotp.random_base32()
    totp = pyotp.TOTP(secret)
    
    # Generate QR code
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(totp.provisioning_uri(name='SecureNote', issuer_name='SecureNote'))
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffered = BytesIO()
    img.save(buffered, format="PNG")
    qr_code_base64 = base64.b64encode(buffered.getvalue()).decode()
    
    return secret, qr_code_base64

def verify_totp(secret: str, token: str) -> bool:
    """
    Verify TOTP token.
    """
    totp = pyotp.TOTP(secret)
    return totp.verify(token, valid_window=1)
