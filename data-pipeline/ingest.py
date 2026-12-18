"""Baca CSV OCDS mentah lalu hasilkan data bersih (T-06)."""

import math
import re
from dataclasses import dataclass
from pathlib import Path

import pandas as pd
from rapidfuzz import fuzz

# Toleransi saat membandingkan HPS dengan pagu RUP (0,1%)
TOLERANSI_PAGU = 1.001
# Batas kemiripan nama untuk dicek manual (tidak digabung otomatis)
BATAS_MIRIP = 92
# Data OCDS Opentender valid sejak 2008; tanggal lebih awal (mis. 1970-01-01) dianggap janggal
TAHUN_MINIMAL = 2008
# Bentuk badan usaha yang dipindahkan ke depan nama
BENTUK_USAHA = ("PT", "CV", "UD", "PD", "FA")
SINGKATAN_TETAP = {*BENTUK_USAHA, "I", "II", "III", "IV", "V", "VI"}

KABUPATEN = """Cilacap Banyumas Purbalingga Banjarnegara Kebumen Purworejo Wonosobo Magelang
Boyolali Klaten Sukoharjo Wonogiri Karanganyar Sragen Grobogan Blora Rembang Pati Kudus Jepara
Demak Semarang Temanggung Kendal Batang Pekalongan Pemalang Tegal Brebes""".split()
KOTA = "Magelang Surakarta Salatiga Semarang Pekalongan Tegal".split()


def daftar_pemda() -> dict[str, tuple[str, str]]:
    """Peta buyer_name ke (nama tampilan, tipe) untuk 36 pemda Jawa Tengah."""
    pemda = {"Pemerintah Daerah Provinsi Jawa Tengah": ("Pemda Provinsi Jawa Tengah", "provinsi")}
    for nama in KABUPATEN:
        pemda[f"Pemerintah Daerah Kabupaten {nama}"] = (f"Pemda Kabupaten {nama}", "kabupaten")
    for nama in KOTA:
        pemda[f"Pemerintah Daerah Kota {nama}"] = (f"Pemda Kota {nama}", "kota")
    return pemda


def tanggal_janggal(teks) -> bool:
    """Tanggal mulai tender sebelum TAHUN_MINIMAL. Tanggal kosong tidak dianggap janggal."""
    tanggal = pd.to_datetime(teks, errors="coerce", utc=True)
    return not pd.isna(tanggal) and tanggal.year < TAHUN_MINIMAL


def bulatkan(nilai: float) -> int:
    """Bulatkan rupiah ke integer (setengah ke atas)."""
    return math.floor(nilai + 0.5)


def normalisasi_nama(nama: str) -> str:
    """Samakan penulisan: huruf besar, tanpa tanda baca, bentuk usaha di depan."""
    teks = re.sub(r"[^A-Z0-9]+", " ", nama.upper()).strip()
    # "P T" (dari "P.T.") dan "C V" (dari "C.V.") disatukan lagi
    teks = re.sub(r"\bP T\b", "PT", teks)
    teks = re.sub(r"\bC V\b", "CV", teks)
    kata = teks.split()
    for bentuk in BENTUK_USAHA:
        if bentuk in kata and len(kata) > 1:
            kata.remove(bentuk)
            return f"{bentuk} {' '.join(kata)}"
    return " ".join(kata)


def kunci_vendor(nama: str) -> str:
    """Kunci penggabungan: hanya beda spasi/tanda baca yang dianggap vendor sama."""
    return normalisasi_nama(nama).replace(" ", "")


def cari_nama_mirip(nama_nama: list[str]) -> list[tuple[str, str]]:
    """Pasangan nama yang mirip tetapi TIDAK digabung, untuk dicek manual."""
    bersih = sorted({normalisasi_nama(nama) for nama in nama_nama})
    pasangan = []
    for i, pertama in enumerate(bersih):
        for kedua in bersih[i + 1 :]:
            if pertama.split()[0] != kedua.split()[0]:
                continue
            if fuzz.ratio(pertama, kedua) >= BATAS_MIRIP:
                pasangan.append((pertama, kedua))
    return pasangan


