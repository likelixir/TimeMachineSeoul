"""Check data/site-osm.json against one pinned OSM PBF. Python 3.10+, stdlib only.

python3 scripts/osm-site.py                    # online, check only
python3 scripts/osm-site.py --pbf source.pbf   # offline, check only
Add --write to regenerate the JSON. The downloaded PBF stays in memory.
"""
import argparse
import hashlib
import json
import struct
import urllib.request
import zlib
from pathlib import Path

TARGET = Path(__file__).resolve().parents[1] / "data/site-osm.json"
REV = "325f3519cd521475353199ef00b152888e6a19ea"
SOURCE = {
    "id": "osm-jamsil-2025",
    "title": "OpenStreetMap 서울 도로망과 잠실 트리지움 토지이용 구역",
    "url": f"https://github.com/maiego/osm-seoul/tree/{REV}",
    "extract_url": f"https://raw.githubusercontent.com/maiego/osm-seoul/{REV}/data/seoul-korea.osm.pbf",
    "commit_date_utc": "2025-06-07",
    "sha256": "e5926f21d7ae93f11378edb840f33465bce28049ab3a18d3e6f5b2811f531783",
    "license": "ODbL 1.0",
    "attribution": "© OpenStreetMap contributors",
    "copyright": "https://www.openstreetmap.org/copyright",
    "license_url": "https://opendatacommons.org/licenses/odbl/1-0/",
    "usage": "OSM 기여자 출처 표기, ODbL 안내. 공개하는 파생 데이터베이스에 동일 조건 적용. 저장소 커밋일은 원자료 현장 측량일이 아니다.",
}
NODES = (2957013438, 2957014636, 732439631, 3240699901, 765257944, 765257940)
WAYS = (
    408473617, 408473618, 913545217, 636500726, 59170771, 714737957,
    408436814, 477689889, 73581553, 70998360, 476232891, 476471361, 1022445070,
    218899413, 70998326, 1022445071, 476097962, 1142111577, 1022231186,
    61225073, 1013477005, 1013477006, 768407483,
)
RELATIONS = (6114970, 9856886)


# Only the protobuf wire types used in the hash-verified snapshot are supported.
def varint(data, pos):
    result = 0
    for shift in range(0, 70, 7):
        byte = data[pos]
        pos += 1
        result |= (byte & 127) << shift
        if byte < 128:
            return result, pos
    raise ValueError("bad protobuf varint")


def fields(data):
    result = {}
    pos = 0
    while pos < len(data):
        key, pos = varint(data, pos)
        value, pos = varint(data, pos)
        if key & 7 == 2:
            end = pos + value
            value = data[pos:end]
            pos = end
        elif key & 7:
            raise ValueError("unexpected protobuf wire type")
        result.setdefault(key >> 3, []).append(value)
    return result


def packed(data, delta=False):
    pos = total = 0
    while pos < len(data):
        value, pos = varint(data, pos)
        if delta:
            # OSM delta-coded IDs and coordinates use protobuf sint64 (ZigZag).
            total += (value >> 1) ^ -(value & 1)
            yield total
        else:
            yield value


def groups(data):
    pos = 0
    while pos < len(data):
        size = struct.unpack_from(">I", data, pos)[0]
        pos += 4
        header = fields(data[pos:pos + size])
        pos += size
        size = header[3][0]
        blob = fields(data[pos:pos + size])
        pos += size
        if header[1][0] == b"OSMData":
            block = fields(zlib.decompress(blob[3][0]) if 3 in blob else blob[1][0])
            for group in block[2]:
                yield block, fields(group)


def require(ids, found, kind):
    missing = sorted(set(ids).difference(found))
    if missing:
        raise ValueError(f"missing {kind}: {missing}")


def extract(data):
    if hashlib.sha256(data).hexdigest() != SOURCE["sha256"]:
        raise ValueError("OSM PBF SHA-256 mismatch")

    # Resolve way membership first. A bounding box filter could truncate ways.
    refs = {}
    roles = {}
    for block, group in groups(data):
        for raw in group.get(3, ()):
            way = fields(raw)
            wid = way[1][0]
            if wid in WAYS:
                refs[wid] = list(packed(way[8][0], delta=True))
        for raw in group.get(4, ()):
            relation = fields(raw)
            rid = relation[1][0]
            if rid in RELATIONS:
                strings = fields(block[1][0])[1]
                members = packed(relation[9][0], delta=True)
                role_ids = packed(relation[8][0])
                roles[rid] = {wid: strings[i].decode() for wid, i in zip(members, role_ids, strict=True)}
    require(WAYS, refs, "ways")
    require(RELATIONS, roles, "relations")
    for rid in RELATIONS:
        require(roles[rid], refs, f"members of relation {rid}")
        print(f"relation {rid}: {roles[rid]}")

    # The pinned snapshot stores coordinates as integer tenths of microdegrees.
    needed = set(NODES).union(*refs.values())
    coords = {}
    for block, group in groups(data):
        for raw in group.get(2, ()):
            if block.get(17, [100]) != [100] or 19 in block or 20 in block:
                raise ValueError("unexpected PBF granularity or offset")
            dense = fields(raw)
            columns = (packed(dense[k][0], delta=True) for k in (1, 8, 9))
            for nid, lat, lon in zip(*columns, strict=True):
                if nid in needed:
                    coords[nid] = [lon / 10_000_000, lat / 10_000_000]
    require(needed, coords, "nodes")
    ways = {}
    for wid in WAYS:
        points = [coords[nid] for nid in refs[wid]]
        if wid == 768407483:
            points = [p for p in points if p[1] > 37.50]
        if len(points) < 2:
            raise ValueError(f"empty or degenerate way {wid}")
        ways[str(wid)] = points
    return {"source": SOURCE, "nodes": {str(k): coords[k] for k in NODES}, "ways": ways}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pbf", type=Path, help="local copy of the pinned Seoul PBF")
    parser.add_argument("--write", action="store_true", help="regenerate instead of checking")
    args = parser.parse_args()
    if args.pbf:
        raw = args.pbf.read_bytes()
    else:
        with urllib.request.urlopen(SOURCE["extract_url"], timeout=60) as response:
            raw = response.read(33_248_602 + 1)
    result = extract(raw)
    payload = (json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode()
    if args.write:
        TARGET.write_bytes(payload)
    elif TARGET.read_bytes() != payload:
        raise SystemExit("data/site-osm.json differs from the pinned OSM extract")
    print(f"{TARGET.name}: {len(NODES)} nodes, {len(WAYS)} ways, SHA-256 {hashlib.sha256(payload).hexdigest()}")


if __name__ == "__main__":
    main()
