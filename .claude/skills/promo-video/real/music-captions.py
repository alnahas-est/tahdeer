import sys, json, pyarrow.parquet as pq, concurrent.futures as cf
from huggingface_hub import HfFileSystem
base="datasets/mrfakename/cc0-music-captioned/data/train-%05d-of-00591.parquet"
fs=HfFileSystem()
def get(i):
    try:
        with fs.open(base%i, block_size=1<<20) as f:
            t=pq.ParquetFile(f).read(columns=["text"])
            return [(i,j,x) for j,x in enumerate(t.column("text").to_pylist())]
    except Exception as e: return [(i,-1,str(e)[:100])]
lo,hi=int(sys.argv[1]),int(sys.argv[2])
out=[]
with cf.ThreadPoolExecutor(12) as ex:
    for r in ex.map(get, range(lo,hi)): out+=r
json.dump(out, open(f"music/caps_{lo}.json","w"), ensure_ascii=False)
print(len(out), out[:3])
