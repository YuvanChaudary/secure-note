import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

# For testing, we read from env vars. We will also add this to docker-compose / .env later
SMTP_EMAIL = os.getenv("SMTP_EMAIL", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")

def send_security_alert_email(to_email: str, username: str, ip_address: str):
    subject = "Security Alert: Failed Login Attempt"
    body = f"Hello {username},\n\nWe detected a failed login attempt to your SecureNote account from IP: {ip_address}.\n\nIf this was not you, please consider resetting your password by choosing 'Forgot Password' on the login page."
    _send_email(to_email, subject, body)

def send_recovery_code_email(to_email: str, code: str):
    subject = "SecureNote: Password Recovery Code"
    body = f"Hello,\n\nYour 6-digit password recovery code is: {code}\n\nDo not share this code with anyone."
    _send_email(to_email, subject, body)

def _send_email(to_email: str, subject: str, body: str):
    if not SMTP_EMAIL or not SMTP_PASSWORD:
        print(f"\n[MOCK EMAIL] To: {to_email} | Subject: {subject}\nBody:\n{body}\n(Set SMTP_EMAIL and SMTP_PASSWORD to send real emails)\n")
        return

    msg = MIMEMultipart()
    msg['From'] = SMTP_EMAIL
    msg['To'] = to_email
    msg['Subject'] = subject

    msg.attach(MIMEText(body, 'plain'))

    try:
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(SMTP_EMAIL, SMTP_PASSWORD)
        text = msg.as_string()
        server.sendmail(SMTP_EMAIL, to_email, text)
        server.quit()
        print(f"[EMAIL SUCCESS] Sent to {to_email}")
    except Exception as e:
        print(f"[EMAIL ERROR] Failed to send email to {to_email}. Error: {e}")
