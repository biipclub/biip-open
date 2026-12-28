import { useEffect, useRef, type CSSProperties } from "react";

const BLEED = 14;

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uOff,uLn,uDpr,uT,uA,uC,uWd,uDw,uAh,uRays,uGh,uOpacity,uLight;
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float noise(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}
vec3 band(float u){
  vec3 c0=vec3(.62,.22,.2),c1=vec3(.91,.51,.23),c2=vec3(.94,.76,.35),c3=vec3(1.,.86,.55),c4=vec3(.93,.52,.4),c5=vec3(.96,.66,.3);
  u=clamp(u*.5+.5,0.,1.)*5.;
  vec3 c=mix(c0,c1,clamp(u,0.,1.));
  c=mix(c,c2,clamp(u-1.,0.,1.));c=mix(c,c3,clamp(u-2.,0.,1.));
  c=mix(c,c4,clamp(u-3.,0.,1.));c=mix(c,c5,clamp(u-4.,0.,1.));
  return c;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x/uDpr-uRes.x*.5,gl_FragCoord.y/uDpr-uOff);
  float S=uRes.x*.5-uOff;
  float xn=p.x/S;
  float dx=(p.x-uC)/uWd;
  float env=exp(-dx*dx*1.8);
  float dd=(p.x-uC)/uDw;
  float h=uAh*exp(-dd*dd*2.4);
  float d=p.y-h;
  float u=xn+.2*sin(uT*.33)+.1*sin(uT*.9+xn*2.);
  vec3 col=band(u);
  float soft=mix(16.,7.5,uA);
  col=mix(col,col*vec3(.92,.78,.7),uLight*.5);
  vec3 W=mix(vec3(1.,.95,.84),col,uLight*.85);
  vec3 pastel=mix(col,W,.3);
  float above=exp(-max(d,0.)/uGh);
  float inside=smoothstep(soft*.5,-soft,d)*(.62+.38*smoothstep(0.,uAh+1.,p.y));
  float rim=exp(-abs(d)/(soft*.75))*exp(-dd*dd*1.6);
  float line=exp(-p.y/1.7);
  float n=noise(p.x*.016+uT*.26)*.6+noise(p.x*.04-uT*.4+3.)*.4;
  float rays=uRays*pow(n,1.4)*exp(-max(d,0.)/(26.+96.*uRays))*smoothstep(-8.,10.,d)*exp(-xn*xn*.7);
  vec3 rayCol=mix(band(u*.85+(n-.5)*.7),W,.12);
  vec3 c=vec3(0.);
  c+=col*above*env*(.55+.05*uA);
  c+=col*exp(-p.y/(18.+70.*uA))*env*.28*uA;
  c+=pastel*inside*env*(.3+.08*uA);
  c+=mix(pastel,W,.35)*rim*env*(.1+.3*uA);
  c+=vec3(.93,.52,.4)*exp(-abs(d-4.)/2.4)*env*.18*uA;
  c+=vec3(1.,.86,.55)*exp(-abs(d+4.)/2.4)*env*.16*uA;
  c+=rayCol*rays*.66;
  c+=mix(col,W,.35)*line*env*uLn*exp(-xn*xn*1.5);
  c+=(hash(gl_FragCoord.x*1.31+gl_FragCoord.y*7.17)-.5)/255.;
  c=clamp(c*.92*uOpacity,0.,1.);
  float a=max(c.r,max(c.g,c.b));
  gl_FragColor=vec4(c,a);
}`;

const ease = (v: number, to: number, dt: number, tau: number) => v + (to - v) * (1 - Math.exp(-dt / tau));

export function ChatAurora({
  beat,
  stir,
  opacity = 0.8,
  className = "",
  style,
}: {
  beat: number;
  stir: number;
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pulse = useRef({ talk: 0, type: 0, bump: 0 });
  const seen = useRef({ beat, stir });

  useEffect(() => {
    if (beat > seen.current.beat) {
      pulse.current.talk = 1.6;
      pulse.current.bump = 1;
    }
    seen.current.beat = beat;
  }, [beat]);

  useEffect(() => {
    if (stir !== seen.current.stir) {
      pulse.current.type = 1.2;
      pulse.current.bump = Math.max(pulse.current.bump, 0.5);
    }
    seen.current.stir = stir;
  }, [stir]);

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!el || !gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = U("uRes"),
      uOff = U("uOff"),
      uLn = U("uLn"),
      uDpr = U("uDpr"),
      uT = U("uT"),
      uA = U("uA"),
      uC = U("uC");
    const uWd = U("uWd"),
      uDw = U("uDw"),
      uAh = U("uAh"),
      uRays = U("uRays"),
      uGh = U("uGh"),
      uOpacity = U("uOpacity"),
      uLight = U("uLight");

    let w = 0;
    let h = 0;
    let dpr = 1;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.max(1, Math.round(w * dpr));
      el.height = Math.max(1, Math.round(h * dpr));
      gl.viewport(0, 0, el.width, el.height);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let a = 0;
    let light = 0;
    let frames = 0;
    const readTheme = () => (light = el.closest("[data-theme]")?.getAttribute("data-theme") === "light" ? 1 : 0);
    readTheme();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += reduced ? dt * 0.35 : dt;
      const k = pulse.current;
      k.talk = Math.max(0, k.talk - dt);
      k.type = Math.max(0, k.type - dt);
      k.bump = ease(k.bump, 0, dt, 0.22);
      const target = k.talk > 0 ? 1 : k.type > 0 ? 0.45 : 0.08;
      a = ease(a, target, dt, target > a ? 0.3 : 0.6);
      const voice = k.talk > 0 ? 0.78 + 0.14 * Math.sin(t * 6.3) * Math.sin(t * 2.7) + 0.16 * k.bump : 0.2 * k.bump;
      const S = w / 2;
      const wander = S * 0.85 * Math.sin(t * ((2 * Math.PI) / 7));
      if (++frames % 30 === 0) readTheme();
      if (visible && w > 0) {
        gl.uniform2f(uRes, w, h);
        gl.uniform1f(uOff, BLEED);
        gl.uniform1f(uLn, 0.55);
        gl.uniform1f(uDpr, dpr);
        gl.uniform1f(uT, t);
        gl.uniform1f(uA, a);
        gl.uniform1f(uC, wander * (1 - a) + S * 0.05 * Math.sin(t * 0.7) * a);
        gl.uniform1f(uWd, Math.max(1, S * (0.56 + 0.98 * a)));
        gl.uniform1f(uDw, Math.max(1, S * (0.5 + 0.52 * a)));
        gl.uniform1f(uAh, 18 + 40 * a * (0.84 + 0.22 * voice));
        gl.uniform1f(uRays, a * (0.6 + 0.4 * voice));
        gl.uniform1f(uGh, 46 - 6 * a);
        gl.uniform1f(uOpacity, opacity);
        gl.uniform1f(uLight, light);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, [opacity]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={`pointer-events-none absolute blur-[5px] ${className}`}
      style={{ left: -BLEED, right: -BLEED, bottom: -BLEED, width: `calc(100% + ${BLEED * 2}px)`, ...style }}
    />
  );
}
