"""Synthetic reference peer only; no installed application or scanner."""
import json,re,sys,time

def unique(pairs):
    out={}
    for k,v in pairs:
        if k in out: raise ValueError()
        out[k]=v
    return out

try:
    raw=sys.stdin.buffer.read(1025)
    if len(raw)>1024: raise ValueError()
    v=json.loads(raw.decode("utf-8"),object_pairs_hook=unique)
    now=time.time_ns()//1_000_000
    if not isinstance(v,dict) or set(v)!={"version","id","source","target","kind","observedAt","state","count"}: raise ValueError()
    if (type(v["version"]) is not int or v["version"]!=1 or not isinstance(v["id"],str)
        or not re.fullmatch(r"[a-f0-9]{32}",v["id"]) or v["source"]!="cleaner" or v["target"]!="security"
        or v["kind"]!="suspicious-file" or v["state"] not in ("observed","incomplete")
        or type(v["observedAt"]) is not int or not 0<=now-v["observedAt"]<120000
        or type(v["count"]) is not int or not 0<=v["count"]<=1000000
        or (v["state"]=="observed" and v["count"]==0)):
        raise ValueError()
    sys.stdout.write(json.dumps({"id":v["id"],"status":"previewed"},separators=(",",":")))
except (ValueError,TypeError,UnicodeError,RecursionError):
    sys.exit(2)
