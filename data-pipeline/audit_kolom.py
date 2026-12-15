"""Audit kolom OCDS (T-04): seberapa terisi kolom yang dibutuhkan indikator I1-I3.

Pakai:
    python audit_kolom.py raw/main.csv
    python audit_kolom.py raw/                      # semua .csv/.json/.jsonl di folder
    python audit_kolom.py raw/2025.json --max-baris 50000
    python audit_kolom.py raw/main.csv --top buyer/address/region

Skrip ini hanya MELAPORKAN nama kolom asli dan persentase terisinya. Tidak ada nilai yang
diisi atau diperkirakan (AGENTS.md: dilarang mengarang). Pola di POLA_KOLOM mengikuti jalur
standar OCDS; selalu cocokkan hasilnya dengan nama kolom di data nyata sebelum dipakai.
"""

import argparse
import csv
import gzip
import json
import re
import sys
from collections import Counter
from collections.abc import Iterable, Iterator
from dataclasses import dataclass, field
from pathlib import Path

POLA_KOLOM = {
    # tender/minvalue/amount BELUM terbukti HPS; hanya kandidat, konfirmasi ke sumber data.
    "pagu_hps": [
        r"^planning/budget/amount/amount$",
        r"^tender/(min)?value/amount$",
        r"hps|pagu",
    ],
    "nilai_kontrak": [r"^awards/value/amount$", r"^contracts/value/amount$"],
    "pemenang": [r"^awards/suppliers/(name|id)$"],
    "jumlah_peserta": [r"^tender/numberoftenderers$", r"^tender/tenderers/(name|id)$"],
    "instansi": [r"^buyer/(name|id)$"],
    "wilayah": [r"region|province|provinsi|locality|kabupaten|kota"],
    "tanggal": [
        r"^date$",
        r"^tender/tenderperiod/startdate$",
        r"^awards/date$",
        r"^contracts/datesigned$",
    ],
    "kategori": [r"^tender/(mainprocurementcategory|procurementmethod)$"],
}

TERPAKAI_I1_I3 = {
    "I1 konsentrasi": ["nilai_kontrak", "pemenang", "instansi"],
    "I2 rasio HPS": ["pagu_hps", "nilai_kontrak", "instansi"],
    "I3 peserta tunggal": ["jumlah_peserta", "instansi"],
}

SUFIKS = {".csv", ".json", ".jsonl"}


@dataclass
class Hasil:
    n_baris: int = 0
    terisi: Counter = field(default_factory=Counter)
    nol_negatif: Counter = field(default_factory=Counter)
    nama_asli: dict[str, str] = field(default_factory=dict)


def normalisasi_kolom(nama: str) -> str:
    """'/awards/0/value/amount' atau 'buyer_name' -> 'awards/value/amount' / 'buyer/name'."""
    bagian = re.split(r"[/._]", nama.strip().lower())
    return "/".join(p for p in bagian if p and not p.isdigit())


def terisi(nilai) -> bool:
    return nilai is not None and str(nilai).strip() not in ("", "[]", "{}")


def nol_atau_negatif(nilai) -> bool:
    try:
        return float(str(nilai).strip()) <= 0
    except ValueError:
        return False


def daun_json(obj, awalan: str = "") -> Iterator[tuple[str, object]]:
    """Ratakan JSON menjadi pasangan (jalur tanpa indeks, nilai daun)."""
    if isinstance(obj, dict):
        for kunci, nilai in obj.items():
            yield from daun_json(nilai, f"{awalan}/{kunci}" if awalan else str(kunci))
    elif isinstance(obj, list):
        for item in obj:
            yield from daun_json(item, awalan)
    else:
        yield awalan, obj


def catat_baris(hasil: Hasil, pasangan: Iterable[tuple[str, object]]) -> None:
    """Tambahkan satu baris. Satu kolom dihitung sekali per baris."""
    hasil.n_baris += 1
    ada: set[str] = set()
    nol: set[str] = set()
    for nama, nilai in pasangan:
        kunci = normalisasi_kolom(nama)
        hasil.nama_asli.setdefault(kunci, nama)
        if terisi(nilai):
            ada.add(kunci)
            if kunci.endswith("amount") and nol_atau_negatif(nilai):
                nol.add(kunci)
    hasil.terisi.update(ada)
    hasil.nol_negatif.update(nol)


def _buka(path: Path):
    if path.suffix == ".gz":
        return gzip.open(path, "rt", encoding="utf-8", newline="")
    return path.open(encoding="utf-8", newline="")


def _awalan_tabel(path: Path) -> str:
    """Tabel anak OCDS (awards_suppliers.csv) memakai nama file sebagai awalan kolom."""
    nama = path.name.removesuffix(".gz").removesuffix(".csv")
    return "" if nama == "main" else nama


def _jenis(path: Path) -> str:
    sufiks = [s for s in path.suffixes if s != ".gz"]
    return sufiks[-1] if sufiks else ""


def _naikkan_batas_kolom_csv() -> None:
    """Perbesar batas panjang kolom CSV.

    Di Windows, sys.maxsize melebihi tipe long C (32-bit) sehingga memicu OverflowError.
    Batasnya diturunkan bertahap sampai diterima.
    """
    batas = sys.maxsize
    while True:
        try:
            csv.field_size_limit(batas)
            return
        except OverflowError:
            batas //= 10


