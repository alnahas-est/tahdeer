import {geoContains} from 'd3-geo';import * as tc from 'topojson-client';import fs from 'fs';
const land=JSON.parse(fs.readFileSync('node_modules/world-atlas/land-110m.json'));
const ctry=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const L=tc.feature(land,land.objects.land);
const SA=tc.feature(ctry,{type:'GeometryCollection',geometries:[ctry.objects.countries.geometries.find(g=>g.id==='682')]});
const N=60000,out=[],sa=[];const g=Math.PI*(3-Math.sqrt(5));
for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,th=g*i;const lat=Math.asin(y)*180/Math.PI;let lon=((th*180/Math.PI)%360+540)%360-180;
 const p=[lon,lat];if(geoContains(SA,p))sa.push([+lon.toFixed(2),+lat.toFixed(2)]);else if(geoContains(L,p))out.push([+lon.toFixed(2),+lat.toFixed(2)]);}
fs.writeFileSync('data2.js','const LANDDOTS='+JSON.stringify(out)+';const SADOTS='+JSON.stringify(sa)+';');console.log(out.length,sa.length);
