import json

import pandas as pd

from export import export, susun_instansi
from graf import susun_graf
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
    assert meta["tahun_fokus"] == 2023
    assert detail["paket_terbesar"][0]["id_tender"]
    assert detail["per_tahun"] == [
        {"tahun": 2022, "n": 6, "nilai": 5400},
        {"tahun": 2023, "n": 6, "nilai": 5400},
    ]
    assert validate(tmp_path) == []


# --- Opsi B (keputusan PM, PR #27): indikator dan dominan dari TAHUN_FOKUS, ringkasan 2019-2023 ---


def data_multi_tahun(paket: list[tuple[int, str, int]]) -> DataBersih:
    """paket: (tahun, vendor, jumlah paket). Tiap paket bernilai 900 dengan HPS 1000."""
    nama = "Pemda Kabupaten Batang"
    tender, kontrak = [], []
    for tahun, vendor, jumlah in paket:
        for _ in range(jumlah):
            ocid = f"x-{len(tender)}"
            tender.append(
                {
                    "ocid": ocid,
                    "nama_paket": f"Paket {ocid}",
                    "pemda": nama,
                    "tipe": "kabupaten",
                    "hps": 1000,
                    "nilai": 900,
                    "tahun": tahun,
                }
            )
            kontrak.append(
                {
                    "ocid": ocid,
                    "pemda": nama,
                    "vendor_kunci": vendor,
                    "vendor_nama": vendor,
                    "nilai": 900,
                    "tahun": tahun,
                }
            )
    return DataBersih(pd.DataFrame(tender), pd.DataFrame(kontrak), pd.DataFrame(), {}, [])


def baca(folder, *bagian):
    return json.loads(folder.joinpath(*bagian).read_text(encoding="utf-8"))


def data_pengencer_2022() -> DataBersih:
    # 2022: 12 vendor berbeda (mengencerkan porsi lintas tahun); 2023: satu vendor memegang semua
    paket = [(2022, f"CV L{i}", 1) for i in range(12)] + [(2023, "CV X", 10)]
    return data_multi_tahun(paket)


def test_indikator_dan_skor_hanya_dari_tahun_fokus(tmp_path):
    export(data_pengencer_2022(), tmp_path, baca_config())
    detail = baca(tmp_path, "agency", "ag-0001.json")
    konsentrasi = detail["indikator"]["konsentrasi"]
    # Gabungan 2022-2023 akan menghasilkan 0,4545; tahun fokus saja 1,0
    assert konsentrasi == {"nilai": 1.0, "skor": 1.0, "n": 10, "status": "ok"}
    assert detail["indikator"]["rasio_hps"]["n"] == 10
    assert detail["skor"] == 58 and detail["tingkat"] == "sedang"
    assert validate(tmp_path) == []


def test_sampel_kurang_dinilai_pada_tahun_fokus(tmp_path):
    # 2023 hanya 5 paket (< n_min 8), walau 2022-2023 gabungan 17 paket
    paket = [(2022, f"CV L{i}", 1) for i in range(12)] + [(2023, "CV X", 5)]
    export(data_multi_tahun(paket), tmp_path, baca_config())
    detail = baca(tmp_path, "agency", "ag-0001.json")
    for nama in ("konsentrasi", "rasio_hps"):
        item = detail["indikator"][nama]
        assert item["status"] == "sampel_kurang" and item["n"] == 5 and item["skor"] is None
    assert detail["skor"] is None and detail["tingkat"] is None
    assert validate(tmp_path) == []


def test_ringkasan_tetap_mencakup_semua_tahun(tmp_path):
    export(data_pengencer_2022(), tmp_path, baca_config())
    detail = baca(tmp_path, "agency", "ag-0001.json")
    meta = baca(tmp_path, "meta.json")
    assert meta["tahun"] == [2022, 2023] and meta["n_paket"] == 22
    assert detail["n_paket"] == 22 and detail["total_nilai"] == 22 * 900
    assert [(p["tahun"], p["n"]) for p in detail["per_tahun"]] == [(2022, 12), (2023, 10)]
    assert sum(item["n"] for item in detail["top_vendor"]) <= 22
    # Porsi top_vendor memakai total lintas tahun, jadi konsisten dengan total_nilai instansi
    assert detail["top_vendor"][0]["porsi"] == round(9000 / 19800, 4)


