/* ═══════════════════════════════════════════════════════════════
   js/main.js — Orquestador principal
   
   Responsabilidades:
   - Recopilar referencias del DOM
   - Iniciar todos los módulos al primer clic
   - Manejar botones de interacción
   - Actualizar la UI según el estado (fondos, burbuja, panel, prompt)
   - Reenviar clics adicionales a State.reiniciarCaricia()
═══════════════════════════════════════════════════════════════ */

(function() {

  // ── Referencias de video ─────────────────────────────────────
  const V = {
    idle:   document.getElementById('v-idle'),
    detect: document.getElementById('v-detect'),
    meet:   document.getElementById('v-meet'),
    leave:  document.getElementById('v-leave'),
    ears:   document.getElementById('v-ears'),
    nose:   document.getElementById('v-nose'),
    belly:  document.getElementById('v-belly'),
    ball:   document.getElementById('v-ball'),
    chase:  document.getElementById('v-chase'),
    voice:  document.getElementById('v-voice'),
  };

  // ── Referencias UI ────────────────────────────────────────────
  const fondoSad    = document.getElementById('fondo-sad');
  const fondoHappy  = document.getElementById('fondo-happy');
  const panelBotones= document.getElementById('panel-botones');
  const promptVoz   = document.getElementById('prompt-voz');
  const burbuja     = document.getElementById('burbuja');
  const tituloCartel= document.getElementById('titulo-cartel');
  const pantInicio  = document.getElementById('pantalla-inicio');
  const btnIniciar  = document.getElementById('btn-iniciar');
  const perroWrap   = document.getElementById('perro-wrap');

  // ── Estado de UI ──────────────────────────────────────────────
  let fondoActual   = 'sad';
  let burbujaTimer  = null;

  // ══════════════════════════════════════════════════════════════
  //  HELPERS DE UI
  // ══════════════════════════════════════════════════════════════

  function setFondo(tipo) {
    if (fondoActual === tipo) return;
    fondoActual = tipo;
    if (tipo === 'happy') {
      fondoSad.classList.remove('activo');
      fondoHappy.classList.add('activo');
    } else {
      fondoHappy.classList.remove('activo');
      fondoSad.classList.add('activo');
    }
  }

  function mostrarBurbuja(texto, ms = 0) {
    clearTimeout(burbujaTimer);
    burbuja.textContent = texto;
    burbuja.classList.add('visible');
    if (ms > 0) {
      burbujaTimer = setTimeout(() => burbuja.classList.remove('visible'), ms);
    }
  }

  function ocultarBurbuja() {
    clearTimeout(burbujaTimer);
    burbuja.classList.remove('visible');
  }

  function mostrarPanel() {
    panelBotones.classList.add('visible');
  }

  function ocultarPanel() {
    panelBotones.classList.remove('visible');
    promptVoz.classList.remove('visible');
  }

  function mostrarPromptVoz() {
    promptVoz.classList.add('visible');
    Audio.activarEscucha();
  }

  function ocultarPromptVoz() {
    promptVoz.classList.remove('visible');
    Audio.desactivarEscucha();
  }

  // Animación de "acercamiento" en el perro para detect/chase
  function animarAcercamiento(activar) {
    if (activar) {
      perroWrap.classList.add('acercandose');
    } else {
      perroWrap.classList.remove('acercandose');
    }
  }

  // ══════════════════════════════════════════════════════════════
  //  REACCIONES A CAMBIOS DE ESTADO
  // ══════════════════════════════════════════════════════════════

  document.addEventListener('estadoCambiado', e => {
    const { estado, anterior } = e.detail;

    // Limpiar animación de acercamiento al salir
    if (anterior === 'detect' || anterior === 'chase') {
      animarAcercamiento(false);
    }

    switch (estado) {

      case 'idle':
        setFondo('sad');
        ocultarPanel();
        ocultarBurbuja();
        tituloCartel.style.opacity = '1';
        tituloCartel.textContent   = 'Tu ausencia hace ruido en su silencio.';
        break;

      case 'detect':
        setFondo('happy');
        ocultarPanel();
        ocultarBurbuja();
        tituloCartel.style.opacity = '0';
        animarAcercamiento(true);
        break;

      case 'meet':
        setFondo('happy');
        tituloCartel.style.opacity = '0';
        mostrarPanel();
        mostrarBurbuja('¡Está feliz de verte! Interactúa con él ✨', 4000);
        break;

      case 'ears':
        ocultarPromptVoz();
        mostrarPanel();
        mostrarBurbuja('¡Le encantan las caricias en las orejas! 🐾 Sigue dando clic', 0);
        break;

      case 'nose':
        ocultarPromptVoz();
        mostrarPanel();
        mostrarBurbuja('Su nariz es suavecita 🐽 Sigue dando clic', 0);
        break;

      case 'belly':
        ocultarPromptVoz();
        mostrarPanel();
        mostrarBurbuja('¡Le encanta que le rasques la panza! 🤗 Sigue dando clic', 0);
        break;

      case 'ball':
        ocultarPromptVoz();
        ocultarPanel();
        mostrarBurbuja('Prepara el lanzamiento… 🎾 ¡Clic para aventar!', 0);
        break;

      case 'chase':
        ocultarPanel();
        ocultarBurbuja();
        animarAcercamiento(true);
        setTimeout(() => mostrarBurbuja('¡A por ella! 💨', 2000), 200);
        break;

      case 'voice':
        ocultarPromptVoz();
        ocultarPanel();
        mostrarBurbuja('¡Le encantó escucharte! 🥹', 0);
        break;

      case 'leave':
        setFondo('sad');
        ocultarPanel();
        ocultarPromptVoz();
        ocultarBurbuja();
        tituloCartel.style.opacity = '1';
        tituloCartel.textContent   = 'Se quedó solo otra vez…';
        break;
    }
  });

  // ══════════════════════════════════════════════════════════════
  //  BOTONES DE INTERACCIÓN
  // ══════════════════════════════════════════════════════════════

  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (State.bloqueado) return;

      const accion = btn.dataset.accion;
      const estadosPermitidos = ['meet','ears','nose','belly'];

      if (!estadosPermitidos.includes(State.estado)) return;

      // Feedback visual en el botón
      document.querySelectorAll('.btn').forEach(b => b.classList.remove('activo'));
      btn.classList.add('activo');
      setTimeout(() => btn.classList.remove('activo'), 400);

      State.registrarInteraccion();

      if (accion === 'voice') {
        // Mostrar el prompt de voz para que el usuario sepa qué decir
        mostrarPromptVoz();
        // No cambiamos el estado aquí — el estado "voice" lo dispara Audio
        // cuando detecta la palabra clave. El botón es solo para mostrar
        // el prompt y activar la escucha.
        return;
      }

      if (accion === 'ball') {
        // ball: primer clic reproduce ball, segundo clic lanza → chase
        // Pero state.js ya maneja eso: ball → chase automáticamente
        if (State.estado === 'ball') {
          // Si ya está en ball y le da clic, "lanza" → chase
          // (state.js lo hace automático al terminar el video,
          //  pero si el usuario quiere forzarlo manualmente lo hacemos aquí)
          State.ir('chase');
          return;
        }
        State.ir('ball');
        return;
      }

      // Para caricias: si ya está en esa caricia, reiniciar el video
      if (State.estado === accion) {
        State.reiniciarCaricia();
        return;
      }

      State.ir(accion);
    });
  });

  // ══════════════════════════════════════════════════════════════
  //  CLIC EN EL ÁREA DEL PERRO — reactivo durante caricias
  // ══════════════════════════════════════════════════════════════

  // Clics en el perro directamente reinician la animación si está en caricia
  perroWrap.addEventListener('click', () => {
    if (State.bloqueado) return;
    if (['ears','nose','belly'].includes(State.estado)) {
      State.reiniciarCaricia();
    }
  });

  // ══════════════════════════════════════════════════════════════
  //  ARRANQUE
  // ══════════════════════════════════════════════════════════════

  async function arrancar() {
    // Pantalla de inicio desaparece
    pantInicio.style.opacity = '0';
    setTimeout(() => pantInicio.style.display = 'none', 900);

    // Inicializar State con el mapa de videos
    State.init(V);

    // Inicializar módulos
    Graphics.init();
    await Audio.init();
    await Camera.init();

    // Empezar en idle
    State.ir('idle');
  }

  // Requiere interacción del usuario para activar autoplay + mic + cam
  btnIniciar.addEventListener('click', arrancar, { once: true });

  // ══════════════════════════════════════════════════════════════
  //  RESIZE — mantener canvas de efectos al tamaño correcto
  // ══════════════════════════════════════════════════════════════
  // (el canvas lo maneja graphics.js, pero aseguramos que el layout responde)
  window.addEventListener('resize', () => {
    // El CSS con vw/vh/clamp se ajusta solo.
    // El canvas de efectos también se redimensiona en graphics.js
  });

})();
