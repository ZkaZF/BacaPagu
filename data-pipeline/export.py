"""Jalankan seluruh pipeline dan tulis web/public/data/*.json.

Pakai: python export.py
"""

import json
from pathlib import Path

import pandas as pd

from graf import susun_graf
from indikator import baca_config, hitung_indikator, skor_instansi
from ingest import DataBersih, baca_banyak_tahun

DASAR = Path(__file__).parent
FOLDER_MENTAH = DASAR / "raw"
FOLDER_HASIL = DASAR.parent / "web" / "public" / "data"
# Tahun yang dibaca dari raw/<tahun>. Data 2024-2025 hampir kosong (docs/DATA_NOTES.md §1)
TAHUN_DATA = (2019, 2020, 2021, 2022, 2023)
# Indikator, skor, tingkat, dan penanda dominan graf hanya dihitung dari tahun ini (keputusan PM
# di PR #27: hanya 2023 yang pagu RUP-nya lengkap dan sudah diaudit ke LPSE). Ringkasan lain
# (n_paket, total_nilai, per_tahun, top_vendor, paket_terbesar, graf) tetap mencakup 2019-2023.
TAHUN_FOKUS = 2023
# Ditulis tetap agar hasil pipeline deterministik; ubah saat data diperbarui
VERSI_DATA = "2026-12-17"
JUMLAH_TERATAS = 5
# FR-05: 10 paket terbesar per instansi dan vendor
JUMLAH_PAKET = 10
# FR-06: halaman vendor untuk vendor di graf atau dengan minimal 3 kontrak
MIN_KONTRAK_VENDOR = 3


def tulis_json(path: Path, isi) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    teks = json.dumps(isi, ensure_ascii=False, indent=2) + "\n"
    path.write_text(teks, encoding="utf-8", newline="\n")


def beri_id(data: DataBersih):
    """ID stabil: diurutkan menurut nama pemda dan kunci vendor."""
    pemda = sorted(data.tender["pemda"].unique())
    id_pemda = {nama: f"ag-{i:04d}" for i, nama in enumerate(pemda, start=1)}
    vendor = sorted(data.kontrak["vendor_kunci"].unique())
    id_vendor = {kunci: f"vd-{i:04d}" for i, kunci in enumerate(vendor, start=1)}

    kontrak = data.kontrak.copy()
    kontrak["agency_id"] = kontrak["pemda"].map(id_pemda)
    kontrak["vendor_id"] = kontrak["vendor_kunci"].map(id_vendor)
    return id_pemda, kontrak


def susun_per_tahun(tender: pd.DataFrame) -> list[dict]:
    """Jumlah paket dan total nilai per tahun, diurutkan dari tahun terlama."""
    ringkasan = tender.groupby("tahun").agg(n=("ocid", "count"), nilai=("nilai", "sum"))
    return [
        {"tahun": int(tahun), "n": int(baris.n), "nilai": int(baris.nilai)}
        for tahun, baris in ringkasan.sort_index().iterrows()
    ]


def vendor_dominan_fokus(
    tender_fokus: pd.DataFrame, milik_fokus: pd.DataFrame, aturan: dict
) -> set[str]:
    """Vendor yang memegang porsi nilai tahun fokus >= ambang dominan (konsentrasi.lo).

    Aturannya sama dengan penanda `dominan` di graf (graf.py), termasuk syarat sampel minimal.
    """
    total_fokus = int(tender_fokus["nilai"].sum())
    if len(tender_fokus) < aturan["n_min"] or total_fokus <= 0:
        return set()
    nilai_vendor = milik_fokus.groupby("vendor_id")["nilai"].sum()
    return {
        vendor_id
        for vendor_id, nilai in nilai_vendor.items()
        if int(nilai) / total_fokus >= aturan["lo"]
    }


def ambil_id_tender(baris) -> str | None:
    """Ambil kode tender dari kolom kode atau bagian akhir ocid."""
    kode = getattr(baris, "kode", None)
    if kode is not None and not pd.isna(kode) and str(kode).strip():
        return str(kode).strip()
    ocid = getattr(baris, "ocid", None)
    if ocid is not None and not pd.isna(ocid) and str(ocid).strip():
        return str(ocid).strip().rsplit("-", 1)[-1]
    return None


