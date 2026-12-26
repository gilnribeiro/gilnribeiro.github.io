import { useEffect, useRef, useState } from 'react'
import { hexToRgb, readThemeColor, subscribePalette } from '../theme'

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 1.0 - (a_pos.y * 0.5 + 0.5));
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_res;
uniform vec2 u_texSize;
uniform vec3 u_accent;
uniform vec3 u_ground;
uniform vec3 u_secondary;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = v_uv;
  float canvasAspect = u_res.x / max(u_res.y, 1.0);
  float texAspect = u_texSize.x / max(u_texSize.y, 1.0);
  if (canvasAspect > texAspect) {
    float scale = texAspect / canvasAspect;
    uv.y = (uv.y - 0.5) * scale + 0.40;
  } else {
    float scale = canvasAspect / texAspect;
    uv.x = (uv.x - 0.5) * scale + 0.5;
  }
  uv = clamp(uv, 0.0, 1.0);
  vec2 focus = vec2(0.465, 0.385);
  uv = (uv - 0.5) / 3.05 + focus;
  uv = clamp(uv, 0.0, 1.0);
  vec3 sampleColor = texture2D(u_tex, uv).rgb;
  sampleColor = pow(sampleColor, vec3(0.96));
  float lum = dot(sampleColor, vec3(0.299, 0.587, 0.114));
  vec3 graded = mix(vec3(lum), sampleColor, 0.86);
  graded = mix(graded, graded * mix(vec3(1.0), u_accent, 0.35), 0.10);
  graded += u_secondary * lum * 0.03;
  float band = step(0.5, fract(gl_FragCoord.y / 4.0));
  graded *= 0.95 + 0.05 * band;
  float grain = (hash(floor(gl_FragCoord.xy / 2.0)) - 0.5) * 0.02;
  gl_FragColor = vec4(clamp(graded + grain, 0.0, 1.0), 1.0);
}
`

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) {
    return null
  }
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

export function PortraitCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
    if (!gl) {
      setFailed(true)
      return
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERT)
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAG)
    if (!vertex || !fragment) {
      setFailed(true)
      return
    }

    const program = gl.createProgram()
    if (!program) {
      setFailed(true)
      return
    }
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFailed(true)
      return
    }

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    const position = gl.getAttribLocation(program, 'a_pos')
    const textureUniform = gl.getUniformLocation(program, 'u_tex')
    const resolutionUniform = gl.getUniformLocation(program, 'u_res')
    const textureSizeUniform = gl.getUniformLocation(program, 'u_texSize')
    const accentUniform = gl.getUniformLocation(program, 'u_accent')
    const groundUniform = gl.getUniformLocation(program, 'u_ground')
    const secondaryUniform = gl.getUniformLocation(program, 'u_secondary')
    const texture = gl.createTexture()

    let textureSize = { width: 1, height: 1 }
    let ready = false
    let frame = 0

    const image = new Image()
    image.src = '/photos/surf-portrait.jpg'

    function draw() {
      if (!ready || !gl || !canvas) {
        return
      }
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(rect.width * dpr))
      const height = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.uniform1i(textureUniform, 0)
      gl.uniform2f(resolutionUniform, width, height)
      gl.uniform2f(textureSizeUniform, textureSize.width, textureSize.height)
      const host = canvas.closest('.panel') ?? document.documentElement
      const hostStyle = getComputedStyle(host)
      const accent = hexToRgb(hostStyle.getPropertyValue('--accent').trim() || readThemeColor('--accent', '#3df0ff'))
      const ground = hexToRgb(readThemeColor('--ground', '#07080d'))
      const secondary = hexToRgb(
        hostStyle.getPropertyValue('--secondary').trim() || readThemeColor('--secondary', '#ff3d9a'),
      )
      gl.uniform3f(accentUniform, accent[0], accent[1], accent[2])
      gl.uniform3f(groundUniform, ground[0], ground[1], ground[2])
      gl.uniform3f(secondaryUniform, secondary[0], secondary[1], secondary[2])
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    image.onload = () => {
      if (!gl) {
        return
      }
      textureSize = { width: image.naturalWidth, height: image.naturalHeight }
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      ready = true
      draw()
    }
    image.onerror = () => setFailed(true)

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    })
    observer.observe(canvas)
    const unsubscribe = subscribePalette(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    })

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      unsubscribe()
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
    }
  }, [])

  if (failed) {
    return <img src="/photos/surf-portrait.jpg" alt="João Gil Ribeiro" width="420" height="560" />
  }

  return (
    <canvas ref={canvasRef} role="img" aria-label="João Gil Ribeiro">
      João Gil Ribeiro
    </canvas>
  )
}
