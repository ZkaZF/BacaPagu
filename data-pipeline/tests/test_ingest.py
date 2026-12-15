import pandas as pd

from ingest import bersihkan, cari_nama_mirip, daftar_pemda, kunci_vendor, tanggal_janggal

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
