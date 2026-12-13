from pathlib import Path

import yaml

from indikator import baca_config

BERKAS = Path(__file__).parents[1] / "config" / "penjelasan.yaml"


def test_setiap_indikator_punya_tiga_teks():
    teks = yaml.safe_load(BERKAS.read_text(encoding="utf-8"))
    for nama in baca_config():
        for bagian in ("pola", "penjelasan_lain", "pertanyaan"):
            assert teks[nama][bagian].strip()
