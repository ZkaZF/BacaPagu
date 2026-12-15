import json

import audit_kolom
from audit_kolom import (
    Hasil,
    audit,
    catat_baris,
    daun_json,
    kelompokkan,
    main,
    nilai_teratas,
    normalisasi_kolom,
)


def test_normalisasi_kolom_buang_indeks_dan_garis_miring_awal():
    assert normalisasi_kolom("/awards/0/value/amount") == "awards/value/amount"
    assert normalisasi_kolom("Tender.NumberOfTenderers") == "tender/numberoftenderers"


def test_daun_json_tanpa_indeks_array():
    data = {"awards": [{"suppliers": [{"name": "A"}, {"name": "B"}]}]}
    assert list(daun_json(data)) == [
        ("awards/suppliers/name", "A"),
        ("awards/suppliers/name", "B"),
    ]


def test_kolom_kosong_tidak_dihitung_terisi_dan_nol_dicatat():
    hasil = Hasil()
    catat_baris(hasil, [("tender/value/amount", "0"), ("tender/numberOfTenderers", "")])
    catat_baris(hasil, [("tender/value/amount", "1500"), ("tender/numberOfTenderers", None)])
    assert hasil.n_baris == 2
    assert hasil.terisi["tender/value/amount"] == 2
    assert hasil.nol_negatif["tender/value/amount"] == 1
    assert hasil.terisi["tender/numberoftenderers"] == 0


def test_satu_kolom_dihitung_sekali_per_baris():
    hasil = Hasil()
    catat_baris(hasil, [("awards/suppliers/name", "A"), ("awards/suppliers/name", "B")])
    assert hasil.terisi["awards/suppliers/name"] == 1


def test_kelompokkan_menandai_kolom_yang_tidak_ada():
    grup = kelompokkan(["tender/value/amount", "buyer/name"])
    assert grup["pagu_hps"] == ["tender/value/amount"]
    assert grup["instansi"] == ["buyer/name"]
    assert grup["pemenang"] == []


def test_audit_csv_dan_laporan_data_tidak_tersedia(tmp_path, capsys):
    berkas = tmp_path / "main.csv"
    berkas.write_text(
        "/buyer/name,/tender/numberOfTenderers,/awards/0/value/amount\nDinas A,1,1000\nDinas B,,\n",
        encoding="utf-8",
    )
    hasil = audit(berkas)
    assert hasil.n_baris == 2
    assert hasil.terisi["tender/numberoftenderers"] == 1
    assert main([str(berkas)]) == 0
    keluar = capsys.readouterr().out
    assert "I3 peserta tunggal: semua kelompok ada" in keluar
    assert "I2 rasio HPS: belum ada: pagu_hps" in keluar


def test_audit_json_release_package_dan_batas_baris(tmp_path):
    paket = {"releases": [{"buyer": {"name": f"Dinas {i}"}} for i in range(5)]}
    berkas = tmp_path / "2025.json"
    berkas.write_text(json.dumps(paket), encoding="utf-8")
    assert audit(berkas).n_baris == 5
    assert audit(berkas, max_baris=2).n_baris == 2


def test_nilai_teratas(tmp_path):
    berkas = tmp_path / "data.jsonl"
    garis = [{"buyer": {"address": {"region": r}}} for r in ("Jawa Tengah", "Jawa Tengah", "DKI")]
    berkas.write_text("\n".join(json.dumps(g) for g in garis), encoding="utf-8")
    hasil = nilai_teratas(berkas, "buyer/address/region", n=1)
    assert dict(hasil) == {"Jawa Tengah": 2}


def test_folder_tanpa_data_gagal_dengan_pesan(tmp_path, capsys):
    assert main([str(tmp_path)]) == 1
    assert "Tidak ada" in capsys.readouterr().out


def test_kolom_bergaris_bawah_dan_awalan_tabel_anak(tmp_path, capsys):
    (tmp_path / "main.csv").write_text(
        "id,buyer_name,tender_minValue_amount\nr1,Pemerintah Daerah Kabupaten A,1000\n",
        encoding="utf-8",
    )
    (tmp_path / "awards.csv").write_text("id,value_amount,main_ocid\n1,990,r1\n", encoding="utf-8")
    (tmp_path / "awards_suppliers.csv").write_text(
        "id,name,main_ocid\n1,CV Contoh,r1\n", encoding="utf-8"
    )
    assert main([str(tmp_path)]) == 0
    keluar = capsys.readouterr().out
    assert "`buyer_name`" in keluar
    assert "`awards_value_amount`" in keluar
    assert "`awards_suppliers_name`" in keluar
    assert "I1 konsentrasi: semua kelompok ada" in keluar
    assert "I2 rasio HPS: semua kelompok ada" in keluar
    assert "I3 peserta tunggal: belum ada: jumlah_peserta" in keluar


def test_batas_kolom_csv_aman_di_windows(monkeypatch):
    """Tiru Windows: batas di atas 32-bit ditolak dengan OverflowError."""
    diterima = []

    def tiru(batas):
        if batas > 2**31 - 1:
            raise OverflowError
        diterima.append(batas)

    monkeypatch.setattr(audit_kolom.csv, "field_size_limit", tiru)
    audit_kolom._naikkan_batas_kolom_csv()
    assert diterima and diterima[0] > 10**6
