# shellcheck shell=bash
# Sourced after .env is loaded (by dev.sh and with-env.sh). Keeps the app's
# API address in step with this Mac's network address, which changes with
# the Wi-Fi.
#
# When EXPO_PUBLIC_LOOPI_API_URL is `lan`, or names a home-network address
# (10.x, 172.16–31.x, 192.168.x), its host becomes this Mac's current
# address, keeping the port, and the API listens on every interface so a
# phone on the same Wi-Fi reaches it. Empty (this Mac: the simulator and
# emulator) or any other host is left as it is.

lan_address() {
  local iface
  iface=$(route -n get default 2>/dev/null | awk '/interface:/ { print $2 }')
  [ -n "$iface" ] && ipconfig getifaddr "$iface" 2>/dev/null
}

resolve_api_url() {
  local url=${EXPO_PUBLIC_LOOPI_API_URL:-}
  local api_port=${LOOPI_HTTP_ADDR:-127.0.0.1:8080}
  api_port=${api_port##*:}
  local port=$api_port

  if [ "$url" = lan ]; then
    :
  elif [[ "$url" =~ ^https?://(10\.[0-9.]+|192\.168\.[0-9.]+|172\.(1[6-9]|2[0-9]|3[01])\.[0-9.]+)(:([0-9]+))?/?$ ]]; then
    port=${BASH_REMATCH[4]:-$api_port}
  else
    return 0
  fi

  local ip
  ip=$(lan_address || true)
  if [ -z "$ip" ]; then
    echo "No network connection: the app uses this Mac (127.0.0.1), so only the simulator reaches the API." >&2
    export EXPO_PUBLIC_LOOPI_API_URL="http://127.0.0.1:$port"
    return 0
  fi
  export EXPO_PUBLIC_LOOPI_API_URL="http://$ip:$port"
  # A phone can't reach an API that listens on 127.0.0.1 only.
  case "${LOOPI_HTTP_ADDR:-}" in
    127.0.0.1:* | localhost:* | "") export LOOPI_HTTP_ADDR="0.0.0.0:$api_port" ;;
  esac
}

resolve_api_url
