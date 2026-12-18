"""Susun graf instansi-vendor (maksimal 400 node, layout deterministik)."""

import math

import networkx as nx
import pandas as pd

MAKS_NODE = 400
SEED = 42


def hitung_posisi_terstruktur(
    nodes: list[dict],
    edges: list[dict],
    posisi_awal: dict[str, tuple[float, float]] | None = None,
) -> dict[str, tuple[float, float]]:
    """Susun instansi pada grid bergeser, vendor eksklusif pada cincin radial,
    vendor lintas-instansi di titik tengah instansi terkait, lalu relaksasi tumbukan."""
    node_by_id = {node["id"]: node for node in nodes}
    agencies = [node for node in nodes if node["type"] == "agency"]
    vendors = [node for node in nodes if node["type"] == "vendor"]

    agency_vendors: dict[str, list[str]] = {}
    vendor_agencies: dict[str, list[str]] = {}

    for edge in edges:
        src = node_by_id.get(edge["source"])
        dst = node_by_id.get(edge["target"])
        if not src or not dst:
            continue
        if src["type"] == "agency" and dst["type"] == "vendor":
            av = agency_vendors.setdefault(src["id"], [])
            if dst["id"] not in av:
                av.append(dst["id"])
            va = vendor_agencies.setdefault(dst["id"], [])
            if src["id"] not in va:
                va.append(src["id"])
        elif src["type"] == "vendor" and dst["type"] == "agency":
            av = agency_vendors.setdefault(dst["id"], [])
            if src["id"] not in av:
                av.append(src["id"])
            va = vendor_agencies.setdefault(src["id"], [])
            if dst["id"] not in va:
                va.append(dst["id"])

    vendor_degree = {v["id"]: len(vendor_agencies.get(v["id"], [])) for v in vendors}

    def awal(node: dict) -> tuple[float, float]:
        if posisi_awal and node["id"] in posisi_awal:
            return posisi_awal[node["id"]]
        return (float(node.get("x", 0.0)), float(node.get("y", 0.0)))

    pos: dict[str, list[float]] = {}
    sorted_by_y = sorted(agencies, key=lambda n: (awal(n)[1], awal(n)[0], n["id"]))
    cols = max(2, math.ceil(math.sqrt(max(len(agencies), 1) * 1.55)))
    rows = max(1, math.ceil(len(agencies) / cols))
    cell_x = 380.0
    cell_y = 340.0

    for r in range(rows):
        band = sorted(
            sorted_by_y[r * cols : (r + 1) * cols],
            key=lambda n: (awal(n)[0], n["id"]),
        )
        offset_x = cell_x * 0.35 if r % 2 == 1 else 0.0
        for c, ag in enumerate(band):
            pos[ag["id"]] = [c * cell_x + offset_x, r * cell_y]

    for ag in agencies:
        cx, cy = pos.get(ag["id"], [0.0, 0.0])
        exclusive = sorted(
            [vid for vid in agency_vendors.get(ag["id"], []) if vendor_degree.get(vid, 0) == 1],
            key=lambda vid: (-(node_by_id[vid]["value"]), vid),
        )
        rings = [exclusive[:10], exclusive[10:26], exclusive[26:]]
        for ring_idx, ring in enumerate(rings):
            if not ring:
                continue
            radius = 88.0 + ring_idx * 38.0
            start_angle = -math.pi / 2 + ring_idx * 0.3
            for idx, vid in enumerate(ring):
                angle = start_angle + (2 * math.pi * idx) / len(ring)
                pos[vid] = [cx + math.cos(angle) * radius, cy + math.sin(angle) * radius]

    shared_idx = 0
    orphan_idx = 0
    for v in vendors:
        connected = vendor_agencies.get(v["id"], [])
        if len(connected) >= 2:
            cx = sum(pos.get(aid, [0.0, 0.0])[0] for aid in connected) / len(connected)
            cy = sum(pos.get(aid, [0.0, 0.0])[1] for aid in connected) / len(connected)
            angle = shared_idx * 2.39996
            shared_idx += 1
            pos[v["id"]] = [cx + math.cos(angle) * 28.0, cy + math.sin(angle) * 28.0]
        elif len(connected) == 0:
            pos[v["id"]] = [orphan_idx * 60.0, rows * cell_y + 120.0]
            orphan_idx += 1

    radius_by_id: dict[str, float] = {}
    for node in nodes:
        if node["type"] == "agency":
            radius_by_id[node["id"]] = 32.0
        elif vendor_degree.get(node["id"], 0) >= 2:
            radius_by_id[node["id"]] = 17.0
        else:
            radius_by_id[node["id"]] = 13.0

    ids = [node["id"] for node in nodes]
    for _ in range(18):
        for i, id1 in enumerate(ids):
            p1 = pos.get(id1)
            if p1 is None:
                continue
            is_ag1 = node_by_id[id1]["type"] == "agency"
            r1 = radius_by_id.get(id1, 14.0)
            for id2 in ids[i + 1 :]:
                p2 = pos.get(id2)
                if p2 is None:
                    continue
                is_ag2 = node_by_id[id2]["type"] == "agency"
                if is_ag1 and is_ag2:
                    continue
                dx = p2[0] - p1[0]
                dy = p2[1] - p1[1]
                dist = math.hypot(dx, dy) or 0.01
                min_dist = r1 + radius_by_id.get(id2, 14.0) + 6.0
                if dist >= min_dist:
                    continue
                push = (min_dist - dist) * 0.55
                ux = dx / dist
                uy = dy / dist
                if not is_ag1 and not is_ag2:
                    p1[0] -= ux * push
                    p1[1] -= uy * push
                    p2[0] += ux * push
                    p2[1] += uy * push
                elif is_ag1:
                    p2[0] += ux * push * 1.8
                    p2[1] += uy * push * 1.8
                else:
                    p1[0] -= ux * push * 1.8
                    p1[1] -= uy * push * 1.8

    return {nid: (round(coord[0], 1), round(coord[1], 1)) for nid, coord in pos.items()}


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
    posisi_spring = nx.spring_layout(graf, seed=SEED, iterations=100, scale=1000)
    posisi_awal = {
        nid: (float(coord[0]), float(coord[1])) for nid, coord in posisi_spring.items()
    }
    posisi = hitung_posisi_terstruktur(nodes, edges, posisi_awal)
    for node in nodes:
        x, y = posisi[node["id"]]
        node["x"] = x
        node["y"] = y

    return {"nodes": nodes, "edges": edges}
