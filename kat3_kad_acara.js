/**
 * ============================================================================
 * SAIDINA EXTREME 20x20 — MODUL KATEGORI 3 (KAD KEPUTUSAN, RISIKO EXTREME & FIFO)
 * ============================================================================
 * Fail modul kendiri (plug-and-play) untuk:
 *  1. Taburan 12 tapak kad papan 20x20:
 *     - 9 Tapak Dek 1: Kad Keputusan (?) — #9, #24, #31, #41, #47, #59, #64, #73, #76
 *     - 3 Tapak Dek 2: Kad Risiko Extreme (⚡) — #16, #52, #75
 *  2. Dek 1 — 30 Kad Keputusan Muktamad (nilai digandakan 2×; semua kad pergerakan
 *     dikekalkan sebagai gerak sahaja tanpa beli/sewa).
 *  3. Dek 2 — 20 Kad Risiko Extreme (E01–E20):
 *     - Sabotaj (E01–E05), Kuasa Simpanan & Rezeki (E06–E10),
 *       Bencana (E11–E15), & Acara Pasaran Global (E16–E20).
 *  4. Enjin Baris Gilir (FIFO Queue) Acara Pasaran Global per-pemain:
 *     - Setiap acara global didaftar ke baris gilir semua pemain aktif.
 *     - Mula aktif tepat 1 pusingan penuh (MULA #0 → MULA #0) bagi setiap pemain.
 *     - Sokongan khas E19 (bonus gaji #0 dibayar dahulu sebelum E19 tamat) & E20
 *       (kos bahan binaan +50% sahaja, cukai/denda kekal kadar biasa).
 *  5. Pengurusan Inventori Kad Simpanan (E06 Pas VIP Kalis Sewa & E07 Bebas Penjara VIP),
 *     termasuk pemindahan melalui Sistem Barter.
 *
 * Cara sambung dalam index.html (GitHub Pages):
 *   <script src="kat1_tanah_gaji.js"></script>
 *   <script src="kat2_pengangkutan_utiliti.js"></script>
 *   <script src="kat3_kad_acara.js"></script>
 *   // Akses melalui objek global: window.SaidinaKat3
 * ============================================================================
 */

