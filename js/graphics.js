/* ═══════════════════════════════════════════════════════════════
   js/graphics.js — Efectos visuales en canvas
   
   - Corazones: al acariciar orejas, nariz, panza
   - Destellos de velocidad: al correr (chase/detect)
   - Estrellitas: al escuchar voz bonita
   
   Se activa escuchando el evento "estadoCambiado".
═══════════════════════════════════════════════════════════════ */

const Graphics = (() => {

  let canvas, ctx;
  let W, H;
  let particulas = [];
  let animFrame  = null;
  let corriendo  = false;   // loop activo

  // ── Inicializar canvas ───────────────────────────────────────
  function init() {
    canvas = document.getElementById('layer-efectos');
    ctx    = canvas.getContext('2d');
    _resize();
    window.addEventListener('resize', _resize);

    // Escuchar cambios de estado
    document.addEventListener('estadoCambiado', e => {
      const { estado } = e.detail;
      switch (estado) {
        case 'ears':
        case 'nose':
        case 'belly':
          iniciarCorazones();
          break;
        case 'chase':
        case 'detect':
          iniciarDestellos();
          break;
        case 'voice':
          iniciarEstrellas();
          break;
        default:
          // Al salir de efectos, dejar que las partículas terminen solas
          break;
      }
    });
  }

  function _resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  // ── Loop de animación ────────────────────────────────────────
  function _loop() {
    ctx.clearRect(0, 0, W, H);

    particulas = particulas.filter(p => {
      p.update();
      p.draw(ctx);
      return p.vivo;
    });

    if (particulas.length > 0 || corriendo) {
      animFrame = requestAnimationFrame(_loop);
    } else {
      animFrame = null;
    }
  }

  function _asegurarLoop() {
    if (!animFrame) {
      corriendo  = false;
      animFrame = requestAnimationFrame(_loop);
    }
  }

  // ── Corazones (orejas, nariz, panza) ────────────────────────
  // Origen: encima del perro (zona izquierda de la pantalla)
  let _heartInterval = null;

  function iniciarCorazones() {
    _pararDestellos();
    _pararEstrellas();
    clearInterval(_heartInterval);

    // Obtener posición aprox del perro
    const wrap = document.getElementById('perro-wrap');
    const rect = wrap ? wrap.getBoundingClientRect() : { left: W * 0.1, top: H * 0.3, width: W * 0.25 };

    corriendo = true;
    _asegurarLoop();

    _heartInterval = setInterval(() => {
      if (!['ears','nose','belly'].includes(State.estado)) {
        clearInterval(_heartInterval);
        corriendo = false;
        return;
      }
      // Spawnear 2–4 corazones
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const x = rect.left + Math.random() * rect.width;
        const y = rect.top  + rect.width * 0.2;  // cerca de la cabeza
        particulas.push(new Corazon(x, y));
      }
    }, 220);
  }

  // ── Destellos de velocidad (chase, detect) ──────────────────
  let _destelloInterval = null;

  function iniciarDestellos() {
    _pararCorazones();
    _pararEstrellas();
    clearInterval(_destelloInterval);

    corriendo = true;
    _asegurarLoop();

    _destelloInterval = setInterval(() => {
      if (!['chase','detect'].includes(State.estado)) {
        clearInterval(_destelloInterval);
        corriendo = false;
        return;
      }
      for (let i = 0; i < 5; i++) {
        particulas.push(new LineaVelocidad());
      }
    }, 60);
  }

  // ── Estrellas / destellos de voz ─────────────────────────────
  let _estrellaInterval = null;

  function iniciarEstrellas() {
    _pararCorazones();
    _pararDestellos();
    clearInterval(_estrellaInterval);

    const wrap = document.getElementById('perro-wrap');
    const rect = wrap ? wrap.getBoundingClientRect() : { left: W * 0.1, top: H * 0.3, width: W * 0.25 };

    corriendo = true;
    _asegurarLoop();

    _estrellaInterval = setInterval(() => {
      if (State.estado !== 'voice') {
        clearInterval(_estrellaInterval);
        corriendo = false;
        return;
      }
      const n = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const x = rect.left + Math.random() * rect.width;
        const y = rect.top  + Math.random() * rect.width;
        particulas.push(new Estrella(x, y));
      }
    }, 150);
  }

  function _pararCorazones()  { clearInterval(_heartInterval);   }
  function _pararDestellos()  { clearInterval(_destelloInterval);}
  function _pararEstrellas()  { clearInterval(_estrellaInterval);}

  // ── Clase Corazon ────────────────────────────────────────────
  class Corazon {
    constructor(x, y) {
      this.x    = x;
      this.y    = y;
      this.vx   = (Math.random() - 0.5) * 1.8;
      this.vy   = -(1.5 + Math.random() * 2.5);
      this.size = 14 + Math.random() * 18;
      this.alpha= 1;
      this.rot  = (Math.random() - 0.5) * 0.4;
      this.vivo = true;
      // Paleta: rojos, rosas, corales cálidos
      const colores = ['#e8506a','#f07090','#e84060','#ff8fa0','#d43050'];
      this.color = colores[Math.floor(Math.random() * colores.length)];
    }

    update() {
      this.x     += this.vx;
      this.y     += this.vy;
      this.vy    += 0.04;   // gravedad ligera
      this.alpha -= 0.012;
      this.size  *= 0.998;
      if (this.alpha <= 0) this.vivo = false;
    }

    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      ctx.fillStyle = this.color;
      _dibujarCorazon(ctx, this.size);
      ctx.restore();
    }
  }

  // Dibuja un corazón centrado en 0,0 de tamaño s
  function _dibujarCorazon(ctx, s) {
    const r = s / 2;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.5);
    ctx.bezierCurveTo(-r, -r * 0.2, -r * 1.8, r * 0.5, 0, r * 1.6);
    ctx.bezierCurveTo(r  * 1.8, r * 0.5,  r, -r * 0.2, 0, r * 0.5);
    ctx.fill();
  }

  // ── Clase LineaVelocidad ──────────────────────────────────────
  class LineaVelocidad {
    constructor() {
      // Líneas que vienen desde la derecha hacia la izquierda
      this.x     = W * (0.6 + Math.random() * 0.4);
      this.y     = H * (0.3 + Math.random() * 0.5);
      this.largo = 30 + Math.random() * 80;
      this.vel   = -(8 + Math.random() * 14);
      this.alpha = 0.6 + Math.random() * 0.4;
      this.grosor= 0.8 + Math.random() * 1.4;
      this.vivo  = true;
    }

    update() {
      this.x    += this.vel;
      this.alpha -= 0.035;
      if (this.alpha <= 0 || this.x + this.largo < 0) this.vivo = false;
    }

    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.strokeStyle = '#f5e0a0';
      ctx.lineWidth   = this.grosor;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + this.largo, this.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Clase Estrella ────────────────────────────────────────────
  class Estrella {
    constructor(x, y) {
      this.x     = x;
      this.y     = y;
      this.vx    = (Math.random() - 0.5) * 3;
      this.vy    = -(1 + Math.random() * 3);
      this.size  = 6 + Math.random() * 14;
      this.alpha = 1;
      this.rot   = Math.random() * Math.PI * 2;
      this.vrot  = (Math.random() - 0.5) * 0.15;
      this.vivo  = true;
      const cols = ['#ffd060','#ffe090','#ffb040','#fff0a0','#e8c040'];
      this.color = cols[Math.floor(Math.random() * cols.length)];
    }

    update() {
      this.x    += this.vx;
      this.y    += this.vy;
      this.vy   += 0.05;
      this.alpha -= 0.018;
      this.rot  += this.vrot;
      if (this.alpha <= 0) this.vivo = false;
    }

    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      ctx.fillStyle = this.color;
      _dibujarEstrella(ctx, this.size, 5);
      ctx.restore();
    }
  }

  function _dibujarEstrella(ctx, r, puntas) {
    const ri = r * 0.45;
    ctx.beginPath();
    for (let i = 0; i < puntas * 2; i++) {
      const ang = (i * Math.PI) / puntas - Math.PI / 2;
      const radio = i % 2 === 0 ? r : ri;
      if (i === 0) ctx.moveTo(Math.cos(ang) * radio, Math.sin(ang) * radio);
      else         ctx.lineTo(Math.cos(ang) * radio, Math.sin(ang) * radio);
    }
    ctx.closePath();
    ctx.fill();
  }

  // ── API pública ──────────────────────────────────────────────
  return { init, iniciarCorazones, iniciarDestellos, iniciarEstrellas };

})();
