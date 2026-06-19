import time
from pyngrok import ngrok

ngrok.set_auth_token("3FDjntHLjNkIetRtCsizk7KEQ0G_2N4dTzavM9mJtzUiKmNch")
tunnel = ngrok.connect(5050)
print("URL:", tunnel.public_url, flush=True)

while True:
    time.sleep(60)