(function (global) {
  'use strict';

  // ==========================================================================
  // 1. TETAPAN ASAS & TABURAN 12 TAPAK KAD KATEGORI 3
  // ==========================================================================
  const CONFIG = Object.freeze({
    BOARD_SIZE: 80,
    START_TILE_IDX: 0,
    JAIL_TILE_IDX: 20,
    HALF_SALARY_TILE_IDX: 40,
    MAX_CASH_ON_HAND: 50000,
    JAIL_FINE_REF: 800,           // Selari dengan Kategori 4 (rujukan jimat E07)
    BOYCOTT_FREEZE_ROUNDS: 2,     // E03: Beku kutipan sewa selama 2 pusingan penuh
    E05_RICHEST_TAX: 1500,        // E05: Cukai Jutawan Paksa
    E09_MIN_REWARD: 1000,         // E09: Jaminan minimum separuh Peti Jackpot
    E11_SPRM_FINE: 800,           // E11: Denda Siasatan SPRM ke Peti
    E12_HOUSE_COST: 400,          // E12: Ribut per rumah (ke Peti)
    E12_HOTEL_COST: 1500,         // E12: Ribut per hotel (ke Peti)
    E13_ROBIN_HOOD_PER_PLAYER: 350, // E13: Bayar RM350 kepada setiap pemain aktif
    E14_FALLBACK_FINE: 1000,      // E14: Denda jika tiada tanah kosong untuk gadai paksa
    E15_BACK_STEPS: -15,          // E15: Undur 15 petak (gerak sahaja)
    E15_FINE: 600,                // E15: Saman ke Peti
    FALLBACK_COMP_SABOTAGE: 800,  // Pampasan E01/E02/E03 jika tiada sasaran layak
    FALLBACK_COMP_REWARD: 1200    // Pampasan E08/E10 jika tiada tapak layak
  });

  // 9 Tapak Dek 1 (?) & 3 Tapak Dek 2 (⚡)
  const CARD_TILE_INDICES = Object.freeze({
    decision: Object.freeze([9, 24, 31, 41, 47, 59, 64, 73, 76]),
    extreme: Object.freeze([16, 52, 75])
  });

  // ==========================================================================
  // 2. DEK 1 — 30 KAD KEPUTUSAN MUKTAMAD (NILAI DIGANDAKAN 2x)
  // ==========================================================================
  // Semua kad pergerakan dikekalkan sebagai gerak sahaja (`allowLandAction: false`),
  // tiada pembelian tanah dan tiada bayaran sewa di petak pendaratan.
  const DECISION_CARDS = Object.freeze([
    { id: 1,  kind: 'move',        steps: 3,    allowLandAction: false, text: 'Kehadapan 3 petak (gerak sahaja, tiada beli/sewa).' },
    { id: 2,  kind: 'gain',        amount: 700,                         text: 'Terima keuntungan RM700 bagi pertukaran wang asing.' },
    { id: 3,  kind: 'move',        steps: -3,   allowLandAction: false, text: 'Kebelakang 3 petak (gerak sahaja, tiada beli/sewa).' },
    { id: 4,  kind: 'pay',         amount: 800,  toPeti: false,         text: 'Bayar RM800 bagi perbelanjaan perjalanan.' },
    { id: 5,  kind: 'pay',         amount: 1600, toPeti: false,         text: 'Bayar RM1,600 bagi yuran guaman.' },
    { id: 6,  kind: 'move',        steps: -13,  allowLandAction: false, text: 'Kebelakang 13 petak (gerak sahaja, tiada beli/sewa).' },
    { id: 7,  kind: 'gain',        amount: 1400,                        text: 'Penjualan stok barangan, terima RM1,400.' },
    { id: 8,  kind: 'gain',        amount: 700,                         text: 'Bonus tahunan, terima RM700.' },
    { id: 9,  kind: 'move',        steps: 3,    allowLandAction: false, text: 'Kehadapan 3 petak (gerak sahaja, tiada beli/sewa).' },
    { id: 10, kind: 'gain',        amount: 1400,                        text: 'Pembiayaan semula pinjaman bangunan, terima RM1,400.' },
    { id: 11, kind: 'jail',                                             text: 'Langsung masuk Penjara (#20) tanpa mengutip gaji MULA / #40.' },
    { id: 12, kind: 'pay',         amount: 1600, toPeti: false,         text: 'Bayar RM1,600 untuk gaji pekerja.' },
    { id: 13, kind: 'pay',         amount: 1600, toPeti: false,         text: 'Bayar RM1,600 untuk yuran juruaudit.' },
    { id: 14, kind: 'jail',                                             text: 'Langsung masuk Penjara (#20) tanpa mengutip gaji MULA / #40.' },
    { id: 15, kind: 'gain',        amount: 1400,                        text: 'Menang cabutan bertuah, terima RM1,400.' },
    { id: 16, kind: 'move',        steps: 13,   allowLandAction: false, text: 'Kehadapan 13 petak (gerak sahaja, tiada beli/sewa).' },
    { id: 17, kind: 'gain',        amount: 700,                         text: 'Wang cukai pendapatan dikembalikan, terima RM700.' },
    { id: 18, kind: 'gain',        amount: 1400,                        text: 'Kematangan anuiti, terima RM1,400.' },
    { id: 19, kind: 'pay',         amount: 200,  toPeti: true,          text: 'Bayar RM200 untuk denda trafik (masuk Peti Jackpot).' },
    { id: 20, kind: 'repairs',     house: 400,   hotel: 1600, toPeti: false, text: 'Bayar cukai pintu: RM400 setiap rumah, RM1,600 setiap hotel.' },
    { id: 21, kind: 'repairs',     house: 400,   hotel: 1600, toPeti: false, text: 'Pembaikan umum bangunan: RM400 setiap rumah, RM1,600 setiap hotel.' },
    { id: 22, kind: 'pay',         amount: 400,  toPeti: false,         text: 'Bayar RM400 untuk bil air dan elektrik.' },
    { id: 23, kind: 'gain',        amount: 1400,                        text: 'Keuntungan pelaburan asing, terima RM1,400.' },
    { id: 24, kind: 'gain',        amount: 700,                         text: 'Bank membayar dividen RM700 kepada anda.' },
    { id: 25, kind: 'collect_all', amount: 700,                         text: 'Terima komisen RM700 daripada setiap pemain aktif.' },
    { id: 26, kind: 'goto_start',  salary: 2800,                        text: 'Kehadapan sampai petak MULA (#0) dan terima gaji penuh RM2,800.' },
    { id: 27, kind: 'pay',         amount: 400,  toPeti: false,         text: 'Bayar RM400 untuk pembiayaan perubatan.' },
    { id: 28, kind: 'pay',         amount: 800,  toPeti: false,         text: 'Bayar RM800 untuk premium insurans.' },
    { id: 29, kind: 'gain',        amount: 700,                         text: 'Bank memulangkan RM700 kerana kesilapan.' },
    { id: 30, kind: 'move',        steps: -3,   allowLandAction: false, text: 'Kebelakang 3 petak (gerak sahaja, tiada beli/sewa).' }
  ]);

  // ==========================================================================
  // 3. DEK 2 — 20 KAD RISIKO EXTREME & METADATA 5 ACARA PASARAN GLOBAL
  // ==========================================================================
  const GLOBAL_EVENTS = Object.freeze({
    E16: Object.freeze({
      code: 'E16',
      icon: '🔥',
      short: 'Booming 1.5×',
      title: 'Booming Hartanah',
      rentMultiplier: 1.5,
      buildMultiplier: 1.0,
      salaryMultiplier: 1.0,
      taxMultiplier: 1.0, // Cukai & denda sentiasa kekal biasa
      desc: 'Semua kadar sewa yang dibayar pada giliran anda digandakan 1.5× sepanjang 1 pusingan.'
    }),
    E17: Object.freeze({
      code: 'E17',
      icon: '📉',
      short: 'Krisis -50%',
      title: 'Krisis Ekonomi',
      rentMultiplier: 0.5,
      buildMultiplier: 0.5,
      salaryMultiplier: 1.0,
      taxMultiplier: 1.0,
      desc: 'Diskaun 50% semua kadar sewa dan harga bina rumah/hotel sepanjang 1 pusingan.'
    }),
    E18: Object.freeze({
      code: 'E18',
      icon: '🕊️',
      short: 'Bebas Sewa',
      title: 'Zon Bebas Sewa',
      rentMultiplier: 0.0,
      buildMultiplier: 1.0,
      salaryMultiplier: 1.0,
      taxMultiplier: 1.0,
      desc: 'Dikecualikan 100% daripada membayar sewa sepanjang 1 pusingan aktif.'
    }),
    E19: Object.freeze({
      code: 'E19',
      icon: '💵',
      short: 'Gaji +50%',
      title: 'Hari Gaji Berganda',
      rentMultiplier: 1.0,
      buildMultiplier: 1.0,
      salaryMultiplier: 1.5,
      taxMultiplier: 1.0,
      desc: 'Bonus +50% gaji di #40 (RM2,700 / bersih RM2,300) dan #0 MULA (RM4,200).'
    }),
    E20: Object.freeze({
      code: 'E20',
      icon: '🧱',
      short: 'Bina +50%',
      title: 'Kos Bahan Binaan Naik',
      rentMultiplier: 1.0,
      buildMultiplier: 1.5,
      salaryMultiplier: 1.0,
      taxMultiplier: 1.0, // Diselaraskan Kat. 4: Cukai & denda TIDAK digandakan
      desc: 'Harga membina rumah & naik taraf hotel naik +50% sepanjang 1 pusingan (cukai/denda kekal biasa).'
    })
  });

  const EXTREME_CARDS = Object.freeze([
    // --- A. Sabotaj & Serangan Lawan (5 Kad) ---
    { code: 'E01', cat: 'Sabotaj',        icon: '🚓', requiresTarget: 'opponent_free',    title: 'Subkontrak Penjara',       text: 'Pilih 1 pemain lain untuk terus dihantar masuk ke Penjara (#20) tanpa melalui MULA.' },
    { code: 'E02', cat: 'Sabotaj',        icon: '💥', requiresTarget: 'opponent_housed',  title: 'Sabotaj Tapak',            text: 'Pilih 1 tapak lawan berumah (bukan hotel) dan robohkan 1 unit rumah. (Tiada layak: +RM800).' },
    { code: 'E03', cat: 'Sabotaj',        icon: '🧊', requiresTarget: 'opponent_active',  title: 'Boikot & Beku Sewa',       text: 'Pilih 1 tapak milik lawan; tapak itu dibekukan (tiada kutipan sewa) selama 2 pusingan penuh.' },
    { code: 'E04', cat: 'Sabotaj',        icon: '🔀', requiresTarget: 'opponent_free',    title: 'Tukar Lokasi Paksa',       text: 'Pilih 1 pemain lain dan tukar kedudukan token anda dengannya serta-merta (gerak sahaja).' },
    { code: 'E05', cat: 'Sabotaj',        icon: '👑', requiresTarget: null,               title: 'Cukai Jutawan Paksa',      text: 'Pemain dengan Jumlah Kekayaan tertinggi wajib bayar RM1,500 kepada anda (jika anda paling kaya, bayar RM1,500 ke Peti).' },

    // --- B. Rezeki & Kuasa Simpanan (5 Kad) ---
    { code: 'E06', cat: 'Kuasa Simpanan', icon: '🛡️', requiresTarget: null,               title: 'Pas VIP Kalis Sewa',       text: 'Simpan kad dalam inventori! Guna sekali untuk batalkan 100% bayaran sewa. (Boleh di-barter).' },
    { code: 'E07', cat: 'Kuasa Simpanan', icon: '🗝️', requiresTarget: null,               title: 'Kad Bebas Penjara VIP',    text: 'Simpan kad dalam inventori! Guna sekali untuk keluar Penjara (#20) percuma tanpa bayar RM800. (Boleh di-barter).' },
    { code: 'E08', cat: 'Rezeki',         icon: '🏗️', requiresTarget: 'own_buildable',    title: 'Subsidi Pemaju',           text: 'Bina 1 unit rumah PERCUMA pada mana-mana 1 tapak set lengkap milik anda (tiada layak/stok habis: +RM1,200).' },
    { code: 'E09', cat: 'Rezeki',         icon: '💰', requiresTarget: null,               title: 'Sapu Separuh Peti Jackpot',text: 'Terima 50% daripada Peti Tabung Jackpot (jaminan minimum RM1,000 ditanggung Bank).' },
    { code: 'E10', cat: 'Rezeki',         icon: '✈️', requiresTarget: 'empty_property',   title: 'Tiket Tapak Impian',       text: 'Pilih mana-mana 1 tapak kosong dan terus ke sana. Anda dibenarkan membeli (layak terima gaji jika lintas #0/#40).' },

    // --- C. Bencana & Risiko Berat (5 Kad) ---
    { code: 'E11', cat: 'Bencana',        icon: '🚨', requiresTarget: null,               title: 'Siasatan SPRM',            text: 'Langsung masuk Penjara (#20) dan dikenakan denda serta-merta RM800 ke Peti Jackpot.' },
    { code: 'E12', cat: 'Bencana',        icon: '🌪️', requiresTarget: null,               title: 'Ribut & Bencana Aset',     text: 'Bayar kos pembaikan ekstrem: RM400 setiap rumah dan RM1,500 setiap hotel (masuk Peti Jackpot).' },
    { code: 'E13', cat: 'Bencana',        icon: '💸', requiresTarget: null,               title: 'Tuntutan Rakyat (Robin Hood)', text: 'Anda wajib membayar RM350 kepada setiap pemain lain yang masih aktif.' },
    { code: 'E14', cat: 'Bencana',        icon: '🏦', requiresTarget: 'own_empty_prop',   title: 'Rampasan Gadai Kecemasan', text: 'Pilih 1 tapak kosong milik anda untuk digadai paksa kepada Bank TANPA tunai (tiada layak: bayar RM1,000 ke Peti).' },
    { code: 'E15', cat: 'Bencana',        icon: '⏪', requiresTarget: null,               title: 'Undur Jauh & Saman',       text: 'Undur 15 petak ke belakang (gerak sahaja, tiada beli/sewa) dan bayar denda RM600 ke Peti Jackpot.' },

    // --- D. Acara Pasaran Global — Sistem Baris Gilir FIFO (5 Kad) ---
    { code: 'E16', cat: 'Acara Global',   icon: '🔥', requiresTarget: null, isGlobal: true, title: 'Booming Hartanah',      text: 'Masuk Baris Gilir FIFO semua pemain aktif! Aktif 1 pusingan (MULA → MULA): semua sewa ×1.5.' },
    { code: 'E17', cat: 'Acara Global',   icon: '📉', requiresTarget: null, isGlobal: true, title: 'Krisis Ekonomi',        text: 'Masuk Baris Gilir FIFO semua pemain aktif! Aktif 1 pusingan (MULA → MULA): diskaun 50% sewa & bina rumah/hotel.' },
    { code: 'E18', cat: 'Acara Global',   icon: '🕊️', requiresTarget: null, isGlobal: true, title: 'Zon Bebas Sewa',        text: 'Masuk Baris Gilir FIFO semua pemain aktif! Aktif 1 pusingan (MULA → MULA): dikecualikan 100% sewa.' },
    { code: 'E19', cat: 'Acara Global',   icon: '💵', requiresTarget: null, isGlobal: true, title: 'Hari Gaji Berganda',    text: 'Masuk Baris Gilir FIFO semua pemain aktif! Aktif 1 pusingan (MULA → MULA): bonus +50% gaji #40 & #0.' },
    { code: 'E20', cat: 'Acara Global',   icon: '🧱', requiresTarget: null, isGlobal: true, title: 'Kos Bahan Binaan Naik', text: 'Masuk Baris Gilir FIFO semua pemain aktif! Aktif 1 pusingan (MULA → MULA): kos bina rumah/hotel +50%.' }
  ]);

  // Indeks carian pantas
  const DECISION_BY_ID = {};
  DECISION_CARDS.forEach((c) => { DECISION_BY_ID[c.id] = c; });

  const EXTREME_BY_CODE = {};
  EXTREME_CARDS.forEach((c) => { EXTREME_BY_CODE[c.code] = c; });

  // ==========================================================================
  // 4. FUNGSI PEMBANTU: SHUFFLE, SEMAKAN TAPAK, HAD TUNAI & KEKAYAAN
  // ==========================================================================

  /** Kocok (Fisher-Yates Shuffle) salinan tatasusunan tanpa mengubah asal. */
  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /** Tambah tunai dengan had maksimum RM50,000 (konsisten dengan Kat. 1 & 2). */
  function addCashCapped(player, amount) {
    if (global.SaidinaKat1 && typeof global.SaidinaKat1.addCashCapped === 'function') {
      return global.SaidinaKat1.addCashCapped(player, amount);
    }
    if (!player || amount <= 0) return { received: 0, overflow: 0, newCash: player ? player.cash : 0 };
    const room = Math.max(0, CONFIG.MAX_CASH_ON_HAND - player.cash);
    const received = Math.min(amount, room);
    const overflow = amount - received;
    player.cash += received;
    return { received, overflow, newCash: player.cash };
  }

  /** Kenal pasti jenis tapak kad ('decision', 'extreme', atau null). */
  function getCardTileType(tileIdx) {
    if (CARD_TILE_INDICES.decision.includes(tileIdx)) return 'decision';
    if (CARD_TILE_INDICES.extreme.includes(tileIdx)) return 'extreme';
    return null;
  }

  /**
   * Semak sama ada tapak kad boleh diaktifkan untuk pemain ini.
   * Peraturan Muktamad:
   *  - Pusingan 1 bebas kad (aktif bermula Pusingan 2).
   *  - Balingan double bebas kad (sambung baling semula).
   */
  function canTriggerCardTile(player, tileIdx, { isDouble = false } = {}) {
    const deckType = getCardTileType(tileIdx);
    if (!deckType) return { trigger: false, deckType: null, reason: 'Bukan petak kad.' };
    if (!player || player.bankrupt) return { trigger: false, deckType, reason: 'Pemain tidak aktif.' };
    if (isDouble) return { trigger: false, deckType, reason: 'Balingan double — bebas cabut kad.' };
    if ((player.round || 1) < 2) return { trigger: false, deckType, reason: 'Pusingan 1 — bebas cabut kad.' };
    return { trigger: true, deckType, reason: 'Layak mencabut kad.' };
  }

  /**
   * Jana keadaan awal Kategori 3 untuk digabung ke dalam `state` permainan
   * serta struktur per-pemain (`cards`, `activeGlobalEvent`, `globalEventQueue`).
   */
  function createInitialDeckState() {
    return {
      decisionDeck: shuffleArray(DECISION_CARDS.map((c) => c.id)),
      extremeDeck: shuffleArray(EXTREME_CARDS.map((c) => c.code))
    };
  }

  function createPlayerKat3Fields() {
    return {
      cards: {
        rentShield: 0, // E06: Pas VIP Kalis Sewa
        jailFree: 0    // E07: Kad Bebas Penjara VIP
      },
      activeGlobalEvent: null, // Kod acara global aktif pada pusingan semasa (null = Normal)
      globalEventQueue: []     // Baris gilir FIFO menunggu pemain melintasi #0 MULA
    };
  }

  /** Pastikan objek pemain mempunyai medan Kategori 3 yang sah. */
  function ensurePlayerKat3Fields(player) {
    if (!player) return;
    if (!player.cards) player.cards = { rentShield: 0, jailFree: 0 };
    if (typeof player.cards.rentShield !== 'number') player.cards.rentShield = 0;
    if (typeof player.cards.jailFree !== 'number') player.cards.jailFree = 0;
    if (player.activeGlobalEvent === undefined) player.activeGlobalEvent = null;
    if (!Array.isArray(player.globalEventQueue)) player.globalEventQueue = [];
  }

  /** Dapatkan senarai pemain aktif (belum bankrap). */
  function getActivePlayers(state) {
    return (state.players || []).filter((p) => p && !p.bankrupt);
  }

  /** Kira bilangan rumah & hotel milik seorang pemain (untuk #20, #21, E12). */
  function countPlayerBuildings(state, playerId) {
    let houses = 0;
    let hotels = 0;
    Object.values(state.props || {}).forEach((st) => {
      if (st && st.owner === playerId) {
        if (st.hotel) hotels += 1;
        else if (st.houses > 0) houses += st.houses;
      }
    });
    return { houses, hotels };
  }

  /**
   * Kira Jumlah Nilai Kekayaan (Net Worth) seorang pemain (untuk E05).
   * Menggunakan Modul Kat. 1 & Kat. 2 jika tersedia, atau fungsi luaran `getNetWorthFn`.
   */
  function calculatePlayerNetWorth(state, playerId, getNetWorthFn = null) {
    if (typeof getNetWorthFn === 'function') return getNetWorthFn(state, playerId);
    const p = state.players[playerId];
    if (!p) return 0;
    let total = p.cash || 0;
    if (global.SaidinaKat1 && typeof global.SaidinaKat1.calculateLandNetWorth === 'function') {
      total += global.SaidinaKat1.calculateLandNetWorth(state, playerId).subtotal;
    }
    if (global.SaidinaKat2 && typeof global.SaidinaKat2.calculateAssetNetWorth === 'function') {
      total += global.SaidinaKat2.calculateAssetNetWorth(state, playerId).totalValue;
    }
    // Tolak baki pinjaman Bursa Saham (Kategori 5) jika ada
    if (p.loan && p.loan.amountOwed > 0) {
      total -= p.loan.amountOwed;
    }
    return total;
  }

  // ==========================================================================
  // 5. ENJIN BARIS GILIR (FIFO QUEUE) ACARA PASARAN GLOBAL PER-PEMAIN
  // ==========================================================================

  /**
   * FASA 1 — Pendaftaran Ke Baris Gilir (MENUNGGU MULA #0):
   * Apabila mana-mana pemain mencabut kad E16–E20, kod acara dimasukkan ke penghujung
   * `globalEventQueue` bagi KESEMUA pemain aktif (termasuk pemain P1 & pencabut sendiri).
   */
  function enqueueGlobalEvent(state, eventCode) {
    try {
      const meta = GLOBAL_EVENTS[eventCode];
      if (!meta) return { ok: false, reason: `Kod acara global tidak sah: ${eventCode}` };

      const active = getActivePlayers(state);
      active.forEach((pl) => {
        ensurePlayerKat3Fields(pl);
        pl.globalEventQueue.push(eventCode);
      });

      return {
        ok: true,
        eventCode,
        meta,
        affectedPlayers: active.map((pl) => pl.id),
        message: `🌍 [FIFO QUEUE] ${meta.icon} ${meta.title} (${eventCode}) ditambah ke baris gilir ${active.length} pemain aktif! Akan aktif 1 pusingan apabila masing-masing melintasi #0 MULA.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * FASA 2 — Pengaktifan & Penamatan Di Petak MULA (#0):
   * WAJIB dipanggil di #0 SELEPAS gaji #0 (termasuk bonus E19 RM4,200) dibayar!
   *  - Langkah 1: Tamatkan `activeGlobalEvent` lama (jika ada).
   *  - Langkah 2: Ambil (`shift`) acara paling hadapan dalam `globalEventQueue`
   *               dan jadikan `activeGlobalEvent` baharu (atau `null` jika kosong).
   *  - Turut menyusutkan baki `frozenRounds` pada tapak milik pemain (E03).
   */
  function advancePlayerAtStart(state, player) {
    try {
      ensurePlayerKat3Fields(player);

      // 1) Susutkan tempoh beku (E03) pada tapak milik pemain ini
      const unfrozenTiles = [];
      Object.entries(state.props || {}).forEach(([idxStr, st]) => {
        if (st && st.owner === player.id && st.frozenRounds > 0) {
          st.frozenRounds -= 1;
          if (st.frozenRounds === 0) unfrozenTiles.push(Number(idxStr));
        }
      });

      // 2) Tamat acara global lama & aktifkan acara seterusnya daripada baris gilir FIFO
      const endedCode = player.activeGlobalEvent;
      player.activeGlobalEvent = null;

      let activatedCode = null;
      if (player.globalEventQueue.length > 0) {
        activatedCode = player.globalEventQueue.shift();
        player.activeGlobalEvent = activatedCode;
      }

      return {
        ok: true,
        playerId: player.id,
        endedEvent: endedCode ? GLOBAL_EVENTS[endedCode] : null,
        activatedEvent: activatedCode ? GLOBAL_EVENTS[activatedCode] : null,
        remainingQueue: [...player.globalEventQueue],
        unfrozenTiles
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * FASA 3 — Rujukan Pengubah Semasa Giliran (Sewa, Bina Rumah/Hotel, Gaji, Cukai).
   * Cukai/denda sentiasa 1.0 (diselaraskan dengan Kategori 4).
   */
  function getPlayerGlobalModifiers(player) {
    if (!player || !player.activeGlobalEvent || !GLOBAL_EVENTS[player.activeGlobalEvent]) {
      return {
        code: null,
        meta: null,
        rentMultiplier: 1.0,
        buildMultiplier: 1.0,
        salaryMultiplier: 1.0,
        taxMultiplier: 1.0,
        queueCount: player && Array.isArray(player.globalEventQueue) ? player.globalEventQueue.length : 0
      };
    }
    const meta = GLOBAL_EVENTS[player.activeGlobalEvent];
    return {
      code: meta.code,
      meta,
      rentMultiplier: meta.rentMultiplier,
      buildMultiplier: meta.buildMultiplier,
      salaryMultiplier: meta.salaryMultiplier,
      taxMultiplier: 1.0,
      queueCount: Array.isArray(player.globalEventQueue) ? player.globalEventQueue.length : 0
    };
  }

  /** Ringkasan lencana UI status acara global & baris gilir pemain. */
  function getPlayerGlobalBadge(player) {
    ensurePlayerKat3Fields(player);
    const meta = player.activeGlobalEvent ? GLOBAL_EVENTS[player.activeGlobalEvent] : null;
    const q = player.globalEventQueue;
    return {
      activeCode: player.activeGlobalEvent,
      activeLabel: meta ? `${meta.icon} ${meta.short}` : 'Pasaran Normal',
      queueCount: q.length,
      queueCodes: [...q],
      badgeText: meta
        ? `${meta.icon} ${meta.short}${q.length > 0 ? ` • +${q.length} Queue` : ''}`
        : (q.length > 0 ? `⏳ +${q.length} Queue` : '')
    };
  }

  // ==========================================================================
  // 6. INVENTORI KAD SIMPANAN (E06 & E07) & PEMINDAHAN BARTER
  // ==========================================================================

  /** Gunakan 1× E06 (Pas VIP Kalis Sewa) untuk membatalkan 100% bayaran sewa. */
  function useRentShieldCard(player) {
    ensurePlayerKat3Fields(player);
    if (player.cards.rentShield <= 0) {
      return { ok: false, reason: 'Anda tidak memiliki Pas VIP Kalis Sewa (E06).' };
    }
    player.cards.rentShield -= 1;
    return {
      ok: true,
      remaining: player.cards.rentShield,
      message: `🛡️ ${player.name} menggunakan Pas VIP Kalis Sewa (E06) — sewa dibatalkan 100%!`
    };
  }

  /** Gunakan 1× E07 (Kad Bebas Penjara VIP) untuk keluar Penjara #20 percuma (jimat RM800). */
  function useJailFreeCard(player) {
    ensurePlayerKat3Fields(player);
    if (!player.inJail) return { ok: false, reason: 'Pemain tidak berada dalam Penjara.' };
    if (player.cards.jailFree <= 0) {
      return { ok: false, reason: 'Anda tidak memiliki Kad Bebas Penjara VIP (E07).' };
    }
    player.cards.jailFree -= 1;
    player.inJail = false;
    return {
      ok: true,
      remaining: player.cards.jailFree,
      endTurn: true, // Peraturan Penjara: bebas & terus tamat giliran
      message: `🗝️ ${player.name} menggunakan Kad Bebas Penjara VIP (E07) — bebas percuma (jimat RM${CONFIG.JAIL_FINE_REF})! Giliran tamat.`
    };
  }

  /** Pindah kad simpanan ('rentShield' atau 'jailFree') antara pemain dalam Sistem Barter. */
  function transferStoredCard(fromPlayer, toPlayer, cardKey, qty = 1) {
    ensurePlayerKat3Fields(fromPlayer);
    ensurePlayerKat3Fields(toPlayer);
    if (!['rentShield', 'jailFree'].includes(cardKey)) {
      return { ok: false, reason: 'Jenis kad simpanan tidak sah.' };
    }
    if (!Number.isInteger(qty) || qty <= 0 || fromPlayer.cards[cardKey] < qty) {
      return { ok: false, reason: 'Bilangan kad simpanan tidak mencukupi untuk barter.' };
    }
    fromPlayer.cards[cardKey] -= qty;
    toPlayer.cards[cardKey] += qty;
    return { ok: true, cardKey, qty };
  }

  /** Kosongkan acara global & kad simpanan pemain apabila mengisytihar bankrap. */
  function clearPlayerKat3OnBankrupt(player) {
    if (!player) return;
    player.activeGlobalEvent = null;
    player.globalEventQueue = [];
    player.cards = { rentShield: 0, jailFree: 0 };
  }

  // ==========================================================================
  // 7. CABUTAN & PELAKSANAAN DEK 1 (30 KAD KEPUTUSAN 2x)
  // ==========================================================================

  /** Cabut 1 keping daripada Dek 1 dan letak semula di bawah dek. */
  function drawDecisionCard(state) {
    if (!Array.isArray(state.decisionDeck) || state.decisionDeck.length === 0) {
      state.decisionDeck = shuffleArray(DECISION_CARDS.map((c) => c.id));
    }
    const cardId = state.decisionDeck.shift();
    state.decisionDeck.push(cardId);
    return DECISION_BY_ID[cardId];
  }

  /**
   * Laksanakan kesan 1 Kad Keputusan untuk `playerId`.
   * Nota: Jika tunai tidak cukup untuk bayar, pulangkan `{ status: 'DEBT_REQUIRED', debt: {...} }`
   * supaya fail tunjang boleh membawa pemain ke fasa Selesai Hutang tanpa memaksa bankrap serta-merta.
   */
  function resolveDecisionCard(state, playerId, cardOrId) {
    try {
      const card = typeof cardOrId === 'number' ? DECISION_BY_ID[cardOrId] : cardOrId;
      const p = state.players[playerId];
      if (!card || !p || p.bankrupt) return { ok: false, reason: 'Kad atau pemain tidak sah.' };

      if (card.kind === 'gain') {
        const credit = addCashCapped(p, card.amount);
        return {
          ok: true,
          status: 'DONE',
          card,
          cashDelta: credit.received,
          overflow: credit.overflow,
          nextPhase: 'END_TURN',
          message: `❓ [Kad #${card.id}] ${p.name} menerima +RM${credit.received}.`
        };
      }

      if (card.kind === 'pay') {
        if (p.cash < card.amount) {
          return {
            ok: true,
            status: 'DEBT_REQUIRED',
            card,
            debt: {
              amount: card.amount,
              toPlayerId: null,
              toPeti: Boolean(card.toPeti),
              reason: `Kad Keputusan #${card.id}: ${card.text}`,
              nextPhase: 'END_TURN'
            }
          };
        }
        p.cash -= card.amount;
        if (card.toPeti) state.petiJackpot = (state.petiJackpot || 0) + card.amount;
        return {
          ok: true,
          status: 'DONE',
          card,
          cashDelta: -card.amount,
          toPeti: Boolean(card.toPeti),
          nextPhase: 'END_TURN',
          message: `❓ [Kad #${card.id}] ${p.name} membayar RM${card.amount}${card.toPeti ? ' (→ Peti Jackpot)' : ' kepada Bank'}.`
        };
      }

      if (card.kind === 'repairs') {
        const b = countPlayerBuildings(state, playerId);
        const total = b.houses * card.house + b.hotels * card.hotel;
        if (total === 0) {
          return {
            ok: true,
            status: 'DONE',
            card,
            cashDelta: 0,
            nextPhase: 'END_TURN',
            message: `❓ [Kad #${card.id}] ${p.name} tiada rumah/hotel — bayaran RM0.`
          };
        }
        if (p.cash < total) {
          return {
            ok: true,
            status: 'DEBT_REQUIRED',
            card,
            debt: {
              amount: total,
              toPlayerId: null,
              toPeti: Boolean(card.toPeti),
              reason: `Kad Keputusan #${card.id} (${b.houses} Rumah, ${b.hotels} Hotel)`,
              nextPhase: 'END_TURN'
            }
          };
        }
        p.cash -= total;
        return {
          ok: true,
          status: 'DONE',
          card,
          cashDelta: -total,
          houses: b.houses,
          hotels: b.hotels,
          nextPhase: 'END_TURN',
          message: `❓ [Kad #${card.id}] ${p.name} membayar RM${total} (${b.houses} rumah, ${b.hotels} hotel) kepada Bank.`
        };
      }

      if (card.kind === 'jail') {
        p.pos = CONFIG.JAIL_TILE_IDX;
        p.inJail = true;
        return {
          ok: true,
          status: 'JAILED',
          card,
          newPos: CONFIG.JAIL_TILE_IDX,
          endTurn: true,
          message: `🚓 [Kad #${card.id}] ${p.name} terus dihantar masuk Penjara (#20) tanpa gaji!`
        };
      }

      if (card.kind === 'collect_all') {
        let collected = 0;
        const contributions = [];
        getActivePlayers(state).forEach((other) => {
          if (other.id === p.id) return;
          const paid = Math.min(other.cash, card.amount);
          other.cash -= paid;
          collected += paid;
          contributions.push({ fromId: other.id, paid });
        });
        const credit = addCashCapped(p, collected);
        return {
          ok: true,
          status: 'DONE',
          card,
          cashDelta: credit.received,
          overflow: credit.overflow,
          contributions,
          nextPhase: 'END_TURN',
          message: `💵 [Kad #${card.id}] ${p.name} mengutip komisen +RM${credit.received} daripada pemain lain.`
        };
      }

      if (card.kind === 'goto_start') {
        const stepsToStart = (CONFIG.BOARD_SIZE - p.pos) % CONFIG.BOARD_SIZE || CONFIG.BOARD_SIZE;
        const crossedHalf = p.pos < CONFIG.HALF_SALARY_TILE_IDX && p.pos > 0;
        p.pos = CONFIG.START_TILE_IDX;

        // Nota: Fail tunjang boleh memanggil animasi langkah, atau terus kira hasil MULA:
        let halfSalaryNote = null;
        if (crossedHalf && global.SaidinaKat1 && typeof global.SaidinaKat1.processPassHalfSalary === 'function') {
          halfSalaryNote = global.SaidinaKat1.processPassHalfSalary(state, p, { isFinalStep: false, allowSplitFine: false });
        }
        let startSalaryNote = null;
        if (global.SaidinaKat1 && typeof global.SaidinaKat1.processPassStart === 'function') {
          startSalaryNote = global.SaidinaKat1.processPassStart(state, p, { isFinalStep: true });
        } else {
          p.round = (p.round || 1) + 1;
          const mult = getPlayerGlobalModifiers(p).salaryMultiplier;
          const credit = addCashCapped(p, Math.round(card.salary * mult));
          startSalaryNote = { received: credit.received, newRound: p.round };
        }
        const fifoResult = advancePlayerAtStart(state, p);

        return {
          ok: true,
          status: 'MOVED_TO_START',
          card,
          steps: stepsToStart,
          newPos: CONFIG.START_TILE_IDX,
          allowLandAction: false,
          halfSalaryNote,
          startSalaryNote,
          fifoResult,
          nextPhase: 'END_TURN',
          message: `🏁 [Kad #26] ${p.name} bergerak terus ke MULA (#0) dan menerima +RM${startSalaryNote.received}!`
        };
      }

      if (card.kind === 'move') {
        const oldPos = p.pos;
        const newPos = (oldPos + card.steps + CONFIG.BOARD_SIZE) % CONFIG.BOARD_SIZE;
        const passedStart = card.steps > 0 && (oldPos + card.steps) >= CONFIG.BOARD_SIZE;
        const passedHalf = card.steps > 0 && oldPos < CONFIG.HALF_SALARY_TILE_IDX && (oldPos + card.steps) >= CONFIG.HALF_SALARY_TILE_IDX;

        p.pos = newPos;
        let fifoResult = null;
        if (passedHalf && global.SaidinaKat1) {
          global.SaidinaKat1.processPassHalfSalary(state, p, { isFinalStep: false, allowSplitFine: false });
        }
        if (passedStart) {
          if (global.SaidinaKat1) {
            global.SaidinaKat1.processPassStart(state, p, { isFinalStep: newPos === 0 });
          } else {
            p.round = (p.round || 1) + 1;
            const mult = getPlayerGlobalModifiers(p).salaryMultiplier;
            addCashCapped(p, Math.round(2800 * mult));
          }
          fifoResult = advancePlayerAtStart(state, p);
        }

        return {
          ok: true,
          status: 'MOVED_ONLY',
          card,
          steps: card.steps,
          oldPos,
          newPos,
          allowLandAction: false, // Peraturan Muktamad: gerak sahaja, tiada beli/sewa
          passedStart,
          passedHalf,
          fifoResult,
          nextPhase: 'END_TURN',
          message: `🚶 [Kad #${card.id}] ${p.name} bergerak ${card.steps > 0 ? `+${card.steps}` : card.steps} petak ke #${newPos} (gerak sahaja, tiada beli/sewa).`
        };
      }

      return { ok: false, reason: `Jenis kad keputusan tidak dikenali: ${card.kind}` };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 8. CABUTAN, SENARAI SASARAN & PELAKSANAAN DEK 2 (20 KAD RISIKO EXTREME)
  // ==========================================================================

  /** Cabut 1 keping daripada Dek 2 dan letak semula di bawah dek. */
  function drawExtremeCard(state) {
    if (!Array.isArray(state.extremeDeck) || state.extremeDeck.length === 0) {
      state.extremeDeck = shuffleArray(EXTREME_CARDS.map((c) => c.code));
    }
    const code = state.extremeDeck.shift();
    state.extremeDeck.push(code);
    return EXTREME_BY_CODE[code];
  }

  /**
   * Pulangkan senarai sasaran yang layak untuk kad Extreme bersasaran
   * (E01, E02, E03, E04, E08, E10, E14) supaya UI boleh memaparkan menu pilihan.
   */
  function getEligibleTargetsForExtreme(state, playerId, code) {
    const props = state.props || {};
    const active = getActivePlayers(state);

    if (code === 'E01' || code === 'E04') {
      return active.filter((pl) => pl.id !== playerId && !pl.inJail).map((pl) => pl.id);
    }
    if (code === 'E02') {
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        return st && st.owner !== null && st.owner !== playerId && st.houses > 0 && !st.hotel;
      });
    }
    if (code === 'E03') {
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        return st && st.owner !== null && st.owner !== playerId && !st.mortgaged;
      });
    }
    if (code === 'E08') {
      if ((state.bankHouses || 0) <= 0) return [];
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        if (!st || st.owner !== playerId || st.mortgaged || st.hotel || st.houses >= 4) return false;
        if (global.SaidinaKat1 && global.SaidinaKat1.isLandTile(idx)) {
          const land = global.SaidinaKat1.getLandByIdx(idx);
          return global.SaidinaKat1.ownsFullColorSet(state, playerId, land.group, true);
        }
        return false;
      });
    }
    if (code === 'E10') {
      return Object.keys(props).map(Number).filter((idx) => props[idx] && props[idx].owner === null);
    }
    if (code === 'E14') {
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        return st && st.owner === playerId && !st.mortgaged && st.houses === 0 && !st.hotel;
      });
    }
    return [];
  }

  /**
   * Laksanakan kesan 1 Kad Risiko Extreme (`E01`–`E20`).
   * Parameter `targetVal` diperlukan untuk kad bersasaran (jika `eligible.length > 0`).
   */
  function resolveExtremeCard(state, playerId, code, { targetVal = null, getNetWorthFn = null } = {}) {
    try {
      const card = EXTREME_BY_CODE[code];
      const p = state.players[playerId];
      if (!card || !p || p.bankrupt) return { ok: false, reason: 'Kad Extreme atau pemain tidak sah.' };
      ensurePlayerKat3Fields(p);

      // --- E01: Subkontrak Penjara ---
      if (code === 'E01') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E01');
        if (eligible.length === 0) {
          const credit = addCashCapped(p, CONFIG.FALLBACK_COMP_SABOTAGE);
          return { ok: true, status: 'DONE', card, cashDelta: credit.received, nextPhase: 'END_TURN', message: `🚓 [E01] Tiada lawan bebas — ${p.name} terima pampasan +RM${credit.received}.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih pemain lawan yang layak.', eligible };
        const victim = state.players[targetVal];
        victim.pos = CONFIG.JAIL_TILE_IDX;
        victim.inJail = true;
        return { ok: true, status: 'DONE', card, victimId: victim.id, nextPhase: 'END_TURN', message: `🚓 [E01] ${p.name} menghantar ${victim.name} terus ke Penjara (#20)!` };
      }

      // --- E02: Sabotaj Tapak (-1 Rumah) ---
      if (code === 'E02') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E02');
        if (eligible.length === 0) {
          const credit = addCashCapped(p, CONFIG.FALLBACK_COMP_SABOTAGE);
          return { ok: true, status: 'DONE', card, cashDelta: credit.received, nextPhase: 'END_TURN', message: `💥 [E02] Tiada lawan berumah — ${p.name} terima +RM${credit.received}.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih tapak lawan berumah yang layak.', eligible };
        const st = state.props[targetVal];
        st.houses -= 1;
        if (st.houses < 4) st.fourHousesRound = 0;
        state.bankHouses = (state.bankHouses || 0) + 1;
        return { ok: true, status: 'DONE', card, tileIdx: targetVal, nextPhase: 'END_TURN', message: `💥 [E02] ${p.name} merobohkan 1 rumah di petak #${targetVal} (pulang ke stok Bank).` };
      }

      // --- E03: Boikot & Beku Sewa (2 Pusingan) ---
      if (code === 'E03') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E03');
        if (eligible.length === 0) {
          const credit = addCashCapped(p, CONFIG.FALLBACK_COMP_SABOTAGE);
          return { ok: true, status: 'DONE', card, cashDelta: credit.received, nextPhase: 'END_TURN', message: `🧊 [E03] Tiada tapak aktif lawan — ${p.name} terima +RM${credit.received}.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih tapak lawan yang layak.', eligible };
        state.props[targetVal].frozenRounds = CONFIG.BOYCOTT_FREEZE_ROUNDS;
        return { ok: true, status: 'DONE', card, tileIdx: targetVal, frozenRounds: CONFIG.BOYCOTT_FREEZE_ROUNDS, nextPhase: 'END_TURN', message: `🧊 [E03] Petak #${targetVal} dibekukan (tiada kutipan sewa) selama 2 pusingan!` };
      }

      // --- E04: Tukar Lokasi Paksa (Gerak Sahaja) ---
      if (code === 'E04') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E04');
        if (eligible.length === 0) {
          return { ok: true, status: 'DONE', card, nextPhase: 'END_TURN', message: `🔀 [E04] Tiada lawan bebas untuk ditukar lokasi.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih pemain lawan yang layak.', eligible };
        const other = state.players[targetVal];
        const tmpPos = p.pos;
        p.pos = other.pos;
        other.pos = tmpPos;
        return { ok: true, status: 'SWAPPED_ONLY', card, targetId: other.id, newPos: p.pos, allowLandAction: false, nextPhase: 'END_TURN', message: `🔀 [E04] ${p.name} bertukar lokasi dengan ${other.name} → kini di #${p.pos} (gerak sahaja).` };
      }

      // --- E05: Cukai Jutawan Paksa ---
      if (code === 'E05') {
        const active = getActivePlayers(state);
        const ranked = active.map((pl) => ({ pl, worth: calculatePlayerNetWorth(state, pl.id, getNetWorthFn) }));
        const maxWorth = Math.max(...ranked.map((r) => r.worth));
        const myWorth = ranked.find((r) => r.pl.id === p.id).worth;

        if (myWorth >= maxWorth) {
          if (p.cash < CONFIG.E05_RICHEST_TAX) {
            return {
              ok: true,
              status: 'DEBT_REQUIRED',
              card,
              debt: { amount: CONFIG.E05_RICHEST_TAX, toPlayerId: null, toPeti: true, reason: 'E05 Cukai Jutawan Paksa (Anda Paling Kaya)', nextPhase: 'END_TURN' }
            };
          }
          p.cash -= CONFIG.E05_RICHEST_TAX;
          state.petiJackpot = (state.petiJackpot || 0) + CONFIG.E05_RICHEST_TAX;
          return { ok: true, status: 'DONE', card, cashDelta: -CONFIG.E05_RICHEST_TAX, toPeti: true, nextPhase: 'END_TURN', message: `👑 [E05] ${p.name} sendiri paling kaya — bayar RM1,500 ke Peti Jackpot!` };
        }

        const richest = ranked.find((r) => r.pl.id !== p.id && r.worth === maxWorth).pl;
        const paid = Math.min(richest.cash, CONFIG.E05_RICHEST_TAX);
        richest.cash -= paid;
        const credit = addCashCapped(p, paid);
        return { ok: true, status: 'DONE', card, fromId: richest.id, cashDelta: credit.received, nextPhase: 'END_TURN', message: `👑 [E05] Pemain terkaya (${richest.name}) membayar RM${paid} kepada ${p.name}!` };
      }

      // --- E06: Pas VIP Kalis Sewa (Simpan) ---
      if (code === 'E06') {
        p.cards.rentShield += 1;
        return { ok: true, status: 'DONE', card, storedCard: 'rentShield', totalHeld: p.cards.rentShield, nextPhase: 'END_TURN', message: `🛡️ [E06] ${p.name} menyimpan Pas VIP Kalis Sewa (jumlah: ${p.cards.rentShield}).` };
      }

      // --- E07: Kad Bebas Penjara VIP (Simpan) ---
      if (code === 'E07') {
        p.cards.jailFree += 1;
        return { ok: true, status: 'DONE', card, storedCard: 'jailFree', totalHeld: p.cards.jailFree, nextPhase: 'END_TURN', message: `🗝️ [E07] ${p.name} menyimpan Kad Bebas Penjara VIP (jumlah: ${p.cards.jailFree}).` };
      }

      // --- E08: Subsidi Pemaju (+1 Rumah Percuma) ---
      if (code === 'E08') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E08');
        if (eligible.length === 0) {
          const credit = addCashCapped(p, CONFIG.FALLBACK_COMP_REWARD);
          return { ok: true, status: 'DONE', card, cashDelta: credit.received, nextPhase: 'END_TURN', message: `🏗️ [E08] Tiada set lengkap layak / stok rumah habis — ${p.name} terima subsidi +RM${credit.received}.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih tapak set lengkap milik anda.', eligible };
        const st = state.props[targetVal];
        st.houses += 1;
        state.bankHouses -= 1;
        if (st.houses === 4) st.fourHousesRound = p.round || 1;
        return { ok: true, status: 'DONE', card, tileIdx: targetVal, newHouses: st.houses, nextPhase: 'END_TURN', message: `🏗️ [E08] ${p.name} membina +1 rumah PERCUMA di petak #${targetVal} (kini 🏠×${st.houses})!` };
      }

      // --- E09: Sapu Separuh Peti Jackpot (Min RM1,000) ---
      if (code === 'E09') {
        const halfPeti = Math.floor((state.petiJackpot || 0) / 2);
        state.petiJackpot = Math.max(0, (state.petiJackpot || 0) - halfPeti);
        const reward = Math.max(CONFIG.E09_MIN_REWARD, halfPeti);
        const credit = addCashCapped(p, reward);
        return { ok: true, status: 'DONE', card, takenFromPeti: halfPeti, cashDelta: credit.received, nextPhase: 'END_TURN', message: `💰 [E09] ${p.name} menyapu separuh Peti (RM${halfPeti}, jaminan min RM1,000) → +RM${credit.received}!` };
      }

      // --- E10: Tiket Tapak Impian (Pengecualian Khas: BOLEH BELI) ---
      if (code === 'E10') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E10');
        if (eligible.length === 0) {
          const credit = addCashCapped(p, CONFIG.FALLBACK_COMP_REWARD);
          return { ok: true, status: 'DONE', card, cashDelta: credit.received, nextPhase: 'END_TURN', message: `✈️ [E10] Semua tapak telah dimiliki — ${p.name} terima pampasan +RM${credit.received}.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih mana-mana 1 tapak kosong.', eligible };

        const steps = (targetVal - p.pos + CONFIG.BOARD_SIZE) % CONFIG.BOARD_SIZE || CONFIG.BOARD_SIZE;
        const oldPos = p.pos;
        const passedStart = (oldPos + steps) >= CONFIG.BOARD_SIZE;
        const passedHalf = (oldPos < CONFIG.HALF_SALARY_TILE_IDX && (oldPos + steps) >= CONFIG.HALF_SALARY_TILE_IDX) ||
                           (oldPos > CONFIG.HALF_SALARY_TILE_IDX && (oldPos + steps) >= (CONFIG.BOARD_SIZE + CONFIG.HALF_SALARY_TILE_IDX));
        p.pos = targetVal;

        if (passedHalf && global.SaidinaKat1) {
          global.SaidinaKat1.processPassHalfSalary(state, p, { isFinalStep: false, allowSplitFine: false });
        }
        let fifoResult = null;
        if (passedStart) {
          if (global.SaidinaKat1) global.SaidinaKat1.processPassStart(state, p, { isFinalStep: false });
          else {
            p.round = (p.round || 1) + 1;
            addCashCapped(p, Math.round(2800 * getPlayerGlobalModifiers(p).salaryMultiplier));
          }
          fifoResult = advancePlayerAtStart(state, p);
        }

        return {
          ok: true,
          status: 'MOVED_CAN_BUY',
          card,
          steps,
          newPos: targetVal,
          allowBuy: true, // Pengecualian rasmi E10: dibenarkan membeli tapak impian
          passedStart,
          passedHalf,
          fifoResult,
          nextPhase: 'BUY_DECISION',
          message: `✈️ [E10] ${p.name} terbang ke tapak impian #${targetVal} dan dibenarkan membelinya!`
        };
      }

      // --- E11: Siasatan SPRM (Penjara + Denda RM800) ---
      if (code === 'E11') {
        p.pos = CONFIG.JAIL_TILE_IDX;
        p.inJail = true;
        if (p.cash < CONFIG.E11_SPRM_FINE) {
          return {
            ok: true,
            status: 'DEBT_REQUIRED',
            card,
            jailed: true,
            debt: { amount: CONFIG.E11_SPRM_FINE, toPlayerId: null, toPeti: true, reason: 'E11 Siasatan SPRM (Denda RM800)', nextPhase: 'AUTO_END_TURN' }
          };
        }
        p.cash -= CONFIG.E11_SPRM_FINE;
        state.petiJackpot = (state.petiJackpot || 0) + CONFIG.E11_SPRM_FINE;
        return { ok: true, status: 'JAILED', card, cashDelta: -CONFIG.E11_SPRM_FINE, endTurn: true, message: `🚨 [E11] SIASATAN SPRM! ${p.name} masuk Penjara (#20) + denda RM800 ke Peti.` };
      }

      // --- E12: Ribut & Bencana Aset (RM400/rumah, RM1,500/hotel ke Peti) ---
      if (code === 'E12') {
        const b = countPlayerBuildings(state, playerId);
        const total = b.houses * CONFIG.E12_HOUSE_COST + b.hotels * CONFIG.E12_HOTEL_COST;
        if (total === 0) {
          return { ok: true, status: 'DONE', card, cashDelta: 0, nextPhase: 'END_TURN', message: `🌪️ [E12] ${p.name} tiada bangunan — bebas kos ribut (RM0).` };
        }
        if (p.cash < total) {
          return {
            ok: true,
            status: 'DEBT_REQUIRED',
            card,
            debt: { amount: total, toPlayerId: null, toPeti: true, reason: `E12 Ribut & Bencana (${b.houses} Rumah, ${b.hotels} Hotel)`, nextPhase: 'END_TURN' }
          };
        }
        p.cash -= total;
        state.petiJackpot = (state.petiJackpot || 0) + total;
        return { ok: true, status: 'DONE', card, cashDelta: -total, toPeti: true, nextPhase: 'END_TURN', message: `🌪️ [E12] ${p.name} membayar kos ribut RM${total} ke Peti Jackpot.` };
      }

      // --- E13: Tuntutan Rakyat (RM350 kepada setiap pemain lain aktif) ---
      if (code === 'E13') {
        const others = getActivePlayers(state).filter((pl) => pl.id !== p.id);
        const total = others.length * CONFIG.E13_ROBIN_HOOD_PER_PLAYER;
        if (total === 0) return { ok: true, status: 'DONE', card, cashDelta: 0, nextPhase: 'END_TURN', message: `💸 [E13] Tiada pemain lain aktif.` };
        if (p.cash < total) {
          return {
            ok: true,
            status: 'DEBT_REQUIRED',
            card,
            debt: {
              amount: total,
              toPlayerId: null,
              toPeti: false,
              distributePerOther: CONFIG.E13_ROBIN_HOOD_PER_PLAYER,
              reason: `E13 Tuntutan Rakyat (RM350 × ${others.length} pemain)`,
              nextPhase: 'END_TURN'
            }
          };
        }
        p.cash -= total;
        others.forEach((o) => addCashCapped(o, CONFIG.E13_ROBIN_HOOD_PER_PLAYER));
        return { ok: true, status: 'DONE', card, cashDelta: -total, nextPhase: 'END_TURN', message: `💸 [E13] ${p.name} membayar RM350 kepada setiap ${others.length} pemain lain (Jumlah RM${total}).` };
      }

      // --- E14: Rampasan Gadai Kecemasan (Tanpa Tunai) ---
      if (code === 'E14') {
        const eligible = getEligibleTargetsForExtreme(state, playerId, 'E14');
        if (eligible.length === 0) {
          if (p.cash < CONFIG.E14_FALLBACK_FINE) {
            return {
              ok: true,
              status: 'DEBT_REQUIRED',
              card,
              debt: { amount: CONFIG.E14_FALLBACK_FINE, toPlayerId: null, toPeti: true, reason: 'E14 Denda Rampasan Gadai (Tiada Tapak Layak)', nextPhase: 'END_TURN' }
            };
          }
          p.cash -= CONFIG.E14_FALLBACK_FINE;
          state.petiJackpot = (state.petiJackpot || 0) + CONFIG.E14_FALLBACK_FINE;
          return { ok: true, status: 'DONE', card, cashDelta: -CONFIG.E14_FALLBACK_FINE, toPeti: true, nextPhase: 'END_TURN', message: `🏦 [E14] Tiada tapak kosong — ${p.name} bayar denda RM1,000 ke Peti Jackpot.` };
        }
        if (!eligible.includes(targetVal)) return { ok: false, reason: 'Sila pilih 1 tapak kosong milik anda untuk digadai paksa.', eligible };
        state.props[targetVal].mortgaged = true;
        return { ok: true, status: 'DONE', card, tileIdx: targetVal, nextPhase: 'END_TURN', message: `🏦 [E14] Petak #${targetVal} milik ${p.name} DIGADAI PAKSA tanpa tunai!` };
      }

      // --- E15: Undur 15 Petak (Gerak Sahaja) + Saman RM600 ---
      if (code === 'E15') {
        const oldPos = p.pos;
        const newPos = (oldPos + CONFIG.E15_BACK_STEPS + CONFIG.BOARD_SIZE) % CONFIG.BOARD_SIZE;
        p.pos = newPos;
        if (p.cash < CONFIG.E15_FINE) {
          return {
            ok: true,
            status: 'DEBT_REQUIRED',
            card,
            oldPos,
            newPos,
            allowLandAction: false,
            debt: { amount: CONFIG.E15_FINE, toPlayerId: null, toPeti: true, reason: 'E15 Undur Jauh & Saman RM600', nextPhase: 'END_TURN' }
          };
        }
        p.cash -= CONFIG.E15_FINE;
        state.petiJackpot = (state.petiJackpot || 0) + CONFIG.E15_FINE;
        return { ok: true, status: 'MOVED_ONLY', card, steps: CONFIG.E15_BACK_STEPS, oldPos, newPos, allowLandAction: false, cashDelta: -CONFIG.E15_FINE, toPeti: true, nextPhase: 'END_TURN', message: `⏪ [E15] ${p.name} undur 15 petak ke #${newPos} (gerak sahaja) + saman RM600 ke Peti.` };
      }

      // --- E16–E20: Daftar Acara Pasaran Global Ke Baris Gilir FIFO Semua Pemain Aktif ---
      if (GLOBAL_EVENTS[code]) {
        const res = enqueueGlobalEvent(state, code);
        return {
          ok: res.ok,
          status: 'GLOBAL_QUEUED',
          card,
          eventCode: code,
          meta: res.meta,
          affectedPlayers: res.affectedPlayers,
          nextPhase: 'END_TURN',
          message: res.message
        };
      }

      return { ok: false, reason: `Kod kad risiko extreme tidak dikenali: ${code}` };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 9. UJIAN KENDALIAN PANTAS (SELF-TEST) — TERMASUK SIMULASI 6 LANGKAH FIFO
  // ==========================================================================
  function runSelfTest() {
    const testState = {
      players: [
        { id: 0, name: 'P1', pos: 16, cash: 20000, round: 2, inJail: false, bankrupt: false, ...createPlayerKat3Fields() },
        { id: 1, name: 'P2', pos: 75, cash: 20000, round: 2, inJail: false, bankrupt: false, ...createPlayerKat3Fields() },
        { id: 2, name: 'P3', pos: 52, cash: 20000, round: 2, inJail: false, bankrupt: false, ...createPlayerKat3Fields() }
      ],
      props: {
        1: { owner: 0, mortgaged: false, houses: 2, hotel: false, fourHousesRound: 0, frozenRounds: 0 },
        2: { owner: 1, mortgaged: false, houses: 0, hotel: true,  fourHousesRound: 0, frozenRounds: 0 }
      },
      bankHouses: 60,
      bankHotels: 24,
      petiJackpot: 1000,
      ...createInitialDeckState()
    };

    const [p1, p2, p3] = testState.players;

    // Simulasi tepat 6 langkah FIFO seperti jadual dokumen Kategori 3:
    // 1. P1 cabut E16 -> semua queue: [E16]
    resolveExtremeCard(testState, 0, 'E16');
    // 2. P3 cabut E17 -> semua queue: [E16, E17]
    resolveExtremeCard(testState, 2, 'E17');
    const step2Ok =
      p1.activeGlobalEvent === null && p1.globalEventQueue.join(',') === 'E16,E17' &&
      p2.activeGlobalEvent === null && p2.globalEventQueue.join(',') === 'E16,E17';

    // 3. P2 lintas #0 kali ke-1 -> P2 aktif E16, queue [E17]
    advancePlayerAtStart(testState, p2);
    const step3Ok = p2.activeGlobalEvent === 'E16' && p2.globalEventQueue.join(',') === 'E17' && p1.activeGlobalEvent === null;

    // 4. P1 lintas #0 kali ke-1 -> P1 aktif E16, queue [E17]
    advancePlayerAtStart(testState, p1);
    const step4Ok = p1.activeGlobalEvent === 'E16' && p1.globalEventQueue.join(',') === 'E17';

    // 5. P2 lintas #0 kali ke-2 -> E16 tamat, P2 aktif E17, queue []
    advancePlayerAtStart(testState, p2);
    const step5Ok = p2.activeGlobalEvent === 'E17' && p2.globalEventQueue.length === 0 && p1.activeGlobalEvent === 'E16';

    // 6. P2 lintas #0 kali ke-3 -> E17 tamat, P2 kembali Normal (null)
    advancePlayerAtStart(testState, p2);
    const step6Ok = p2.activeGlobalEvent === null && p2.globalEventQueue.length === 0 && p3.activeGlobalEvent === null;

    // Semak E06, E07, Barter & E20 (bina +50%, cukai kekal 1.0)
    resolveExtremeCard(testState, 0, 'E06');
    resolveExtremeCard(testState, 0, 'E07');
    const barterOk = transferStoredCard(p1, p2, 'rentShield', 1).ok && p1.cards.rentShield === 0 && p2.cards.rentShield === 1;
    const shieldOk = useRentShieldCard(p2).ok && p2.cards.rentShield === 0;

    // Semak Kad Keputusan #20 (2×: RM400/rumah, RM1,600/hotel) & #1 (gerak sahaja)
    const moveRes = resolveDecisionCard(testState, 0, 1);
    const e20Mods = GLOBAL_EVENTS.E20;

    const checks = {
      jumlahTapakKadTepat12: (CARD_TILE_INDICES.decision.length + CARD_TILE_INDICES.extreme.length) === 12,
      dek1Tepat30KadNilai2x: DECISION_CARDS.length === 30 && DECISION_BY_ID[20].house === 400 && DECISION_BY_ID[20].hotel === 1600 && DECISION_BY_ID[26].salary === 2800,
      dek2Tepat20KadExtreme: EXTREME_CARDS.length === 20 && Object.keys(GLOBAL_EVENTS).length === 5,
      pergerakanKadGerakSahaja: moveRes.allowLandAction === false,
      simulasi6LangkahFIFOTepat: step2Ok && step3Ok && step4Ok && step5Ok && step6Ok,
      barterDanGunaKadSimpanan: barterOk && shieldOk,
      e20BinaNaik50CukaiKekalBiasa: e20Mods.buildMultiplier === 1.5 && e20Mods.taxMultiplier === 1.0
    };

    const allPassed = Object.values(checks).every(Boolean);
    return { allPassed, checks };
  }

  // ==========================================================================
  // 10. EKSPORT MODUL (BROWSER GLOBAL & COMMONJS)
  // ==========================================================================
  const SaidinaKat3 = Object.freeze({
    VERSION: 'Kat3-v2.0',
    CONFIG,
    CARD_TILE_INDICES,
    DECISION_CARDS,
    EXTREME_CARDS,
    GLOBAL_EVENTS,
    shuffleArray,
    getCardTileType,
    canTriggerCardTile,
    createInitialDeckState,
    createPlayerKat3Fields,
    ensurePlayerKat3Fields,
    enqueueGlobalEvent,
    advancePlayerAtStart,
    getPlayerGlobalModifiers,
    getPlayerGlobalBadge,
    useRentShieldCard,
    useJailFreeCard,
    transferStoredCard,
    clearPlayerKat3OnBankrupt,
    drawDecisionCard,
    resolveDecisionCard,
    drawExtremeCard,
    getEligibleTargetsForExtreme,
    resolveExtremeCard,
    runSelfTest
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaidinaKat3;
  } else {
    global.SaidinaKat3 = SaidinaKat3;
  }
})(typeof window !== 'undefined' ? window : globalThis);
