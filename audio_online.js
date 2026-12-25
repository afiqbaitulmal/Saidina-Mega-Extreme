/**
 * ============================================================================
 * SAIDINA EXTREME 20x20 — MODUL AUDIO RETRO & ONLINE MULTIPLAYER LOBBY (MQTT)
 * ============================================================================
 * Fail modul kendiri (plug-and-play) yang menggabungkan 2 sistem utama:
 *
 *  A. ENJIN AUDIO RETRO (window.SaidinaAudio — Web Audio API, 100% Tanpa Fail MP3):
 *     - Tahap bunyi lalai 80% (0.8), kawalan asing BGM & SFX, auto-unlock pada klik pertama.
 *     - BGM Chiptune Retro bergelung (melodi + bassline + arpeggio ringan).
 *     - 20 Kesan Bunyi (SFX) Retro lengkap untuk semua acara papan 20x20:
 *       click, dice, double, step, buy, cash, rent, build, card, extreme,
 *       jail, teleport, casinoWin, casinoLose, jackpot, barter, bankrupt,
 *       win, turn, error.
 *
 *  B. ONLINE MULTIPLAYER LOBBY (window.SaidinaOnline — MQTT 3 Server Auto-Failover):
 *     - Menyokong 2 hingga 8 pemain serentak dengan Kod Bilik + Password Lobby.
 *     - 3 Pelayan MQTT WSS automatik (EMQX → HiveMQ → Mosquitto) jika server utama sibuk.
 *     - Sokongan Last Will & Testament (LWT) supaya semua tetamu dimaklumkan serta-merta
 *       jika Host menutup pelayar secara mengejut.
 *     - Pengagihan warna token rawak & unik (8 warna), undian giliran, pautan jemputan
 *       automatik (?room=KOD), tendang pemain (Host), sembang ringkas, serta penyegerakan
 *       keadaan permainan (Host-Authoritative State Sync + Action Dispatch).
 *
 * Cara sambung dalam index.html (GitHub Pages):
 *   <script src="https://unpkg.com/mqtt/dist/mqtt.min.js"></script>
 *   <script src="audio_online.js"></script>
 *   // Akses melalui: window.SaidinaAudio & window.SaidinaOnline
 * ============================================================================
 */

