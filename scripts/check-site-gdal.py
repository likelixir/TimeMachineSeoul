"""Optional independent check using GDAL/OGR with GEOS and PROJ.

Usage: python3 scripts/check-site-gdal.py jamsil-scenarios.geojson
This checks serialization, geometry and projection, not historical accuracy.
"""
import sys
from osgeo import ogr, osr


def check(path):
    ogr.UseExceptions()
    ds = ogr.Open(path, 0)
    layer = ds.GetLayer(0)
    crs = layer.GetSpatialRef()
    if crs.GetAuthorityCode(None) != "4326":
        raise ValueError("Expected WGS84")
    central = osr.SpatialReference()
    central.ImportFromEPSG(5186)
    project = osr.CoordinateTransformation(crs, central)
    known = {"trizium", "plan", "scenario-A", "scenario-B"}
    ids = known.union("pair-" + str(i) for i in range(1, 7))
    if layer.GetFeatureCount() != len(ids):
        raise ValueError("Unexpected feature count")
    for feature in layer:
        name = feature.GetField("id")
        ids.remove(name)
        geom = feature.GetGeometryRef().Clone()
        if not geom.IsValid() or geom.IsEmpty():
            raise ValueError(f"Invalid geometry {name}")
        geom.Transform(project)
        if name.startswith("pair-"):
            stored = feature.GetField("difference_m")
            diff = abs(geom.Length() - stored)
            print(f"{name} EPSG:5186 {geom.Length():.3f} m, map {stored:.2f} m")
            # Allow for rounding exported lon/lat and local projection differences.
            if diff >= 0.1:
                raise ValueError(f"Distance mismatch {name}")
        else:
            print(name, geom.GetGeometryName(), "valid")


if __name__ == "__main__":
    check(sys.argv[1])
