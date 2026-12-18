import json

from validate_output import INDIKATOR, check_detail, check_vendor, level, main


def test_batas_tingkat():
    assert [level(s) for s in (33, 34, 66, 67, None)] == [
        "rendah",
        "sedang",
        "sedang",
        "tinggi",
        None,
    ]


def test_folder_kosong_lolos_kecuali_diwajibkan(tmp_path):
    assert main([str(tmp_path)]) == 0
    assert main([str(tmp_path), "--require"]) == 1


def test_vendor_berskor_ditolak(tmp_path):
    node = {"id": "vd-1", "type": "vendor", "label": "Contoh", "value": 1, "x": 0, "y": 0}
    graph = {"nodes": [{**node, "skor": 90}], "edges": []}
    (tmp_path / "graph.json").write_text(json.dumps(graph))
    assert main([str(tmp_path)]) == 1


def vendor_contoh():
    return {
        "id": "vd-1",
        "nama": "CV Uji",
        "n_kontrak": 1,
        "total_nilai": 100,
        "rasio_rata_rata": 0.9,
        "instansi": [{"agency_id": "ag-1", "n": 1, "nilai": 100}],
        "paket_terbesar": [{"nama": "Paket", "agency_id": "ag-1", "nilai": 100, "tahun": 2023}],
    }


def test_vendor_valid_tanpa_masalah():
    masalah = []
    check_vendor(vendor_contoh(), "vendor/vd-1", masalah)
    assert masalah == []


def test_vendor_isi_salah_dicatat():
    vendor = vendor_contoh()
    vendor["n_kontrak"] = 0
    vendor["rasio_rata_rata"] = -1
    vendor["instansi"] = [{"agency_id": "ag-1", "n": 1, "nilai": -5}]
    vendor["paket_terbesar"] = [{"nama": "Paket", "agency_id": "ag-1", "nilai": 1.5}]
    masalah = []
    check_vendor(vendor, "vendor/vd-1", masalah)
    assert len(masalah) == 4


def test_per_tahun_harus_sama_dengan_total(tmp_path):
    agency = {
        "id": "ag-1",
        "nama": "Pemda",
        "skor": None,
        "tingkat": None,
        "n_paket": 5,
        "total_nilai": 500,
        "indikator": {
            nama: {"nilai": None, "skor": None, "n": 0, "status": "data_tidak_tersedia"}
            for nama in INDIKATOR
        },
        "top_vendor": [],
        "paket_terbesar": [],
        "per_tahun": [{"tahun": 2022, "n": 2, "nilai": 200}, {"tahun": 2023, "n": 2, "nilai": 200}],
    }
    masalah = []
    check_detail(agency, "agency/ag-1", masalah)
    assert masalah == ["agency/ag-1: jumlah per_tahun tidak sama dengan n_paket/total_nilai"]


def test_paket_opsional_url_sumber_harus_http():
    vendor = vendor_contoh()
    vendor["paket_terbesar"] = [
        {
            "nama": "Paket",
            "agency_id": "ag-1",
            "nilai": 100,
            "tahun": 2023,
            "id_tender": "4222209",
            "url_sumber": "javascript:alert(1)",
        }
    ]
    masalah = []
    check_vendor(vendor, "vendor/vd-1", masalah)
    assert len(masalah) == 1
    assert "url_sumber" in masalah[0]
