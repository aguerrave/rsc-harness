#!/usr/bin/env python3
"""Offline locked test dependencies. Config locates cache; repository lock owns identity."""
from pathlib import Path
import argparse,hashlib,json,os,sys

ROOT=Path(__file__).resolve().parents[1]
ENV="RSC_IDEMPIERE_TEST_CONFIG"
DEFAULT=Path.home()/".config/iqp-maintenance/test-dependencies.json"

def resolve_dependencies():
    config_path=Path(os.environ.get(ENV,str(DEFAULT))).expanduser()
    config=json.loads(config_path.read_text())
    if config.get("schema_version")!=1:
        raise ValueError("Unsupported test dependency configuration")
    cache=Path(config["cache_root"]).expanduser()
    if not cache.is_absolute():
        raise ValueError("cache_root must be an absolute path")
    lock=json.loads((ROOT/"upstream/idempiere-test-dependencies.json").read_text())
    results={}
    for name,item in lock["dependencies"].items():
        rel=Path(item["relative_path"])
        if rel.is_absolute() or ".." in rel.parts:
            raise ValueError("Unsafe locked artifact path: "+name)
        jar=cache/rel
        content=jar.read_bytes()
        digest=hashlib.sha256(content).hexdigest()
        if digest!=item["sha256"] or len(content)!=item["bytes"]:
            raise ValueError("Pinned artifact integrity mismatch: "+name+" at "+str(jar))
        results[name]={"path":str(jar),"version":item["version"],"sha256":digest,"bytes":len(content)}
    return {"status":"ready","config":str(config_path),"config_env":ENV,"cache_root":str(cache),"dependencies":results,"network_used":False}

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--path",choices=["freemarker"])
    args=parser.parse_args()
    try:
        data=resolve_dependencies()
    except (OSError,ValueError,KeyError,TypeError) as error:
        print(json.dumps({"status":"blocked","reason":str(error),"config_env":ENV,"default_config":str(DEFAULT),"network_used":False}))
        return 2
    if args.path: print(data["dependencies"][args.path]["path"])
    else: print(json.dumps(data))
    return 0

if __name__=="__main__":sys.exit(main())
