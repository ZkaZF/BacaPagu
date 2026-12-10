"""Cek file sensitif, pola secret, ukuran file, dan kata terlarang pada teks UI."""

import re
import subprocess
import sys
from pathlib import Path

MAX_BYTES = 8 * 1024 * 1024
SENSITIVE = re.compile(r"(^|/)(\.env(\..+)?|id_rsa|id_ed25519|.+\.(pem|key|p12))$")
SECRET = re.compile(
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}|"
    r"github_pat_[A-Za-z0-9_]{40,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{32,}"
)
BANNED = re.compile(
    r"\b(korupsi|curang|mark[- ]up|tersangka|bersalah|penipu|merugikan negara|"
    r"menggelapkan|kolusi|nepotisme)\b",
    re.IGNORECASE,
)
# Hanya teks buatan tim. Data sumber di web/public/data tidak diperiksa.
UI_PATHS = ("web/app/", "web/components/", "web/lib/", "web/src/", "data-pipeline/config/")
UI_EXT = {".ts", ".tsx", ".js", ".jsx", ".md", ".mdx", ".json", ".yaml", ".yml"}


def main() -> int:
    out = subprocess.run(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        capture_output=True,
        check=True,
    ).stdout.decode()
    errors = []
    for name in filter(None, out.split("\0")):
        path = Path(name)
        if not path.is_file():
            continue
        if SENSITIVE.search(name) and not name.endswith(".env.example"):
            errors.append(f"{name}: file sensitif")
        if path.stat().st_size > MAX_BYTES:
            errors.append(f"{name}: File > 8 MB")
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        check_copy = name.startswith(UI_PATHS) and path.suffix in UI_EXT
        for number, line in enumerate(text.splitlines(), 1):
            if SECRET.search(line):
                errors.append(f"{name}:{number}: pola secret")
            if check_copy and "copy-lint-ignore" not in line and (m := BANNED.search(line)):
                errors.append(f"{name}:{number}: copy-lint, kata terlarang '{m.group(0)}'")
    for error in errors:
        print(f"::error::{error}")
    print(f"hygiene: {len(errors)} masalah")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
