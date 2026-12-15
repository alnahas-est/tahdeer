import sys, pyarrow.parquet as pq, concurrent.futures as cf
from huggingface_hub import HfFileSystem
fs=HfFileSystem(); base="datasets/mrfakename/cc0-music-captioned/data/train-%05d-of-00591.parquet"
def get(s):
    i,j=map(int,s.split(":"))
    with fs.open(base%i) as f:
        pf=pq.ParquetFile(f); off=0
        for g in range(pf.num_row_groups):
            n=pf.metadata.row_group(g).num_rows
            if j<off+n:
                a=pf.read_row_group(g,columns=["audio"]).column("audio").to_pylist()[j-off]; break
            off+=n
    p=a.get("path") or "x.mp3"; ext=p.rsplit(".",1)[-1]
    open(f"music/t_{i}_{j}.{ext}","wb").write(a["bytes"]); return s,ext,len(a["bytes"])
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(get, sys.argv[1:]): print(r)
