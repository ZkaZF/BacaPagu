"""Validasi web/public/data terhadap kontrak data (docs/PRD.md §10.4).

Pakai: python validate_output.py <folder> [--require]
Tanpa --require, folder yang belum berisi JSON dianggap lolos (sebelum G1).
"""

import json
import sys
from pathlib import Path

MB = 1024 * 1024
INDIKATOR = {"konsentrasi", "rasio_hps", "peserta_tunggal", "bawah_ambang"}
STATUS = {"ok", "sampel_kurang", "data_tidak_tersedia"}


def level(skor):
    if skor is None:
        return None
    return "rendah" if skor < 34 else "sedang" if skor < 67 else "tinggi"


def need(obj, keys, where, errors):
    missing = [k for k in keys if k not in obj]
    errors.extend(f"{where}: field '{k}' tidak ada" for k in missing)
    return not missing


def check_money(value, where, errors):
    if value is not None and (not isinstance(value, int) or value < 0):
        errors.append(f"{where}: uang harus integer rupiah >= 0")


def check_agency(a, where, errors):
    base = ["id", "nama", "skor", "tingkat", "n_paket", "total_nilai"]
    if not need(a, base, where, errors):
        return
    check_money(a["total_nilai"], where, errors)
    skor = a["skor"]
    if skor is not None and not 0 <= skor <= 100:
        errors.append(f"{where}: skor di luar 0-100")
    if a["tingkat"] != level(skor):
        errors.append(f"{where}: tingkat tidak sesuai skor")


def check_paket_opsional(item: dict, where: str, errors: list[str]) -> None:
    id_tender = item.get("id_tender")
    if id_tender is not None and (not isinstance(id_tender, str) or not id_tender.strip()):
        errors.append(f"{where}: id_tender harus string tidak kosong")
    url_sumber = item.get("url_sumber")
    if url_sumber is not None and (
        not isinstance(url_sumber, str) or not url_sumber.startswith(("http://", "https://"))
    ):
        errors.append(f"{where}: url_sumber harus URL http(s)")


def check_detail(a, where, errors):
    check_agency(a, where, errors)
    keys = ["indikator", "top_vendor", "per_tahun", "paket_terbesar"]
    if not need(a, keys, where, errors):
        return
    if set(a["indikator"]) != INDIKATOR:
        errors.append(f"{where}: daftar indikator tidak sesuai kontrak")
    for name, item in a["indikator"].items():
        at = f"{where}.{name}"
        if not need(item, ["nilai", "skor", "n", "status"], at, errors):
            continue
        if item["status"] not in STATUS:
            errors.append(f"{at}: status tidak dikenal")
        for key in ("nilai", "skor"):
            value = item[key]
            if item["status"] == "ok" and (value is None or not 0 <= value <= 1):
                errors.append(f"{at}: {key} harus 0-1")
        if item["status"] != "ok" and item["skor"] is not None:
            errors.append(f"{at}: skor harus null bila status bukan ok")
    for i, item in enumerate(a["paket_terbesar"]):
        at = f"{where}.paket_terbesar[{i}]"
        if need(item, ["nama", "vendor_id", "nilai", "tahun"], at, errors):
            check_money(item["nilai"], at, errors)
            check_paket_opsional(item, at, errors)
    check_per_tahun(a, where, errors)


def check_per_tahun(a, where, errors):
    """Ringkasan per tahun harus konsisten dengan total instansi."""
    jumlah_n, jumlah_nilai, tahun_ada = 0, 0, []
    for i, item in enumerate(a["per_tahun"]):
        at = f"{where}.per_tahun[{i}]"
        if not need(item, ["tahun", "n", "nilai"], at, errors):
            return
        check_money(item["nilai"], at, errors)
        jumlah_n += item["n"]
        jumlah_nilai += item["nilai"]
        tahun_ada.append(item["tahun"])
    if tahun_ada != sorted(set(tahun_ada)):
        errors.append(f"{where}: per_tahun harus urut menaik dan tanpa tahun ganda")
    if jumlah_n != a["n_paket"] or jumlah_nilai != a["total_nilai"]:
        errors.append(f"{where}: jumlah per_tahun tidak sama dengan n_paket/total_nilai")


def check_graph(graph, errors):
    if not need(graph, ["nodes", "edges"], "graph.json", errors):
        return
    ids = [n.get("id") for n in graph["nodes"]]
    if len(ids) != len(set(ids)):
        errors.append("graph.json: id node ganda")
    if len(ids) > 400:
        errors.append("graph.json: lebih dari 400 node")
    for node in graph["nodes"]:
        at = f"graph.json node {node.get('id')}"
        need(node, ["id", "type", "label", "value", "x", "y"], at, errors)
        if node.get("type") == "vendor" and ("skor" in node or "tingkat" in node):
            errors.append(f"{at}: vendor tidak boleh punya skor/tingkat")
    for edge in graph["edges"]:
        need(edge, ["source", "target", "value", "count", "dominan", "tahun"], "edge", errors)
        if edge.get("source") not in ids or edge.get("target") not in ids:
            errors.append("graph.json: edge menunjuk node yang tidak ada")


