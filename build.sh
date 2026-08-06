#!/usr/bin/env bash
set -euo pipefail

if [ $# -ne 1 ]; then
    echo "Usage: $0 <version>"
    echo "Example: $0 0.1.3"
    echo ""
    echo "Env vars:"
    echo "  PLATFORM=linux/amd64   целевая платформа (по умолчанию linux/amd64 — под сервер)"
    echo "  PUSH=1                 пушить в registry вместо загрузки в локальный docker"
    exit 1
fi

VERSION="$1"
PLATFORM="${PLATFORM:-linux/amd64}"
IMAGE="cp0x/pi-uniswap-interface"

# Одна платформа за раз: параллельная сборка amd64+arm64 удваивает нагрузку и под
# эмуляцией фактически подвешивает билд. --load кладёт образ в локальный docker
# (для single-platform это работает даже под эмуляцией); PUSH=1 — пушит в registry.
OUTPUT="--load"
if [ "${PUSH:-0}" = "1" ]; then
    OUTPUT="--push"
fi

echo "Building $IMAGE:$VERSION for $PLATFORM ($OUTPUT)..."

if [ "$PLATFORM" = "linux/amd64" ] && [ "$(uname -m)" = "arm64" ]; then
    echo "⚠️  amd64 на Apple Silicon собирается через QEMU-эмуляцию — это медленно (десятки минут)."
    echo "    Для реальной скорости собирай на самом amd64-сервере или в CI с amd64-раннером."
fi

docker buildx build \
  --platform "$PLATFORM" \
  --build-arg VITE_APP_BASE_NAME=/ \
  -t "$IMAGE:$VERSION" \
  --push \
  .

if [ "${PUSH:-0}" = "1" ]; then
    echo "✅ Собрано и запушено: $IMAGE:$VERSION"
else
    echo "✅ Собрано и загружено в локальный docker: $IMAGE:$VERSION"
fi