def baca_baris(path: Path, max_baris: int | None = None) -> Iterator[list[tuple[str, object]]]:
    """Hasilkan satu daftar pasangan (nama kolom, nilai) per baris/release."""
    jenis = _jenis(path)
    jumlah = 0

    def batas() -> bool:
        return max_baris is not None and jumlah >= max_baris

    with _buka(path) as fh:
        if jenis == ".csv":
            _naikkan_batas_kolom_csv()
            awalan = _awalan_tabel(path)
            for baris in csv.DictReader(fh):
                if batas():
                    return
                jumlah += 1
                yield [(f"{awalan}_{k}" if awalan else k, v) for k, v in baris.items()]
        elif jenis == ".jsonl":
            for garis in fh:
                if not garis.strip():
                    continue
                if batas():
                    return
                jumlah += 1
                yield list(daun_json(json.loads(garis)))
        elif jenis == ".json":
            data = json.load(fh)
            if isinstance(data, dict) and isinstance(data.get("releases"), list):
                data = data["releases"]
            for item in data if isinstance(data, list) else [data]:
                if batas():
                    return
                jumlah += 1
                yield list(daun_json(item))
        else:
            raise ValueError(f"Format tidak didukung: {path.name}")


def audit(path: Path, max_baris: int | None = None) -> Hasil:
    hasil = Hasil()
    for pasangan in baca_baris(path, max_baris):
        catat_baris(hasil, pasangan)
    return hasil


def kelompokkan(kolom: Iterable[str]) -> dict[str, list[str]]:
    """Cocokkan nama kolom ternormalisasi dengan POLA_KOLOM."""
    hasil: dict[str, list[str]] = {nama: [] for nama in POLA_KOLOM}
    for kunci in sorted(set(kolom)):
        for nama, pola in POLA_KOLOM.items():
            if any(re.search(p, kunci) for p in pola):
                hasil[nama].append(kunci)
    return hasil


def persen(bagian: int, total: int) -> str:
    return "-" if total == 0 else f"{100 * bagian / total:.1f}%"


def grup_hasil(hasil: Hasil) -> dict[str, list[str]]:
    return kelompokkan(hasil.terisi.keys() | hasil.nama_asli.keys())


def laporan(path: Path, hasil: Hasil) -> str:
    """Tabel kolom yang dikenali pada satu berkas (kelompok kosong tidak ditampilkan)."""
    baris = [f"### {path.name}", "", f"Jumlah baris dibaca: {hasil.n_baris:,}", ""]
    if hasil.n_baris == 0:
        return "\n".join(baris + ["Tidak ada baris."])
    baris += [
        "| Kelompok | Kolom (nama asli) | Terisi | Nilai <= 0 |",
        "|---|---|---|---|",
    ]
    ada = False
    for nama, kolom in grup_hasil(hasil).items():
        for kunci in kolom:
            ada = True
            n = hasil.terisi[kunci]
            nol = hasil.nol_negatif[kunci]
            baris.append(
                f"| {nama} | `{hasil.nama_asli[kunci]}` | {persen(n, hasil.n_baris)} "
                f"({n:,}) | {nol:,} |"
            )
    if not ada:
        baris.append("| (tidak ada kolom yang dikenali) | | | |")
    return "\n".join(baris)


def ringkasan(grup: dict[str, list[str]]) -> str:
    """Status per indikator dari gabungan semua berkas yang diaudit."""
    baris = [
        "### Ringkasan kolom per indikator (gabungan berkas yang diaudit)",
        "",
        "Kelompok yang belum ditemukan = `data_tidak_tersedia`. Jangan diperkirakan.",
        "",
    ]
    for indikator, perlu in TERPAKAI_I1_I3.items():
        hilang = [p for p in perlu if not grup[p]]
        status = "semua kelompok ada" if not hilang else "belum ada: " + ", ".join(hilang)
        baris.append(f"- {indikator}: {status}")
    tidak = [nama for nama, kolom in grup.items() if not kolom]
    baris.append(f"- Kelompok tanpa kolom sama sekali: {', '.join(tidak) if tidak else '-'}")
    return "\n".join(baris)


def nilai_teratas(path: Path, kolom: str, n: int = 15, max_baris: int | None = None) -> Counter:
    """Nilai paling sering muncul pada satu kolom (mis. untuk mencari Jawa Tengah)."""
    target = normalisasi_kolom(kolom)
    hitung: Counter = Counter()
    for pasangan in baca_baris(path, max_baris):
        ditemukan = {str(v).strip() for k, v in pasangan if normalisasi_kolom(k) == target}
        hitung.update(v for v in ditemukan if v)
    return Counter(dict(hitung.most_common(n)))


def daftar_berkas(path: Path) -> list[Path]:
    if path.is_dir():
        return sorted(p for p in path.iterdir() if p.is_file() and _jenis(p) in SUFIKS)
    return [path]


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Audit kolom OCDS untuk I1-I3 (T-04)")
    parser.add_argument("path", type=Path, help="berkas atau folder (mis. raw/)")
    parser.add_argument("--max-baris", type=int, default=None, help="batasi baris (uji cepat)")
    parser.add_argument("--top", metavar="KOLOM", help="tampilkan nilai teratas satu kolom")
    args = parser.parse_args(argv)

    berkas = daftar_berkas(args.path)
    if not berkas:
        print(f"Tidak ada .csv/.json/.jsonl di {args.path}")
        return 1
    gabungan: dict[str, list[str]] = {nama: [] for nama in POLA_KOLOM}
    for item in berkas:
        if args.top:
            print(f"### {item.name}: nilai teratas `{args.top}`")
            for nilai, jumlah in nilai_teratas(item, args.top, max_baris=args.max_baris).items():
                print(f"- {nilai}: {jumlah:,}")
        else:
            hasil = audit(item, args.max_baris)
            print(laporan(item, hasil))
            for nama, kolom in grup_hasil(hasil).items():
                gabungan[nama].extend(k for k in kolom if k not in gabungan[nama])
        print()
    if not args.top:
        print(ringkasan(gabungan))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
