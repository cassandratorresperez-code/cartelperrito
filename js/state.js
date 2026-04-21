/* ═══════════════════════════════════════════════════════════════
   js/state.js — Máquina de estados
   Único lugar donde se cambia el estado del cartel.
   Todos los demás archivos llaman a State.ir() o escuchan
   el evento personalizado "estadoCambiado".

   FLUJO:
   idle ──[cámara detecta movimiento]──► detect ──[termina video]──► meet
                                                                       │
                            ┌──────────────────────────────────────────┤
                            │  botón ears  → ears  (loop, vuelve meet) │
                            │  botón nose  → nose  (loop, vuelve meet) │
                            │  botón belly → belly (loop, vuelve meet) │
                            │  botón ball  → ball  → chase → meet      │
                            │  botón voice → [espera voz] → voice      │
                            │  10s inactivo → leave → idle             │
                            └──────────────────────────────────────────┘

   BLOQUEO:
   detect, ball, chase, voice, leave no pueden ser interrumpidos.
   Sus videos se reproducen completos antes de avanzar.
═══════════════════════════════════════════════════════════════ */

const State = (() => {

  // ── Estado interno ──────────────────────────────────────────
  let _estado    = null;
  let _bloqueado = false;

  // Timers
  let _timerLeave    = null;   // inactividad en meet → leave
  let _timerCaricia  = null;   // regreso a meet desde caricia

  // Referencias DOM (se asignan en main.js)
  let V = {};   // { idle: <video>, detect: <video>, ... }

  // ── Eventos ────────────────────────────────────────────────
  // El resto del código escucha "estadoCambiado" en document
  function _emitir(nuevo, anterior) {
    document.dispatchEvent(new CustomEvent('estadoCambiado', {
      detail: { estado: nuevo, anterior }
    }));
  }

  // ── Helpers privados ────────────────────────────────────────
  function _bloquear()   { _bloqueado = true;  _actualizarDebug(); }
  function _desbloquear(){ _bloqueado = false; _actualizarDebug(); }

  function _actualizarDebug() {
    const e = document.getElementById('dbg-estado');
    const b = document.getElementById('dbg-bloq');
    if (e) e.textContent = _estado || '—';
    if (b) b.textContent = _bloqueado ? 'SÍ' : 'no';
  }

  // Reproduce un video y devuelve la promesa de que terminó
  function _play(key, loop = false) {
    const v = V[key];
    if (!v) return;
    v.loop = loop;
    v.currentTime = 0;
    v.classList.add('activo');
    v.play().catch(err => console.warn(`[video] "${key}":`, err));
  }

  function _stop(key) {
    const v = V[key];
    if (!v) return;
    v.classList.remove('activo');
    v.pause();
  }

  // Ejecuta callback cuando el video key termina (once)
  function _alTerminar(key, cb) {
    const v = V[key];
    if (!v) return;
    const fn = () => { v.removeEventListener('ended', fn); cb(); };
    v.addEventListener('ended', fn);
  }

  // Reinicia el timer de leave (10s de inactividad en meet)
  function _reiniciarTimerLeave() {
    clearTimeout(_timerLeave);
    _timerLeave = setTimeout(() => {
      if (['meet','ears','nose','belly'].includes(_estado)) {
        ir('leave');
      }
    }, 10000);
  }

  // ── ir(nuevoEstado) ─────────────────────────────────────────
  // Punto de entrada ÚNICO para cambiar el estado.
  function ir(nuevo) {
    if (_bloqueado)          return false;
    if (_estado === nuevo)   return false;
    if (!V[nuevo])           return false;

    const anterior = _estado;

    // Apagar video anterior
    if (anterior) _stop(anterior);

    // Limpiar timers pendientes
    clearTimeout(_timerLeave);
    clearTimeout(_timerCaricia);

    _estado = nuevo;
    _actualizarDebug();
    _emitir(nuevo, anterior);

    // ── Comportamiento por estado ──────────────────────────────

    switch (_estado) {

      // ─────────────────────────────────────────────────────────
      case 'idle':
      // Perro solo. SOLO la cámara puede sacarlo.
      // ─────────────────────────────────────────────────────────
        _play('idle', true);
        break;

      // ─────────────────────────────────────────────────────────
      case 'detect':
      // El perro ve a alguien. BLOQUEADO hasta que termina.
      // Después → meet.
      // ─────────────────────────────────────────────────────────
        _bloquear();
        _play('detect', false);
        _alTerminar('detect', () => {
          _desbloquear();
          ir('meet');
        });
        break;

      // ─────────────────────────────────────────────────────────
      case 'meet':
      // Interacción activa. Botones disponibles.
      // Si pasan 10s sin nada → leave.
      // ─────────────────────────────────────────────────────────
        _play('meet', true);
        _reiniciarTimerLeave();
        break;

      // ─────────────────────────────────────────────────────────
      case 'ears':
      case 'nose':
      case 'belly':
      // Caricia en loop. Cada clic reinicia el video (reactivo).
      // Vuelve a meet automáticamente después de 5s sin interacción.
      // ─────────────────────────────────────────────────────────
        _play(_estado, true);
        _reiniciarTimerLeave();
        // Timer para volver a meet si no hay más clics
        _timerCaricia = setTimeout(() => {
          if (['ears','nose','belly'].includes(_estado)) ir('meet');
        }, 5000);
        break;

      // ─────────────────────────────────────────────────────────
      case 'ball':
      // El perro ve la pelota. BLOQUEADO. Al terminar → chase.
      // ─────────────────────────────────────────────────────────
        _bloquear();
        _play('ball', false);
        _alTerminar('ball', () => {
          _desbloquear();
          ir('chase');
        });
        break;

      // ─────────────────────────────────────────────────────────
      case 'chase':
      // El perro corre. BLOQUEADO. Al terminar → meet.
      // ─────────────────────────────────────────────────────────
        _bloquear();
        _play('chase', false);
        _alTerminar('chase', () => {
          _desbloquear();
          ir('meet');
        });
        break;

      // ─────────────────────────────────────────────────────────
      case 'voice':
      // El perro reacciona a voz. BLOQUEADO. Al terminar → meet.
      // ─────────────────────────────────────────────────────────
        _bloquear();
        _play('voice', false);
        _alTerminar('voice', () => {
          _desbloquear();
          ir('meet');
        });
        break;

      // ─────────────────────────────────────────────────────────
      case 'leave':
      // El perro se queda solo. BLOQUEADO. Al terminar → idle.
      // ─────────────────────────────────────────────────────────
        _bloquear();
        _play('leave', false);
        _alTerminar('leave', () => {
          _desbloquear();
          ir('idle');
        });
        break;
    }

    return true;
  }

  // ── Reiniciar caricia (clic adicional mientras está en caricia) ──
  // Reinicia el video para que se sienta reactivo al toque
  function reiniciarCaricia() {
    if (!['ears','nose','belly'].includes(_estado)) return;
    const v = V[_estado];
    if (v) { v.currentTime = 0; }
    // Reiniciar también el timer de regreso a meet
    clearTimeout(_timerCaricia);
    _timerCaricia = setTimeout(() => {
      if (['ears','nose','belly'].includes(_estado)) ir('meet');
    }, 5000);
    _reiniciarTimerLeave();
  }

  // ── Reiniciar timer de inactividad ──
  function registrarInteraccion() {
    if (['meet','ears','nose','belly','ball'].includes(_estado)) {
      _reiniciarTimerLeave();
    }
  }

  // ── Init: recibe el mapa de videos ──
  function init(videosMap) {
    V = videosMap;
  }

  // ── API pública ──────────────────────────────────────────────
  return {
    init,
    ir,
    reiniciarCaricia,
    registrarInteraccion,
    get estado()    { return _estado; },
    get bloqueado() { return _bloqueado; },
  };

})();
