"""Indikator I1-I3 dan skor instansi (PRD §9). Ambang dibaca dari config/indikator.yaml."""

import math
from pathlib import Path

import pandas as pd
import yaml

from validate_output import level

FILE_CONFIG = Path(__file__).parent / "config" / "indikator.yaml"


def baca_config(path: Path = FILE_CONFIG) -> dict:
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def tidak_tersedia() -> dict:
    return {"nilai": None, "skor": None, "n": 0, "status": "data_tidak_tersedia"}


def nilai_indikator(x: float, n: int, aturan: dict) -> dict:
    """Ubah nilai mentah x menjadi item indikator sesuai kontrak data."""
    if n < aturan["n_min"]:
        return {"nilai": None, "skor": None, "n": n, "status": "sampel_kurang"}
    skor = (x - aturan["lo"]) / (aturan["hi"] - aturan["lo"])
    skor = min(max(skor, 0.0), 1.0)
    return {"nilai": round(x, 4), "skor": round(skor, 4), "n": n, "status": "ok"}


def konsentrasi(kontrak: pd.DataFrame, aturan: dict) -> dict:
    """I1: porsi nilai kontrak terbesar yang dipegang satu vendor."""
    n = kontrak["ocid"].nunique()
    if n == 0:
        return nilai_indikator(0.0, 0, aturan)
    per_vendor = kontrak.groupby("vendor_kunci")["nilai"].sum()
    return nilai_indikator(float(per_vendor.max() / per_vendor.sum()), n, aturan)


def rasio_hps(tender: pd.DataFrame, aturan: dict) -> dict:
    """I2: porsi tender dengan nilai kontrak / HPS >= 0,99."""
    n = len(tender)
    if n == 0:
        return nilai_indikator(0.0, 0, aturan)
    dekat = (tender["nilai"] / tender["hps"]) >= aturan["rasio_dekat"]
    return nilai_indikator(float(dekat.mean()), n, aturan)


def hitung_indikator(tender: pd.DataFrame, kontrak: pd.DataFrame, config: dict) -> dict:
    return {
        "konsentrasi": (
            konsentrasi(kontrak, config["konsentrasi"])
            if config["konsentrasi"].get("aktif", True)
            else tidak_tersedia()
        ),
        "rasio_hps": (
            rasio_hps(tender, config["rasio_hps"])
            if config["rasio_hps"].get("aktif", True)
            else tidak_tersedia()
        ),
        # Berkas OCDS tidak memuat jumlah peserta (lihat docs/DATA_NOTES.md)
        "peserta_tunggal": tidak_tersedia(),
        # I4 nonaktif: butuh data non-tender dan ambang yang terverifikasi
        "bawah_ambang": tidak_tersedia(),
    }


def skor_instansi(indikator: dict, config: dict) -> tuple[int | None, str | None]:
    """Rata-rata berbobot 0-100, hanya dari indikator aktif dan berstatus ok."""
    total, total_bobot = 0.0, 0.0
    for nama, item in indikator.items():
        if item["status"] == "ok" and config[nama].get("aktif", True):
            total += config[nama]["bobot"] * item["skor"]
            total_bobot += config[nama]["bobot"]
    if total_bobot == 0:
        return None, None
    skor = math.floor(100 * total / total_bobot + 0.5)
    return skor, level(skor)
