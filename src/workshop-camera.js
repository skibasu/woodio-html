import gsap from 'gsap';

// Freeze the current decoded frame; never seek or reload the hero video.
// Two photographic planes move left as the camera travels to the right.
export function createWorkshopCamera(video, poster, storageImage) {
  const layer = document.createElement('div');
  layer.className = 'workshop-camera';
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  layer.append(canvas);
  document.body.append(layer);
  let gl, program, vertex, fragment, buffer;
  let lost = false, timeline, finish;
  const textures = [];
  const state = { progress: 0 };
  const makeShader = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader); throw new Error('Camera shader unavailable');
    }
    return shader;
  };
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) throw new Error('WebGL unavailable');
    vertex = makeShader(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 uv; void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}');
    fragment = makeShader(gl.FRAGMENT_SHADER, `precision mediump float;
      varying vec2 uv; uniform sampler2D source; uniform sampler2D destination; uniform float progress;
      void main(){
        float p=progress;
        float depth=sin(p*3.14159265);
        vec2 lens=(uv-.5)/(1.+depth*.025)+.5;
        vec2 outgoing=clamp(lens+vec2(p*.26,depth*.002),.001,.999);
        vec2 incoming=clamp(lens-vec2((1.-p)*.26,depth*.002),.001,.999);
        float blend=smoothstep(.12,.88,p);
        gl_FragColor=vec4(mix(texture2D(source,outgoing).rgb,texture2D(destination,incoming).rgb,blend),1.);
      }`);
    program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Camera program unavailable');
    gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    gl.uniform1i(gl.getUniformLocation(program,'source'),0);gl.uniform1i(gl.getUniformLocation(program,'destination'),1);
  } catch { gl=null; }
  const onLost=e=>{e.preventDefault();lost=true;timeline?.progress(1);};
  canvas.addEventListener('webglcontextlost',onLost);

  function photograph(media, isHero) {
    const output=document.createElement('canvas');
    const dpr=Math.min(devicePixelRatio,1.5);
    output.width=Math.round(innerWidth*dpr);output.height=Math.round(innerHeight*dpr);
    const ctx=output.getContext('2d');
    const w=output.width,h=output.height;
    const iw=media.videoWidth||media.naturalWidth,ih=media.videoHeight||media.naturalHeight;
    const scale=Math.max(w/iw,h/ih),position=isHero&&innerWidth<=760?.67:.5;
    ctx.drawImage(media,(w-iw*scale)*position,(h-ih*scale)*.5,iw*scale,ih*scale);
    const shade=ctx.createLinearGradient(0,0,w,0);
    if(isHero){
      if(innerWidth<=760){shade.addColorStop(0,'rgba(24,14,9,.8)');shade.addColorStop(.65,'rgba(24,14,9,.4)');shade.addColorStop(1,'rgba(24,14,9,.1)');}
      else {shade.addColorStop(0,'rgba(24,14,9,.9)');shade.addColorStop(.25,'rgba(24,14,9,.6)');shade.addColorStop(.57,'rgba(24,14,9,.08)');shade.addColorStop(1,'rgba(24,14,9,0)');}
    }else{shade.addColorStop(0,'rgba(24,14,9,.65)');shade.addColorStop(.7,'rgba(24,14,9,.1)');shade.addColorStop(1,'rgba(24,14,9,.1)');}
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    const vertical=ctx.createLinearGradient(0,h,0,0);
    if(isHero){vertical.addColorStop(0,'rgba(22,13,9,.8)');vertical.addColorStop(.25,'rgba(22,13,9,0)');vertical.addColorStop(.8,'rgba(22,13,9,0)');vertical.addColorStop(1,'rgba(22,13,9,.3)');}
    else {vertical.addColorStop(0,'rgba(22,13,9,.25)');vertical.addColorStop(.45,'rgba(22,13,9,0)');vertical.addColorStop(1,'rgba(22,13,9,0)');}
    ctx.fillStyle=vertical;ctx.fillRect(0,0,w,h);
    return output;
  }
  function upload(image,unit){
    const texture=gl.createTexture();textures.push(texture);
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  }
  const clearTextures=()=>{if(gl)textures.splice(0).forEach(texture=>gl.deleteTexture(texture));};
  return {
    async play({toPortfolio, change, fromPage}) {
      try { await storageImage.decode(); if(!poster.complete)await poster.decode(); } catch {change();return;}
      const liveFrame=video.readyState>=2&&video.classList.contains('is-playing')?video:poster;
      // Capture before the page is hidden. Keeping currentTime untouched is essential.
      video.pause();
      const heroFrame=photograph(liveFrame,true),storageFrame=photograph(storageImage,false);
      const source=toPortfolio?heroFrame:storageFrame,destination=toPortfolio?storageFrame:heroFrame;
      canvas.width=source.width;canvas.height=source.height;
      state.progress=0;layer.style.visibility='visible';layer.style.opacity='1';
      fromPage.classList.add('camera-departing');
      const outgoing=fromPage.querySelectorAll(toPortfolio?'.hero-content,.hero-bottom':'h1');
      if(gl&&!lost){
        gl.useProgram(program);gl.viewport(0,0,canvas.width,canvas.height);clearTextures();upload(source,0);upload(destination,1);
        const progress=gl.getUniformLocation(program,'progress');
        const draw=()=>{gl.uniform1f(progress,toPortfolio?state.progress:1-state.progress);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
        // Reverse the travel for the return journey by keeping the texture order fixed.
        if(!toPortfolio){clearTextures();upload(heroFrame,0);upload(storageFrame,1);}
        draw();
        return new Promise(resolve=>{
          finish=()=>{layer.style.visibility='hidden';fromPage.classList.remove('camera-departing');clearTextures();gsap.set(outgoing,{clearProps:'opacity,transform'});finish=null;resolve();};
          timeline=gsap.timeline({onComplete:finish});
          timeline.to(outgoing,{opacity:0,x:toPortfolio?-40:40,duration:.55,ease:'power2.inOut'},0);
          timeline.to(state,{progress:1,duration:3.4,ease:'power2.inOut',onUpdate:draw},.15);
          timeline.call(change,[],3.55);
          timeline.to(layer,{opacity:0,duration:.18,ease:'none'},3.55);
        });
      }
      // Static photographic fallback; no video seek and no blank/brown frame.
      canvas.hidden=true;layer.style.backgroundImage=`url(${toPortfolio?storageImage.src:poster.src})`;
      fromPage.classList.remove('camera-departing');
      layer.style.opacity='0';
      return new Promise(resolve=>{
        finish=()=>{layer.style.visibility='hidden';canvas.hidden=false;layer.style.backgroundImage='';finish=null;resolve();};
        timeline=gsap.timeline({onComplete:finish}).to(layer,{opacity:1,duration:1.2}).call(change).to(layer,{opacity:0,duration:.2});
      });
    },
    destroy(){if(timeline?.isActive())timeline.progress(1);timeline?.kill();finish?.();clearTextures();canvas.removeEventListener('webglcontextlost',onLost);if(gl){gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);}layer.remove();}
  };
}
