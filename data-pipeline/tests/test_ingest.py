import pandas as pd
import pytest

from ingest import (
    DataBersih,
    baca_folder,
    bersihkan,
    cari_nama_mirip,
    cek_duplikat_nama_paket,
    daftar_pemda,
    gabung_tahun,
    kunci_vendor,
    periksa_berkas,
    rapikan_nama_vendor,
    tanggal_janggal,
)

BATANG = "Pemerintah Daerah Kabupaten Batang"


def tabel():
    """Empat tender buatan: normal, dua pemenang, HPS kosong, HPS di atas pagu."""
    kolom = ["ocid", "tender_status", "buyer_name", "tender_title", "tender_minValue_amount"]
    baris = [
        ["x-1", "complete", BATANG, "A", 100.0],
        ["x-2", "complete", BATANG, "B", 100.0],
        ["x-3", "complete", BATANG, "C", None],
        ["x-4", "complete", BATANG, "D", 200.0],
    ]
    main = pd.DataFrame(baris, columns=kolom)
    rencana = pd.DataFrame({"ocid": ["r-4"], "planning_budget_amount_amount": [100.0]})
    main = pd.concat([main, rencana], ignore_index=True)
    awards = pd.DataFrame(
        {"main_ocid": ["x-1", "x-2", "x-3", "x-4"], "value_amount": [90.4, 101.0, 90.0, 190.0]}
    )
    pemasok = pd.DataFrame(
        {
            "main_ocid": ["x-1", "x-2", "x-2", "x-3", "x-4"],
            "name": ["CV. Maju Jaya", "CV MAJU JAYA", "PT Lain", "CV A", "CV B"],
        }
    )
    relasi = pd.DataFrame(
        {"main_ocid": ["x-4"], "identifier": ["r-4"], "relationship": ["planning"]}
    )
    return main, awards, pemasok, relasi


def test_daftar_pemda_berisi_36():
    assert len(daftar_pemda()) == 36


def test_kunci_vendor_menyamakan_penulisan():
    assert kunci_vendor("CV. Maju Jaya") == kunci_vendor("MAJU  JAYA, C.V.")
    assert kunci_vendor("CV Maju Jaya") != kunci_vendor("PT Maju Jaya")


def test_nama_mirip_hanya_dicatat():
    assert cari_nama_mirip(["CV Sumber Rejeki Abadi", "CV Sumber Rezeki Abadi"])


def test_bersihkan_membuang_dan_membagi():
    data = bersihkan(*tabel(), tahun=2023)
    assert list(data.tender["ocid"]) == ["x-1", "x-2"]
    assert list(data.dibuang["alasan"]) == ["HPS kosong atau nol", "HPS di atas pagu RUP"]
    # 101 dibagi dua pemenang: 51 + 50
    assert list(data.kontrak[data.kontrak["ocid"] == "x-2"]["nilai"]) == [51, 50]
    assert data.kontrak["vendor_kunci"].nunique() == 2
    assert data.digabung


def test_tanggal_janggal():
    assert tanggal_janggal("1970-01-01T00:00:00.000000Z")
    assert not tanggal_janggal("2022-12-22T00:00:00.000000Z")
    assert not tanggal_janggal(None)  # tanggal kosong tidak dianggap janggal
    assert not tanggal_janggal(float("nan"))


def hasil_tahun(tahun: int, ocid: str, vendor: str, nama_asli: str) -> DataBersih:
    """Satu tender buatan untuk satu tahun."""
    tender = pd.DataFrame(
        [
            {
                "ocid": ocid,
                "nama_paket": "Paket",
                "pemda": "Pemda Kabupaten Batang",
                "tipe": "kabupaten",
                "hps": 100,
                "nilai": 90,
                "tahun": tahun,
            }
        ]
    )
    kontrak = pd.DataFrame(
        [
            {
                "ocid": ocid,
                "pemda": "Pemda Kabupaten Batang",
                "vendor_kunci": vendor,
                "nama_asli": nama_asli,
                "nilai": 90,
                "tahun": tahun,
            }
        ]
    )
    kosong = pd.DataFrame(columns=["ocid", "buyer_name", "alasan"])
    return DataBersih(tender, kontrak, kosong, {}, [])


def test_gabung_tahun_menyatukan_vendor_dan_membuang_ocid_ganda():
    data = gabung_tahun(
        [
            hasil_tahun(2022, "x-1", "CVMAJU", "CV. Maju"),
            hasil_tahun(2023, "x-2", "CVMAJU", "CV MAJU"),
            hasil_tahun(2023, "x-1", "CVMAJU", "CV. Maju"),
        ]
    )
    assert sorted(data.tender["ocid"]) == ["x-1", "x-2"]
    assert sorted(data.tender["tahun"]) == [2022, 2023]
    assert data.kontrak["vendor_nama"].nunique() == 1
    assert list(data.dibuang["alasan"]) == ["ocid sama muncul di berkas tahun lain"]


def test_periksa_berkas_melaporkan_kolom_yang_hilang(tmp_path):
    pd.DataFrame(columns=["ocid", "buyer_name"]).to_csv(tmp_path / "main.csv", index=False)
    with pytest.raises(ValueError) as galat:
        periksa_berkas(tmp_path)
    pesan = str(galat.value)
    assert "main.csv: kolom tidak ada" in pesan
    assert "awards.csv: berkas tidak ada" in pesan


def tulis_tahun_lama(folder):
    """Berkas tahun lama (mis. 2019): tanpa kolom pagu dan tanpa relatedProcesses.csv."""
    kolom = ["ocid", "tender_status", "buyer_name", "tender_title", "tender_minValue_amount"]
    baris = [["x-1", "complete", BATANG, "A", 100.0]]
    pd.DataFrame(baris, columns=kolom).to_csv(folder / "main.csv", index=False)
    pd.DataFrame({"main_ocid": ["x-1"], "value_amount": [90.0]}).to_csv(
        folder / "awards.csv", index=False
    )
    pd.DataFrame({"main_ocid": ["x-1"], "name": ["CV Uji"]}).to_csv(
        folder / "awards_suppliers.csv", index=False
    )


def test_pagu_dan_related_processes_opsional(tmp_path):
    tulis_tahun_lama(tmp_path)
    assert periksa_berkas(tmp_path) == [
        "kolom pagu RUP tidak ada",
        "relatedProcesses.csv tidak ada",
    ]
    data = baca_folder(tmp_path, 2019)
    assert list(data.tender["ocid"]) == ["x-1"]
    assert data.dibuang.empty


def test_rapikan_nama_vendor_menyamakan_kapitalisasi():
    assert rapikan_nama_vendor("CV. MAJU JAYA") == "CV Maju Jaya"
    assert rapikan_nama_vendor("pt. karya bersama tbk") == "PT Karya Bersama Tbk"
    assert rapikan_nama_vendor("CV Karya Mandiri") == "CV Karya Mandiri"


def test_cek_duplikat_nama_paket_menemukan_nama_ganda():
    tender = pd.DataFrame(
        [
            {"ocid": "x-1", "pemda": "Pemda A", "tahun": 2023, "nama_paket": "Rehab Jalan"},
            {"ocid": "x-2", "pemda": "Pemda A", "tahun": 2023, "nama_paket": "rehab jalan"},
            {"ocid": "x-3", "pemda": "Pemda A", "tahun": 2022, "nama_paket": "Rehab Jalan"},
        ]
    )
    duplikat = cek_duplikat_nama_paket(tender)
    assert len(duplikat) == 1
    assert duplikat[0]["ocid"] == ["x-1", "x-2"]
    assert duplikat[0]["jumlah"] == 2
