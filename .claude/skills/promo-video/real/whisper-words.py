import wave,numpy as np,sys
from faster_whisper import WhisperModel
m=WhisperModel(sys.argv[1],device='cpu',compute_type='int8')
for p in sys.argv[2:]:
  w=wave.open(p);a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768;sr=w.getframerate()
  b=np.interp(np.arange(0,len(a),sr/16000),np.arange(len(a)),a).astype(np.float32)
  b=np.concatenate([np.zeros(8000,np.float32),b,np.zeros(8000,np.float32)])
  e=np.sqrt(np.convolve(b**2,np.ones(320)/320,'same')); on=np.argmax(e>0.02)/16000
  s,_=m.transcribe(b,language='ar',word_timestamps=True)
  print(p,"dur %.2f onset %.2f"%(len(a)/sr,on)," ".join("%s@%.2f"%(x.word.strip(),x.start) for seg in s for x in seg.words))
