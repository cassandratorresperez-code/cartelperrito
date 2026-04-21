/* ═══════════════════════════════════════════════════════════════
   js/audio.js — Micrófono y reconocimiento de voz
   
   Dos funciones separadas:
   1. iniciarVolumen() → barra visual del nivel del mic
   2. iniciarVoz()     → Web Speech API, detecta palabras clave
                         Solo activa en estado "voice-espera"
                         (cuando el usuario ha clickeado el botón de voz)
═══════════════════════════════════════════════════════════════ */

const Audio = (() => {

  // ── Referencias DOM ──────────────────────────────────────────
  const dbgVol    = () => document.getElementById('dbg-vol');
  const dbgVoz    = () => document.getElementById('dbg-voz');
  const micNivel  = () => document.getElementById('mic-nivel');
  const micStatus = () => document.getElementById('mic-status');

  // ── Estado ───────────────────────────────────────────────────
  let _escuchandoVoz = false;   // true solo cuando el botón de voz fue presionado
  let _rec = null;              // instancia de SpeechRecognition

  // Palabras que activan la interacción de voz
  const PALABRAS_CLAVE = [
    'lindo perrito',
    'buen perrito',
    'bonito',
    'lindo',
    'muy bonito',
    'qué bonito',
    'buen chico',
    'buen niño',
    'bueno',
  ];

  // ── 1. Volumen del micrófono (barra visual) ──────────────────
  async function iniciarVolumen() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx    = new (window.AudioContext || window.webkitAudioContext)();
      const src    = ctx.createMediaStreamSource(stream);
      const anal   = ctx.createAnalyser();
      anal.fftSize = 128;
      src.connect(anal);
      const data = new Uint8Array(anal.frequencyBinCount);

      setInterval(() => {
        anal.getByteFrequencyData(data);
        const vol = data.reduce((a, b) => a + b, 0) / data.length;
        const pct = Math.min(100, (vol / 60) * 100);

        const barra = micNivel();
        if (barra) barra.style.width = pct + '%';

        const dbg = dbgVol();
        if (dbg) dbg.textContent = Math.round(vol);
      }, 80);

    } catch(e) {
      console.warn('[audio] Micrófono no disponible:', e.message);
    }
  }

  // ── 2. Reconocimiento de voz ─────────────────────────────────
  function iniciarVoz() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      console.warn('[audio] SpeechRecognition no disponible. Usa Chrome.');
      const dbg = dbgVoz();
      if (dbg) dbg.textContent = 'no disponible';
      return;
    }

    _rec = new SR();
    _rec.lang           = 'es-MX';
    _rec.continuous     = true;
    _rec.interimResults = true;
    _rec.maxAlternatives = 2;

    _rec.onresult = e => {
      if (!_escuchandoVoz) return;

      const texto = Array.from(e.results)
        .map(r => r[0].transcript.toLowerCase())
        .join(' ');

      const dbg = dbgVoz();
      if (dbg) dbg.textContent = texto.slice(-40);

      const detectada = PALABRAS_CLAVE.some(p => texto.includes(p));

      if (detectada) {
        // Desactivar escucha inmediatamente para no disparar dos veces
        _escuchandoVoz = false;

        // Actualizar UI
        const st = micStatus();
        if (st) {
          st.textContent = '✅ ¡Detectado!';
          st.style.color = '#88ee88';
        }

        // Disparar el estado de voz
        setTimeout(() => State.ir('voice'), 300);
      }
    };

    _rec.onerror = e => {
      if (e.error === 'no-speech') return;
      console.warn('[audio] Speech error:', e.error);
    };

    // Mantener el reconocimiento activo reiniciándolo si se cae
    _rec.onend = () => {
      setTimeout(() => {
        try { _rec.start(); } catch(_) {}
      }, 400);
    };

    try { _rec.start(); }
    catch(e) { console.warn('[audio] No pudo iniciar SpeechRecognition:', e); }
  }

  // ── Activar / desactivar escucha de voz ──────────────────────
  // Se llama desde main.js cuando el usuario presiona el botón "Hablar bonito"
  function activarEscucha() {
    _escuchandoVoz = true;
    const st = micStatus();
    if (st) {
      st.textContent = '🎙 Escuchando…';
      st.style.color = '';
    }
  }

  function desactivarEscucha() {
    _escuchandoVoz = false;
  }

  // ── Init ─────────────────────────────────────────────────────
  async function init() {
    await iniciarVolumen();
    iniciarVoz();
  }

  // ── API pública ──────────────────────────────────────────────
  return {
    init,
    activarEscucha,
    desactivarEscucha,
    get escuchando() { return _escuchandoVoz; },
  };

})();
