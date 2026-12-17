"""Susun graf instansi-vendor (maksimal 400 node, layout deterministik)."""

import networkx as nx
import pandas as pd

MAKS_NODE = 400
SEED = 42


def pilih_vendor(kontrak: pd.DataFrame, wajib: set[str], jumlah_instansi: int) -> set[str]:
    """Vendor wajib (punya tautan di halaman instansi) ditambah vendor bernilai terbesar."""
    batas = MAKS_NODE - jumlah_instansi
    if len(wajib) > batas:
        raise ValueError(f"Vendor wajib ({len(wajib)}) melebihi batas node ({batas})")
    total = kontrak.groupby("vendor_id")["nilai"].sum()
    urutan = sorted(total.index, key=lambda vid: (-total[vid], vid))
    terpilih = set(wajib)
    for vid in urutan:
        if len(terpilih) >= batas:
            break
        terpilih.add(vid)
    return terpilih


def ringkas_tahun(agency: dict, tahun: int) -> tuple[int, int]:
    """Jumlah paket dan total nilai instansi pada satu tahun; (0, 0) bila tahun itu kosong."""
    for item in agency["per_tahun"]:
        if item["tahun"] == tahun:
            return item["n"], item["nilai"]
    return 0, 0


def susun_graf(
    instansi: list[dict],
    kontrak: pd.DataFrame,
    vendor_wajib: set[str],
    ambang_dominan: float,
    minimal_kontrak: int,
    tahun_fokus: int | None = None,
) -> dict:
    """Susun graf. Bila `tahun_fokus` diisi, penanda `dominan` hanya dinilai pada tahun itu;
    nilai, jumlah, dan tahun edge tetap mencakup seluruh tahun. Tanpa `tahun_fokus`,
    `dominan` dihitung dari seluruh tahun (perilaku 1 tahun)."""
    vendor = pilih_vendor(kontrak, vendor_wajib, len(instansi))
    per_id = {item["id"]: item for item in instansi}
    dipakai = kontrak[kontrak["vendor_id"].isin(vendor)]

    edges = []
    for (agency_id, vendor_id), kelompok in dipakai.groupby(["agency_id", "vendor_id"]):
        agency = per_id[agency_id]
        nilai = int(kelompok["nilai"].sum())
        # "Dominan" hanya disorot bila sampel instansi cukup
        if tahun_fokus is None:
            dominan = (
                agency["n_paket"] >= minimal_kontrak
                and nilai / agency["total_nilai"] >= ambang_dominan
            )
        else:
            n_fokus, total_fokus = ringkas_tahun(agency, tahun_fokus)
            nilai_fokus = int(kelompok.loc[kelompok["tahun"] == tahun_fokus, "nilai"].sum())
            dominan = (
                n_fokus >= minimal_kontrak
                and total_fokus > 0
                and nilai_fokus / total_fokus >= ambang_dominan
            )
        edges.append(
            {
                "source": agency_id,
                "target": vendor_id,
                "value": nilai,
                "count": int(kelompok["ocid"].nunique()),
                "dominan": bool(dominan),
                "tahun": sorted(int(t) for t in kelompok["tahun"].unique()),
            }
        )

    nodes = []
    for item in instansi:
        nodes.append(
            {
                "id": item["id"],
                "type": "agency",
                "label": item["nama"],
                "value": item["total_nilai"],
                "tingkat": item["tingkat"],
            }
        )
    for vendor_id, kelompok in kontrak[kontrak["vendor_id"].isin(vendor)].groupby("vendor_id"):
        nodes.append(
            {
                "id": vendor_id,
                "type": "vendor",
                "label": kelompok["vendor_nama"].iloc[0],
                "value": int(kelompok["nilai"].sum()),
            }
        )

    graf = nx.Graph()
    graf.add_nodes_from(node["id"] for node in nodes)
    graf.add_edges_from((edge["source"], edge["target"]) for edge in edges)
    posisi = nx.spring_layout(graf, seed=SEED, iterations=100, scale=1000)
    for node in nodes:
        node["x"] = round(float(posisi[node["id"]][0]), 1)
        node["y"] = round(float(posisi[node["id"]][1]), 1)

    return {"nodes": nodes, "edges": edges}
