# python3 voice.py [line numbers]  -> voice/NN.mp3 + NN.json (word times) + NN.env.json (beak); prints duration, script, what a transcriber hears, word times
import numpy as np
import json,base64,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
import os
os.makedirs('voice',exist_ok=True)
L=[(n,*x) for n,x in json.load(open('ad.json'))['script'].items()]
def go(l):
    n,v,t=l
    if len(sys.argv)>1 and n not in sys.argv[1:]: return
    b=json.dumps({'text':t,'model_id':'eleven_multilingual_v2','voice_settings':{'stability':.35,'similarity_boost':.8,'style':.55,'use_speaker_boost':True}})
    r=subprocess.run(['curl','-s','-m','80',f'https://api.elevenlabs.io/v1/text-to-speech/{v}/with-timestamps?output_format=mp3_44100_128','-H','xi-api-key: dummy','-H','content-type: application/json','-d',b],capture_output=True).stdout
    d=json.loads(r)
    if 'audio_base64' not in d: print(n,d); return
    open(f'voice/{n}.mp3','wb').write(base64.b64decode(d['audio_base64']))
    a=d['alignment']; w=[];cur='';st=None
    for c,s,e in zip(a['characters'],a['character_start_times_seconds'],a['character_end_times_seconds']):
        if c==' ':
            if cur: w.append([cur,round(st,2),round(en,2)]);cur=''
        else:
            if not cur: st=s
            cur+=c; en=e
    if cur: w.append([cur,round(st,2),round(en,2)])
    json.dump(w,open(f'voice/{n}.json','w'),ensure_ascii=False)
    p=subprocess.run(['ffmpeg','-v','error','-i',f'voice/{n}.mp3','-ac','1','-ar','24000','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(p,np.int16).astype(float)/32768; e=np.array([np.sqrt(np.mean(x[i*800:(i+1)*800]**2)) for i in range(len(x)//800)]); e=np.clip(e/np.percentile(e,95),0,1); k=0; o=[]
    for z in e: k+=(z-k)*(.7 if z>k else .35); o.append(round(float(k),3))
    json.dump(o,open(f'voice/{n}.env.json','w'))
    q=subprocess.run(['curl','-s','-m','80','https://api.elevenlabs.io/v1/speech-to-text','-H','xi-api-key: dummy','-F','model_id=scribe_v1','-F',f'file=@voice/{n}.mp3'],capture_output=True).stdout
    dur=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'voice/{n}.mp3'],capture_output=True,text=True).stdout.strip()
    print(n,dur,'|',t,'|',json.loads(q).get('text'),'|',w)
with ThreadPoolExecutor(3) as ex: list(ex.map(go,L))
