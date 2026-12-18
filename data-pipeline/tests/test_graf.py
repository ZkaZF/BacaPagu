import math

import pandas as pd

from graf import hitung_posisi_terstruktur, susun_graf


def _contoh_graf():
    nodes = [
        {"id": "ag-0001", "type": "agency", "label": "Pemda A", "value": 1000, "tingkat": "tinggi"},
        {"id": "ag-0002", "type": "agency", "label": "Pemda B", "value": 800, "tingkat": "rendah"},
        {"id": "vd-0001", "type": "vendor", "label": "CV Eksklusif 1", "value": 500},
        {"id": "vd-0002", "type": "vendor", "label": "CV Eksklusif 2", "value": 300},
        {"id": "vd-0003", "type": "vendor", "label": "PT Lintas", "value": 600},
        {"id": "vd-0004", "type": "vendor", "label": "CV Lepas", "value": 100},
    ]
    edges = [
        {
            "source": "ag-0001",
            "target": "vd-0001",
            "value": 500,
            "count": 3,
            "dominan": True,
            "tahun": [2023],
        },
        {
            "source": "ag-0001",
            "target": "vd-0002",
            "value": 300,
            "count": 2,
            "dominan": False,
            "tahun": [2023],
        },
        {
            "source": "ag-0001",
            "target": "vd-0003",
            "value": 200,
            "count": 2,
            "dominan": False,
            "tahun": [2023],
        },
        {
            "source": "ag-0002",
            "target": "vd-0003",
            "value": 400,
            "count": 2,
            "dominan": False,
            "tahun": [2023],
        },
    ]
    awal = {
        "ag-0001": (0.0, 0.0),
        "ag-0002": (100.0, 20.0),
        "vd-0001": (10.0, 10.0),
        "vd-0002": (20.0, 20.0),
        "vd-0003": (50.0, 10.0),
        "vd-0004": (200.0, 200.0),
    }
    return nodes, edges, awal


def test_hitung_posisi_terstruktur_deterministik_dan_terbatas():
    nodes, edges, awal = _contoh_graf()
    pos1 = hitung_posisi_terstruktur(nodes, edges, awal)
    pos2 = hitung_posisi_terstruktur(nodes, edges, awal)
    assert pos1 == pos2
    assert set(pos1) == {n["id"] for n in nodes}
    for x, y in pos1.values():
        assert math.isfinite(x) and math.isfinite(y)


def test_hitung_posisi_terstruktur_memisahkan_instansi_dan_relaksasi_jarak():
    nodes, edges, awal = _contoh_graf()
    pos = hitung_posisi_terstruktur(nodes, edges, awal)
    assert pos["ag-0001"] != pos["ag-0002"]
    ax, ay = pos["ag-0001"]
    vx, vy = pos["vd-0001"]
    assert math.hypot(vx - ax, vy - ay) >= 40.0


def test_susun_graf_menghasilkan_koordinat_deterministik():
    instansi = [
        {
            "id": "ag-0001",
            "nama": "Pemda A",
            "total_nilai": 1000,
            "tingkat": "tinggi",
            "per_tahun": [{"tahun": 2023, "n": 10, "nilai": 1000}],
        }
    ]
    kontrak = pd.DataFrame(
        [
            {
                "agency_id": "ag-0001",
                "vendor_id": "vd-0001",
                "vendor_nama": "PT Dominan",
                "nilai": 700,
                "ocid": f"x-{i}",
                "tahun": 2023,
            }
            for i in range(6)
        ]
        + [
            {
                "agency_id": "ag-0001",
                "vendor_id": "vd-0002",
                "vendor_nama": "CV Pendamping",
                "nilai": 300,
                "ocid": f"y-{i}",
                "tahun": 2023,
            }
            for i in range(4)
        ]
    )

    g1 = susun_graf(instansi, kontrak, {"vd-0001", "vd-0002"}, 0.25, 8, tahun_fokus=2023)
    g2 = susun_graf(instansi, kontrak, {"vd-0001", "vd-0002"}, 0.25, 8, tahun_fokus=2023)
    assert g1 == g2
    assert all("x" in n and "y" in n for n in g1["nodes"])
    edge_dom = next(e for e in g1["edges"] if e["target"] == "vd-0001")
    assert edge_dom["dominan"] is True
