"""Voice-led timing: anchors (output second T -> animation second t). Moves stay smooth (monotone cubic)."""
import numpy as np
VO=[(1,.15),(2,4.6),(3,8.5),(4,14.0),(5,17.0),(6,24.3),(7,27.7),(8,29.9),(9,34.7)]  # line, start T
A=[(0,0),(3.0,1.4),(3.3,1.75),(4.4,2.95),(4.6,3.15),(7.95,5.0),(8.5,5.42),(9.46,5.80),(10.9,6.16),(12.6,6.53),(13.7,7.05),(14.0,7.26),(16.3,8.35),(16.75,8.7),(17.0,8.9),(18.8,10.5),(19.0,10.7),(20.7,13.15),(24.1,16.0),(27.2,17.3),(27.4,17.45),(28.0,18.15),(29.7,19.7),(30.8,20.45),(31.3,21.05),(31.8,21.6),(32.1,22.3),(32.95,23.0),(34.3,24.9),(34.75,25.25),(38.4,25.27),(39.1,25.95),(41.0,27.6)]
DUR=41.0
X=np.array([a for a,_ in A]);Y=np.array([b for _,b in A]);h=np.diff(X);d=np.diff(Y)/h
m=np.r_[d[0],[(3*(h[i-1]+h[i]))/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]) for i in range(1,len(h))],d[-1]]
def anim(T):
    T=np.asarray(T,float);i=np.clip(np.searchsorted(X,T,'right')-1,0,len(h)-1);s=(T-X[i])/h[i]
    return (1+2*s)*(1-s)**2*Y[i]+s*(1-s)**2*h[i]*m[i]+s*s*(3-2*s)*Y[i+1]+s*s*(s-1)*h[i]*m[i+1]
G=np.linspace(0,DUR,41001);GT=np.maximum.accumulate(anim(G))
def out(t): return float(np.interp(t,GT,G))
