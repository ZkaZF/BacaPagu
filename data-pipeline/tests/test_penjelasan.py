from pathlib import Path

import yaml

from indikator import baca_config

BERKAS = Path(__file__).parents[1] / "config" / "penjelasan.yaml"


def _muat() -> dict:
    return yaml.safe_load(BERKAS.read_text(encoding="utf-8"))


def test_bagian_umum_lengkap():
    data = _muat()
    umum = data["umum"]
    assert umum["label_temuan"].strip()
    assert umum["disclaimer"].strip()
    assert umum["tautan_metodologi"] == "/metodologi"
    for status in ("sampel_kurang", "data_tidak_tersedia", "nonaktif"):
        assert umum["status_pesan"][status].strip()


def test_semua_indikator_punya_teks_fr07():
    data = _muat()
    indikator = data["indikator"]
    for nama in baca_config():
        item = indikator[nama]
        assert item["kode"].strip()
        assert item["judul"].strip()
        assert item["apa_polanya"].strip()
        assert item["mengapa_dilihat"].strip()
        assert len(item["kemungkinan_penjelasan_lain"]) >= 1
        assert all(teks.strip() for teks in item["kemungkinan_penjelasan_lain"])
        assert len(item["hal_yang_bisa_ditanyakan"]) >= 1
        assert all(teks.strip() for teks in item["hal_yang_bisa_ditanyakan"])


def test_rasio_hps_mencatat_sumber_opentender():
    data = _muat()
    teks = data["indikator"]["rasio_hps"]["apa_polanya"]
    assert "Opentender" in teks
    assert "LPSE" in teks


def test_config_web_selaras_dengan_pipeline():
    akar = Path(__file__).parents[2]
    web_cfg = akar / "web" / "config"
    if not web_cfg.exists():
        return
    for nama in ("indikator.yaml", "penjelasan.yaml"):
        sumber = (Path(__file__).parents[1] / "config" / nama).read_text(encoding="utf-8")
        salinan = (web_cfg / nama).read_text(encoding="utf-8")
        assert salinan == sumber, f"web/config/{nama} berbeda dengan data-pipeline/config/{nama}"