@dataclass
class DataBersih:
    tender: pd.DataFrame  # satu baris per tender
    kontrak: pd.DataFrame  # satu baris per (tender, vendor)
    dibuang: pd.DataFrame  # tender yang dikeluarkan beserta alasannya
    digabung: dict[str, list[str]]  # nama tampilan -> variasi penulisan
    mirip: list[tuple[str, str]]


def pagu_per_tender(main: pd.DataFrame, relasi: pd.DataFrame) -> pd.Series:
    """Pagu RUP untuk tender yang tertaut ke tepat satu rencana."""
    rencana = main[["ocid", "planning_budget_amount_amount"]].dropna()
    relasi = relasi[relasi["relationship"] == "planning"]
    relasi = relasi[~relasi["main_ocid"].duplicated(keep=False)]
    gabung = relasi.merge(rencana, left_on="identifier", right_on="ocid")
    return gabung.set_index("main_ocid")["planning_budget_amount_amount"]


def rapikan_nama_vendor(nama: str) -> str:
    """Samakan kapitalisasi nama tampilan vendor agar konsisten."""
    teks = " ".join(nama.split())
    teks = re.sub(r"\b(PT|CV|UD|PD|FA)\.(\s+|$)", r"\1\2", teks, flags=re.IGNORECASE)
    hasil = []
    for kata in teks.split():
        bersih = kata.strip(".,")
        atas = bersih.upper()
        if atas in SINGKATAN_TETAP:
            hasil.append(kata.upper().rstrip(".") if atas in BENTUK_USAHA else atas)
        elif atas == "TBK":
            hasil.append("Tbk")
        elif kata.isupper() or kata.islower():
            hasil.append(kata.capitalize())
        else:
            hasil.append(kata)
    return " ".join(hasil)


def cek_duplikat_nama_paket(tender: pd.DataFrame) -> list[dict]:
    """Catat nama paket yang persis sama dalam (pemda, tahun) dengan ocid berbeda."""
    if tender.empty or "nama_paket" not in tender.columns:
        return []
    df = tender[["ocid", "pemda", "tahun", "nama_paket"]].copy()
    df["kunci_paket"] = df["nama_paket"].astype(str).str.strip().str.lower()
    duplikat = []
    for (pemda, tahun, _), kelompok in df.groupby(["pemda", "tahun", "kunci_paket"]):
        ocids = sorted(kelompok["ocid"].astype(str).unique())
        if len(ocids) > 1:
            duplikat.append(
                {
                    "pemda": str(pemda),
                    "tahun": int(tahun),
                    "nama_paket": str(kelompok["nama_paket"].iloc[0]),
                    "jumlah": len(ocids),
                    "ocid": ocids,
                }
            )
    return sorted(duplikat, key=lambda item: (item["pemda"], item["tahun"], item["nama_paket"]))


def pilih_nama_tampilan(kontrak: pd.DataFrame) -> tuple[dict[str, str], dict[str, list[str]]]:
    """Nama tampilan = penulisan paling sering yang dirapikan kapitalisasinya."""
    nama_tampilan, digabung = {}, {}
    for kunci, kelompok in kontrak.groupby("vendor_kunci"):
        hitung = kelompok["nama_asli"].value_counts()
        # Penulisan huruf kecil semua hanya dipakai bila tidak ada pilihan lain
        terpilih = sorted(hitung.index, key=lambda nama: (nama.islower(), -hitung[nama], nama))[0]
        nama_tampilan[kunci] = rapikan_nama_vendor(terpilih)
        if len(hitung) > 1:
            digabung[nama_tampilan[kunci]] = sorted(hitung.index)
    return nama_tampilan, digabung


