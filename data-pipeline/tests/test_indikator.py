import pandas as pd

from indikator import baca_config, hitung_indikator, skor_instansi

CONFIG = baca_config()


def contoh(jumlah: int, dekat: int, besar: int):
    """Buat data: `dekat` tender mendekati HPS, `besar` tender dimenangkan satu vendor."""
    tender = pd.DataFrame(
        {"nilai": [100 if i < dekat else 80 for i in range(jumlah)], "hps": [100] * jumlah}
    )
    kontrak = pd.DataFrame(
        {
            "ocid": [f"t-{i}" for i in range(jumlah)],
            "vendor_kunci": ["A" if i < besar else f"V{i}" for i in range(jumlah)],
            "nilai": [100] * jumlah,
        }
    )
    return tender, kontrak


def test_kasus_normal():
    indikator = hitung_indikator(*contoh(20, dekat=6, besar=6), CONFIG)
    assert indikator["konsentrasi"]["nilai"] == 0.3
    assert indikator["rasio_hps"]["nilai"] == 0.3
    assert skor_instansi(indikator, CONFIG) == (19, "rendah")


def test_sampel_kurang():
    indikator = hitung_indikator(*contoh(3, dekat=3, besar=3), CONFIG)
    assert indikator["konsentrasi"]["status"] == "sampel_kurang"
    assert indikator["rasio_hps"]["status"] == "sampel_kurang"
    assert skor_instansi(indikator, CONFIG) == (None, None)


def test_data_tidak_tersedia():
    indikator = hitung_indikator(*contoh(20, dekat=0, besar=1), CONFIG)
    assert indikator["peserta_tunggal"]["status"] == "data_tidak_tersedia"
    assert indikator["bawah_ambang"]["nilai"] is None
