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
