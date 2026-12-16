import json

import pandas as pd

from export import export
from indikator import baca_config
from ingest import DataBersih
from validate_output import validate


def data_kecil() -> DataBersih:
    nama = "Pemda Kabupaten Batang"
    tender = pd.DataFrame(
        [
            {
                "ocid": f"x-{i}",
                "nama_paket": f"Paket {i}",
                "pemda": nama,
                "tipe": "kabupaten",
                "hps": 1000,
                "nilai": 900,
                "tahun": 2023,
            }
            for i in range(12)
        ]
    )
    kontrak = pd.DataFrame(
        [
            {
                "ocid": f"x-{i}",
                "pemda": nama,
                "vendor_kunci": f"CV{i % 3}",
                "vendor_nama": f"CV {i % 3}",
                "nilai": 900,
                "tahun": 2023,
            }
            for i in range(12)
        ]
    )
    return DataBersih(tender, kontrak, pd.DataFrame(), {}, [])


def test_hasil_export_lolos_validasi_dan_deterministik(tmp_path):
    satu, dua = tmp_path / "satu", tmp_path / "dua"
    export(data_kecil(), satu, baca_config())
    export(data_kecil(), dua, baca_config())
    assert validate(satu) == []
    for berkas in satu.rglob("*.json"):
        assert berkas.read_bytes() == (dua / berkas.relative_to(satu)).read_bytes()


def test_detail_vendor_deskriptif(tmp_path):
    export(data_kecil(), tmp_path, baca_config())
    vendor = json.loads((tmp_path / "vendor" / "vd-0001.json").read_text(encoding="utf-8"))
    assert vendor["n_kontrak"] == 4
    assert vendor["total_nilai"] == 3600
    assert vendor["rasio_rata_rata"] == 0.9
    assert "skor" not in vendor and "tingkat" not in vendor


def data_dua_tahun() -> DataBersih:
    data = data_kecil()
    data.tender.loc[:5, "tahun"] = 2022
    data.kontrak.loc[:5, "tahun"] = 2022
    return data


def test_ringkasan_per_tahun_dan_meta(tmp_path):
    export(data_dua_tahun(), tmp_path, baca_config())
    meta = json.loads((tmp_path / "meta.json").read_text(encoding="utf-8"))
    detail = json.loads((tmp_path / "agency" / "ag-0001.json").read_text(encoding="utf-8"))
    assert meta["tahun"] == [2022, 2023]
    assert detail["per_tahun"] == [
        {"tahun": 2022, "n": 6, "nilai": 5400},
        {"tahun": 2023, "n": 6, "nilai": 5400},
    ]
    assert validate(tmp_path) == []
