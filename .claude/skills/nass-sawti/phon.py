# فحص النطق على مستوى الأصوات والحركات
# الاستخدام: python3 -I phon.py ref.json take1.mp3 [take2 ...]
# ref.json: {"اسم-الجملة": "نص بتشكيل كامل كما يُنطق"}، واسم الملف: <اسم-الجملة>.mp3 أو <اسم-الجملة>__<رمز التسجيل>.mp3
# يطبع: نسبة تطابق الأصوات + الكلمات اللي نطقها بعيد عن المرجع. يحتاج espeak-ng و torch و transformers.
# score.py ref.json take1.mp3 [take2 ...]  -> phoneme match per take + worst words
import sys,json,subprocess,re,numpy as np,torch,os
from transformers import Wav2Vec2ForCTC, Wav2Vec2FeatureExtractor
from huggingface_hub import hf_hub_download
M='facebook/wav2vec2-xlsr-53-espeak-cv-ft'
fe=Wav2Vec2FeatureExtractor.from_pretrained(M); vocab=json.load(open(hf_hub_download(M,'vocab.json'))); inv={v:k for k,v in vocab.items()}
m=Wav2Vec2ForCTC.from_pretrained(M).eval(); torch.set_num_threads(4)
REF=json.load(open(sys.argv[1]))
MAP=[('lˤ','l'),('ɫ','l'),('dʒ','ʒ'),('tʃ','ʃ'),('sˤ','s'),('dˤ','d'),('tˤ','t'),('ðˤ','z'),('ð','z'),('v','z'),('θ','s'),('q','g'),('ɡ','g'),('χ','x'),('ʁ','ɣ'),('ɾ','r'),('ɹ','r'),('ħ','h'),('ʕ',''),('ʔ',''),('ɑ','a'),('æ','a'),('ʌ','a'),('ɐ','a'),('ə','a'),('ɛ','e'),('ɪ','i'),('ɔ','o'),('ʊ','u'),('y','j'),('ɫ','l'),('ɣ','ɣ')]
def norm(s):
    s=re.sub('[ˈˌː.ˑ̪̩]','',s)
    for a,b in MAP: s=s.replace(a,b)
    s=re.sub(r'aj(?=[^aiueo]|$| )','e',s); s=re.sub(r'aw(?=[^aiueo]|$| )','o',s)
    out=[]
    for w in s.split():
        w=re.sub(r'(.)\1+',r'\1',w)  # collapse gemination/length
        if w: out.append(w)
    return out
def g2p(text):
    return subprocess.run(['espeak-ng','-v','ar','-q','--ipa'],input=text,capture_output=True,text=True).stdout.replace('\n',' ')
def rec(f):
    a=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-']),np.float32)
    with torch.no_grad(): ids=m(fe(a,sampling_rate=16000,return_tensors='pt').input_values).logits.argmax(-1)[0].tolist()
    o=[];p=None
    for i in ids:
        if i!=p and inv[i] not in('<pad>','<s>','</s>'): o.append(inv[i])
        p=i
    return ''.join(x if x!='|' else ' ' for x in o)
def toks(w):  # split normalized word into phone symbols
    return list(w)
def align(R,H):
    n,mm=len(R),len(H); D=np.zeros((n+1,mm+1),int); D[:,0]=range(n+1); D[0,:]=range(mm+1)
    for i in range(1,n+1):
        for j in range(1,mm+1): D[i,j]=min(D[i-1,j]+1,D[i,j-1]+1,D[i-1,j-1]+(R[i-1]!=H[j-1]))
    # backtrace: cost charged to ref positions
    i,j=n,mm; cost=[0]*n
    while i>0 or j>0:
        if i>0 and j>0 and D[i,j]==D[i-1,j-1]+(R[i-1]!=H[j-1]): cost[i-1]+= (R[i-1]!=H[j-1]); i-=1;j-=1
        elif i>0 and D[i,j]==D[i-1,j]+1: cost[i-1]+=1; i-=1
        else: 
            if i>0: cost[i-1]+=.5
            j-=1
    return D[n,mm],cost
def score(tag,f):
    rw_ar=REF[tag].split(); rw=[norm(g2p(w)) for w in rw_ar]
    R=[];own=[]
    for k,ws in enumerate(rw):
        for w in ws:
            for c in toks(w): R.append(c); own.append(k)
    H=[c for w in norm(rec(f)) for c in toks(w)]
    d,cost=align(R,H)
    per=[0]*len(rw_ar); ln=[0]*len(rw_ar)
    for c,k in zip(cost,own): per[k]+=c; ln[k]+=1
    bad=[(rw_ar[k],round(per[k]/max(ln[k],1),2)) for k in range(len(rw_ar)) if ln[k] and per[k]/ln[k]>=0.5]
    return 1-d/max(len(R),1),bad
if __name__=='__main__':
    for f in sys.argv[2:]:
        tag=os.path.basename(f).split('.')[0].split('__')[0]
        s,b=score(tag,f); print(f"{tag} {os.path.basename(os.path.dirname(f))} {s:.2f} {b}",flush=True)