def ambil_url_sumber(baris) -> str | None:
    """Ambil URL sumber resmi bila tersedia dan berawalan http(s)."""
    url = getattr(baris, "url_sumber", None)
    if isinstance(url, str):
        teks = url.strip()
        if teks.startswith(("http://", "https://")):
            return teks
    return None


def susun_instansi(data: DataBersih, config: dict, tahun_fokus: int = TAHUN_FOKUS):
    id_pemda, kontrak = beri_id(data)
    daftar, vendor_wajib = [], set()

    for nama, agency_id in id_pemda.items():
        tender = data.tender[data.tender["pemda"] == nama]
        milik = kontrak[kontrak["agency_id"] == agency_id]
        total = int(tender["nilai"].sum())
        # Indikator dan skor hanya dari tahun fokus; n_paket, total_nilai, per_tahun,
        # top_vendor, dan paket_terbesar di bawah tetap memakai seluruh tahun.
        tender_fokus = tender[tender["tahun"] == tahun_fokus]
        milik_fokus = milik[milik["tahun"] == tahun_fokus]
        indikator = hitung_indikator(tender_fokus, milik_fokus, config)
        skor, tingkat = skor_instansi(indikator, config)

        per_vendor = milik.groupby("vendor_id").agg(nilai=("nilai", "sum"), n=("ocid", "nunique"))
        per_vendor = per_vendor.reset_index().sort_values(
            ["nilai", "vendor_id"], ascending=[False, True]
        )
        top_vendor = [
            {
                "vendor_id": baris.vendor_id,
                "nilai": int(baris.nilai),
                "porsi": round(baris.nilai / total, 4),
                "n": int(baris.n),
            }
            for baris in per_vendor.head(JUMLAH_TERATAS).itertuples()
        ]

        terbesar = tender.sort_values(["nilai", "ocid"], ascending=[False, True])
        paket_terbesar = []
        for baris in terbesar.head(JUMLAH_PAKET).itertuples():
            pemenang = milik[milik["ocid"] == baris.ocid].sort_values("vendor_id")
            item_paket = {
                "nama": baris.nama_paket,
                "vendor_id": pemenang["vendor_id"].iloc[0],
                "nilai": int(baris.nilai),
                "tahun": int(baris.tahun),
            }
            id_tender = ambil_id_tender(baris)
            if id_tender:
                item_paket["id_tender"] = id_tender
            url_sumber = ambil_url_sumber(baris)
            if url_sumber:
                item_paket["url_sumber"] = url_sumber
            paket_terbesar.append(item_paket)

        vendor_wajib.update(item["vendor_id"] for item in top_vendor)
        vendor_wajib.update(item["vendor_id"] for item in paket_terbesar)
        # Vendor dominan tahun fokus harus ada di graf walau kecil secara lintas tahun
        vendor_wajib.update(vendor_dominan_fokus(tender_fokus, milik_fokus, config["konsentrasi"]))

        daftar.append(
            {
                "id": agency_id,
                "nama": nama,
                "tipe": tender["tipe"].iloc[0],
                "wilayah": "Jawa Tengah",
                "n_paket": len(tender),
                "total_nilai": total,
                "skor": skor,
                "tingkat": tingkat,
                "indikator": indikator,
                "top_vendor": top_vendor,
                "per_tahun": susun_per_tahun(tender),
                "paket_terbesar": paket_terbesar,
            }
        )
    return daftar, kontrak, vendor_wajib


