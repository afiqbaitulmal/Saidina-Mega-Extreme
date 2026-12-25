/**
 * ============================================================================
 * SAIDINA EXTREME 20x20 — MODUL KATEGORI 5 (6 TAPAK KHAS INTERAKTIF EXTREME)
 * ============================================================================
 * Fail modul kendiri (plug-and-play) untuk kesemua 6 Tapak Khas Interaktif:
 *  1. #15 Teleport A & #55 Teleport B (ETS Express):
 *     - Pilihan beli tiket RM400 (masuk Bank) atau kekal di tempat asal.
 *     - #15 → #55: lintas #40, terima Gaji ½ Penuh (+RM1,800; +RM2,700 jika E19) tanpa denda.
 *     - #55 → #15: lintas #0, terima Gaji Penuh (+RM2,800; +RM4,200 jika E19), kemas kini
 *       Baris Gilir FIFO Acara Global (Kat. 3) & susutkan tempoh matang Pinjaman Bank.
 *     - Tamat giliran serta-merta selepas tiba di destinasi (tiada lompatan berulang-alik).
 *  2. #32 Pasaran Gelap (Black Market — maks. 1 item/kunjungan):
 *     - BM01 Kad Bebas Penjara VIP (RM600, simpan → Bank)
 *     - BM02 Kontrak Beku Tapak (RM1,200, beku 2 pusingan → Bank)
 *     - BM03 Pas VIP Kalis Sewa (RM1,500, simpan → Bank)
 *     - BM04 Bom Sabotaj Rumah (RM1,800, roboh sehingga 2 unit rumah lawan → Bank)
 *     - BM05 Rampasan Paksa / Hostile Takeover (2× harga beli tapak kosong aktif → Pemilik Asal)
 *  3. #46 Kasino D12 (Uji Nasib — maks. 1 balingan/kunjungan):
 *     - Taruhan: RM500, RM1,000, RM2,000, atau RM3,000.
 *     - Mod Klasik (Genap/Ganjil, 1× D12): Menang 2× taruhan.
 *     - Mod High-Roller (Zon 1–4 / 5–8 / 9–12, 1× D12): Menang 3× taruhan.
 *     - Kalah: 100% wang taruhan disalurkan ke Peti Tabung Jackpot (#63).
 *  4. #63 Jackpot VIP (Sapu Tabung):
 *     - Sapu bersih 100% baki sebenar Peti Tabung Jackpot (tiada jaminan minimum: RM0 jika kosong).
 *  5. #72 Bursa Saham (Dividen & Pinjaman Bank Kecemasan):
 *     - Dividen Pelabur: Bil. Tapak Aset Aktif × RM200 (min RM500, maks RM3,000).
 *     - Pinjaman Kecemasan: RM2,000 (RM2,500), RM4,000 (RM5,000), atau RM6,000 (RM7,500)
 *       pada faedah tetap +25%, maks 1 pinjaman aktif, matang dalam 3 pusingan penuh di #0 MULA.
 *     - Baki pinjaman ditolak daripada Jumlah Nilai Kekayaan (Net Worth) & boleh dilunaskan awal.
 *  6. Peraturan Interaksi:
 *     - Pusingan 1, balingan double & pergerakan hasil kad bebas tapak khas.
 *
 * Cara sambung dalam index.html (GitHub Pages):
 *   <script src="kat1_tanah_gaji.js"></script>
 *   <script src="kat2_pengangkutan_utiliti.js"></script>
 *   <script src="kat3_kad_acara.js"></script>
 *   <script src="kat4_cukai_perangkap.js"></script>
 *   <script src="kat5_tapak_khas.js"></script>
 *   // Akses melalui objek global: window.SaidinaKat5
 * ============================================================================
 */

