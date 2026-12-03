// WebGL adaptation of Zenith's Waves (Audio), tuned to Abyss [OLED tuned].
// https://steamcommunity.com/sharedfiles/filedetails/?id=3462224296
// https://steamcommunity.com/sharedfiles/filedetails/?id=3482234140
const wallpaper = document.querySelector(".wallpaper");
const motionControl = document.querySelector(".motion-control");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function startWallpaper() {
  const gl = wallpaper.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) return;

  const vertexSource = `
    attribute vec2 position;
    void main() {
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;
  const fragmentSource = `
    precision highp float;
    uniform vec2 resolution;
    uniform float time;

    void main() {
      vec2 screen = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
      vec2 scene = vec2(16.0 / 9.0, 1.0);
      vec2 centered = (screen - resolution * 0.5)
        * min(scene.x / resolution.x, scene.y / resolution.y);
      vec2 wave = (centered + scene * 0.5) * 4.0 - scene;
      float phase = time * 1.3;

      for (int step = 1; step < 5; step++) {
        float i = float(step);
        float strength = 1.3 / i;
        wave.x += strength * cos(2.5 * i * wave.y + phase);
        wave.y += strength * cos(1.5 * i * wave.x + phase);
      }

      float angle = phase - wave.y - wave.x;
      vec3 violet = vec3(0.223529, 0.062745, 0.207843);
      vec3 indigo = vec3(0.007843, 0.027451, 0.145098);
      vec3 tint = mix(violet, indigo, 0.5 + 0.5 * sin(angle));
      vec3 light = tint * 0.7 / max(abs(sin(angle)), 0.001);
      vec3 rgb = clamp(light, 0.0, 1.0);
      // Match the preset's dark violet grading while keeping the thin highlights.
      rgb = pow(rgb, vec3(1.8)) * vec3(0.82, 0.55, 1.0);
      gl_FragColor = vec4(rgb, 1.0);
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  gl.useProgram(program);
  const positions = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positions);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "resolution");
  const time = gl.getUniformLocation(program, "time");

  let animationFrame = null;
  let previousTime = null;
  let elapsed = 0;
  const playbackRate = 0.4;

  function draw(now) {
    if (previousTime !== null) elapsed += Math.min(now - previousTime, 50) * playbackRate / 1000;
    previousTime = now;

    const scale = Math.min(window.devicePixelRatio, 1.5, 1920 / window.innerWidth);
    const width = Math.max(1, Math.round(window.innerWidth * scale));
    const height = Math.max(1, Math.round(window.innerHeight * scale));
    if (wallpaper.width !== width || wallpaper.height !== height) {
      wallpaper.width = width;
      wallpaper.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform2f(resolution, width, height);
    gl.uniform1f(time, elapsed % (2 * Math.PI / 1.3));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    animationFrame = requestAnimationFrame(draw);
  }

  function play() {
    wallpaper.hidden = false;
    motionControl.textContent = "Pause background";
    animationFrame = requestAnimationFrame(draw);
  }

  function pause() {
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
    previousTime = null;
    motionControl.textContent = "Play background";
  }

  motionControl.addEventListener("click", () => {
    if (animationFrame === null) play();
    else pause();
  });
  reducedMotion.addEventListener("change", (event) => {
    if (event.matches) {
      pause();
      wallpaper.hidden = true;
    }
  });
  wallpaper.addEventListener("webglcontextlost", () => {
    pause();
    wallpaper.hidden = true;
    motionControl.hidden = true;
  });

  motionControl.hidden = false;
  if (reducedMotion.matches) pause();
  else play();
}

try {
  startWallpaper();
} catch (error) {
  console.warn("Wallpaper animation could not start.", error);
}
