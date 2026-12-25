#!/usr/bin/env bash
# Kéo mã mới từ repo gốc vào repo của khách. Giữ nguyên wrangler.toml (id kho dữ liệu) và thư mục .github của khách.
# Dùng: scripts/cap-nhat.sh <địa-chỉ-repo-gốc>
set -u
UPSTREAM="${1:?thiếu địa chỉ repo gốc}"
git remote remove upstream 2>/dev/null || true
git remote add upstream "$UPSTREAM"
git fetch upstream main || { echo "Không tải được bản gốc"; exit 1; }
git merge upstream/main --allow-unrelated-histories --no-commit --no-ff -X theirs >/dev/null 2>&1 || true
# Trả lại các tệp riêng của khách
git checkout HEAD -- wrangler.toml 2>/dev/null || true
git checkout HEAD -- .github 2>/dev/null || true
# Lịch đăng nhập sẵn 8h30 (từ bản 1.3.0) nằm trong wrangler.toml; tệp của khách được giữ nguyên nên thêm lịch vào nếu còn thiếu.
if [ -f wrangler.toml ] && ! grep -q '^\[triggers\]' wrangler.toml; then
  printf '\n# Đăng nhập sẵn trước phiên giao dịch (01:30 UTC = 8h30 giờ Việt Nam, thứ Hai đến thứ Sáu). Chỉ chạy khi bật ở tab Nâng cao.\n[triggers]\ncrons = ["30 1 * * 1-5"]\n' >> wrangler.toml
fi
git add -A
if [ ! -f "$(git rev-parse --git-dir)/MERGE_HEAD" ] && git diff --cached --quiet; then
  echo "Bạn đang dùng bản mới nhất, không có gì để cập nhật."
  exit 0
fi
git commit -q -m "Cập nhật bot từ bản gốc" || { echo "Không tạo được bản cập nhật"; exit 1; }
git push origin HEAD