(function (global) {
  'use strict';

  // ==========================================================================
  // 1. TETAPAN MUKTAMAD KATEGORI 5
  // ==========================================================================
  const CONFIG = Object.freeze({
    MAX_CASH_ON_HAND: 50000,
    BANK_MAX_HOUSES: 60,

    // Teleport ETS (#15 <-> #55)
    TELEPORT_A_IDX: 15,
    TELEPORT_B_IDX: 55,
    ETS_TICKET_PRICE: 400, // Pilihan 2 Muktamad: Tiket RM400 masuk Bank

    // Pasaran Gelap (#32)
    BLACK_MARKET_IDX: 32,
    BM_JAIL_FREE_PRICE: 600,
    BM_FREEZE_PRICE: 1200,
    BM_FREEZE_ROUNDS: 2,
    BM_RENT_SHIELD_PRICE: 1500,
    BM_BOMB_PRICE: 1800,
    BM_BOMB_MAX_HOUSES: 2,       // Muktamad: Bom Sabotaj merobohkan sehingga 2 unit rumah
    BM_TAKEOVER_MULTIPLIER: 2,   // Rampasan Paksa = 2× harga beli asal (terus ke pemilik asal)

    // Kasino D12 (#46)
    CASINO_IDX: 46,
    CASINO_BETS: Object.freeze([500, 1000, 2000, 3000]),
    CASINO_DICE_SIDES: 12,
    CASINO_CLASSIC_MULT: 2,      // Menang Genap/Ganjil = 2× taruhan
    CASINO_HIGHROLLER_MULT: 3,   // Menang Zon 4 Nombor = 3× taruhan

    // Jackpot VIP (#63)
    JACKPOT_VIP_IDX: 63,
    JACKPOT_GUARANTEE_MIN: 0,    // Pilihan 2 Muktamad: Ikut baki sebenar Peti (RM0 jika kosong)

    // Bursa Saham (#72)
    STOCK_EXCHANGE_IDX: 72,
    DIVIDEND_PER_ASSET: 200,
    DIVIDEND_MIN: 500,
    DIVIDEND_MAX: 3000,
    LOAN_INTEREST_RATE: 0.25,    // Faedah tetap +25%
    LOAN_MATURITY_ROUNDS: 3,     // Tempoh matang: 3 pusingan penuh (setiap lintas #0)
    LOAN_PACKAGES: Object.freeze([
      Object.freeze({ id: 'L2K', principal: 2000, interest: 500,  totalRepay: 2500 }),
      Object.freeze({ id: 'L4K', principal: 4000, interest: 1000, totalRepay: 5000 }),
      Object.freeze({ id: 'L6K', principal: 6000, interest: 1500, totalRepay: 7500 })
    ])
  });

  // ==========================================================================
  // 2. DATA 6 TAPAK KHAS INTERAKTIF & KATALOG PASARAN GELAP
  // ==========================================================================
  const SPECIAL_TILES = Object.freeze([
    {
      idx: 15,
      code: 'TELEPORT_A',
      name: 'TELEPORT A (ETS)',
      icon: '🚄',
      destIdx: 55,
      ticketPrice: CONFIG.ETS_TICKET_PRICE,
      desc: 'Bayar tiket ETS RM400 untuk melompat terus ke #55 (melintasi #40 dan terima Gaji ½ Penuh +RM1,800 tanpa denda).'
    },
    {
      idx: 32,
      code: 'BLACK_MARKET',
      name: 'PASARAN GELAP',
      icon: '🕶️',
      desc: 'Kedai rahsia beli maksimum 1 item kuasa atau sabotaj Extreme bagi setiap kunjungan.'
    },
    {
      idx: 46,
      code: 'CASINO',
      name: 'KASINO D12',
      icon: '🎰',
      desc: 'Uji nasib 1 biji dadu D12 (Genap/Ganjil 2× atau Zon 4 Nombor 3×). Wang taruhan kalah masuk Peti Jackpot.'
    },
    {
      idx: 55,
      code: 'TELEPORT_B',
      name: 'TELEPORT B (ETS)',
      icon: '🚄',
      destIdx: 15,
      ticketPrice: CONFIG.ETS_TICKET_PRICE,
      desc: 'Bayar tiket ETS RM400 untuk melompat terus ke #15 (melintasi #0 MULA dan terima Gaji Penuh +RM2,800).'
    },
    {
      idx: 63,
      code: 'JACKPOT_VIP',
      name: 'JACKPOT VIP',
      icon: '🏆',
      desc: 'Sapu bersih 100% baki sebenar Peti Tabung Jackpot (RM0 jika Peti kosong).'
    },
    {
      idx: 72,
      code: 'STOCK_EXCHANGE',
      name: 'BURSA SAHAM',
      icon: '📈',
      desc: 'Pilih Kutip Dividen Pelabur (RM200/aset aktif, min RM500, maks RM3,000) ATAU Pinjaman Bank Kecemasan (+25%, 3 pusingan).'
    }
  ]);

  const SPECIAL_BY_IDX = {};
  SPECIAL_TILES.forEach((t) => { SPECIAL_BY_IDX[t.idx] = t; });

  const BLACK_MARKET_ITEMS = Object.freeze([
    {
      code: 'BM01',
      name: 'Kad Bebas Penjara VIP',
      icon: '🗝️',
      price: CONFIG.BM_JAIL_FREE_PRICE,
      usage: 'stored',
      requiresTarget: false,
      recipient: 'bank',
      desc: 'Simpan dalam inventori; keluar dari Penjara (#20) percuma tanpa bayar RM800 (boleh di-barter).'
    },
    {
      code: 'BM02',
      name: 'Kontrak Beku Tapak',
      icon: '🧊',
      price: CONFIG.BM_FREEZE_PRICE,
      usage: 'instant',
      requiresTarget: true,
      targetType: 'opponent_active_tile',
      recipient: 'bank',
      desc: 'Pilih 1 tapak aktif milik lawan; bekukan kutipan sewa selama 2 pusingan penuh.'
    },
    {
      code: 'BM03',
      name: 'Pas VIP Kalis Sewa',
      icon: '🛡️',
      price: CONFIG.BM_RENT_SHIELD_PRICE,
      usage: 'stored',
      requiresTarget: false,
      recipient: 'bank',
      desc: 'Simpan dalam inventori; batalkan 100% bayaran sewa sekali guna apabila mendarat di tanah lawan (boleh di-barter).'
    },
    {
      code: 'BM04',
      name: 'Bom Sabotaj Rumah',
      icon: '💥',
      price: CONFIG.BM_BOMB_PRICE,
      usage: 'instant',
      requiresTarget: true,
      targetType: 'opponent_housed_land',
      recipient: 'bank',
      desc: 'Pilih 1 tanah lawan yang mempunyai rumah (bukan hotel) dan robohkan sehingga 2 unit rumah serentak.'
    },
    {
      code: 'BM05',
      name: 'Rampasan Paksa (Hostile Takeover)',
      icon: '💼',
      price: null, // Dinamik: 2× harga beli asal tapak sasaran
      priceMultiplier: CONFIG.BM_TAKEOVER_MULTIPLIER,
      usage: 'instant',
      requiresTarget: true,
      targetType: 'opponent_empty_active_tile',
      recipient: 'owner', // Pampasan 2× terus ke poket pemilik asal
      desc: 'Paksa beli 1 tapak kosong aktif milik lawan pada harga 2× harga beli asal (bayaran masuk ke poket pemilik asal).'
    }
  ]);

  const BM_BY_CODE = {};
  BLACK_MARKET_ITEMS.forEach((item) => { BM_BY_CODE[item.code] = item; });

  // ==========================================================================
  // 3. FUNGSI PEMBANTU: INTEGRASI MODUL KAT. 1–4, KEADAAN PEMAIN & HARGA ASET
  // ==========================================================================

  /** Dapatkan info tapak khas Kategori 5 (null jika bukan tapak khas). */
  function getSpecialTile(tileIdx) {
    return SPECIAL_BY_IDX[tileIdx] || null;
  }

  /** Semak sama ada nombor petak ialah salah satu daripada 6 tapak khas Kategori 5. */
  function isSpecialTile(tileIdx) {
    return Boolean(SPECIAL_BY_IDX[tileIdx]);
  }

  /** Medan tambahan per-pemain untuk Kategori 5 (Pinjaman Bank Kecemasan). */
  function createPlayerKat5Fields() {
    return {
      loan: null // null atau { packageId, principal, amountOwed, roundsLeft }
    };
  }

  /** Pastikan objek pemain mempunyai medan Kategori 5 & inventori kad yang sah. */
  function ensurePlayerKat5Fields(player) {
    if (!player) return;
    if (player.loan === undefined) player.loan = null;
    if (!player.cards) player.cards = { rentShield: 0, jailFree: 0 };
    if (typeof player.cards.rentShield !== 'number') player.cards.rentShield = 0;
    if (typeof player.cards.jailFree !== 'number') player.cards.jailFree = 0;
  }

  /** Tambah tunai dengan penguatkuasaan had maksimum RM50,000. */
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

  /** Salurkan wang ke Peti Tabung Jackpot (#63) menerusi Modul Kat. 4 jika ada. */
  function depositToPeti(state, amount, source = 'Kasino D12') {
    if (global.SaidinaKat4 && typeof global.SaidinaKat4.depositToPeti === 'function') {
      return global.SaidinaKat4.depositToPeti(state, amount, source);
    }
    const val = Math.max(0, Math.round(Number(amount) || 0));
    state.petiJackpot = (state.petiJackpot || 0) + val;
    return { deposited: val, newTotal: state.petiJackpot, source };
  }

  /**
   * Dapatkan harga beli asal mana-mana tapak boleh milik (Kat. 1 Tanah atau Kat. 2 Aset)
   * untuk kegunaan Rampasan Paksa (BM05: 2× harga beli asal).
   */
  function getTileBasePrice(tileIdx, customPriceLookup = null) {
    if (typeof customPriceLookup === 'function') {
      const p = customPriceLookup(tileIdx);
      if (Number.isFinite(p) && p > 0) return p;
    }
    if (global.SaidinaKat1 && typeof global.SaidinaKat1.getLandByIdx === 'function') {
      const land = global.SaidinaKat1.getLandByIdx(tileIdx);
      if (land) return land.price;
    }
    if (global.SaidinaKat2 && typeof global.SaidinaKat2.getAssetByIdx === 'function') {
      const asset = global.SaidinaKat2.getAssetByIdx(tileIdx);
      if (asset) return asset.price;
    }
    return null;
  }

  /**
   * Semak peraturan pengecualian Kategori 5:
   *  - Pusingan 1: BEBAS tapak khas (aktif bermula Pusingan 2).
   *  - Balingan Double: BEBAS tapak khas (wajib sambung baling semula).
   *  - Pergerakan hasil kad: BEBAS tapak khas (gerak sahaja).
   */
  function canTriggerSpecialTile(player, tileIdx, { isDouble = false, fromCardMovement = false } = {}) {
    const tile = getSpecialTile(tileIdx);
    if (!tile) return { trigger: false, tile: null, reason: 'Bukan tapak khas Kategori 5.' };
    if (!player || player.bankrupt) return { trigger: false, tile, reason: 'Pemain tidak aktif.' };
    if (fromCardMovement) return { trigger: false, tile, reason: 'Pergerakan kad — gerak sahaja, tapak khas tidak aktif.' };
    if (isDouble) return { trigger: false, tile, reason: 'Balingan double — bebas tapak khas, sambung baling semula.' };
    if ((player.round || 1) < 2) return { trigger: false, tile, reason: 'Pusingan 1 — bebas tapak khas (aktif P2+).' };
    return { trigger: true, tile, reason: 'Layak mengaktifkan tapak khas.' };
  }

  // ==========================================================================
  // 4. ENJIN PENDARATAN UTAMA KATEGORI 5 (ROUTER 6 TAPAK KHAS)
  // ==========================================================================

  /**
   * Dipanggil oleh fail tunjang apabila pemain berhenti di salah satu daripada
   * 6 tapak khas (#15, #32, #46, #55, #63, #72).
   * - Untuk #63 Jackpot VIP: dilaksanakan serta-merta (sapu baki sebenar Peti).
   * - Untuk #15/#55, #32, #46, #72: kembalikan status `INTERACTIVE_REQUIRED` bersama
   *   payload data lengkap supaya UI terus memaparkan popup interaktif.
   */
  function resolveSpecialLanding(state, playerId, tileIdx, { isDouble = false, fromCardMovement = false, customPriceLookup = null } = {}) {
    try {
      const player = state.players[playerId];
      ensurePlayerKat5Fields(player);

      const gate = canTriggerSpecialTile(player, tileIdx, { isDouble, fromCardMovement });
      if (!gate.trigger) {
        return {
          ok: true,
          status: 'SKIPPED',
          tileIdx,
          reason: gate.reason,
          nextPhase: isDouble ? 'ROLL' : 'END_TURN'
        };
      }

      const tile = gate.tile;

      // 1) #15 Teleport A & #55 Teleport B (ETS Express)
      if (tileIdx === CONFIG.TELEPORT_A_IDX || tileIdx === CONFIG.TELEPORT_B_IDX) {
        const isA = tileIdx === CONFIG.TELEPORT_A_IDX;
        const canAfford = player.cash >= CONFIG.ETS_TICKET_PRICE;
        const isE19 = player.activeGlobalEvent === 'E19';
        const expectedSalary = isA
          ? (isE19 ? 2700 : 1800)
          : (isE19 ? 4200 : 2800);

        return {
          ok: true,
          status: 'INTERACTIVE_REQUIRED',
          specialType: 'TELEPORT_ETS',
          tileIdx,
          tile,
          nextPhase: 'SPECIAL_TELEPORT',
          options: {
            fromIdx: tileIdx,
            toIdx: tile.destIdx,
            ticketPrice: CONFIG.ETS_TICKET_PRICE,
            canAfford,
            crossesTile: isA ? 40 : 0,
            expectedSalary,
            expectedNetGain: expectedSalary - CONFIG.ETS_TICKET_PRICE
          },
          message: `🚄 ${player.name} tiba di ${tile.name}! Beli tiket RM${CONFIG.ETS_TICKET_PRICE} untuk melompat ke #${tile.destIdx} atau kekal di sini.`
        };
      }

      // 2) #32 Pasaran Gelap (Black Market)
      if (tileIdx === CONFIG.BLACK_MARKET_IDX) {
        return {
          ok: true,
          status: 'INTERACTIVE_REQUIRED',
          specialType: 'BLACK_MARKET',
          tileIdx,
          tile,
          nextPhase: 'SPECIAL_BLACK_MARKET',
          catalog: getBlackMarketCatalog(state, playerId, customPriceLookup),
          message: `🕶️ ${player.name} memasuki PASARAN GELAP (#32)! Boleh beli maksimum 1 item atau langkau.`
        };
      }

      // 3) #46 Kasino D12
      if (tileIdx === CONFIG.CASINO_IDX) {
        const affordableBets = CONFIG.CASINO_BETS.filter((b) => player.cash >= b);
        return {
          ok: true,
          status: 'INTERACTIVE_REQUIRED',
          specialType: 'CASINO',
          tileIdx,
          tile,
          nextPhase: 'SPECIAL_CASINO',
          options: {
            allBets: CONFIG.CASINO_BETS,
            affordableBets,
            canPlay: affordableBets.length > 0,
            modes: [
              { id: 'classic',     name: 'Mod Klasik (Genap / Ganjil)',       payout: '2×', choices: ['even', 'odd'] },
              { id: 'high_roller', name: 'Mod High-Roller (Zon 4 Nombor)',    payout: '3×', choices: ['low', 'mid', 'high'] }
            ]
          },
          message: `🎰 ${player.name} tiba di KASINO D12 (#46)! Pilih taruhan & mod, atau keluar selamat.`
        };
      }

      // 4) #63 Jackpot VIP (Laksana serta-merta — ikut isi sebenar Peti, RM0 jika kosong)
      if (tileIdx === CONFIG.JACKPOT_VIP_IDX) {
        return claimJackpotVip(state, playerId);
      }

      // 5) #72 Bursa Saham (Dividen & Pinjaman Bank Kecemasan)
      if (tileIdx === CONFIG.STOCK_EXCHANGE_IDX) {
        const divPreview = previewStockDividend(state, playerId);
        return {
          ok: true,
          status: 'INTERACTIVE_REQUIRED',
          specialType: 'STOCK_EXCHANGE',
          tileIdx,
          tile,
          nextPhase: 'SPECIAL_STOCK_EXCHANGE',
          options: {
            dividendPreview: divPreview,
            hasActiveLoan: Boolean(player.loan),
            activeLoan: player.loan ? { ...player.loan } : null,
            loanPackages: CONFIG.LOAN_PACKAGES
          },
          message: `📈 ${player.name} tiba di BURSA SAHAM (#72)! Pilih Kutip Dividen (RM${divPreview.dividend}) atau Pinjaman Bank (+25%).`
        };
      }

      return { ok: false, reason: `Tapak khas #${tileIdx} tidak dikenali.` };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 5. A. ENJIN TELEPORT ETS (#15 <-> #55)
  // ==========================================================================

  /**
   * Laksanakan keputusan Teleport ETS (`accept`: true untuk beli tiket RM400 & lompat,
   * false untuk kekal di tempat asal).
   */
  function executeTeleportETS(state, playerId, accept = true) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      ensurePlayerKat5Fields(player);

      const fromIdx = player.pos;
      const tile = getSpecialTile(fromIdx);
      if (!tile || (fromIdx !== CONFIG.TELEPORT_A_IDX && fromIdx !== CONFIG.TELEPORT_B_IDX)) {
        return { ok: false, reason: 'Pemain tidak berada di stesen Teleport ETS (#15 atau #55).' };
      }

      if (!accept) {
        return {
          ok: true,
          status: 'STAYED',
          fromIdx,
          toIdx: fromIdx,
          nextPhase: 'END_TURN',
          message: `🚄 ${player.name} memilih untuk kekal di ${tile.name} (#${fromIdx}).`
        };
      }

      if (player.cash < CONFIG.ETS_TICKET_PRICE) {
        return { ok: false, reason: `Tunai tidak mencukupi untuk membeli tiket ETS (RM${CONFIG.ETS_TICKET_PRICE}).` };
      }

      // 1) Bayar tiket RM400 ke Bank & pindahkan token ke stesen destinasi
      player.cash -= CONFIG.ETS_TICKET_PRICE;
      const toIdx = tile.destIdx;
      player.pos = toIdx;

      // 2) Laluan A (#15 -> #55): Melintasi #40 → Gaji ½ Penuh (+RM1,800; +RM2,700 jika E19) tanpa denda
      if (fromIdx === CONFIG.TELEPORT_A_IDX) {
        let salaryRes;
        if (global.SaidinaKat1 && typeof global.SaidinaKat1.processPassHalfSalary === 'function') {
          salaryRes = global.SaidinaKat1.processPassHalfSalary(state, player, {
            isFinalStep: false,
            allowSplitFine: false
          });
        } else {
          const isE19 = player.activeGlobalEvent === 'E19';
          const gross = isE19 ? 2700 : 1800;
          const credit = addCashCapped(player, gross);
          salaryRes = { grossSalary: gross, received: credit.received, overflow: credit.overflow };
        }

        return {
          ok: true,
          status: 'TELEPORTED',
          route: 'A_TO_B',
          fromIdx,
          toIdx,
          ticketPaid: CONFIG.ETS_TICKET_PRICE,
          salaryResult: salaryRes,
          endTurn: true,
          nextPhase: 'END_TURN',
          message: `🚄 [ETS A→B] ${player.name} bayar tiket RM${CONFIG.ETS_TICKET_PRICE}, lompat ke #${toIdx} & melintasi #40 (+RM${salaryRes.received} gaji ½ penuh)! Giliran tamat.`
        };
      }

      // 3) Laluan B (#55 -> #15): Melintasi #0 MULA → Gaji Penuh (+RM2,800; +RM4,200 jika E19)
      //    + Kemas kini FIFO Acara Pasaran Global (Kat. 3) + Semak kematangan Pinjaman Bank (Kat. 5)
      let startSalaryRes;
      if (global.SaidinaKat1 && typeof global.SaidinaKat1.processPassStart === 'function') {
        startSalaryRes = global.SaidinaKat1.processPassStart(state, player, { isFinalStep: false });
      } else {
        player.round = (player.round || 1) + 1;
        const isE19 = player.activeGlobalEvent === 'E19';
        const gross = isE19 ? 4200 : 2800;
        const credit = addCashCapped(player, gross);
        startSalaryRes = { grossSalary: gross, received: credit.received, overflow: credit.overflow, newRound: player.round };
      }

      let fifoRes = null;
      if (global.SaidinaKat3 && typeof global.SaidinaKat3.advancePlayerAtStart === 'function') {
        fifoRes = global.SaidinaKat3.advancePlayerAtStart(state, player);
      }

      const loanTickRes = processLoanTickAtStart(state, playerId);

      // Jika pinjaman matang serentak & tunai tidak cukup, bawa terus ke fasa Selesai Hutang
      if (loanTickRes && loanTickRes.status === 'DEBT_REQUIRED') {
        return {
          ok: true,
          status: 'DEBT_REQUIRED',
          route: 'B_TO_A',
          fromIdx,
          toIdx,
          ticketPaid: CONFIG.ETS_TICKET_PRICE,
          salaryResult: startSalaryRes,
          fifoResult: fifoRes,
          loanTickResult: loanTickRes,
          debt: loanTickRes.debt,
          message: `🚄 [ETS B→A] ${player.name} tiba di #${toIdx} (+RM${startSalaryRes.received}), tetapi Pinjaman Bank (RM${loanTickRes.debt.amount}) telah matang dan tunai tidak cukup!`
        };
      }

      return {
        ok: true,
        status: 'TELEPORTED',
        route: 'B_TO_A',
        fromIdx,
        toIdx,
        ticketPaid: CONFIG.ETS_TICKET_PRICE,
        salaryResult: startSalaryRes,
        fifoResult: fifoRes,
        loanTickResult: loanTickRes,
        endTurn: true,
        nextPhase: 'END_TURN',
        message: `🚄 [ETS B→A] ${player.name} bayar tiket RM${CONFIG.ETS_TICKET_PRICE}, lompat ke #${toIdx} & melintasi #0 MULA (+RM${startSalaryRes.received}, P${player.round})! Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 6. B. ENJIN PASARAN GELAP (#32 — BLACK MARKET)
  // ==========================================================================

  /**
   * Pulangkan senarai sasaran tapak yang layak bagi item Pasaran Gelap bersasaran
   * (BM02 Beku Tapak, BM04 Bom Sabotaj 2 Rumah, BM05 Rampasan Paksa).
   */
  function getEligibleTargetsForBlackMarket(state, playerId, itemCode, customPriceLookup = null) {
    const props = state.props || {};
    const player = state.players[playerId];
    if (!player) return [];

    if (itemCode === 'BM02') {
      // Sebarang tapak aktif (tidak digadai) milik lawan
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        return st && st.owner !== null && st.owner !== playerId && !st.mortgaged;
      });
    }

    if (itemCode === 'BM04') {
      // Sebarang tanah milik lawan yang mempunyai rumah (1–4) dan bukan hotel
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        return st && st.owner !== null && st.owner !== playerId && st.houses > 0 && !st.hotel;
      });
    }

    if (itemCode === 'BM05') {
      // Rampasan Paksa: tapak milik lawan, tiada rumah/hotel, bukan gadai,
      // dan pemain mampu bayar 2× harga beli asal tapak tersebut
      return Object.keys(props).map(Number).filter((idx) => {
        const st = props[idx];
        if (!st || st.owner === null || st.owner === playerId) return false;
        if (st.mortgaged || st.houses > 0 || st.hotel) return false;
        const basePrice = getTileBasePrice(idx, customPriceLookup);
        if (!basePrice) return false;
        return player.cash >= (basePrice * CONFIG.BM_TAKEOVER_MULTIPLIER);
      }).map((idx) => {
        const basePrice = getTileBasePrice(idx, customPriceLookup);
        return {
          tileIdx: idx,
          ownerId: props[idx].owner,
          basePrice,
          takeoverPrice: basePrice * CONFIG.BM_TAKEOVER_MULTIPLIER
        };
      });
    }

    return [];
  }

  /** Jana katalog Pasaran Gelap lengkap dengan status kelayakan & harga untuk UI. */
  function getBlackMarketCatalog(state, playerId, customPriceLookup = null) {
    const player = state.players[playerId];
    return BLACK_MARKET_ITEMS.map((item) => {
      if (!item.requiresTarget) {
        return {
          ...item,
          canBuy: Boolean(player && player.cash >= item.price),
          eligibleTargets: []
        };
      }
      const targets = getEligibleTargetsForBlackMarket(state, playerId, item.code, customPriceLookup);
      const canAfford = item.price !== null ? Boolean(player && player.cash >= item.price) : targets.length > 0;
      return {
        ...item,
        canBuy: canAfford && targets.length > 0,
        eligibleTargets: targets
      };
    });
  }

  /**
   * Beli 1 item daripada Pasaran Gelap (#32) — atau `itemCode: 'SKIP'` untuk langkau.
   * Maksimum 1 item sahaja setiap kunjungan; selepas beli terus ke `END_TURN`.
   */
  function buyBlackMarketItem(state, playerId, itemCode, { targetTileIdx = null, customPriceLookup = null } = {}) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      ensurePlayerKat5Fields(player);

      if (itemCode === 'SKIP' || !itemCode) {
        return {
          ok: true,
          status: 'SKIPPED',
          nextPhase: 'END_TURN',
          message: `🕶️ ${player.name} meninggalkan Pasaran Gelap tanpa membeli apa-apa.`
        };
      }

      const item = BM_BY_CODE[itemCode];
      if (!item) return { ok: false, reason: `Kod item Pasaran Gelap tidak sah: ${itemCode}` };

      // BM01: Kad Bebas Penjara VIP (RM600 → Bank)
      if (itemCode === 'BM01') {
        if (player.cash < item.price) return { ok: false, reason: `Tunai tidak mencukupi (RM${item.price}).` };
        player.cash -= item.price;
        player.cards.jailFree += 1;
        return {
          ok: true,
          status: 'PURCHASED',
          itemCode,
          paid: item.price,
          recipient: 'bank',
          totalHeld: player.cards.jailFree,
          nextPhase: 'END_TURN',
          message: `🗝️ [Pasaran Gelap] ${player.name} membeli Kad Bebas Penjara VIP (RM${item.price}) — disimpan dalam inventori!`
        };
      }

      // BM02: Kontrak Beku Tapak (RM1,200 → Bank, beku 2 pusingan)
      if (itemCode === 'BM02') {
        if (player.cash < item.price) return { ok: false, reason: `Tunai tidak mencukupi (RM${item.price}).` };
        const eligible = getEligibleTargetsForBlackMarket(state, playerId, 'BM02');
        if (!eligible.includes(targetTileIdx)) {
          return { ok: false, reason: 'Sila pilih 1 tapak aktif milik lawan untuk dibekukan.', eligible };
        }
        player.cash -= item.price;
        state.props[targetTileIdx].frozenRounds = CONFIG.BM_FREEZE_ROUNDS;
        return {
          ok: true,
          status: 'PURCHASED',
          itemCode,
          paid: item.price,
          recipient: 'bank',
          targetTileIdx,
          frozenRounds: CONFIG.BM_FREEZE_ROUNDS,
          nextPhase: 'END_TURN',
          message: `🧊 [Pasaran Gelap] ${player.name} membeli Kontrak Beku (RM${item.price}) — petak #${targetTileIdx} dibekukan 2 pusingan!`
        };
      }

      // BM03: Pas VIP Kalis Sewa (RM1,500 → Bank)
      if (itemCode === 'BM03') {
        if (player.cash < item.price) return { ok: false, reason: `Tunai tidak mencukupi (RM${item.price}).` };
        player.cash -= item.price;
        player.cards.rentShield += 1;
        return {
          ok: true,
          status: 'PURCHASED',
          itemCode,
          paid: item.price,
          recipient: 'bank',
          totalHeld: player.cards.rentShield,
          nextPhase: 'END_TURN',
          message: `🛡️ [Pasaran Gelap] ${player.name} membeli Pas VIP Kalis Sewa (RM${item.price}) — disimpan dalam inventori!`
        };
      }

      // BM04: Bom Sabotaj Rumah (RM1,800 → Bank, roboh sehingga 2 unit rumah lawan)
      if (itemCode === 'BM04') {
        if (player.cash < item.price) return { ok: false, reason: `Tunai tidak mencukupi (RM${item.price}).` };
        const eligible = getEligibleTargetsForBlackMarket(state, playerId, 'BM04');
        if (!eligible.includes(targetTileIdx)) {
          return { ok: false, reason: 'Sila pilih 1 tanah lawan yang mempunyai rumah (bukan hotel).', eligible };
        }
        const st = state.props[targetTileIdx];
        const destroyed = Math.min(CONFIG.BM_BOMB_MAX_HOUSES, st.houses);
        player.cash -= item.price;
        st.houses -= destroyed;
        if (st.houses < 4) st.fourHousesRound = 0;
        state.bankHouses = Math.min(CONFIG.BANK_MAX_HOUSES, (state.bankHouses || 0) + destroyed);
        return {
          ok: true,
          status: 'PURCHASED',
          itemCode,
          paid: item.price,
          recipient: 'bank',
          targetTileIdx,
          housesDestroyed: destroyed,
          remainingHouses: st.houses,
          nextPhase: 'END_TURN',
          message: `💥 [Pasaran Gelap] ${player.name} meletupkan Bom Sabotaj (RM${item.price}) di petak #${targetTileIdx} — ${destroyed} unit rumah dirobohkan (baki: 🏠×${st.houses})!`
        };
      }

      // BM05: Rampasan Paksa / Hostile Takeover (2× harga beli asal → Pemilik Asal)
      if (itemCode === 'BM05') {
        const eligible = getEligibleTargetsForBlackMarket(state, playerId, 'BM05', customPriceLookup);
        const match = eligible.find((e) => e.tileIdx === targetTileIdx);
        if (!match) {
          return { ok: false, reason: 'Tapak sasaran tidak layak untuk Rampasan Paksa atau tunai tidak cukup 2× harga asal.', eligible };
        }
        const st = state.props[targetTileIdx];
        const prevOwner = state.players[st.owner];

        player.cash -= match.takeoverPrice;
        const credit = addCashCapped(prevOwner, match.takeoverPrice);
        st.owner = playerId;
        st.frozenRounds = 0;

        return {
          ok: true,
          status: 'PURCHASED',
          itemCode,
          paid: match.takeoverPrice,
          recipient: 'owner',
          previousOwnerId: prevOwner.id,
          ownerReceived: credit.received,
          ownerOverflow: credit.overflow,
          targetTileIdx,
          nextPhase: 'END_TURN',
          message: `💼 [Rampasan Paksa] ${player.name} mengambil alih petak #${targetTileIdx} daripada ${prevOwner.name} pada harga 2× (RM${match.takeoverPrice} dibayar terus kepada ${prevOwner.name})!`
        };
      }

      return { ok: false, reason: 'Item Pasaran Gelap tidak disokong.' };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 7. C. ENJIN KASINO D12 (#46 — UJI NASIB)
  // ==========================================================================

  /** Semak sama ada keputusan dadu D12 (1–12) menang mengikut mod & pilihan pemain. */
  function evaluateCasinoRoll(roll, mode, choice) {
    if (mode === 'classic') {
      const isEven = roll % 2 === 0;
      const won = (choice === 'even' && isEven) || (choice === 'odd' && !isEven);
      return { won, multiplier: won ? CONFIG.CASINO_CLASSIC_MULT : 0, outcomeLabel: isEven ? 'GENAP' : 'GANJIL' };
    }
    if (mode === 'high_roller') {
      const zone = roll <= 4 ? 'low' : (roll <= 8 ? 'mid' : 'high');
      const zoneLabel = zone === 'low' ? 'Zon Rendah (1–4)' : (zone === 'mid' ? 'Zon Tengah (5–8)' : 'Zon Tinggi (9–12)');
      const won = choice === zone;
      return { won, multiplier: won ? CONFIG.CASINO_HIGHROLLER_MULT : 0, outcomeLabel: zoneLabel };
    }
    return { won: false, multiplier: 0, outcomeLabel: 'Tidak Sah' };
  }

  /**
   * Main 1 pusingan Kasino D12 (#46) — maksimum 1 kali setiap kunjungan.
   *  - `bet`: 500 | 1000 | 2000 | 3000
   *  - `mode`: 'classic' | 'high_roller'
   *  - `choice`: 'even' | 'odd' (untuk classic) ATAU 'low' | 'mid' | 'high' (untuk high_roller)
   *  - `forcedRoll`: nombor 1–12 (pilihan untuk ujian / sinkronisasi online)
   */
  function playCasinoD12(state, playerId, { bet, mode, choice, forcedRoll = null } = {}) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };

      if (!CONFIG.CASINO_BETS.includes(bet)) {
        return { ok: false, reason: `Jumlah taruhan mesti salah satu daripada: RM${CONFIG.CASINO_BETS.join(', RM')}.` };
      }
      if (player.cash < bet) {
        return { ok: false, reason: `Tunai tidak mencukupi untuk taruhan RM${bet}.` };
      }
      if (mode === 'classic' && !['even', 'odd'].includes(choice)) {
        return { ok: false, reason: 'Mod Klasik memerlukan pilihan "even" atau "odd".' };
      }
      if (mode === 'high_roller' && !['low', 'mid', 'high'].includes(choice)) {
        return { ok: false, reason: 'Mod High-Roller memerlukan pilihan "low", "mid", atau "high".' };
      }
      if (mode !== 'classic' && mode !== 'high_roller') {
        return { ok: false, reason: `Mod Kasino tidak sah: ${mode}` };
      }

      // 1) Tolak modal taruhan daripada pemain terlebih dahulu
      player.cash -= bet;

      // 2) Baling 1 biji dadu D12 (1–12)
      const roll = (Number.isInteger(forcedRoll) && forcedRoll >= 1 && forcedRoll <= CONFIG.CASINO_DICE_SIDES)
        ? forcedRoll
        : (Math.floor(Math.random() * CONFIG.CASINO_DICE_SIDES) + 1);

      const evalRes = evaluateCasinoRoll(roll, mode, choice);

      if (evalRes.won) {
        const grossPayout = bet * evalRes.multiplier;
        const credit = addCashCapped(player, grossPayout);
        const netProfit = credit.received - bet;
        return {
          ok: true,
          status: 'WON',
          roll,
          mode,
          choice,
          outcomeLabel: evalRes.outcomeLabel,
          bet,
          multiplier: evalRes.multiplier,
          grossPayout,
          received: credit.received,
          overflow: credit.overflow,
          netProfit,
          nextPhase: 'END_TURN',
          message: `🎰 [KASINO MENANG ${evalRes.multiplier}×!] Dadu D12: ${roll} (${evalRes.outcomeLabel}). ${player.name} menang RM${credit.received} (untung bersih +RM${netProfit})!`
        };
      }

      // Kalah: 100% wang taruhan disalurkan ke Peti Tabung Jackpot (#63)
      const petiRes = depositToPeti(state, bet, `Taruhan Kalah Kasino (${player.name})`);
      return {
        ok: true,
        status: 'LOST',
        roll,
        mode,
        choice,
        outcomeLabel: evalRes.outcomeLabel,
        bet,
        toPeti: true,
        petiTotal: petiRes.newTotal,
        nextPhase: 'END_TURN',
        message: `🎰 [KASINO KALAH] Dadu D12: ${roll} (${evalRes.outcomeLabel}). Taruhan RM${bet} hangus → 100% masuk Peti Jackpot (Peti: RM${petiRes.newTotal}).`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 8. D. ENJIN JACKPOT VIP (#63 — SAPU BAKI SEBENAR PETI)
  // ==========================================================================

  /**
   * Sapu bersih 100% baki sebenar Peti Tabung Jackpot (#63).
   * Pilihan 2 Muktamad: TIADA jaminan minimum — jika Peti RM0, pemain terima RM0.
   */
  function claimJackpotVip(state, playerId) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };

      const vaultBalance = Math.max(0, Math.round(state.petiJackpot || 0));
      if (vaultBalance === 0) {
        return {
          ok: true,
          status: 'JACKPOT_EMPTY',
          vaultBefore: 0,
          received: 0,
          overflow: 0,
          nextPhase: 'END_TURN',
          message: `🏆 [JACKPOT VIP #63] Peti Tabung Jackpot sedang kosong (RM0) — ${player.name} tidak menerima apa-apa.`
        };
      }

      state.petiJackpot = 0;
      const credit = addCashCapped(player, vaultBalance);
      return {
        ok: true,
        status: 'JACKPOT_WON',
        vaultBefore: vaultBalance,
        received: credit.received,
        overflow: credit.overflow,
        nextPhase: 'END_TURN',
        message: `🏆 [JACKPOT VIP #63] TAHNIAH! ${player.name} menyapu bersih 100% Peti Tabung Jackpot sebanyak +RM${credit.received}!`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  // ==========================================================================
  // 9. E. ENJIN BURSA SAHAM (#72 — DIVIDEN PELABUR & PINJAMAN BANK +25%)
  // ==========================================================================

  /** Kira pratonton dividen pelabur: Bil. Aset Aktif × RM200 (min RM500, maks RM3,000). */
  function previewStockDividend(state, playerId) {
    let activeAssets = 0;
    Object.values(state.props || {}).forEach((st) => {
      if (st && st.owner === playerId && !st.mortgaged) activeAssets += 1;
    });
    const raw = activeAssets * CONFIG.DIVIDEND_PER_ASSET;
    const dividend = Math.min(CONFIG.DIVIDEND_MAX, Math.max(CONFIG.DIVIDEND_MIN, raw));
    return {
      activeAssets,
      rawAmount: raw,
      appliedMin: raw < CONFIG.DIVIDEND_MIN,
      appliedMax: raw > CONFIG.DIVIDEND_MAX,
      dividend
    };
  }

  /** Perkhidmatan Bursa Saham 1: Kutip Dividen Pelabur (tanpa risiko, daripada Bank). */
  function claimStockDividend(state, playerId) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };

      const calc = previewStockDividend(state, playerId);
      const credit = addCashCapped(player, calc.dividend);
      return {
        ok: true,
        status: 'DIVIDEND_CLAIMED',
        activeAssets: calc.activeAssets,
        dividend: calc.dividend,
        received: credit.received,
        overflow: credit.overflow,
        nextPhase: 'END_TURN',
        message: `📈 [Bursa Saham #72] ${player.name} mengutip Dividen Pelabur (${calc.activeAssets} aset aktif) → +RM${credit.received}!`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Perkhidmatan Bursa Saham 2: Mohon Pinjaman Bank Kecemasan (+25%, matang 3 pusingan).
   * `packageId`: 'L2K' (RM2,000) | 'L4K' (RM4,000) | 'L6K' (RM6,000) atau nilai prinsipal (2000/4000/6000).
   */
  function takeEmergencyLoan(state, playerId, packageIdOrPrincipal) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      ensurePlayerKat5Fields(player);

      if (player.loan) {
        return {
          ok: false,
          reason: `Anda masih mempunyai 1 pinjaman aktif (Baki bayar balik RM${player.loan.amountOwed}, matang dalam ${player.loan.roundsLeft} pusingan).`
        };
      }

      const pkg = CONFIG.LOAN_PACKAGES.find(
        (p) => p.id === packageIdOrPrincipal || p.principal === packageIdOrPrincipal
      );
      if (!pkg) {
        return { ok: false, reason: 'Pakej pinjaman tidak sah. Pilih RM2,000, RM4,000, atau RM6,000.' };
      }

      const credit = addCashCapped(player, pkg.principal);
      player.loan = {
        packageId: pkg.id,
        principal: pkg.principal,
        interest: pkg.interest,
        amountOwed: pkg.totalRepay,
        roundsLeft: CONFIG.LOAN_MATURITY_ROUNDS
      };

      return {
        ok: true,
        status: 'LOAN_APPROVED',
        loan: { ...player.loan },
        received: credit.received,
        overflow: credit.overflow,
        nextPhase: 'END_TURN',
        message: `🏦 [Pinjaman Bank #72] ${player.name} menerima pinjaman +RM${credit.received}! Wajib bayar balik RM${pkg.totalRepay} (+25%) dalam ${CONFIG.LOAN_MATURITY_ROUNDS} pusingan penuh.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Langsaikan Pinjaman Bank lebih awal pada bila-bila masa melalui panel Urus Aset.
   */
  function repayLoanEarly(state, playerId) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      ensurePlayerKat5Fields(player);

      if (!player.loan) return { ok: false, reason: 'Anda tidak mempunyai sebarang pinjaman aktif.' };
      const owed = player.loan.amountOwed;
      if (player.cash < owed) {
        return { ok: false, reason: `Tunai tidak mencukupi untuk melangsaikan pinjaman (Perlukan RM${owed}).` };
      }

      player.cash -= owed;
      player.loan = null;
      return {
        ok: true,
        status: 'LOAN_REPAID_EARLY',
        paid: owed,
        message: `✅ ${player.name} telah melangsaikan Pinjaman Bank lebih awal sebanyak RM${owed}! Tiada lagi hutang aktif.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Dipanggil oleh fail tunjang setiap kali pemain melintasi/mendarat di #0 MULA
   * (termasuk melalui Teleport B #55 -> #15 atau Kad #26) SELEPAS gaji #0 dibayar.
   *  - Susutkan `roundsLeft` sebanyak 1.
   *  - Apabila `roundsLeft <= 0`: tolak penuh `amountOwed` secara automatik ke Bank.
   *  - Jika tunai tidak mencukupi: pulangkan `status: 'DEBT_REQUIRED'` untuk fasa Selesai Hutang.
   */
  function processLoanTickAtStart(state, playerId) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: true, status: 'NO_LOAN' };
      ensurePlayerKat5Fields(player);

      if (!player.loan) return { ok: true, status: 'NO_LOAN' };

      player.loan.roundsLeft -= 1;

      if (player.loan.roundsLeft > 0) {
        return {
          ok: true,
          status: 'LOAN_TICKED',
          roundsLeft: player.loan.roundsLeft,
          amountOwed: player.loan.amountOwed,
          message: `⏳ Pinjaman Bank ${player.name} (RM${player.loan.amountOwed}): baki ${player.loan.roundsLeft} pusingan sebelum matang.`
        };
      }

      // Pinjaman telah matang (0 pusingan tinggal) → tolak automatik ke Bank
      const owed = player.loan.amountOwed;
      if (player.cash >= owed) {
        player.cash -= owed;
        player.loan = null;
        return {
          ok: true,
          status: 'LOAN_MATURED_PAID',
          paid: owed,
          message: `🏦 Pinjaman Bank ${player.name} telah matang di #0 MULA — ditolak automatik RM${owed} kepada Bank!`
        };
      }

      // Tunai tidak mencukupi → masuk fasa Selesai Hutang (jual 50% / gadai / bankrap)
      return {
        ok: true,
        status: 'DEBT_REQUIRED',
        debt: {
          amount: owed,
          toPlayerId: null,
          toPeti: false, // Bayaran balik pinjaman kembali ke Bank
          reason: `Pinjaman Bank Matang (RM${owed})`,
          nextPhase: 'END_TURN',
          clearLoanOnPaid: true
        },
        message: `🚨 Pinjaman Bank ${player.name} (RM${owed}) telah matang, tetapi tunai (RM${player.cash}) tidak mencukupi — masuk fasa Selesai Hutang!`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /** Pulangkan jumlah baki pinjaman aktif untuk ditolak daripada Jumlah Nilai Kekayaan (Net Worth). */
  function getLoanDeductionForNetWorth(player) {
    if (!player || !player.loan || !player.loan.amountOwed) return 0;
    return player.loan.amountOwed;
  }

  /** Padam rekod pinjaman apabila pemain mengisytihar bankrap. */
  function clearPlayerKat5OnBankrupt(player) {
    if (!player) return;
    player.loan = null;
  }

  // ==========================================================================
  // 10. UJIAN KENDALIAN PANTAS (SELF-TEST) UNTUK PENGESAHAN DI CONSOLE
  // ==========================================================================
  function runSelfTest() {
    const testState = {
      players: [
        { id: 0, name: 'Ujian P1', pos: 15, cash: 20000, round: 2, inJail: false, bankrupt: false, cards: { rentShield: 0, jailFree: 0 }, activeGlobalEvent: null, globalEventQueue: ['E16'], loan: null },
        { id: 1, name: 'Ujian P2', pos: 10, cash: 20000, round: 2, inJail: false, bankrupt: false, cards: { rentShield: 0, jailFree: 0 }, activeGlobalEvent: null, globalEventQueue: [], loan: null }
      ],
      props: {
        1: { owner: 1, mortgaged: false, houses: 3, hotel: false, fourHousesRound: 0, frozenRounds: 0 }, // Kangar (RM400)
        6: { owner: 1, mortgaged: false, houses: 0, hotel: false, fourHousesRound: 0, frozenRounds: 0 }  // Muar (RM550)
      },
      bankHouses: 57,
      bankHotels: 24,
      petiJackpot: 0
    };

    const [p1, p2] = testState.players;
    const priceLookup = (idx) => (idx === 1 ? 400 : (idx === 6 ? 550 : 1000));

    // 1) Teleport A (#15 -> #55): bayar RM400, lintas #40 (+RM1,800) => bersih +RM1,400 (21,400)
    const tpA = executeTeleportETS(testState, 0, true);
    const tpAOk = tpA.ok && p1.pos === 55 && p1.cash === 21400 && tpA.endTurn === true;

    // 2) Teleport B (#55 -> #15): bayar RM400, lintas #0 (+RM2,800, round=3) => bersih +RM2,400 (23,800)
    const tpB = executeTeleportETS(testState, 0, true);
    const tpBOk = tpB.ok && p1.pos === 15 && p1.round === 3 && p1.cash === 23800;

    // 3) Pasaran Gelap (#32): Bom Sabotaj (BM04) roboh 2 rumah (3 -> 1) + Rampasan Paksa (BM05) Muar 2×550 = RM1,100 ke P2
    const bmBomb = buyBlackMarketItem(testState, 0, 'BM04', { targetTileIdx: 1 });
    const bmTake = buyBlackMarketItem(testState, 0, 'BM05', { targetTileIdx: 6, customPriceLookup: priceLookup });
    const bmOk = bmBomb.ok && testState.props[1].houses === 1 && bmBomb.housesDestroyed === 2 &&
                 bmTake.ok && testState.props[6].owner === 0 && bmTake.paid === 1100 && p2.cash === 21100;

    // 4) Kasino D12 (#46): Kalah RM1,000 -> masuk Peti (RM1,000); Menang High-Roller RM1,000 -> terima 3× (RM3,000)
    const casLose = playCasinoD12(testState, 0, { bet: 1000, mode: 'classic', choice: 'even', forcedRoll: 7 });
    const casWin = playCasinoD12(testState, 0, { bet: 1000, mode: 'high_roller', choice: 'high', forcedRoll: 12 });
    const casinoOk = casLose.status === 'LOST' && testState.petiJackpot === 1000 &&
                     casWin.status === 'WON' && casWin.received === 3000;

    // 5) Jackpot VIP (#63): Sapu RM1,000 (Peti jadi 0), kemudian mendarat lagi bila kosong => RM0 (tiada jaminan)
    const jp1 = claimJackpotVip(testState, 0);
    const jp2 = claimJackpotVip(testState, 0);
    const jackpotOk = jp1.status === 'JACKPOT_WON' && jp1.received === 1000 &&
                      jp2.status === 'JACKPOT_EMPTY' && jp2.received === 0;

    // 6) Bursa Saham (#72): Dividen (1 aset aktif => min RM500), Pinjaman RM4,000 (bayar RM5,000), 3× tick di #0 matang
    const divRes = claimStockDividend(testState, 0);
    const loanRes = takeEmergencyLoan(testState, 0, 'L4K');
    const netWorthDeduct = getLoanDeductionForNetWorth(p1) === 5000;
    const t1 = processLoanTickAtStart(testState, 0);
    const t2 = processLoanTickAtStart(testState, 0);
    const t3 = processLoanTickAtStart(testState, 0);
    const bursaOk = divRes.received === 500 && loanRes.ok && netWorthDeduct &&
                    t1.roundsLeft === 2 && t2.roundsLeft === 1 && t3.status === 'LOAN_MATURED_PAID' && p1.loan === null;

    const checks = {
      jumlahTapakKhasTepat6: SPECIAL_TILES.length === 6,
      teleportA_Dan_B_TiketRM400DanGaji: tpAOk && tpBOk,
      pasaranGelapBom2RumahDanRampasan2x: bmOk,
      kasinoD12Menang3xDanKalahKePeti: casinoOk,
      jackpotVipSapuPenuhDanKosongRM0: jackpotOk,
      bursaSahamDividenDanPinjaman3Pusingan: bursaOk
    };

    const allPassed = Object.values(checks).every(Boolean);
    return { allPassed, checks };
  }

  // ==========================================================================
  // 11. EKSPORT MODUL (BROWSER GLOBAL & COMMONJS)
  // ==========================================================================
  const SaidinaKat5 = Object.freeze({
    VERSION: 'Kat5-v2.0',
    CONFIG,
    SPECIAL_TILES,
    BLACK_MARKET_ITEMS,
    getSpecialTile,
    isSpecialTile,
    createPlayerKat5Fields,
    ensurePlayerKat5Fields,
    canTriggerSpecialTile,
    resolveSpecialLanding,
    executeTeleportETS,
    getEligibleTargetsForBlackMarket,
    getBlackMarketCatalog,
    buyBlackMarketItem,
    evaluateCasinoRoll,
    playCasinoD12,
    claimJackpotVip,
    previewStockDividend,
    claimStockDividend,
    takeEmergencyLoan,
    repayLoanEarly,
    processLoanTickAtStart,
    getLoanDeductionForNetWorth,
    clearPlayerKat5OnBankrupt,
    runSelfTest
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaidinaKat5;
  } else {
    global.SaidinaKat5 = SaidinaKat5;
  }
})(typeof window !== 'undefined' ? window : globalThis);
