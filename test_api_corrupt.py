import requests
import os

image_id = "5cb78b8b-a98a-42a1-a5a6-80beebebef1c.jpg" # 1024 bytes
url = f"http://127.0.0.1:5000/api/diagnose/{image_id}"

try:
    print(f"Testing diagnosis for {image_id}...")
    response = requests.get(url, timeout=30)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.json()}")
except Exception as e:
    print(f"Error: {e}")