def bersihkan(
    main: pd.DataFrame,
    awards: pd.DataFrame,
    pemasok: pd.DataFrame,
    relasi: pd.DataFrame,
    tahun: int,
) -> DataBersih:
    pemda = daftar_pemda()
    pagu = pagu_per_tender(main, relasi)
    nilai_kontrak = awards.groupby("main_ocid")["value_amount"].sum(min_count=1)
    daftar_pemasok = {
        ocid: sorted(kelompok["name"].dropna()) for ocid, kelompok in pemasok.groupby("main_ocid")
    }

    pilihan = main[(main["tender_status"] == "complete") & main["buyer_name"].isin(list(pemda))]

    baris_tender, baris_kontrak, baris_dibuang = [], [], []
    for baris in pilihan.sort_values("ocid").itertuples(index=False):
        hps = baris.tender_minValue_amount
        nilai = nilai_kontrak.get(baris.ocid)
        vendor = daftar_pemasok.get(baris.ocid, [])

        alasan = None
        if tanggal_janggal(getattr(baris, "tender_tenderPeriod_startDate", None)):
            alasan = "tanggal mulai tender janggal"
        elif pd.isna(hps) or hps <= 0:
            alasan = "HPS kosong atau nol"
        elif pd.isna(nilai) or nilai <= 0:
            alasan = "nilai kontrak kosong atau nol"
        elif not vendor:
            alasan = "pemenang kosong"
        elif baris.ocid in pagu.index and pagu[baris.ocid] > 0:
            if hps > pagu[baris.ocid] * TOLERANSI_PAGU:
                alasan = "HPS di atas pagu RUP"
        if alasan:
            baris_dibuang.append(
                {"ocid": baris.ocid, "buyer_name": baris.buyer_name, "alasan": alasan}
            )
            continue

        nilai = bulatkan(nilai)
        baris_tender.append(
            {
                "ocid": baris.ocid,
                "kode": baris.ocid.rsplit("-", 1)[-1],
                "nama_paket": str(baris.tender_title),
                "pemda": pemda[baris.buyer_name][0],
                "tipe": pemda[baris.buyer_name][1],
                "hps": bulatkan(hps),
                "nilai": nilai,
                "tahun": tahun,
            }
        )
        # Lebih dari satu pemenang: nilai dibagi rata, sisa rupiah ke vendor pertama
        bagian, sisa = divmod(nilai, len(vendor))
        for urutan, nama in enumerate(vendor):
            baris_kontrak.append(
                {
                    "ocid": baris.ocid,
                    "pemda": pemda[baris.buyer_name][0],
                    "vendor_kunci": kunci_vendor(nama),
                    "nama_asli": nama,
                    "nilai": bagian + (sisa if urutan == 0 else 0),
                    "tahun": tahun,
                }
            )

    tender = pd.DataFrame(baris_tender)
    kontrak = pd.DataFrame(baris_kontrak)

    nama_tampilan, digabung = pilih_nama_tampilan(kontrak)
    kontrak["vendor_nama"] = kontrak["vendor_kunci"].map(nama_tampilan)

    return DataBersih(
        tender=tender,
        kontrak=kontrak,
        dibuang=pd.DataFrame(baris_dibuang, columns=["ocid", "buyer_name", "alasan"]),
        digabung=digabung,
        mirip=cari_nama_mirip(list(nama_tampilan.values())),
    )


# Kolom yang wajib ada di setiap berkas tahunan (nama asli di CSV Opentender)
KOLOM_WAJIB = {
    "main.csv": ["ocid", "tender_status", "buyer_name", "tender_title", "tender_minValue_amount"],
    "awards.csv": ["main_ocid", "value_amount"],
    "awards_suppliers.csv": ["main_ocid", "name"],
}
# Pagu RUP hanya untuk pengecekan "HPS di atas pagu"; tahun 2019 tidak memilikinya
KOLOM_PAGU = "planning_budget_amount_amount"
KOLOM_RELASI = ["main_ocid", "identifier", "relationship"]


