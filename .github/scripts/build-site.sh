#!/usr/bin/env bash
set -euo pipefail

SOURCE_URL="https://buingockhanh990.github.io/dienlanh/"
target="${1:?Thiếu địa chỉ trang}"
out="${2:?Thiếu thư mục đầu ra}"

# GitHub có thể trả về http khi chưa bật Enforce HTTPS; canonical luôn dùng https.
target="https://${target#*://}"
target="${target%/}/"

mkdir -p "$out"
cp -r -- *.html css js img fonts favicon.svg og-image.jpg robots.txt sitemap.xml "$out/"
find "$out" -type f \( -name '*.html' -o -name '*.xml' -o -name '*.txt' \) \
  -exec sed -i "s|${SOURCE_URL}|${target}|g" {} +

echo "Đã dựng trang cho ${target}"
