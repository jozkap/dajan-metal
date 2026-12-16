// Rez plameňom cez oceľovú platňu. Polohu rezu riadi scroll, WebGL kreslí oceľ a teplo.
(() => {
  const sec = document.querySelector('[data-rez]');
  const stage = sec.querySelector('.rez-stage');
  const cv = sec.querySelector('canvas');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calm) sec.classList.add('still');
  const flat = () => { sec.classList.add('still', 'flat'); cv.remove(); };
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return flat();

  const frag = `
precision highp float;
uniform vec2 R; uniform float D,TIP,SEP,T; uniform vec4 B;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
float kerf(float x){return .5*(B.y+B.w)+6.*(n(vec2(x*.011,3.))-.5)+2.2*(n(vec2(x*.07,9.))-.5);}
vec3 hot(float t){return vec3(1.,.34,.06)*smoothstep(0.,.55,t)+vec3(0.,.42,.22)*smoothstep(.45,.95,t)+vec3(0.,.16,.5)*smoothstep(.85,1.2,t);}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D;
  vec3 soot=vec3(20.,17.,15.)/255.,c=soot;
  float k=kerf(p.x),low=step(k+SEP*.5,p.y);
  vec2 m=p-vec2(0.,low*SEP);
  float d=mix(k-m.y,m.y-k,low);
  float W=B.z-B.x,be=TIP-p.x;
  float heat=be>0.?exp(-be/(W*.34)):0.;
  bool plate=m.x>B.x&&m.x<B.z&&m.y>B.y&&m.y<B.w&&d>0.;
  float on=step(B.x-30.,TIP)*step(TIP,B.z+30.);
  float tr=length(p-vec2(TIP,k));
  float fl=.9+.1*n(vec2(T*9.,1.));
  if(plate){
    // okuje, smer valcovania, zrno, hrdza
    float sc=fbm(m*vec2(.0045,.011)+4.),ro=fbm(m*vec2(.02,.42))*.6+fbm(m*.05+9.)*.4,gr=h(floor(m*1.5));
    float sp=smoothstep(.5,.85,fbm(m*.009+40.));
    vec3 st=mix(vec3(.088,.088,.092),vec3(.19,.198,.212),smoothstep(.2,.75,sc));
    st*=.86+.24*ro; st+=(gr-.5)*.014; st=mix(st,st*vec3(1.1,.96,.86)*.86,sp*.7);
    st*=1.1-.35*(m.y-B.y)/(B.w-B.y);
    float bo=min(min(m.x-B.x,B.z-m.x),min(m.y-B.y,B.w-m.y));
    st+=.11*smoothstep(2.2,.4,bo);
    st+=on*fl*exp(-tr/min(230.,W*.3))*vec3(.34,.14,.045)*(.6+ro);
    if(be>0.){
      // popúšťacie farby pri vychladnutom reze: slamová, purpurová, modrá
      float co=(1.-smoothstep(.1,.75,heat));
      float wv=d*(.8+.5*n(vec2(m.x*.006,low*7.)))+5.*(n(vec2(m.x*.03,d*.1))-.5);
      st=mix(st,vec3(.40,.30,.15),.34*co*smoothstep(4.,9.,wv)*smoothstep(17.,11.,wv));
      st=mix(st,vec3(.27,.15,.27),.34*co*smoothstep(11.,17.,wv)*smoothstep(25.,18.,wv));
      st=mix(st,vec3(.14,.21,.36),.34*co*smoothstep(18.,25.,wv)*smoothstep(42.,27.,wv));
      st+=hot(heat)*exp(-d/(2.+9.*heat))*smoothstep(.04,.3,heat)*smoothstep(0.,14.,be);
      st+=vec3(.62,.2,.04)*exp(-d/46.)*heat*heat*.62*smoothstep(0.,150.,be);
      st=mix(st,mix(vec3(.02),hot(heat*1.15),smoothstep(.06,.4,heat)),smoothstep(2.6,1.2,d));
    }
    c=st;
  } else if(p.x>B.x&&p.x<B.z&&SEP>.5&&p.y>k&&p.y<k+SEP){
    // medzera a rezná hrana spodného kusa s ryhami po plameni
    float th=min(SEP,15.),e=k+SEP-p.y;
    if(e<th){float dr=n(vec2(p.x*.55+e*.22,e*.05));c=vec3(.2,.195,.19)*(.45+.8*dr)*(1.-.4*e/th)+vec3(.5,.16,.03)*heat*.8;}
    else c=soot*.55;
  }
  if(on>0.){
    c+=fl*(vec3(1.,.93,.78)*exp(-tr*tr/46.)*1.5+vec3(1.,.5,.16)*exp(-tr/15.)*.75+vec3(1.,.36,.08)*exp(-tr/72.)*.22);
  }
  gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);
}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return flat();
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['R', 'D', 'TIP', 'SEP', 'T', 'B'].map(k => [k, gl.getUniformLocation(pr, k)]));

  let w = 0, hh = 0, dpr = 1, box = [0, 0, 0, 0], seen = false, cur = calm ? 1 : 0, raf = 0;

  const target = () => {
    const r = sec.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height - hh)));
  };
  const draw = t => {
    const span = box[2] - box[0];
    // 0 až .7 rez, .69 až .92 spodný kus klesne
    const tip = box[0] - 40 + Math.min(1, cur / .7) * (span + 80) + Math.max(0, cur - .7) * span * 4.5;
    const s = Math.min(1, Math.max(0, (cur - .69) / .23));
    const sep = (1 - Math.pow(1 - s, 3)) * hh * .075;
    stage.style.setProperty('--sep', sep.toFixed(1) + 'px');
    gl.uniform2f(u.R, cv.width, cv.height);
    gl.uniform1f(u.D, dpr);
    gl.uniform1f(u.TIP, tip);
    gl.uniform1f(u.SEP, sep);
    gl.uniform1f(u.T, t / 1000 % 1000);
    gl.uniform4f(u.B, ...box);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = t => {
    raf = 0;
    const go = calm ? 1 : target();
    const before = cur;
    cur += (go - cur) * .14;
    if (Math.abs(go - cur) < .0004) cur = go;
    draw(t);
    // kreslí sa len keď je sekcia na obrazovke a niečo sa hýbe alebo horí hrot
    if (seen && !calm && (cur !== before || (cur > .02 && cur < .7))) raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const size = () => {
    w = stage.clientWidth;
    hh = stage.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, w <= 760 ? 1.2 : 1.5); // na mobile menej bodov, plynulejší scroll
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(hh * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    const mx = parseFloat(getComputedStyle(sec.nextElementSibling).paddingLeft);
    const top = Math.max(84, hh * .11);
    box = [mx, top, w - mx, hh - top];
    kick();
  };

  new IntersectionObserver(([e]) => {
    // po skoku cez menu sa rez nedobieha, začne rovno v správnej polohe
    if (e.isIntersecting && !seen && !calm) cur = target();
    seen = e.isIntersecting;
    if (seen) kick();
  }, { rootMargin: '20%' }).observe(sec);
  addEventListener('scroll', () => { if (seen) kick(); }, { passive: true });
  new ResizeObserver(size).observe(stage);
  cv.addEventListener('webglcontextlost', flat);
})();
