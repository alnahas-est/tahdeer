"""promo.html = the tour page + a deterministic timeline (window.seek(t))."""
W=__file__.rsplit('/',2)[0]; s=open(W+'/site/index.html').read()
s=s.replace("</style>","""
#where,#sun,#joy,#hint,#bar,#sheet,#load{display:none!important}
@font-face{font-family:Alx;font-weight:800;src:url(/font/alexandria-arabic-800-normal.woff2)}@font-face{font-family:Alx;font-weight:600;src:url(/font/alexandria-arabic-600-normal.woff2)}
#o{position:absolute;inset:0;font-family:Alx;color:#fff8ea;text-align:center;pointer-events:none;overflow:hidden}
#o>*{position:absolute;opacity:0}#o>:not(#tap){inset-inline:0}#c{filter:contrast(1.13) saturate(1.22)}
.big{font-weight:800;line-height:1.3;text-shadow:0 2px 3px #1a0f08cc,0 6px 30px #1a0f08aa}
#grade{position:absolute;inset:0;opacity:1!important;background:linear-gradient(#1a0f0866,transparent 32%,transparent 70%,#1a0f0866),radial-gradient(120% 80% at 50% 50%,transparent 55%,#1a0f0866)}
#tags{bottom:120px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:0 40px;opacity:1!important}#tags b{background:#a8492a;border-radius:8px;padding:6px 16px;font-size:24px;font-weight:600;opacity:0;box-shadow:0 4px 14px #0006}
#tap{width:64px;height:64px;border-radius:50%;border:4px solid #fff8ea;background:#fff8ea44}
#fl{background:#fff8ea}#bk{background:#1a0f08}
#chip{width:max-content;margin:auto;background:#fff8ea;color:#2b1d14;border-radius:14px;padding:10px 26px;font-weight:800;font-size:34px;bottom:170px}
#end{inset:0;display:grid;align-content:center;justify-items:center;gap:22px;background:linear-gradient(#1a0f0855,#1a0f08b0 40%,#1a0f08b0 62%,#1a0f0866)}
</style>""",1)
s=s.replace('<canvas id="c"','<canvas id="c"',1).replace('<div id="load">','''<div id="o"><div id="grade"></div><div id="t1" class="big"></div><div id="t2" class="big"></div><div id="tags"><b>تكسير</b><b>نقل كهرباء</b><b>تلييس ودهان</b><b>تأخير</b></div><div id="chip"></div><div id="tap"></div>
<div id="end"><div class="big" style="font-size:35px">«لو بس»<br>قُلها الحين، مو بعد البناء</div><div style="background:#a8492a;border-radius:16px;padding:16px 34px;font-size:36px;font-weight:800">أرسل لنا مخططك</div><div style="font-size:20px;font-weight:600">يوصلك رابط تمشي فيه من جوالك</div><div style="font-size:14px;position:absolute;bottom:56px">فيلا نموذجية. عرض تصوّري ولا يغني عن المخطط الهندسي</div></div>
<div id="bk"></div><div id="fl"></div></div><div id="load">''',1)
# shader: two cut boxes, a height limit and a concrete look
s=s.replace("s.uniforms.uOcc=occ;s.fragmentShader='uniform float uOcc;\\n'+s.fragmentShader","""s.uniforms.uOcc=occ;Object.assign(s.uniforms,CUT);s.vertexShader='varying vec3 wP;\\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='uniform float uOcc,uH,uRaw,uJag;uniform vec3 c0,c1,d0,d1;varying vec3 wP;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}\\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 if(wP.y>uH)discard; vec3 j=vec3(0.,ns(wP.zy*9.)-.5,ns(wP.zy*9.+7.)-.5)*uJag*.16; vec3 q=wP+j; if(all(greaterThan(q,c0))&&all(lessThan(q,c1)))discard; if(all(greaterThan(wP,d0))&&all(lessThan(wP,d1)))discard;
 if(uRaw>.5&&wP.x>8.2&&wP.x<11.88&&wP.z>3.63&&wP.z<7.88&&wP.y>.004&&wP.y<2.6)discard; float vP2=clamp(1.2-distance(wP.yz,vec2(1.6,5.4))*.18,0.,1.); if(uRaw>.5){vec2 u=abs(vNormal.y)>9.?wP.xz:vec2(wP.x+wP.z,wP.y);float n=ns(u*1.3)*.5+ns(u*6.)*.3+ns(u*40.)*.2;float g=.36+.2*n; vec2 b=vec2(u.x/.4+.5*mod(floor(u.y/.2),2.),u.y/.2);vec2 fb=abs(fract(b)-.5);float jn=smoothstep(.44,.49,max(fb.x*.98,fb.y));bool wall=wP.y>.03&&wP.y<3.17; if(wall)g*=mix(1.+.12*(hs(floor(b))-.5),.72,jn); diffuseColor.rgb=vec3(g*1.03,g,g*.95)*(wP.x>8.06?vec3(2.1,1.8,1.35):vec3(.8,.77,.74));}`).replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\\nif(uRaw>.5){irradiance=mix(vec3(1.,.9,.77)*(.75+.75*vP2),min(irradiance,vec3(2.)),.1);}')""")
s=s.replace("const occ={value:1};","const occ={value:1};const V3=(...a)=>({value:new T.Vector3(...a)}),CUT=window.CUT={uH:{value:99},uRaw:{value:0},uJag:{value:0},c0:V3(0,0,0),c1:V3(0,0,0),d0:V3(8.1,-.1,6.12),d1:V3(8.3,2.32,7.3)};")
a=s.index("size();setView('walk');await light('day')"); b=s.index("</script>",a)
import json,sys;sys.path.insert(0,W+'/src');import promo_time as P;mp=json.dumps([round(float(P.anim(i/30)),4) for i in range(int(P.DUR*30))])
s=s[:a]+open(W+'/src/promo.js').read().replace('/*MAP*/[]',mp)+s[b:]
open(W+'/site/promo.html','w').write(s)
