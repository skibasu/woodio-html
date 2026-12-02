import gsap from 'gsap';

// A single-purpose WebGL wood-grain dissolve. No continuous render loop.
export function createTransition(element, canvas) {
  let gl;
  try { gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false }); } catch { /* CSS fallback */ }
  let lost = false;
  let program, buffer, vertex, fragment, progress, resolution;
  const state = { value: 0 };
  const label = element.querySelector('span');
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); throw new Error('Shader unavailable'); }
    return shader;
  };
  try {
    if (!gl) throw new Error('WebGL unavailable');
    vertex = compile(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }');
    fragment = compile(gl.FRAGMENT_SHADER, `precision mediump float;
      varying vec2 uv; uniform float progress; uniform vec2 resolution;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
        vec2 p=uv; p.x*=resolution.x/resolution.y;
        float n=noise(vec2(p.x*3.,p.y*17.));
        float grain=noise(vec2(p.x*45.+sin(p.y*8.)*.8,p.y*2.));
        float field=uv.x*.67+n*.18+grain*.15;
        float alpha=1.-smoothstep(progress*1.35-.13,progress*1.35+.03,field);
        vec3 base=mix(vec3(.095,.052,.033),vec3(.22,.13,.08),grain*.6+n*.2);
        gl_FragColor=vec4(base,alpha);
      }`);
    program = gl.createProgram(); gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader link unavailable');
    gl.useProgram(program); buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    const a=gl.getAttribLocation(program,'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    progress=gl.getUniformLocation(program,'progress'); resolution=gl.getUniformLocation(program,'resolution');
    element.style.background='transparent';
  } catch { gl = null; canvas.hidden=true; }
  const draw=()=>{
    if (!gl || lost) return;
    const ratio=Math.min(devicePixelRatio,1.5);
    const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    gl.uniform2f(resolution,w,h);gl.uniform1f(progress,state.value);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  };
  const onLost=e=>{e.preventDefault();lost=true;canvas.hidden=true;element.style.background='#20140f';};
  canvas.addEventListener('webglcontextlost',onLost);
  let timeline;
  return {
    play(change){
      return new Promise(resolve=>{
        element.style.visibility='visible';element.style.pointerEvents='all';
        state.value=0;draw();
        gsap.set(label,{opacity:0,y:8});
        timeline=gsap.timeline({onComplete(){element.style.visibility='hidden';element.style.pointerEvents='none';resolve();}});
        if(gl&&!lost){
          timeline.to(state,{value:1,duration:1.05,ease:'power2.inOut',onUpdate:draw});
          timeline.to(label,{opacity:1,y:0,duration:.5},.38);
          timeline.call(change,[],1.05);
          timeline.to(label,{opacity:0,y:-8,duration:.45},1.25);
          timeline.to(state,{value:0,duration:1.15,ease:'power2.inOut',onUpdate:draw},1.38);
        }else{
          timeline.fromTo(element,{opacity:0},{opacity:1,duration:.65});
          timeline.to(label,{opacity:1,duration:.4},.2);timeline.call(change,[],.7);
          timeline.to(element,{opacity:0,duration:.7},1.1);
        }
      });
    },
    destroy(){if(timeline?.isActive())timeline.progress(1);timeline?.kill();canvas.removeEventListener('webglcontextlost',onLost);if(gl){gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);}}
  };
}
