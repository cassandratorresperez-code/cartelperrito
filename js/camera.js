/* ═══════════════════════════════════════════════════════════════
   js/camera.js — Detección de movimiento por cámara
   
   REGLA ESTRICTA:
   Solo puede disparar State.ir('detect') cuando estado === 'idle'.
   Después de disparar, espera 15s antes de volver a medir
   para no interrumpir la secuencia de animaciones.
═══════════════════════════════════════════════════════════════ */

const Camera = (() => {

  let _video, _canvas, _ctx;
  let _prevFrame = null;
  let _cooldown  = false;

  const dbgCam = () => document.getElementById('dbg-cam');

  // ── Umbral de movimiento ─────────────────────────────────────
  // Sube si hay falsos positivos por iluminación variable.
  // Baja si no detecta con movimiento suave.
  // Rango típico: 8000–25000
  const UMBRAL = 12000;

  // ── Init ─────────────────────────────────────────────────────
  async function init() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          facingMode: 'user',   // cámara frontal de la laptop
        }
      });

      _video = document.createElement('video');
      _video.srcObject   = stream;
      _video.autoplay    = true;
      _video.muted       = true;
      _video.playsInline = true;
      await _video.play();

      _canvas = document.createElement('canvas');
      _canvas.width  = 160;
      _canvas.height = 120;
      _ctx = _canvas.getContext('2d', { willReadFrequently: true });

      // Opcional: mostrar feed de la cámara para debug
      // Descomenta las líneas de abajo para verlo
      // _canvas.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:99;opacity:0.5;border-radius:4px;';
      // document.body.appendChild(_canvas);

      // Medir cada 250ms — suficiente para detectar a alguien
      setInterval(_tick, 250);

    } catch(e) {
      console.warn('[camera] No disponible:', e.message);
      const dbg = dbgCam();
      if (dbg) dbg.textContent = 'sin cámara';
    }
  }

  // ── Tick de medición ─────────────────────────────────────────
  function _tick() {
    // Solo actuar cuando está en idle y no hay cooldown
    if (State.estado !== 'idle') return;
    if (_cooldown) return;
    if (!_ctx || !_video || _video.readyState < 2) return;

    // Capturar frame
    _ctx.drawImage(_video, 0, 0, 160, 120);
    const frame = _ctx.getImageData(0, 0, 160, 120).data;

    if (_prevFrame) {
      let diff = 0;
      // Muestrear 1 de cada 8 pixels (canal rojo) para eficiencia
      for (let i = 0; i < frame.length; i += 32) {
        diff += Math.abs(frame[i] - _prevFrame[i]);
      }

      const dbg = dbgCam();
      if (dbg) dbg.textContent = Math.round(diff);

      if (diff > UMBRAL) {
        _cooldown = true;

        // Disparar detect
        State.ir('detect');

        // No volver a medir hasta después de que termine toda la secuencia
        // (detect → meet dura ~15s mínimo con los videos + timer)
        setTimeout(() => { _cooldown = false; }, 18000);
      }
    }

    _prevFrame = new Uint8Array(frame.buffer.slice(0));
  }

  // ── Obtener umbral actual (por si se quiere exponer para calibración) ──
  function getUmbral() { return UMBRAL; }

  return { init, getUmbral };

})();
