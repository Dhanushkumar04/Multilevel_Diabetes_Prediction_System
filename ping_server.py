import urllib.request
import time
import socket

urls = [
    "http://127.0.0.1:8000/",
    "http://localhost:8000/",
]

for url in urls:
    print(f"Pinging {url}...")
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=3) as response:
            print(f"Success! Status: {response.status}, Output: {response.read().decode('utf-8')}")
    except Exception as e:
        print(f"Failed to connect to {url}. Error: {e}")

print("Checking what is bound to 8000...")
sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
result = sock.connect_ex(('127.0.0.1', 8000))
print(f"Port 8000 Open (0 = Yes): {result}")
sock.close()
