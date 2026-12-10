import json

from validate_output import level, main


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