def check_angka_bulat_positif(value, where, errors):
    if not isinstance(value, int) or isinstance(value, bool) or value <= 0:
        errors.append(f"{where}: harus integer lebih dari 0")


def check_vendor_rincian(vendor, where, errors):
    """Cek isi instansi[] dan paket_terbesar[] pada detail vendor."""
    for i, item in enumerate(vendor["instansi"]):
        at = f"{where}.instansi[{i}]"
        if need(item, ["agency_id", "n", "nilai"], at, errors):
            check_angka_bulat_positif(item["n"], f"{at}.n", errors)
            check_money(item["nilai"], at, errors)
    for i, item in enumerate(vendor["paket_terbesar"]):
        at = f"{where}.paket_terbesar[{i}]"
        if need(item, ["nama", "agency_id", "nilai", "tahun"], at, errors):
            check_money(item["nilai"], at, errors)
            check_paket_opsional(item, at, errors)


def check_vendor(vendor, where, errors):
    keys = ["id", "nama", "n_kontrak", "total_nilai", "rasio_rata_rata", "instansi"]
    if not need(vendor, [*keys, "paket_terbesar"], where, errors):
        return
    check_money(vendor["total_nilai"], where, errors)
    if "skor" in vendor or "tingkat" in vendor:
        errors.append(f"{where}: vendor tidak boleh punya skor/tingkat")
    check_angka_bulat_positif(vendor["n_kontrak"], f"{where}.n_kontrak", errors)
    rasio = vendor["rasio_rata_rata"]
    if not isinstance(rasio, (int, float)) or isinstance(rasio, bool) or rasio < 0:
        errors.append(f"{where}: rasio_rata_rata harus angka >= 0")
    check_vendor_rincian(vendor, where, errors)


def validate(folder: Path) -> list[str]:
    errors: list[str] = []

    def load(path):
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            errors.append(f"{path.name}: tidak bisa dibaca ({exc})")
            return None

    meta = load(folder / "meta.json")
    if meta is not None:
        keys = ["versi_data", "sumber", "tahun", "tahun_fokus", "cakupan", "n_paket", "total_nilai"]
        need(meta, [*keys, "n_instansi", "versi_metodologi"], "meta.json", errors)
        check_money(meta.get("total_nilai"), "meta.json", errors)
        tahun_fokus = meta.get("tahun_fokus")
        if tahun_fokus is not None:
            if not isinstance(tahun_fokus, int) or isinstance(tahun_fokus, bool):
                errors.append("meta.json: tahun_fokus harus integer")
            elif meta.get("tahun") and tahun_fokus not in meta["tahun"]:
                errors.append("meta.json: tahun_fokus harus ada di daftar tahun")
    for agency in load(folder / "agencies.json") or []:
        check_agency(agency, f"agencies.json {agency.get('id')}", errors)
        detail = load(folder / "agency" / f"{agency.get('id')}.json")
        if detail is not None:
            check_detail(detail, f"agency/{agency.get('id')}", errors)
            tahun_meta = meta.get("tahun", []) if meta is not None else []
            for item in detail.get("per_tahun", []):
                if tahun_meta and item.get("tahun") not in tahun_meta:
                    errors.append(f"agency/{agency.get('id')}: tahun tidak ada di meta.json")
    graph = load(folder / "graph.json")
    if graph is not None:
        check_graph(graph, errors)
        for node in graph.get("nodes", []):
            if node.get("type") == "vendor":
                if not (folder / "vendor" / f"{node.get('id')}.json").is_file():
                    errors.append(f"graph.json: detail vendor {node.get('id')} tidak ada")
        for path in sorted((folder / "vendor").glob("*.json")):
            vendor = load(path)
            if vendor is not None:
                check_vendor(vendor, f"vendor/{path.stem}", errors)
                if vendor.get("id") != path.stem:
                    errors.append(f"vendor/{path.stem}: id tidak sama dengan nama berkas")
        if (folder / "graph.json").stat().st_size > 2 * MB:
            errors.append("graph.json: lebih dari 2 MB")
    if sum(p.stat().st_size for p in folder.rglob("*") if p.is_file()) > 15 * MB:
        errors.append("public/data: lebih dari 15 MB")
    return errors


def main(argv: list[str]) -> int:
    args = [a for a in argv if a != "--require"]
    if len(args) != 1:
        print(__doc__)
        return 2
    folder = Path(args[0])
    if "--require" not in argv and not any(folder.rglob("*.json")):
        print("::warning::Belum ada data JSON; validasi dilewati")
        return 0
    errors = validate(folder)
    for error in errors:
        print(f"::error::{error}")
    print(f"validate_output: {len(errors)} masalah")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
