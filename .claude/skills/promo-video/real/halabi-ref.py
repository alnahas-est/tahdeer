import pyarrow.parquet as pq, io, soundfile as sf, sys, numpy as np
M={"'":"ء","|":"آ",">":"أ","&":"ؤ","<":"إ","}":"ئ","A":"ا","b":"ب","p":"ة","t":"ت","v":"ث","^":"ث","j":"ج","H":"ح","x":"خ","d":"د","*":"ذ","r":"ر","z":"ز","s":"س","$":"ش","S":"ص","D":"ض","T":"ط","Z":"ظ","E":"ع","g":"غ","_":"ـ","f":"ف","q":"ق","k":"ك","l":"ل","m":"م","n":"ن","h":"ه","w":"و","Y":"ى","y":"ي","F":"ً","N":"ٌ","K":"ٍ","a":"َ","u":"ُ","i":"ِ","~":"ّ","o":"ْ","`":"ٰ","{":"ٱ"}
def ar(s): return "".join(M.get(c,c) for c in s.replace(" sil "," ، ").replace("sil","").replace("-",""))
d=pq.read_table("halabi_test.parquet").to_pylist()
for i in map(int,sys.argv[1:]):
    y,sr=sf.read(io.BytesIO(d[i]["audio"]["bytes"]))
    sf.write(f"ref{i}.wav",y,sr); open(f"ref{i}.txt","w").write(ar(d[i]["text"]).strip()); print(i,sr,len(y)/sr,ar(d[i]["text"]))