(function (global) {
  'use strict';

  // ==========================================================================
  // BAHAGIAN A: ENJIN AUDIO RETRO 8-BIT (WEB AUDIO API — LALAI 80%)
  // ==========================================================================
  const AUDIO_CONFIG = Object.freeze({
    DEFAULT_VOLUME: 0.80,   // Tahap bunyi lalai muktamad: 80%
    BGM_BASE_GAIN: 0.14,    // Imbangan lembut supaya BGM tidak menenggelamkan SFX
    SFX_BASE_GAIN: 0.34,    // Ketajaman kesan bunyi retro
    BGM_TEMPO_MS: 210       // Rentak chiptune ceria (~142 BPM langkah eighth-note)
  });

  // Corak gelung BGM 32-langkah (frekuensi Hz; 0 = senyap/rehat)
  const BGM_MELODY = Object.freeze([
    523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
    440.00, 0, 523.25, 659.25, 587.33, 0, 0, 0,
    523.25, 0, 659.25, 783.99, 880.00, 0, 783.99, 659.25,
    587.33, 659.25, 523.25, 0, 392.00, 0, 0, 0
  ]);

  const BGM_BASS = Object.freeze([
    130.81, 0, 196.00, 0, 130.81, 0, 196.00, 0,
    110.00, 0, 164.81, 0, 146.83, 0, 196.00, 0,
    130.81, 0, 196.00, 0, 174.61, 0, 130.81, 0,
    146.83, 0, 196.00, 0, 130.81, 0, 196.00, 0
  ]);

  const audioState = {
    ctx: null,
    masterGain: null,
    bgmGain: null,
    sfxGain: null,
    masterVolume: AUDIO_CONFIG.DEFAULT_VOLUME,
    bgmEnabled: true,
    sfxEnabled: true,
    bgmTimer: null,
    bgmStep: 0,
    unlocked: false
  };

  /** Cipta atau hidupkan AudioContext dengan selamat (auto-unlock interaksi pengguna). */
  function ensureAudioContext() {
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;

      if (!audioState.ctx) {
        audioState.ctx = new AudioCtx();

        audioState.masterGain = audioState.ctx.createGain();
        audioState.masterGain.gain.value = audioState.masterVolume;
        audioState.masterGain.connect(audioState.ctx.destination);

        audioState.bgmGain = audioState.ctx.createGain();
        audioState.bgmGain.gain.value = audioState.bgmEnabled ? AUDIO_CONFIG.BGM_BASE_GAIN : 0;
        audioState.bgmGain.connect(audioState.masterGain);

        audioState.sfxGain = audioState.ctx.createGain();
        audioState.sfxGain.gain.value = audioState.sfxEnabled ? AUDIO_CONFIG.SFX_BASE_GAIN : 0;
        audioState.sfxGain.connect(audioState.masterGain);
      }

      if (audioState.ctx.state === 'suspended') {
        audioState.ctx.resume().catch(() => {});
      }
      audioState.unlocked = true;
      return audioState.ctx;
    } catch (_) {
      return null;
    }
  }

  /** Mainkan satu nota retro (square/triangle/sawtooth/sine) dengan sampul ADSR ringkas. */
  function playTone({
    freq = 440,
    endFreq = null,
    duration = 0.12,
    delay = 0,
    type = 'square',
    gain = 0.5,
    bus = 'sfx'
  }) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (bus === 'sfx' && !audioState.sfxEnabled) return;
    if (bus === 'bgm' && !audioState.bgmEnabled) return;

    try {
      const now = ctx.currentTime + Math.max(0, delay);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), now);
      if (endFreq !== null && endFreq > 20) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gain, now + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(env);
      env.connect(bus === 'bgm' ? audioState.bgmGain : audioState.sfxGain);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (_) {
      // Abaikan ralat penjadualan audio pada pelayar terhad
    }
  }

  /** Mainkan bunyi derau putih pendek (untuk bunyi dadu/letupan sabotaj). */
  function playNoise({ duration = 0.08, delay = 0, gain = 0.35 }) {
    const ctx = ensureAudioContext();
    if (!ctx || !audioState.sfxEnabled) return;

    try {
      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const now = ctx.currentTime + Math.max(0, delay);
      const src = ctx.createBufferSource();
      const env = ctx.createGain();
      src.buffer = buffer;

      env.gain.setValueAtTime(gain, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(env);
      env.connect(audioState.sfxGain);
      src.start(now);
    } catch (_) {
      // Abaikan ralat derau
    }
  }

  /** Mulakan muzik latar belakang (BGM) retro chiptune bergelung. */
  function startBgm() {
    if (!audioState.bgmEnabled) return false;
    const ctx = ensureAudioContext();
    if (!ctx) return false;
    if (audioState.bgmTimer) return true;

    audioState.bgmTimer = setInterval(() => {
      if (!audioState.bgmEnabled || !audioState.ctx || audioState.ctx.state !== 'running') return;
      const idx = audioState.bgmStep % BGM_MELODY.length;
      const mel = BGM_MELODY[idx];
      const bas = BGM_BASS[idx];

      if (mel > 0) {
        playTone({ freq: mel, duration: 0.16, type: 'square', gain: 0.34, bus: 'bgm' });
      }
      if (bas > 0) {
        playTone({ freq: bas, duration: 0.19, type: 'triangle', gain: 0.55, bus: 'bgm' });
      }
      audioState.bgmStep = (audioState.bgmStep + 1) % BGM_MELODY.length;
    }, AUDIO_CONFIG.BGM_TEMPO_MS);

    return true;
  }

  /** Hentikan gelung BGM. */
  function stopBgm() {
    if (audioState.bgmTimer) {
      clearInterval(audioState.bgmTimer);
      audioState.bgmTimer = null;
    }
  }

  /** Tetapkan kekuatan bunyi induk (0.0 hingga 1.0 — lalai 0.8 = 80%). */
  function setMasterVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    if (!Number.isFinite(clamped)) return audioState.masterVolume;
    audioState.masterVolume = clamped;
    if (audioState.masterGain && audioState.ctx) {
      audioState.masterGain.gain.setValueAtTime(clamped, audioState.ctx.currentTime);
    }
    return audioState.masterVolume;
  }

  function setBgmEnabled(enabled) {
    audioState.bgmEnabled = Boolean(enabled);
    if (audioState.bgmGain && audioState.ctx) {
      audioState.bgmGain.gain.setValueAtTime(
        audioState.bgmEnabled ? AUDIO_CONFIG.BGM_BASE_GAIN : 0,
        audioState.ctx.currentTime
      );
    }
    if (audioState.bgmEnabled && audioState.unlocked) {
      startBgm();
    } else if (!audioState.bgmEnabled) {
      stopBgm();
    }
    return audioState.bgmEnabled;
  }

  function setSfxEnabled(enabled) {
    audioState.sfxEnabled = Boolean(enabled);
    if (audioState.sfxGain && audioState.ctx) {
      audioState.sfxGain.gain.setValueAtTime(
        audioState.sfxEnabled ? AUDIO_CONFIG.SFX_BASE_GAIN : 0,
        audioState.ctx.currentTime
      );
    }
    return audioState.sfxEnabled;
  }

  /** Daftar 20 kesan bunyi (SFX) retro khusus untuk SAIDINA EXTREME 20x20. */
  const SFX_LIBRARY = Object.freeze({
    click() {
      playTone({ freq: 740, endFreq: 980, duration: 0.045, type: 'square', gain: 0.35 });
    },
    dice() {
      playNoise({ duration: 0.05, delay: 0, gain: 0.3 });
      playTone({ freq: 320 + Math.random() * 260, duration: 0.045, delay: 0.02, type: 'square', gain: 0.25 });
      playNoise({ duration: 0.05, delay: 0.08, gain: 0.28 });
    },
    double() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone({ freq: f, duration: 0.11, delay: i * 0.06, type: 'square', gain: 0.45 });
      });
    },
    step() {
      playTone({ freq: 420, endFreq: 600, duration: 0.055, type: 'triangle', gain: 0.42 });
    },
    buy() {
      playTone({ freq: 587.33, duration: 0.08, delay: 0, type: 'square', gain: 0.45 });
      playTone({ freq: 880.00, duration: 0.16, delay: 0.08, type: 'square', gain: 0.48 });
    },
    cash() {
      [659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone({ freq: f, duration: 0.1, delay: i * 0.065, type: 'triangle', gain: 0.55 });
      });
    },
    rent() {
      playTone({ freq: 440, endFreq: 311, duration: 0.14, delay: 0, type: 'sawtooth', gain: 0.38 });
      playTone({ freq: 311, endFreq: 220, duration: 0.18, delay: 0.12, type: 'sawtooth', gain: 0.38 });
    },
    build() {
      [392.00, 493.88, 587.33, 783.99].forEach((f, i) => {
        playTone({ freq: f, duration: 0.12, delay: i * 0.075, type: 'square', gain: 0.45 });
      });
    },
    card() {
      playTone({ freq: 520, endFreq: 860, duration: 0.09, delay: 0, type: 'triangle', gain: 0.42 });
      playTone({ freq: 860, endFreq: 1120, duration: 0.1, delay: 0.07, type: 'square', gain: 0.32 });
    },
    extreme() {
      playNoise({ duration: 0.14, delay: 0, gain: 0.35 });
      [622.25, 587.33, 466.16, 311.13].forEach((f, i) => {
        playTone({ freq: f, duration: 0.13, delay: i * 0.085, type: 'sawtooth', gain: 0.44 });
      });
    },
    jail() {
      playTone({ freq: 680, endFreq: 420, duration: 0.18, delay: 0, type: 'sawtooth', gain: 0.42 });
      playTone({ freq: 680, endFreq: 420, duration: 0.18, delay: 0.2, type: 'sawtooth', gain: 0.42 });
      playTone({ freq: 180, duration: 0.24, delay: 0.4, type: 'square', gain: 0.45 });
    },
    teleport() {
      playTone({ freq: 240, endFreq: 1480, duration: 0.28, delay: 0, type: 'sine', gain: 0.5 });
      playTone({ freq: 1480, endFreq: 520, duration: 0.22, delay: 0.25, type: 'triangle', gain: 0.45 });
    },
    casinoWin() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        playTone({ freq: f, duration: 0.13, delay: i * 0.07, type: 'square', gain: 0.48 });
      });
    },
    casinoLose() {
      [392.00, 369.99, 349.23, 277.18].forEach((f, i) => {
        playTone({ freq: f, duration: 0.16, delay: i * 0.12, type: 'sawtooth', gain: 0.38 });
      });
    },
    jackpot() {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1567.98].forEach((f, i) => {
        playTone({ freq: f, duration: i === 6 ? 0.36 : 0.11, delay: i * 0.08, type: 'square', gain: 0.52 });
      });
    },
    barter() {
      playTone({ freq: 523.25, duration: 0.09, delay: 0, type: 'triangle', gain: 0.45 });
      playTone({ freq: 659.25, duration: 0.09, delay: 0.09, type: 'triangle', gain: 0.45 });
      playTone({ freq: 783.99, duration: 0.16, delay: 0.18, type: 'square', gain: 0.4 });
    },
    bankrupt() {
      [329.63, 293.66, 261.63, 196.00, 146.83].forEach((f, i) => {
        playTone({ freq: f, duration: 0.2, delay: i * 0.15, type: 'sawtooth', gain: 0.42 });
      });
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 880.00, 1046.5, 1318.51].forEach((f, i) => {
        playTone({ freq: f, duration: i === 6 ? 0.45 : 0.13, delay: i * 0.1, type: 'square', gain: 0.5 });
      });
    },
    turn() {
      playTone({ freq: 660, duration: 0.07, delay: 0, type: 'triangle', gain: 0.4 });
      playTone({ freq: 880, duration: 0.1, delay: 0.07, type: 'triangle', gain: 0.42 });
    },
    error() {
      playTone({ freq: 190, duration: 0.12, delay: 0, type: 'sawtooth', gain: 0.42 });
      playTone({ freq: 150, duration: 0.16, delay: 0.12, type: 'sawtooth', gain: 0.42 });
    }
  });

  function playSfx(name) {
    if (!audioState.sfxEnabled) return false;
    const fn = SFX_LIBRARY[name];
    if (typeof fn !== 'function') return false;
    fn();
    return true;
  }

  function unlockAudio({ autoStartBgm = true } = {}) {
    const ctx = ensureAudioContext();
    if (ctx && autoStartBgm && audioState.bgmEnabled) {
      startBgm();
    }
    return Boolean(ctx);
  }

  // Auto-unlock audio sebaik pengguna menyentuh/mengklik skrin kali pertama
  if (typeof document !== 'undefined') {
    const onFirstGesture = () => {
      unlockAudio({ autoStartBgm: true });
      document.removeEventListener('pointerdown', onFirstGesture);
      document.removeEventListener('keydown', onFirstGesture);
    };
    document.addEventListener('pointerdown', onFirstGesture, { once: true });
    document.addEventListener('keydown', onFirstGesture, { once: true });
  }

  const SaidinaAudio = Object.freeze({
    VERSION: 'Audio-v2.0',
    CONFIG: AUDIO_CONFIG,
    SFX_NAMES: Object.freeze(Object.keys(SFX_LIBRARY)),
    unlock: unlockAudio,
    startBgm,
    stopBgm,
    playSfx,
    setMasterVolume,
    getMasterVolume: () => audioState.masterVolume,
    setBgmEnabled,
    toggleBgm: () => setBgmEnabled(!audioState.bgmEnabled),
    isBgmEnabled: () => audioState.bgmEnabled,
    setSfxEnabled,
    toggleSfx: () => setSfxEnabled(!audioState.sfxEnabled),
    isSfxEnabled: () => audioState.sfxEnabled,
    getStatus: () => ({
      unlocked: audioState.unlocked,
      volume: audioState.masterVolume,
      volumePct: Math.round(audioState.masterVolume * 100),
      bgmEnabled: audioState.bgmEnabled,
      bgmPlaying: Boolean(audioState.bgmTimer),
      sfxEnabled: audioState.sfxEnabled
    })
  });

  // ==========================================================================
  // BAHAGIAN B: ONLINE MULTIPLAYER LOBBY (2–8 PEMAIN, 3 SERVER MQTT FAILOVER)
  // ==========================================================================
  const ONLINE_CONFIG = Object.freeze({
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 8,
    TOPIC_ROOT: 'saidina-extreme-20x20/v2',
    CONNECT_TIMEOUT_MS: 6000,
    AUTH_TIMEOUT_MS: 8000,
    HEARTBEAT_INTERVAL_MS: 12000,
    // 3 Pelayan MQTT WebSocket Secure (WSS) rasmi untuk GitHub Pages HTTPS
    BROKERS: Object.freeze([
      Object.freeze({ id: 'emqx',      name: 'EMQX Public (Server 1/3)',      url: 'wss://broker.emqx.io:8084/mqtt' }),
      Object.freeze({ id: 'hivemq',    name: 'HiveMQ Public (Server 2/3)',    url: 'wss://broker.hivemq.com:8884/mqtt' }),
      Object.freeze({ id: 'mosquitto', name: 'Mosquitto Public (Server 3/3)', url: 'wss://test.mosquitto.org:8081/mqtt' })
    ]),
    // 8 Warna Token Rasmi SAIDINA EXTREME 20x20 (diagih rawak tanpa pertindihan)
    PLAYER_COLORS: Object.freeze([
      Object.freeze({ name: 'Merah',       hex: '#ef4444' }),
      Object.freeze({ name: 'Biru',        hex: '#2563eb' }),
      Object.freeze({ name: 'Hijau',       hex: '#16a34a' }),
      Object.freeze({ name: 'Kuning',      hex: '#eab308' }),
      Object.freeze({ name: 'Ungu',        hex: '#9333ea' }),
      Object.freeze({ name: 'Oren',        hex: '#f97316' }),
      Object.freeze({ name: 'Sian',        hex: '#0891b2' }),
      Object.freeze({ name: 'Merah Jambu', hex: '#db2777' })
    ])
  });

  const session = {
    mode: 'offline',          // 'offline' | 'online'
    role: null,               // 'host' | 'guest' | null
    status: 'IDLE',           // 'IDLE' | 'CONNECTING' | 'WAITING' | 'IN_GAME' | 'ERROR'
    roomCode: '',
    password: '',
    maxPlayers: 8,
    brokerIndex: 0,
    brokerName: '',
    clientId: '',
    myName: '',
    myPlayerId: null,         // Indeks 0..7 dalam state.players sebaik permainan bermula
    roster: [],               // [{ clientId, name, color, colorName, isHost, playerId, joinedAt }]
    client: null,             // Instance mqtt.Client
    authTimer: null,
    heartbeatTimer: null
  };

  let handlers = {
    onStatus: null,
    onRoster: null,
    onAuthResult: null,
    onGameStart: null,
    onStateSync: null,
    onAction: null,
    onSfx: null,
    onChat: null,
    onError: null,
    onDisconnect: null
  };

  function emit(name, payload) {
    try {
      if (typeof handlers[name] === 'function') handlers[name](payload);
    } catch (err) {
      if (typeof console !== 'undefined') console.error(`[SaidinaOnline:${name}]`, err);
    }
  }

  function setHandlers(newHandlers = {}) {
    handlers = { ...handlers, ...newHandlers };
  }

  function generateClientId(prefix = 'se') {
    const rand = Math.random().toString(36).slice(2, 9);
    return `${prefix}_${Date.now().toString(36)}_${rand}`;
  }

  function generateRoomCode(len = 5) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < len; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function sanitizeRoomCode(raw) {
    return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  }

  function topicToHost(code) {
    return `${ONLINE_CONFIG.TOPIC_ROOT}/${code}/to-host`;
  }

  function topicFromHost(code) {
    return `${ONLINE_CONFIG.TOPIC_ROOT}/${code}/from-host`;
  }

  /** Pilih 1 warna rawak yang belum digunakan dalam roster semasa. */
  function pickAvailableColor(roster) {
    const usedHex = new Set((roster || []).map((p) => p.color));
    const available = ONLINE_CONFIG.PLAYER_COLORS.filter((c) => !usedHex.has(c.hex));
    const pool = available.length > 0 ? available : ONLINE_CONFIG.PLAYER_COLORS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** Kocok tatasusunan secara selamat (Fisher-Yates). */
  function shuffleList(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /** Jana pautan jemputan terus (?room=KOD) berdasarkan URL semasa GitHub Pages. */
  function getShareUrl(code = session.roomCode) {
    try {
      if (typeof window === 'undefined' || !window.location) return `?room=${code}`;
      const base = window.location.href.split('?')[0].split('#')[0];
      return `${base}?room=${encodeURIComponent(code)}`;
    } catch (_) {
      return `?room=${code}`;
    }
  }

  /** Kesan kod bilik secara automatik daripada parameter URL (?room=XXXXX). */
  function detectRoomCodeFromUrl() {
    try {
      if (typeof window === 'undefined' || !window.location) return '';
      const params = new URLSearchParams(window.location.search);
      return sanitizeRoomCode(params.get('room') || '');
    } catch (_) {
      return '';
    }
  }

  /** Hantar mesej JSON ke topik MQTT dengan keselamatan try/catch. */
  function publishJson(topic, payloadObj) {
    if (!session.client || !session.client.connected) return false;
    try {
      session.client.publish(topic, JSON.stringify(payloadObj), { qos: 1 });
      return true;
    } catch (err) {
      emit('onError', { code: 'PUBLISH_FAIL', message: `Gagal menghantar data: ${err.message}` });
      return false;
    }
  }

  /** Bersihkan semua timer & sambungan MQTT tanpa kebocoran memori. */
  function teardownClient({ notifyClose = false } = {}) {
    if (session.authTimer) {
      clearTimeout(session.authTimer);
      session.authTimer = null;
    }
    if (session.heartbeatTimer) {
      clearInterval(session.heartbeatTimer);
      session.heartbeatTimer = null;
    }

    if (session.client) {
      try {
        if (notifyClose && session.client.connected && session.roomCode) {
          if (session.role === 'host') {
            publishJson(topicFromHost(session.roomCode), {
              type: 'HOST_CLOSED',
              reason: 'Host telah menutup lobby.'
            });
          } else if (session.role === 'guest') {
            publishJson(topicToHost(session.roomCode), {
              type: 'LEAVE',
              clientId: session.clientId
            });
          }
        }
        session.client.end(true);
      } catch (_) {}
      session.client = null;
    }
  }

  /**
   * Sambung ke 3 server MQTT secara automatik (Auto-Failover: 0 → 1 → 2).
   * Jika `startBrokerIndex` gagal atau tamat masa 6 saat, terus cuba server berikutnya.
   */
  function connectWithFailover({ roomCode, role, startBrokerIndex = 0, onConnected }) {
    const mqttLib = global.mqtt;
    if (!mqttLib || typeof mqttLib.connect !== 'function') {
      const msg = 'Pustaka MQTT (mqtt.min.js) tidak dimuatkan! Pastikan sambungan internet aktif dan skrip CDN MQTT disertakan.';
      session.status = 'ERROR';
      emit('onStatus', getSession());
      emit('onError', { code: 'MQTT_MISSING', message: msg });
      return;
    }

    const totalBrokers = ONLINE_CONFIG.BROKERS.length;
    const order = [];
    for (let i = 0; i < totalBrokers; i++) {
      order.push((startBrokerIndex + i) % totalBrokers);
    }

    let attemptPos = 0;

    function tryNextBroker() {
      if (attemptPos >= order.length) {
        session.status = 'ERROR';
        emit('onStatus', getSession());
        emit('onError', {
          code: 'ALL_BROKERS_FAILED',
          message: 'Kesemua 3 pelayan MQTT (EMQX, HiveMQ, Mosquitto) tidak dapat dicapai. Semak sambungan internet anda.'
        });
        return;
      }

      const bIdx = order[attemptPos++];
      const broker = ONLINE_CONFIG.BROKERS[bIdx];
      session.brokerIndex = bIdx;
      session.brokerName = broker.name;
      session.status = 'CONNECTING';
      emit('onStatus', { ...getSession(), note: `Menyambung ke ${broker.name}...` });

      const options = {
        clientId: session.clientId,
        clean: true,
        connectTimeout: ONLINE_CONFIG.CONNECT_TIMEOUT_MS,
        reconnectPeriod: 0, // Kawal failover secara manual supaya cepat tukar server
        keepalive: 30
      };

      // Last Will & Testament (LWT): jika Host terputus mengejut, beritahu semua tetamu
      if (role === 'host') {
        options.will = {
          topic: topicFromHost(roomCode),
          payload: JSON.stringify({
            type: 'HOST_CLOSED',
            reason: 'Sambungan Host terputus secara mengejut.'
          }),
          qos: 1,
          retain: false
        };
      }

      let settled = false;
      let client;
      try {
        client = mqttLib.connect(broker.url, options);
      } catch (err) {
        tryNextBroker();
        return;
      }

      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try { client.end(true); } catch (_) {}
        tryNextBroker();
      }, ONLINE_CONFIG.CONNECT_TIMEOUT_MS + 500);

      client.on('connect', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        session.client = client;

        const subTopic = role === 'host' ? topicToHost(roomCode) : topicFromHost(roomCode);
        client.subscribe(subTopic, { qos: 1 }, (err) => {
          if (err) {
            try { client.end(true); } catch (_) {}
            tryNextBroker();
            return;
          }
          onConnected(client, broker);
        });
      });

      client.on('error', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { client.end(true); } catch (_) {}
        tryNextBroker();
      });

      client.on('message', (topic, messageBuf) => {
        try {
          const data = JSON.parse(messageBuf.toString());
          if (session.role === 'host') handleHostMessage(data);
          else if (session.role === 'guest') handleGuestMessage(data);
        } catch (_) {
          // Abaikan payload bukan JSON
        }
      });

      client.on('close', () => {
        if (settled && session.client === client && session.mode === 'online') {
          emit('onDisconnect', { role: session.role, brokerName: session.brokerName });
        }
      });
    }

    tryNextBroker();
  }

  // ==================== ALIRAN HOST (CIPTA LOBBY 2–8 PEMAIN) ====================

  function createRoom({
    hostName = 'Host',
    password = '',
    maxPlayers = 8,
    roomCode = '',
    brokerIndex = 0
  } = {}) {
    const cleanPass = String(password || '').trim();
    if (!cleanPass) {
      const msg = 'Sila tetapkan password lobby terlebih dahulu.';
      emit('onError', { code: 'PASSWORD_REQUIRED', message: msg });
      return { ok: false, reason: msg };
    }

    teardownClient({ notifyClose: false });

    const code = sanitizeRoomCode(roomCode) || generateRoomCode(5);
    const cappedMax = Math.max(ONLINE_CONFIG.MIN_PLAYERS, Math.min(ONLINE_CONFIG.MAX_PLAYERS, Number(maxPlayers) || 8));
    const cleanName = String(hostName || 'Host').trim().slice(0, 16) || 'Host';

    session.mode = 'online';
    session.role = 'host';
    session.roomCode = code;
    session.password = cleanPass;
    session.maxPlayers = cappedMax;
    session.clientId = generateClientId('host');
    session.myName = cleanName;
    session.myPlayerId = 0;

    const hostColor = pickAvailableColor([]);
    session.roster = [{
      clientId: session.clientId,
      name: cleanName,
      color: hostColor.hex,
      colorName: hostColor.name,
      isHost: true,
      playerId: 0,
      joinedAt: Date.now()
    }];

    connectWithFailover({
      roomCode: code,
      role: 'host',
      startBrokerIndex: brokerIndex,
      onConnected: () => {
        session.status = 'WAITING';
        emit('onStatus', getSession());
        emit('onRoster', [...session.roster]);
        broadcastRoster();
        startHostHeartbeat();
      }
    });

    return { ok: true, roomCode: code, shareUrl: getShareUrl(code) };
  }

  function startHostHeartbeat() {
    if (session.heartbeatTimer) clearInterval(session.heartbeatTimer);
    session.heartbeatTimer = setInterval(() => {
      if (session.role === 'host' && session.client && session.client.connected) {
        publishJson(topicFromHost(session.roomCode), {
          type: 'HEARTBEAT',
          status: session.status,
          ts: Date.now()
        });
      }
    }, ONLINE_CONFIG.HEARTBEAT_INTERVAL_MS);
  }

  function broadcastRoster() {
    if (session.role !== 'host') return;
    publishJson(topicFromHost(session.roomCode), {
      type: 'ROSTER',
      roomCode: session.roomCode,
      maxPlayers: session.maxPlayers,
      status: session.status,
      roster: session.roster
    });
  }

  function handleHostMessage(data) {
    if (!data || typeof data !== 'object') return;

    // 1) Permintaan sertai bilik daripada Tetamu
    if (data.type === 'JOIN_REQ') {
      const cid = data.clientId;
      if (!cid) return;

      if (session.status === 'IN_GAME') {
        publishJson(topicFromHost(session.roomCode), {
          type: 'AUTH_FAIL',
          targetClientId: cid,
          message: 'Permainan dalam bilik ini telah bermula.'
        });
        return;
      }

      if (String(data.password || '').trim() !== session.password) {
        publishJson(topicFromHost(session.roomCode), {
          type: 'AUTH_FAIL',
          targetClientId: cid,
          message: 'Password lobby salah! Sila semak dengan Host.'
        });
        return;
      }

      const existing = session.roster.find((p) => p.clientId === cid);
      if (!existing && session.roster.length >= session.maxPlayers) {
        publishJson(topicFromHost(session.roomCode), {
          type: 'AUTH_FAIL',
          targetClientId: cid,
          message: `Lobby sudah penuh (${session.roster.length}/${session.maxPlayers} pemain).`
        });
        return;
      }

      if (!existing) {
        const guestName = String(data.name || `Pemain ${session.roster.length + 1}`).trim().slice(0, 16);
        const col = pickAvailableColor(session.roster);
        session.roster.push({
          clientId: cid,
          name: guestName,
          color: col.hex,
          colorName: col.name,
          isHost: false,
          playerId: session.roster.length,
          joinedAt: Date.now()
        });
      }

      publishJson(topicFromHost(session.roomCode), {
        type: 'AUTH_OK',
        targetClientId: cid,
        roomCode: session.roomCode,
        maxPlayers: session.maxPlayers,
        roster: session.roster
      });
      broadcastRoster();
      emit('onRoster', [...session.roster]);
      return;
    }

    // 2) Tetamu keluar lobby
    if (data.type === 'LEAVE') {
      const idx = session.roster.findIndex((p) => p.clientId === data.clientId && !p.isHost);
      if (idx !== -1) {
        session.roster.splice(idx, 1);
        if (session.status === 'WAITING') {
          session.roster.forEach((p, i) => { p.playerId = i; });
        }
        broadcastRoster();
        emit('onRoster', [...session.roster]);
      }
      return;
    }

    // 3) Tindakan permainan daripada Tetamu (contoh: ROLL, BUY, BUILD, BARTER, dll.)
    if (data.type === 'ACTION') {
      const sender = session.roster.find((p) => p.clientId === data.clientId);
      if (!sender) return;
      emit('onAction', {
        playerId: sender.playerId,
        clientId: sender.clientId,
        actionType: data.actionType,
        payload: data.payload || {}
      });
      return;
    }

    // 4) Sembang ringkas lobby/permainan
    if (data.type === 'CHAT') {
      const sender = session.roster.find((p) => p.clientId === data.clientId);
      if (!sender) return;
      const msgObj = {
        type: 'CHAT',
        fromName: sender.name,
        color: sender.color,
        text: String(data.text || '').trim().slice(0, 140),
        ts: Date.now()
      };
      if (!msgObj.text) return;
      publishJson(topicFromHost(session.roomCode), msgObj);
      emit('onChat', msgObj);
    }
  }

  /** Host tendang pemain tertentu sebelum permainan bermula. */
  function kickPlayer(targetClientId) {
    if (session.role !== 'host' || session.status !== 'WAITING') return false;
    const idx = session.roster.findIndex((p) => p.clientId === targetClientId && !p.isHost);
    if (idx === -1) return false;

    session.roster.splice(idx, 1);
    session.roster.forEach((p, i) => { p.playerId = i; });

    publishJson(topicFromHost(session.roomCode), {
      type: 'KICKED',
      targetClientId,
      message: 'Anda telah dikeluarkan daripada lobby oleh Host.'
    });
    broadcastRoster();
    emit('onRoster', [...session.roster]);
    return true;
  }

  /**
   * Host memulakan permainan (undi susunan giliran 2–8 pemain jika `shuffleTurnOrder: true`),
   * lalu memanggil `buildStateFn(orderedRoster)` untuk menghasilkan keadaan awal permainan
   * dan menyiarkannya kepada semua tetamu.
   */
  function startGame(buildStateFn, { shuffleTurnOrder = true } = {}) {
    if (session.role !== 'host') return { ok: false, reason: 'Hanya Host boleh memulakan permainan.' };
    if (session.roster.length < ONLINE_CONFIG.MIN_PLAYERS) {
      return { ok: false, reason: `Minimum ${ONLINE_CONFIG.MIN_PLAYERS} pemain diperlukan untuk bermula.` };
    }

    const ordered = shuffleTurnOrder ? shuffleList(session.roster) : [...session.roster];
    ordered.forEach((p, i) => { p.playerId = i; });
    session.roster = ordered;

    const me = session.roster.find((p) => p.clientId === session.clientId);
    session.myPlayerId = me ? me.playerId : 0;
    session.status = 'IN_GAME';

    const initialState = typeof buildStateFn === 'function' ? buildStateFn(session.roster) : buildStateFn;

    publishJson(topicFromHost(session.roomCode), {
      type: 'GAME_START',
      roster: session.roster,
      state: initialState
    });

    emit('onStatus', getSession());
    emit('onGameStart', { roster: [...session.roster], myPlayerId: session.myPlayerId, state: initialState });
    return { ok: true, roster: [...session.roster], myPlayerId: session.myPlayerId, state: initialState };
  }

  /** Host menyiarkan keadaan permainan muktamad + kesan bunyi retro serentak kepada semua pemain. */
  function broadcastState(gameState, { sfx = null, toast = null, meta = null } = {}) {
    if (session.role !== 'host' || session.mode !== 'online') return false;
    if (sfx) SaidinaAudio.playSfx(sfx);
    return publishJson(topicFromHost(session.roomCode), {
      type: 'STATE_SYNC',
      state: gameState,
      sfx,
      toast,
      meta,
      ts: Date.now()
    });
  }

  // ==================== ALIRAN TETAMU (MASUK LOBBY) ====================

  function joinRoom({
    roomCode = '',
    playerName = 'Pemain',
    password = '',
    brokerIndex = 0
  } = {}) {
    const code = sanitizeRoomCode(roomCode);
    const cleanPass = String(password || '').trim();
    const cleanName = String(playerName || 'Pemain').trim().slice(0, 16) || 'Pemain';

    if (!code) {
      const msg = 'Sila masukkan Kod Bilik terlebih dahulu.';
      emit('onError', { code: 'ROOM_REQUIRED', message: msg });
      return { ok: false, reason: msg };
    }
    if (!cleanPass) {
      const msg = 'Sila masukkan Password Lobby terlebih dahulu.';
      emit('onError', { code: 'PASSWORD_REQUIRED', message: msg });
      return { ok: false, reason: msg };
    }

    teardownClient({ notifyClose: false });

    session.mode = 'online';
    session.role = 'guest';
    session.roomCode = code;
    session.password = cleanPass;
    session.clientId = generateClientId('guest');
    session.myName = cleanName;
    session.myPlayerId = null;
    session.roster = [];

    connectWithFailover({
      roomCode: code,
      role: 'guest',
      startBrokerIndex: brokerIndex,
      onConnected: () => {
        publishJson(topicToHost(code), {
          type: 'JOIN_REQ',
          clientId: session.clientId,
          name: cleanName,
          password: cleanPass
        });

        session.authTimer = setTimeout(() => {
          if (session.status !== 'WAITING' && session.status !== 'IN_GAME') {
            teardownClient({ notifyClose: false });
            session.status = 'ERROR';
            emit('onStatus', getSession());
            emit('onAuthResult', {
              ok: false,
              message: 'Tiada jawapan daripada Host. Pastikan Kod Bilik betul, Host aktif, dan gunakan Server MQTT yang sama.'
            });
          }
        }, ONLINE_CONFIG.AUTH_TIMEOUT_MS);
      }
    });

    return { ok: true, roomCode: code };
  }

  function handleGuestMessage(data) {
    if (!data || typeof data !== 'object') return;

    if (data.type === 'AUTH_FAIL' && data.targetClientId === session.clientId) {
      if (session.authTimer) { clearTimeout(session.authTimer); session.authTimer = null; }
      teardownClient({ notifyClose: false });
      session.mode = 'offline';
      session.role = null;
      session.status = 'IDLE';
      emit('onStatus', getSession());
      emit('onAuthResult', { ok: false, message: data.message });
      return;
    }

    if (data.type === 'AUTH_OK' && data.targetClientId === session.clientId) {
      if (session.authTimer) { clearTimeout(session.authTimer); session.authTimer = null; }
      session.status = 'WAITING';
      session.maxPlayers = data.maxPlayers || 8;
      session.roster = Array.isArray(data.roster) ? data.roster : [];
      const me = session.roster.find((p) => p.clientId === session.clientId);
      session.myPlayerId = me ? me.playerId : null;
      emit('onStatus', getSession());
      emit('onAuthResult', { ok: true, roomCode: session.roomCode, roster: [...session.roster] });
      emit('onRoster', [...session.roster]);
      return;
    }

    if (data.type === 'KICKED' && data.targetClientId === session.clientId) {
      leaveRoom({ notifyClose: false });
      emit('onError', { code: 'KICKED', message: data.message || 'Anda dikeluarkan daripada lobby.' });
      return;
    }

    if (data.type === 'HOST_CLOSED') {
      leaveRoom({ notifyClose: false });
      emit('onError', { code: 'HOST_CLOSED', message: data.reason || 'Host telah menutup lobby.' });
      return;
    }

    if (data.type === 'ROSTER') {
      session.roster = Array.isArray(data.roster) ? data.roster : [];
      const me = session.roster.find((p) => p.clientId === session.clientId);
      if (me) session.myPlayerId = me.playerId;
      emit('onRoster', [...session.roster]);
      return;
    }

    if (data.type === 'GAME_START') {
      session.status = 'IN_GAME';
      session.roster = Array.isArray(data.roster) ? data.roster : session.roster;
      const me = session.roster.find((p) => p.clientId === session.clientId);
      session.myPlayerId = me ? me.playerId : 0;
      emit('onStatus', getSession());
      emit('onGameStart', { roster: [...session.roster], myPlayerId: session.myPlayerId, state: data.state });
      return;
    }

    if (data.type === 'STATE_SYNC') {
      if (data.sfx) {
        SaidinaAudio.playSfx(data.sfx);
        emit('onSfx', data.sfx);
      }
      emit('onStateSync', { state: data.state, sfx: data.sfx, toast: data.toast, meta: data.meta });
      return;
    }

    if (data.type === 'CHAT') {
      emit('onChat', data);
    }
  }

  // ==================== TINDAKAN SERAGAM (OFFLINE / HOST / GUEST) ====================

  /**
   * Hantar tindakan permainan (contoh: ROLL, BUY, SKIP_BUY, BUILD_HOUSE, BARTER, dll.).
   *  - Jika Mod Uji Sendiri (offline) atau Host: terus jalankan `onAction` secara tempatan.
   *  - Jika Tetamu (guest): hantar kepada Host melalui topik MQTT untuk disahkan & disegerakkan.
   */
  function sendAction(actionType, payload = {}) {
    if (session.mode === 'offline' || session.role === 'host') {
      emit('onAction', {
        playerId: session.mode === 'online' ? session.myPlayerId : payload.playerId,
        clientId: session.clientId || 'local',
        actionType,
        payload
      });
      return true;
    }

    if (session.role === 'guest') {
      return publishJson(topicToHost(session.roomCode), {
        type: 'ACTION',
        clientId: session.clientId,
        actionType,
        payload
      });
    }
    return false;
  }

  function sendChat(text) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean || session.mode !== 'online') return false;

    if (session.role === 'host') {
      const me = session.roster.find((p) => p.clientId === session.clientId);
      const msgObj = {
        type: 'CHAT',
        fromName: me ? me.name : session.myName,
        color: me ? me.color : '#facc15',
        text: clean,
        ts: Date.now()
      };
      publishJson(topicFromHost(session.roomCode), msgObj);
      emit('onChat', msgObj);
      return true;
    }

    return publishJson(topicToHost(session.roomCode), {
      type: 'CHAT',
      clientId: session.clientId,
      text: clean
    });
  }

  function leaveRoom({ notifyClose = true } = {}) {
    teardownClient({ notifyClose });
    session.mode = 'offline';
    session.role = null;
    session.status = 'IDLE';
    session.roomCode = '';
    session.password = '';
    session.myPlayerId = null;
    session.roster = [];
    session.brokerName = '';
    emit('onStatus', getSession());
  }

  /** Semak sama ada peranti ini berhak menekan butang tindakan pada giliran semasa. */
  function isMyTurn(gameState) {
    if (session.mode !== 'online') return true; // Mod Uji Sendiri sentiasa boleh kawal semua pemain
    if (!gameState || typeof gameState.turnIdx !== 'number') return false;
    return gameState.turnIdx === session.myPlayerId;
  }

  function getSession() {
    return {
      mode: session.mode,
      role: session.role,
      status: session.status,
      roomCode: session.roomCode,
      maxPlayers: session.maxPlayers,
      brokerIndex: session.brokerIndex,
      brokerName: session.brokerName,
      clientId: session.clientId,
      myName: session.myName,
      myPlayerId: session.myPlayerId,
      connected: Boolean(session.client && session.client.connected),
      rosterCount: session.roster.length,
      roster: [...session.roster],
      shareUrl: session.roomCode ? getShareUrl(session.roomCode) : ''
    };
  }

  // ==========================================================================
  // BAHAGIAN C: UJIAN KENDALIAN PANTAS (SELF-TEST) UNTUK PENGESAHAN DI CONSOLE
  // ==========================================================================
  function runSelfTest() {
    const volBefore = SaidinaAudio.getMasterVolume();
    const volCheck = Math.abs(volBefore - 0.8) < 0.001;
    const sfxCountCheck = SaidinaAudio.SFX_NAMES.length === 20;

    // Uji janaan kod bilik, 3 server MQTT & agihan 8 warna unik
    const code = generateRoomCode(5);
    const mockRoster = [];
    for (let i = 0; i < 8; i++) {
      const c = pickAvailableColor(mockRoster);
      mockRoster.push({ clientId: `p${i}`, color: c.hex, colorName: c.name });
    }
    const uniqueColors = new Set(mockRoster.map((r) => r.color)).size;

    const checks = {
      volumeLalaiAudio80Peratus: volCheck,
      jumlahSfxRetroTepat20: sfxCountCheck,
      tigaServerMqttFailoverWss: ONLINE_CONFIG.BROKERS.length === 3 && ONLINE_CONFIG.BROKERS.every((b) => b.url.startsWith('wss://')),
      sokonganHadPemain2Hingga8: ONLINE_CONFIG.MIN_PLAYERS === 2 && ONLINE_CONFIG.MAX_PLAYERS === 8,
      agihan8WarnaUnikTiadaPertindihan: uniqueColors === 8,
      janaanKodBilikSah: /^[A-Z0-9]{5}$/.test(code)
    };

    const allPassed = Object.values(checks).every(Boolean);
    return { allPassed, checks };
  }

  // ==========================================================================
  // EKSPORT MODUL (BROWSER GLOBAL & COMMONJS)
  // ==========================================================================
  const SaidinaOnline = Object.freeze({
    VERSION: 'OnlineMQTT-v2.0',
    CONFIG: ONLINE_CONFIG,
    setHandlers,
    createRoom,
    joinRoom,
    leaveRoom,
    kickPlayer,
    startGame,
    broadcastState,
    sendAction,
    sendChat,
    getShareUrl,
    detectRoomCodeFromUrl,
    isMyTurn,
    getSession,
    generateRoomCode,
    runSelfTest
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SaidinaAudio, SaidinaOnline };
  } else {
    global.SaidinaAudio = SaidinaAudio;
    global.SaidinaOnline = SaidinaOnline;
    global.SaidinaAudioOnline = Object.freeze({ Audio: SaidinaAudio, Online: SaidinaOnline });
  }
})(typeof window !== 'undefined' ? window : globalThis);
