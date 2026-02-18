import requests
import os

image_id = "04c840b3-4c5f-4cc4-8b3c-5172f0fbb19a.jpg" # From the list_dir earlier
url = f"http://127.0.0.1:5000/api/diagnose/{image_id}"

try:
    print(f"Testing diagnosis for {image_id}...")
    response = requests.get(url, timeout=30)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.json()}")
except Exception as e:
    print(f"Error: {e}")