def data_dominan_beda_tahun() -> DataBersih:
    # CV Y menguasai 2022 (12 paket) tetapi tidak muncul di 2023.
    # CV X memegang 4 dari 10 paket 2023 (40%) dan hanya 18% lintas tahun.
    paket = [
        (2022, "CV Y", 12),
        (2023, "CV X", 4),
        *[(2023, f"CV M{i}", 1) for i in range(6)],
    ]
    return data_multi_tahun(paket)


def edge_vendor(graf: dict, label: str) -> dict:
    id_vendor = next(node["id"] for node in graf["nodes"] if node["label"] == label)
    return next(edge for edge in graf["edges"] if edge["target"] == id_vendor)


def test_dominan_graf_mengikuti_tahun_fokus(tmp_path):
    export(data_dominan_beda_tahun(), tmp_path, baca_config())
    graf = baca(tmp_path, "graph.json")
    x, y = edge_vendor(graf, "CV X"), edge_vendor(graf, "CV Y")
    assert x["dominan"] is True  # 40% dari nilai 2023, walau hanya 18% lintas tahun
    assert y["dominan"] is False  # 55% lintas tahun, tetapi tidak ada di 2023
    # Nilai, jumlah, dan tahun edge tetap mencakup seluruh tahun
    assert (y["value"], y["count"], y["tahun"]) == (12 * 900, 12, [2022])
    assert (x["value"], x["count"], x["tahun"]) == (4 * 900, 4, [2023])
    assert validate(tmp_path) == []


def test_graf_tanpa_tahun_fokus_tetap_memakai_semua_tahun():
    data = data_dominan_beda_tahun()
    instansi, kontrak, wajib = susun_instansi(data, baca_config())
    graf = susun_graf(instansi, kontrak, wajib, ambang_dominan=0.25, minimal_kontrak=8)
    dominan = {
        node["label"]: edge["dominan"]
        for edge in graf["edges"]
        for node in graf["nodes"]
        if node["id"] == edge["target"]
    }
    assert dominan["CV Y"] is True and dominan["CV X"] is False  # perilaku lama (1 tahun)


def test_vendor_dominan_tahun_fokus_wajib_masuk_graf():
    # 12 vendor besar di 2022 mengisi top_vendor dan paket_terbesar; CV X (kecil lintas tahun)
    # tetap wajib masuk graf karena dominan di 2023.
    nama = "Pemda Kabupaten Batang"
    tender, kontrak = [], []

    def tambah(tahun, vendor, nilai):
        ocid = f"x-{len(tender)}"
        tender.append(
            {
                "ocid": ocid,
                "nama_paket": ocid,
                "pemda": nama,
                "tipe": "kabupaten",
                "hps": nilai + 100,
                "nilai": nilai,
                "tahun": tahun,
            }
        )
        kontrak.append(
            {
                "ocid": ocid,
                "pemda": nama,
                "vendor_kunci": vendor,
                "vendor_nama": vendor,
                "nilai": nilai,
                "tahun": tahun,
            }
        )

    for i in range(12):
        tambah(2022, f"CV Besar {i:02d}", 10_000_000)
    for _ in range(4):
        tambah(2023, "CV X", 900)
    for i in range(6):
        tambah(2023, f"CV M{i}", 900)
    data = DataBersih(pd.DataFrame(tender), pd.DataFrame(kontrak), pd.DataFrame(), {}, [])

    instansi, kontrak_id, wajib = susun_instansi(data, baca_config())
    id_x = kontrak_id.loc[kontrak_id["vendor_kunci"] == "CV X", "vendor_id"].iloc[0]
    terbesar = {item["vendor_id"] for item in instansi[0]["top_vendor"]}
    terbesar |= {item["vendor_id"] for item in instansi[0]["paket_terbesar"]}
    assert id_x not in terbesar  # tanpa aturan baru CV X tidak akan wajib masuk graf
    assert id_x in wajib