def susun_vendor(data: DataBersih, di_graf: set[str]) -> list[dict]:
    """Detail vendor, hanya deskriptif (tanpa skor atau label)."""
    _, kontrak = beri_id(data)
    tender = data.tender.set_index("ocid")
    kontrak["nama_paket"] = kontrak["ocid"].map(tender["nama_paket"])
    kontrak["rasio"] = kontrak["ocid"].map(tender["nilai"] / tender["hps"])
    if "kode" in tender.columns:
        kontrak["kode"] = kontrak["ocid"].map(tender["kode"])
    if "url_sumber" in tender.columns:
        kontrak["url_sumber"] = kontrak["ocid"].map(tender["url_sumber"])

    daftar = []
    for vendor_id, milik in kontrak.groupby("vendor_id"):
        n_kontrak = int(milik["ocid"].nunique())
        if vendor_id not in di_graf and n_kontrak < MIN_KONTRAK_VENDOR:
            continue
        urut = milik.sort_values(["nilai", "ocid"], ascending=[False, True])
        instansi = [
            {
                "agency_id": agency_id,
                "n": int(kelompok["ocid"].nunique()),
                "nilai": int(kelompok["nilai"].sum()),
            }
            for agency_id, kelompok in milik.groupby("agency_id")
        ]
        paket_terbesar = []
        for baris in urut.head(JUMLAH_PAKET).itertuples():
            item_paket = {
                "nama": baris.nama_paket,
                "agency_id": baris.agency_id,
                "nilai": int(baris.nilai),
                "tahun": int(baris.tahun),
            }
            id_tender = ambil_id_tender(baris)
            if id_tender:
                item_paket["id_tender"] = id_tender
            url_sumber = ambil_url_sumber(baris)
            if url_sumber:
                item_paket["url_sumber"] = url_sumber
            paket_terbesar.append(item_paket)
        daftar.append(
            {
                "id": vendor_id,
                "nama": milik["vendor_nama"].iloc[0],
                "n_kontrak": n_kontrak,
                "total_nilai": int(milik["nilai"].sum()),
                "rasio_rata_rata": round(float(milik["rasio"].mean()), 4),
                "instansi": sorted(instansi, key=lambda i: (-i["nilai"], i["agency_id"])),
                "paket_terbesar": paket_terbesar,
            }
        )
    return daftar


def export(data: DataBersih, folder: Path, config: dict, tahun_fokus: int = TAHUN_FOKUS) -> dict:
    instansi, kontrak, vendor_wajib = susun_instansi(data, config, tahun_fokus)
    meta = {
        "versi_data": VERSI_DATA,
        "sumber": "Opentender.net (ICW/LKPP) — OCDS, lisensi ODbL",
        "tahun": sorted(int(tahun) for tahun in data.tender["tahun"].unique()),
        "tahun_fokus": int(tahun_fokus),
        "cakupan": "Jawa Tengah",
        "n_paket": len(data.tender),
        "total_nilai": int(data.tender["nilai"].sum()),
        "n_instansi": len(instansi),
        "versi_metodologi": "1.0",
    }
    ringkas = ["id", "nama", "tipe", "wilayah", "n_paket", "total_nilai", "skor", "tingkat"]

    # Hapus detail lama (termasuk data "Contoh") sebelum menulis yang baru
    for lama in [*(folder / "agency").glob("*.json"), *(folder / "vendor").glob("*.json")]:
        lama.unlink()

    tulis_json(folder / "meta.json", meta)
    tulis_json(folder / "agencies.json", [{k: item[k] for k in ringkas} for item in instansi])
    for item in instansi:
        tulis_json(folder / "agency" / f"{item['id']}.json", item)
    graf = susun_graf(
        instansi,
        kontrak,
        vendor_wajib,
        ambang_dominan=config["konsentrasi"]["lo"],
        minimal_kontrak=config["konsentrasi"]["n_min"],
        tahun_fokus=tahun_fokus,
    )
    tulis_json(folder / "graph.json", graf)
    di_graf = {node["id"] for node in graf["nodes"] if node["type"] == "vendor"}
    for item in susun_vendor(data, di_graf):
        tulis_json(folder / "vendor" / f"{item['id']}.json", item)
    return meta


def main() -> None:
    data = baca_banyak_tahun(FOLDER_MENTAH, TAHUN_DATA)
    meta = export(data, FOLDER_HASIL, baca_config())
    print(f"Tahun       : {meta['tahun']}")
    print(f"Instansi    : {meta['n_instansi']}")
    print(f"Paket       : {meta['n_paket']}")
    print(f"Total nilai : {meta['total_nilai']:,}")
    print(f"Dibuang     : {data.dibuang['alasan'].value_counts().to_dict()}")
    print(f"Nama digabung: {len(data.digabung)}, nama mirip (cek manual): {len(data.mirip)}")


if __name__ == "__main__":
    main()