def periksa_berkas(folder: Path) -> list[str]:
    """Pastikan berkas dan kolom wajib ada. Kembalikan peringatan untuk data opsional."""
    masalah = []
    for nama_berkas, kolom_wajib in KOLOM_WAJIB.items():
        jalur = folder / nama_berkas
        if not jalur.is_file():
            masalah.append(f"{nama_berkas}: berkas tidak ada")
            continue
        kolom_ada = set(pd.read_csv(jalur, nrows=0).columns)
        hilang = [kolom for kolom in kolom_wajib if kolom not in kolom_ada]
        if hilang:
            masalah.append(f"{nama_berkas}: kolom tidak ada: {', '.join(hilang)}")
    if masalah:
        rincian = "; ".join(masalah)
        raise ValueError(f"Berkas {folder} belum sesuai: {rincian}. Jalankan audit_kolom.py dulu.")

    peringatan = []
    if KOLOM_PAGU not in set(pd.read_csv(folder / "main.csv", nrows=0).columns):
        peringatan.append("kolom pagu RUP tidak ada")
    if not (folder / "relatedProcesses.csv").is_file():
        peringatan.append("relatedProcesses.csv tidak ada")
    return peringatan


def baca_folder(folder: Path, tahun: int) -> DataBersih:
    peringatan = periksa_berkas(folder)
    if peringatan:
        print(f"  Peringatan {tahun}: {'; '.join(peringatan)}. Pengecekan HPS vs pagu dilewati.")
    main = pd.read_csv(folder / "main.csv", low_memory=False)
    if KOLOM_PAGU not in main.columns:
        main[KOLOM_PAGU] = float("nan")
    jalur_relasi = folder / "relatedProcesses.csv"
    if jalur_relasi.is_file():
        relasi = pd.read_csv(jalur_relasi)
    else:
        relasi = pd.DataFrame(columns=KOLOM_RELASI)
    return bersihkan(
        main=main,
        awards=pd.read_csv(folder / "awards.csv"),
        pemasok=pd.read_csv(folder / "awards_suppliers.csv"),
        relasi=relasi,
        tahun=tahun,
    )


def gabung_tahun(daftar: list[DataBersih]) -> DataBersih:
    """Gabungkan hasil per tahun. Tender dengan ocid yang sama hanya dipakai sekali.

    Urutan `daftar` menentukan pemenangnya: yang dipertahankan adalah ocid dari berkas yang
    dibaca lebih dulu. `export.TAHUN_DATA` membaca 2019, 2020, ..., 2023, jadi bila ocid yang sama
    muncul di dua berkas, tahun yang lebih awal dipakai. Irisan 2023 sudah diverifikasi utuh
    (3.154 paket, Rp4.685.945.684.584), jadi urutan tidak perlu dibalik (docs/DATA_NOTES.md §8).
    """
    daftar_tender, daftar_kontrak, daftar_dibuang = [], [], []
    sudah_ada: set[str] = set()
    for data in daftar:
        ganda = data.tender["ocid"].isin(sudah_ada)
        daftar_dibuang.append(data.dibuang)
        daftar_dibuang.append(
            pd.DataFrame(
                {
                    "ocid": data.tender.loc[ganda, "ocid"],
                    "buyer_name": data.tender.loc[ganda, "pemda"],
                    "alasan": "ocid sama muncul di berkas tahun lain",
                }
            )
        )
        daftar_tender.append(data.tender[~ganda])
        daftar_kontrak.append(data.kontrak[~data.kontrak["ocid"].isin(sudah_ada)])
        sudah_ada.update(data.tender["ocid"])

    tender = pd.concat(daftar_tender, ignore_index=True)
    kontrak = pd.concat(daftar_kontrak, ignore_index=True)
    # Nama vendor disatukan lagi di seluruh tahun agar satu penyedia = satu ID
    nama_tampilan, digabung = pilih_nama_tampilan(kontrak)
    kontrak["vendor_nama"] = kontrak["vendor_kunci"].map(nama_tampilan)
    return DataBersih(
        tender=tender,
        kontrak=kontrak,
        dibuang=pd.concat(daftar_dibuang, ignore_index=True),
        digabung=digabung,
        mirip=cari_nama_mirip(list(nama_tampilan.values())),
    )


def baca_banyak_tahun(folder_dasar: Path, daftar_tahun: tuple[int, ...]) -> DataBersih:
    """Baca folder raw/<tahun> untuk setiap tahun, lalu gabungkan."""
    hasil = []
    for tahun in daftar_tahun:
        print(f"Membaca tahun {tahun} ...")
        hasil.append(baca_folder(folder_dasar / str(tahun), tahun))
    return gabung_tahun(hasil)
