/**
 * SideRays Component
 * Creates an animated ray effect using WebGL and OGL library
 */

class SideRays {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      speed: 2.5,
      rayColor1: "#EAB308",
      rayColor2: "#96c8ff",
      intensity: 2,
      spread: 2,
      origin: "top-right",
      tilt: 0,
      saturation: 1.5,
      blend: 0.75,
      falloff: 1.6,
      opacity: 1.0,
      ...options,
    };

    this.renderer = null;
    this.uniforms = null;
    this.mesh = null;
    this.animationId = null;
    this.isVisible = false;
    this.observer = null;
    this.cleanupFunction = null;

    this.init();
  }

  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? [
          parseInt(result[1], 16) / 255,
          parseInt(result[2], 16) / 255,
          parseInt(result[3], 16) / 255,
        ]
      : [1, 1, 1];
  }

  originToFlip(origin) {
    const flipMap = {
      "top-left": [1, 0],
      "bottom-right": [0, 1],
      "bottom-left": [1, 1],
      "top-right": [0, 0],
    };
    return flipMap[origin] || [0, 0];
  }

  init() {
    // Set up intersection observer
    this.observer = new IntersectionObserver(
      (entries) => {
        this.isVisible = entries[0].isIntersecting;
        if (this.isVisible && !this.renderer) {
          this.initializeWebGL();
        }
      },
      { threshold: 0.1 },
    );

    this.observer.observe(this.container);
  }

  initializeWebGL() {
    if (!this.container || this.renderer) return;

    // Wait a bit for the container to be ready
    setTimeout(async () => {
      if (!this.container || !this.isVisible) return;

      try {
        // Dynamically import OGL (works in plain <script> tags, no type="module" needed)
        const { Renderer, Triangle, Program, Mesh } =
          await import("https://cdn.jsdelivr.net/npm/ogl@1.0.11/+esm");

        // Create renderer
        const renderer = new Renderer({
          dpr: Math.min(window.devicePixelRatio, 2),
          alpha: true,
        });

        this.renderer = renderer;
        const gl = renderer.gl;

        // Set up canvas
        gl.canvas.style.width = "100%";
        gl.canvas.style.height = "100%";

        // Clear container and append canvas
        while (this.container.firstChild) {
          this.container.removeChild(this.container.firstChild);
        }
        this.container.appendChild(gl.canvas);

        // Vertex shader
        const vert = `
                    attribute vec2 position;
                    void main() {
                        gl_Position = vec4(position, 0.0, 1.0);
                    }
                `;

        // Fragment shader
        const frag = `precision highp float;

                    uniform float iTime;
                    uniform vec2 iResolution;
                    uniform float iSpeed;
                    uniform vec3 iRayColor1;
                    uniform vec3 iRayColor2;
                    uniform float iIntensity;
                    uniform float iSpread;
                    uniform float iFlipX;
                    uniform float iFlipY;
                    uniform float iTilt;
                    uniform float iSaturation;
                    uniform float iBlend;
                    uniform float iFalloff;
                    uniform float iOpacity;

                    float rayStrength(vec2 raySource, vec2 rayRefDirection, vec2 coord, float seedA, float seedB, float speed) {
                        vec2 sourceToCoord = coord - raySource;
                        float cosAngle = dot(normalize(sourceToCoord), rayRefDirection);
                        return clamp(
                            (0.45 + 0.15 * sin(cosAngle * seedA + iTime * speed)) +
                            (0.3 + 0.2 * cos(-cosAngle * seedB + iTime * speed)),
                            0.0, 1.0) *
                            clamp((iResolution.x - length(sourceToCoord)) / iResolution.x, 0.5, 1.0);
                    }

                    void main() {
                        vec2 fragCoord = gl_FragCoord.xy;
                        if (iFlipX > 0.5) fragCoord.x = iResolution.x - fragCoord.x;
                        if (iFlipY > 0.5) fragCoord.y = iResolution.y - fragCoord.y;

                        vec2 coord = vec2(fragCoord.x, iResolution.y - fragCoord.y);
                        vec2 rayPos = vec2(iResolution.x * 1.1, -0.5 * iResolution.y);

                        float tiltRad = iTilt * 3.14159265 / 180.0;
                        float cs = cos(tiltRad);
                        float sn = sin(tiltRad);
                        vec2 rel = coord - rayPos;
                        vec2 tiltedCoord = vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs) + rayPos;

                        float halfSpread = iSpread * 0.275;
                        vec2 rayRefDir1 = normalize(vec2(cos(0.785398 + halfSpread), sin(0.785398 + halfSpread)));
                        vec2 rayRefDir2 = normalize(vec2(cos(0.785398 - halfSpread), sin(0.785398 - halfSpread)));

                        vec4 rays1 = vec4(iRayColor1, 1.0) * rayStrength(rayPos, rayRefDir1, tiltedCoord, 36.2214, 21.11349, iSpeed);
                        vec4 rays2 = vec4(iRayColor2, 1.0) * rayStrength(rayPos, rayRefDir2, tiltedCoord, 22.3991, 18.0234, iSpeed * 0.2);

                        vec4 color = rays1 * (1.0 - iBlend) * 0.9 + rays2 * iBlend * 0.9;

                        float distanceToLight = length(fragCoord.xy - vec2(rayPos.x, iResolution.y - rayPos.y)) / iResolution.y;
                        float brightness = iIntensity * 0.4 / pow(max(distanceToLight, 0.001), iFalloff);
                        color.rgb *= brightness;

                        float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
                        color.rgb = mix(vec3(gray), color.rgb, iSaturation);

                        color.a = max(color.r, max(color.g, color.b)) * iOpacity;
                        gl_FragColor = color;
                    }
                `;

        // Set up uniforms
        const [flipX, flipY] = this.originToFlip(this.options.origin);
        const uniforms = {
          iTime: { value: 0 },
          iResolution: { value: [1, 1] },
          iSpeed: { value: this.options.speed },
          iRayColor1: { value: this.hexToRgb(this.options.rayColor1) },
          iRayColor2: { value: this.hexToRgb(this.options.rayColor2) },
          iIntensity: { value: this.options.intensity },
          iSpread: { value: this.options.spread },
          iFlipX: { value: flipX },
          iFlipY: { value: flipY },
          iTilt: { value: this.options.tilt },
          iSaturation: { value: this.options.saturation },
          iBlend: { value: this.options.blend },
          iFalloff: { value: this.options.falloff },
          iOpacity: { value: this.options.opacity },
        };

        this.uniforms = uniforms;

        // Create geometry and program
        const geometry = new Triangle(gl);
        const program = new Program(gl, {
          vertex: vert,
          fragment: frag,
          uniforms,
        });
        const mesh = new Mesh(gl, { geometry, program });

        this.mesh = mesh;

        // Handle resizing
        const updateSize = () => {
          if (!this.container || !this.renderer) return;
          this.renderer.dpr = Math.min(window.devicePixelRatio, 2);
          const { clientWidth: w, clientHeight: h } = this.container;
          this.renderer.setSize(w, h);
          uniforms.iResolution.value = [
            w * this.renderer.dpr,
            h * this.renderer.dpr,
          ];
        };

        // Animation loop
        const loop = (t) => {
          if (!this.renderer || !this.uniforms || !this.mesh) return;
          this.uniforms.iTime.value = t * 0.001;
          try {
            this.renderer.render({ scene: this.mesh });
            this.animationId = requestAnimationFrame(loop);
          } catch (e) {
            console.error("Render error:", e);
          }
        };

        window.addEventListener("resize", updateSize);
        updateSize();
        this.animationId = requestAnimationFrame(loop);

        // Store cleanup function
        this.cleanupFunction = () => {
          if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
          }
          window.removeEventListener("resize", updateSize);
          if (this.renderer) {
            try {
              const loseCtx =
                this.renderer.gl.getExtension("WEBGL_lose_context");
              if (loseCtx) loseCtx.loseContext();
              const canvas = this.renderer.gl.canvas;
              if (canvas && canvas.parentNode) {
                canvas.parentNode.removeChild(canvas);
              }
            } catch (e) {}
          }
          this.renderer = null;
          this.uniforms = null;
          this.mesh = null;
        };
      } catch (error) {
        console.error("Failed to initialize WebGL:", error);
      }
    }, 10);
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.cleanupFunction) {
      this.cleanupFunction();
      this.cleanupFunction = null;
    }
  }
}

// Initialize SideRays when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("side-rays-container");
  if (container) {
    window.sideRays = new SideRays(container, {
      speed: 2.5,
      rayColor1: "#EAB308",
      rayColor2: "#96c8ff",
      intensity: 2,
      spread: 2,
      origin: "top-right",
      tilt: 0,
      saturation: 1.5,
      blend: 0.75,
      falloff: 1.6,
      opacity: 1.0,
    });
  }
});
