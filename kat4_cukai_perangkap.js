/**
 * ============================================================================
 * SAIDINA EXTREME 20x20 — MODUL KATEGORI 4 (CUKAI, PERANGKAP & PENJARA)
 * ============================================================================
 * Fail modul kendiri (plug-and-play) untuk:
 *  1. Taburan muktamad tapak Cukai, Perangkap & Denda papan 20x20:
 *     - #4  Cukai Pendapatan  : RM1,400 tetap (kekal asal) → Peti Jackpot
 *     - #14 Saman JPJ         : RM300 tetap (ringan) → Peti Jackpot
 *     - #20 Penjara / #60 Ke Penjara : Bayar terus RM800 / Gagal 3× double RM1,600 → Peti
 *     - #36 Zon Bencana       : Pilihan Bayar RM800 (→ Peti) ATAU Langkau 1 giliran
 *     - #40 Gaji ½ / Denda    : Mendarat tepat P2+ tolak RM400 → Peti (rujukan Kat. 1)
 *     - #54 Audit LHDN        : RM250/rumah, RM1,000/hotel (0 bangunan = RM0/Bebas) → Peti
 *     - #66 Cukai Taksiran    : RM700 tetap (kekal asal) → Peti Jackpot
 *     - #74 Cukai Jutawan     : 5% Tunai semasa (bundar RM5 terdekat, min RM400) → Peti
 *  2. Enjin Penjara D12 (3 cubaan double dalam 1 giliran sama, E07 Bebas Penjara VIP,
 *     keluar penjara terus tamat giliran).
 *  3. Enjin Langkau Giliran (`skipTurns`) hasil pilihan Tutup Operasi Zon Bencana (#36).
 *  4. Peraturan Interaksi Muktamad:
 *     - 100% semua cukai & denda mengalir ke Peti Tabung Jackpot (#63).
 *     - TIADA gandaan 2× daripada mana-mana Acara Pasaran Global (kadar sentiasa 1.0×).
 *     - Pusingan 1 & balingan double bebas cukai, perangkap & #60 Ke Penjara.
 *
 * Cara sambung dalam index.html (GitHub Pages):
 *   <script src="kat1_tanah_gaji.js"></script>
 *   <script src="kat2_pengangkutan_utiliti.js"></script>
 *   <script src="kat3_kad_acara.js"></script>
 *   <script src="kat4_cukai_perangkap.js"></script>
 *   // Akses melalui objek global: window.SaidinaKat4
 * ============================================================================
 */

(function (global) {
  'use strict';

  // ==========================================================================
  // 1. TETAPAN MUKTAMAD KATEGORI 4 (TIADA GANDAAN ACARA GLOBAL)
  // ==========================================================================
  const CONFIG = Object.freeze({
    // Kadar cukai & perangkap tetap
    INCOME_TAX: 1400,           // #4  Cukai Pendapatan (kekal v1.3)
    JPJ_FINE: 300,              // #14 Saman JPJ (Pilihan 1 — ringan)
    DISASTER_REPAIR_COST: 800,  // #36 Zon Bencana (Pilihan A: bayar RM800)
    DISASTER_SKIP_TURNS: 1,     // #36 Zon Bencana (Pilihan B: skip 1 giliran)
    SPLIT_LANDING_FINE: 400,    // #40 Gaji ½ / Denda (rujukan silang Kat. 1)
    AUDIT_PER_HOUSE: 250,       // #54 Audit LHDN per rumah
    AUDIT_PER_HOTEL: 1000,      // #54 Audit LHDN per hotel
    ASSESSMENT_TAX: 700,        // #66 Cukai Taksiran (kekal v1.3)
    MILLIONAIRE_RATE: 0.05,     // #74 Cukai Jutawan: 5% daripada tunai semasa
    MILLIONAIRE_ROUND_STEP: 5,  // #74 Dibundarkan kepada RM5 terdekat
    MILLIONAIRE_MIN: 400,       // #74 Kadar minimum RM400

    // Kadar & peraturan Penjara (#20 / #60)
    JAIL_TILE_IDX: 20,
    GO_TO_JAIL_TILE_IDX: 60,
    JAIL_PAY_DIRECT: 800,       // Bayar terus untuk keluar Penjara
    JAIL_PAY_FAIL_3X: 1600,     // Denda wajib jika gagal 3× baling double
    JAIL_MAX_ATTEMPTS: 3,       // Maksimum 3 cubaan double dalam 1 giliran sama
    DICE_SIDES: 12,             // Dadu D12 (SAIDINA EXTREME 20x20)

    // Pengesahan aliran wang & tiada gandaan global
    TAX_GLOBAL_MULTIPLIER: 1.0, // Muktamad: Cukai/denda TIDAK digandakan acara global
    ALL_TO_PETI: true           // 100% bayaran Kategori 4 masuk Peti Jackpot (#63)
  });

  // ==========================================================================
  // 2. DATA 8 TAPAK KATEGORI 4 (CUKAI, PERANGKAP, PENJARA & RUJUKAN #40)
  // ==========================================================================
  const KAT4_TILES = Object.freeze([
    {
      idx: 4,
      code: 'INCOME_TAX',
      name: 'CUKAI PENDAPATAN',
      type: 'tax',
      icon: '🧾',
      isNewKat4: false,
      fixedAmount: CONFIG.INCOME_TAX,
      toPeti: true,
      desc: 'Bayar Cukai Pendapatan tetap RM1,400 terus ke Peti Tabung Jackpot.'
    },
    {
      idx: 14,
      code: 'JPJ_FINE',
      name: 'SAMAN JPJ',
      type: 'trap',
      icon: '🚔',
      isNewKat4: true,
      fixedAmount: CONFIG.JPJ_FINE,
      toPeti: true,
      desc: 'Sekatan Jalan Raya! Bayar saman tetap ringan RM300 terus ke Peti Tabung Jackpot.'
    },
    {
      idx: 20,
      code: 'JAIL',
      name: 'PENJARA',
      type: 'corner_jail',
      icon: '⛓️',
      isNewKat4: false,
      toPeti: true,
      desc: 'Cuma melawat jika singgah biasa. Jika dipenjara: bayar RM800, guna E07, atau cuba 3× double D12 (gagal bayar RM1,600).'
    },
    {
      idx: 36,
      code: 'DISASTER_ZONE',
      name: 'ZON BENCANA',
      type: 'trap',
      icon: '🌪️',
      isNewKat4: true,
      repairCost: CONFIG.DISASTER_REPAIR_COST,
      skipTurns: CONFIG.DISASTER_SKIP_TURNS,
      toPeti: true,
      desc: 'Pilih: Bayar kos baik pulih RM800 (masuk Peti) ATAU Tutup Operasi (RM0, langkau 1 giliran penuh).'
    },
    {
      idx: 40,
      code: 'SPLIT_FINE_REF',
      name: 'GAJI ½ / DENDA',
      type: 'corner_split',
      icon: '⚖️',
      isNewKat4: false,
      fixedAmount: CONFIG.SPLIT_LANDING_FINE,
      toPeti: true,
      desc: 'Mendarat tepat pada Pusingan 2+: potongan denda RM400 disalurkan ke Peti Jackpot (diurus bersama Modul Kat. 1).'
    },
    {
      idx: 54,
      code: 'LHDN_AUDIT',
      name: 'AUDIT LHDN',
      type: 'tax',
      icon: '🏛️',
      isNewKat4: true,
      perHouse: CONFIG.AUDIT_PER_HOUSE,
      perHotel: CONFIG.AUDIT_PER_HOTEL,
      toPeti: true,
      desc: 'Cukai bangunan: RM250 setiap rumah, RM1,000 setiap hotel (masuk Peti). Tiada bangunan = RM0 (Bebas Audit).'
    },
    {
      idx: 60,
      code: 'GO_TO_JAIL',
      name: 'KE PENJARA',
      type: 'corner_gojail',
      icon: '🚓',
      isNewKat4: false,
      toPeti: false,
      desc: 'Terus dihantar ke Petak #20 (Penjara) tanpa melalui MULA atau #40 (aktif bermula Pusingan 2).'
    },
    {
      idx: 66,
      code: 'ASSESSMENT_TAX',
      name: 'CUKAI TAKSIRAN',
      type: 'tax',
      icon: '🏛️',
      isNewKat4: false,
      fixedAmount: CONFIG.ASSESSMENT_TAX,
      toPeti: true,
      desc: 'Bayar Cukai Taksiran tetap RM700 terus ke Peti Tabung Jackpot.'
    },
    {
      idx: 74,
      code: 'MILLIONAIRE_TAX',
      name: 'CUKAI JUTAWAN',
      type: 'tax',
      icon: '💎',
      isNewKat4: true,
      rate: CONFIG.MILLIONAIRE_RATE,
      minAmount: CONFIG.MILLIONAIRE_MIN,
      toPeti: true,
      desc: 'Bayar 5% daripada tunai semasa (dibundarkan ke RM5 terdekat, minimum RM400) terus ke Peti Jackpot.'
    }
  ]);

  // Indeks carian pantas mengikut nombor petak
  const TILE_BY_IDX = {};
  KAT4_TILES.forEach((t) => { TILE_BY_IDX[t.idx] = t; });

  // Petak aktif yang diurus terus semasa pendaratan oleh Modul Kategori 4
  const ACTIONABLE_LANDING_INDICES = Object.freeze([4, 14, 36, 54, 60, 66, 74]);

  // ==========================================================================
  // 3. FUNGSI PEMBANTU: KEADAAN PEMAIN, PETI JACKPOT & KIRAAN BANGUNAN
  // ==========================================================================

  /** Dapatkan maklumat petak Kategori 4 mengikut nombor petak (null jika tiada). */
  function getKat4Tile(tileIdx) {
    return TILE_BY_IDX[tileIdx] || null;
  }

  /** Semak sama ada petak pendaratan ini ialah petak cukai/perangkap/ke penjara Kategori 4. */
  function isKat4ActionTile(tileIdx) {
    return ACTIONABLE_LANDING_INDICES.includes(tileIdx);
  }

  /** Medan tambahan per-pemain yang diperlukan oleh Kategori 4. */
  function createPlayerKat4Fields() {
    return {
      inJail: false,
      skipTurns: 0 // Bilangan giliran dilangkau (contoh: Zon Bencana #36 Pilihan B)
    };
  }

  /** Pastikan objek pemain mempunyai medan Kategori 4 yang sah. */
  function ensurePlayerKat4Fields(player) {
    if (!player) return;
    if (typeof player.inJail !== 'boolean') player.inJail = false;
    if (typeof player.skipTurns !== 'number' || player.skipTurns < 0) player.skipTurns = 0;
  }

  /**
   * Salurkan 100% bayaran denda/cukai ke dalam Peti Tabung Jackpot (`state.petiJackpot`).
   */
  function depositToPeti(state, amount, source = 'Cukai/Denda') {
    if (!state || !Number.isFinite(amount) || amount <= 0) {
      return { deposited: 0, newTotal: state ? (state.petiJackpot || 0) : 0 };
    }
    const val = Math.round(amount);
    state.petiJackpot = (state.petiJackpot || 0) + val;
    if (Array.isArray(state.petiLedger)) {
      state.petiLedger.unshift({ amount: val, source, ts: Date.now() });
      if (state.petiLedger.length > 30) state.petiLedger.pop();
    }
    return { deposited: val, newTotal: state.petiJackpot, source };
  }

  /** Kira jumlah rumah & hotel milik seorang pemain (untuk #54 Audit LHDN). */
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
   * Kira formula muktamad Cukai Jutawan (#74):
   * 5% daripada baki tunai semasa, dibundarkan kepada RM5 terdekat, minimum RM400.
   */
  function calculateMillionaireTax(cash) {
    const safeCash = Math.max(0, Number(cash) || 0);
    const rawFivePercent = safeCash * CONFIG.MILLIONAIRE_RATE;
    const roundedToFive = Math.round(rawFivePercent / CONFIG.MILLIONAIRE_ROUND_STEP) * CONFIG.MILLIONAIRE_ROUND_STEP;
    const finalAmount = Math.max(CONFIG.MILLIONAIRE_MIN, roundedToFive);
    return {
      cashBasis: safeCash,
      rawFivePercent,
      roundedToFive,
      appliedMinimum: roundedToFive < CONFIG.MILLIONAIRE_MIN,
      amount: finalAmount
    };
  }

  /**
   * Kira formula muktamad Audit LHDN (#54):
   * RM250/rumah + RM1,000/hotel. Jika tiada bangunan = RM0 (Bebas Audit).
   */
  function calculateLhdnAudit(state, playerId) {
    const { houses, hotels } = countPlayerBuildings(state, playerId);
    const amount = (houses * CONFIG.AUDIT_PER_HOUSE) + (hotels * CONFIG.AUDIT_PER_HOTEL);
    return {
      houses,
      hotels,
      isExempt: houses === 0 && hotels === 0,
      amount
    };
  }

  /**
   * Semak peraturan pengecualian Kategori 4 sebelum mengaktifkan petak cukai/perangkap/#60:
   *  - Pusingan 1: BEBAS cukai, perangkap & Ke Penjara.
   *  - Balingan Double: BEBAS cukai, perangkap & Ke Penjara (sambung baling semula).
   *  - Pergerakan hasil kad: BEBAS (gerak sahaja).
   */
  function canTriggerKat4Tile(player, tileIdx, { isDouble = false, fromCardMovement = false } = {}) {
    const tile = getKat4Tile(tileIdx);
    if (!tile || !isKat4ActionTile(tileIdx)) {
      return { trigger: false, tile: null, reason: 'Bukan petak tindakan Kategori 4.' };
    }
    if (!player || player.bankrupt) {
      return { trigger: false, tile, reason: 'Pemain tidak aktif.' };
    }
    if (fromCardMovement) {
      return { trigger: false, tile, reason: 'Pergerakan kad — gerak sahaja, bebas cukai/perangkap.' };
    }
    if (isDouble) {
      return { trigger: false, tile, reason: 'Balingan double — bebas cukai/perangkap/Ke Penjara.' };
    }
    if ((player.round || 1) < 2) {
      return { trigger: false, tile, reason: 'Pusingan 1 — bebas cukai, perangkap & Ke Penjara.' };
    }
    return { trigger: true, tile, reason: 'Layak mengaktifkan tapak Kategori 4.' };
  }

  // ==========================================================================
  // 4. ENJIN PELAKSANAAN PENDARATAN TAPAK CUKAI & PERANGKAP (#4, #14, #36, #54, #60, #66, #74)
  // ==========================================================================

  /**
   * Proses pembayaran cukai/denda ke Peti Jackpot.
   * Jika tunai mencukupi: tolak tunai & masuk 100% ke Peti Jackpot.
   * Jika tunai tidak cukup: kembalikan status `DEBT_REQUIRED` untuk fasa Selesai Hutang.
   */
  function chargeTaxToPeti(state, player, amount, reason, { nextPhase = 'END_TURN', meta = {} } = {}) {
    if (amount <= 0) {
      return {
        ok: true,
        status: 'EXEMPT',
        amount: 0,
        toPeti: false,
        nextPhase,
        meta,
        message: `✅ ${player.name} bebas bayaran (RM0) — ${reason}.`
      };
    }

    if (player.cash < amount) {
      return {
        ok: true,
        status: 'DEBT_REQUIRED',
        amount,
        debt: {
          amount,
          toPlayerId: null,
          toPeti: true, // 100% masuk Peti apabila hutang dilunaskan
          reason,
          nextPhase
        },
        meta,
        message: `⚠️ Tunai ${player.name} (RM${player.cash}) tidak mencukupi untuk ${reason} (RM${amount}) — masuk fasa Selesai Hutang!`
      };
    }

    player.cash -= amount;
    const petiRes = depositToPeti(state, amount, reason);
    return {
      ok: true,
      status: 'PAID_TO_PETI',
      amount,
      cashDelta: -amount,
      toPeti: true,
      petiTotal: petiRes.newTotal,
      nextPhase,
      meta,
      message: `💸 ${player.name} membayar RM${amount} (${reason}) → 100% masuk Peti Jackpot (Peti: RM${petiRes.newTotal}).`
    };
  }

  /**
   * Laksanakan kesan pendaratan pada mana-mana petak Kategori 4.
   * Nota khas #36 Zon Bencana:
   *  - Memulangkan `{ status: 'CHOICE_REQUIRED', choices: [...] }` supaya UI
   *    memaparkan popup pilihan antara Bayar RM800 atau Langkau 1 Giliran.
   */
  function resolveKat4Landing(state, playerId, tileIdx, { isDouble = false, fromCardMovement = false } = {}) {
    try {
      const player = state.players[playerId];
      ensurePlayerKat4Fields(player);

      const gate = canTriggerKat4Tile(player, tileIdx, { isDouble, fromCardMovement });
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

      // 1) #4 Cukai Pendapatan (RM1,400 tetap → Peti)
      if (tileIdx === 4) {
        return chargeTaxToPeti(state, player, CONFIG.INCOME_TAX, 'Cukai Pendapatan (#4)', {
          meta: { tile }
        });
      }

      // 2) #14 Saman JPJ (RM300 tetap → Peti)
      if (tileIdx === 14) {
        return chargeTaxToPeti(state, player, CONFIG.JPJ_FINE, 'Saman JPJ (#14)', {
          meta: { tile }
        });
      }

      // 3) #36 Zon Bencana (Popup Pilihan: Bayar RM800 vs Skip 1 Giliran)
      if (tileIdx === 36) {
        return {
          ok: true,
          status: 'CHOICE_REQUIRED',
          tileIdx: 36,
          tile,
          nextPhase: 'DISASTER_CHOICE',
          choices: [
            {
              id: 'pay',
              label: `Bayar Kos Baik Pulih RM${CONFIG.DISASTER_REPAIR_COST}`,
              cost: CONFIG.DISASTER_REPAIR_COST,
              toPeti: true,
              canAfford: player.cash >= CONFIG.DISASTER_REPAIR_COST,
              desc: 'Bayar RM800 ke Peti Jackpot dan giliran seterusnya berjalan biasa.'
            },
            {
              id: 'skip',
              label: `Tutup Operasi (Langkau ${CONFIG.DISASTER_SKIP_TURNS} Giliran)`,
              cost: 0,
              skipTurns: CONFIG.DISASTER_SKIP_TURNS,
              desc: 'Bayar RM0, tetapi langkau 1 giliran penuh (masih layak kutip sewa).'
            }
          ],
          message: `🌪️ ${player.name} mendarat di ZON BENCANA (#36)! Pilih Bayar RM${CONFIG.DISASTER_REPAIR_COST} atau Langkau 1 Giliran.`
        };
      }

      // 4) #54 Audit LHDN (RM250/rumah, RM1,000/hotel; tiada bangunan = RM0/Bebas)
      if (tileIdx === 54) {
        const audit = calculateLhdnAudit(state, playerId);
        if (audit.isExempt) {
          return {
            ok: true,
            status: 'EXEMPT',
            tileIdx: 54,
            amount: 0,
            audit,
            nextPhase: 'END_TURN',
            message: `🏛️ [Audit LHDN #54] ${player.name} tidak memiliki rumah atau hotel — BEBAS AUDIT (RM0)!`
          };
        }
        return chargeTaxToPeti(
          state,
          player,
          audit.amount,
          `Audit LHDN (#54: ${audit.houses} Rumah, ${audit.hotels} Hotel)`,
          { meta: { tile, audit } }
        );
      }

      // 5) #60 Ke Penjara (Hantar terus ke #20 tanpa gaji)
      if (tileIdx === 60) {
        return sendPlayerToJail(state, playerId, { reason: 'Berhenti di petak KE PENJARA (#60)' });
      }

      // 6) #66 Cukai Taksiran (RM700 tetap → Peti)
      if (tileIdx === 66) {
        return chargeTaxToPeti(state, player, CONFIG.ASSESSMENT_TAX, 'Cukai Taksiran (#66)', {
          meta: { tile }
        });
      }

      // 7) #74 Cukai Jutawan (5% Tunai semasa, bundar RM5, min RM400 → Peti)
      if (tileIdx === 74) {
        const calc = calculateMillionaireTax(player.cash);
        const label = calc.appliedMinimum
          ? `Cukai Jutawan (#74: 5% Tunai = RM${calc.roundedToFive}, kadar minimum RM${CONFIG.MILLIONAIRE_MIN})`
          : `Cukai Jutawan (#74: 5% daripada RM${calc.cashBasis})`;
        return chargeTaxToPeti(state, player, calc.amount, label, {
          meta: { tile, millionaireCalc: calc }
        });
      }

      return { ok: false, reason: `Petak #${tileIdx} tidak dikenali dalam Kategori 4.` };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Laksanakan keputusan pemain di #36 ZON BENCANA (`choice`: 'pay' atau 'skip').
   */
  function resolveDisasterChoice(state, playerId, choice) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      ensurePlayerKat4Fields(player);

      if (choice === 'pay') {
        return chargeTaxToPeti(
          state,
          player,
          CONFIG.DISASTER_REPAIR_COST,
          'Zon Bencana (#36 — Kos Baik Pulih)',
          { nextPhase: 'END_TURN', meta: { choice: 'pay' } }
        );
      }

      if (choice === 'skip') {
        player.skipTurns += CONFIG.DISASTER_SKIP_TURNS;
        return {
          ok: true,
          status: 'SKIP_TURN_APPLIED',
          choice: 'skip',
          cost: 0,
          skipTurns: player.skipTurns,
          nextPhase: 'END_TURN',
          message: `🛑 [Zon Bencana #36] ${player.name} memilih Tutup Operasi (RM0) — akan melangkau ${CONFIG.DISASTER_SKIP_TURNS} giliran seterusnya (sewa masih aktif).`
        };
      }

      return { ok: false, reason: `Pilihan Zon Bencana tidak sah: ${choice}` };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Dipanggil oleh fail tunjang pada PERMULAAN giliran seorang pemain.
   * Jika `player.skipTurns > 0`, susutkan 1 dan maklumkan enjin untuk terus lompat
   * ke pemain aktif seterusnya (pemain tetap layak kutip sewa sepanjang rehat).
   */
  function consumeSkipTurnIfAny(player) {
    if (!player || player.bankrupt) return { skipped: false, remainingSkips: 0 };
    ensurePlayerKat4Fields(player);
    if (player.skipTurns > 0) {
      player.skipTurns -= 1;
      return {
        skipped: true,
        remainingSkips: player.skipTurns,
        message: `⏭️ ${player.name} melangkau giliran ini (Tutup Operasi Zon Bencana #36). Giliran berpindah ke pemain seterusnya.`
      };
    }
    return { skipped: false, remainingSkips: 0 };
  }

  // ==========================================================================
  // 5. ENJIN PENJARA (#20 & #60) — KADAR BAHARU RM800 / RM1,600 & DADU D12
  // ==========================================================================

  /**
   * Hantar pemain terus masuk ke Penjara (#20) tanpa melalui MULA / #40.
   * Digunakan untuk #60 Ke Penjara, 3× double berturut-turut, Kad Keputusan #11/#14, & E01/E11.
   */
  function sendPlayerToJail(state, playerId, { reason = 'Masuk Penjara' } = {}) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      ensurePlayerKat4Fields(player);

      player.pos = CONFIG.JAIL_TILE_IDX;
      player.inJail = true;
      state.doubleStreak = 0;
      state.jailAttempts = 0;

      return {
        ok: true,
        status: 'JAILED',
        tileIdx: CONFIG.JAIL_TILE_IDX,
        endTurn: true,
        message: `⛓️ ${player.name} terus dihantar masuk PENJARA (#20) — ${reason}. Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Pilihan Penjara 1: Bayar terus RM800 (100% masuk Peti Jackpot).
   * Bebas serta-merta & terus TAMAT GILIRAN (peraturan Penjara v1.1–v2.0).
   */
  function payJailDirect(state, playerId) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      if (!player.inJail) return { ok: false, reason: 'Pemain tidak berada dalam Penjara.' };
      if ((state.jailAttempts || 0) > 0) {
        return { ok: false, reason: 'Anda sudah memulakan cubaan baling double — sila habiskan 3 cubaan.' };
      }
      if (player.cash < CONFIG.JAIL_PAY_DIRECT) {
        return { ok: false, reason: `Tunai tidak mencukupi (Perlukan RM${CONFIG.JAIL_PAY_DIRECT}).` };
      }

      player.cash -= CONFIG.JAIL_PAY_DIRECT;
      const petiRes = depositToPeti(state, CONFIG.JAIL_PAY_DIRECT, 'Denda Keluar Penjara (#20)');
      player.inJail = false;
      state.jailAttempts = 0;

      return {
        ok: true,
        status: 'FREED_PAID',
        paid: CONFIG.JAIL_PAY_DIRECT,
        toPeti: true,
        petiTotal: petiRes.newTotal,
        endTurn: true, // Giliran Penjara khusus untuk keluar sahaja
        message: `🗝️ ${player.name} membayar denda RM${CONFIG.JAIL_PAY_DIRECT} (→ Peti) dan bebas dari Penjara! Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Pilihan Penjara 2: Guna Kad Simpanan E07 (Kad Bebas Penjara VIP — RM0).
   * Berintegrasi dengan Modul Kat. 3 jika tersedia. Bebas & terus TAMAT GILIRAN.
   */
  function useJailFreeCard(state, playerId) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      if (!player.inJail) return { ok: false, reason: 'Pemain tidak berada dalam Penjara.' };
      if ((state.jailAttempts || 0) > 0) {
        return { ok: false, reason: 'Kad E07 hanya boleh digunakan sebelum memulakan balingan cubaan.' };
      }

      if (global.SaidinaKat3 && typeof global.SaidinaKat3.useJailFreeCard === 'function') {
        const res = global.SaidinaKat3.useJailFreeCard(player);
        if (res.ok) state.jailAttempts = 0;
        return res;
      }

      if (!player.cards || (player.cards.jailFree || 0) <= 0) {
        return { ok: false, reason: 'Anda tidak memiliki Kad Bebas Penjara VIP (E07).' };
      }
      player.cards.jailFree -= 1;
      player.inJail = false;
      state.jailAttempts = 0;
      return {
        ok: true,
        status: 'FREED_CARD',
        paid: 0,
        remainingCards: player.cards.jailFree,
        endTurn: true,
        message: `🗝️ ${player.name} menggunakan Kad Bebas Penjara VIP (E07) — bebas percuma (jimat RM${CONFIG.JAIL_PAY_DIRECT})! Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Pilihan Penjara 3: Cuba baling 2× D12 sehingga habis 3 cubaan dalam giliran sama.
   *  - Jika dapat DOUBLE: bebas percuma (RM0) & terus TAMAT GILIRAN.
   *  - Jika cubaan 1 atau 2 gagal: kekal dalam fasa JAIL, wajib habiskan baki cubaan.
   *  - Jika cubaan ke-3 gagal: wajib bayar RM1,600 (→ Peti Jackpot), bebas & TAMAT GILIRAN
   *    (jika tunai < RM1,600, masuk fasa Selesai Hutang `DEBT_REQUIRED`).
   * Parameter `forcedDice` ([d1, d2]) disediakan untuk ujian atau sinkronisasi dadu luaran.
   */
  function attemptJailDoubleRoll(state, playerId, forcedDice = null) {
    try {
      const player = state.players[playerId];
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      if (!player.inJail) return { ok: false, reason: 'Pemain tidak berada dalam Penjara.' };

      const d1 = Array.isArray(forcedDice) ? forcedDice[0] : (Math.floor(Math.random() * CONFIG.DICE_SIDES) + 1);
      const d2 = Array.isArray(forcedDice) ? forcedDice[1] : (Math.floor(Math.random() * CONFIG.DICE_SIDES) + 1);
      const isDouble = d1 === d2;

      state.lastDice = [d1, d2];
      state.jailAttempts = (state.jailAttempts || 0) + 1;

      if (isDouble) {
        player.inJail = false;
        const usedAttempts = state.jailAttempts;
        state.jailAttempts = 0;
        return {
          ok: true,
          status: 'FREED_DOUBLE',
          dice: [d1, d2],
          attemptNo: usedAttempts,
          paid: 0,
          endTurn: true,
          message: `🎲 ${player.name} dapat DOUBLE (${d1}+${d2}) pada cubaan #${usedAttempts} dan BEBAS percuma! Giliran tamat.`
        };
      }

      // Masih ada baki cubaan (cubaan ke-1 atau ke-2)
      if (state.jailAttempts < CONFIG.JAIL_MAX_ATTEMPTS) {
        const remaining = CONFIG.JAIL_MAX_ATTEMPTS - state.jailAttempts;
        return {
          ok: true,
          status: 'RETRY_REQUIRED',
          dice: [d1, d2],
          attemptNo: state.jailAttempts,
          remainingAttempts: remaining,
          endTurn: false,
          nextPhase: 'JAIL',
          message: `⛓️ Cubaan #${state.jailAttempts}/3 (${d1}+${d2}) gagal. Sila habiskan baki ${remaining} cubaan.`
        };
      }

      // Gagal ketiga-tiga cubaan → wajib bayar RM1,600 ke Peti Jackpot & bebas
      state.jailAttempts = 0;
      if (player.cash < CONFIG.JAIL_PAY_FAIL_3X) {
        return {
          ok: true,
          status: 'DEBT_REQUIRED',
          dice: [d1, d2],
          attemptNo: CONFIG.JAIL_MAX_ATTEMPTS,
          debt: {
            amount: CONFIG.JAIL_PAY_FAIL_3X,
            toPlayerId: null,
            toPeti: true,
            reason: `Denda Penjara — Gagal 3× Baling Double (RM${CONFIG.JAIL_PAY_FAIL_3X})`,
            nextPhase: 'AUTO_END_TURN',
            releaseFromJailOnPaid: true
          },
          message: `⛓️ ${player.name} gagal 3× cubaan (${d1}+${d2})! Tunai tidak cukup untuk RM${CONFIG.JAIL_PAY_FAIL_3X} — masuk Selesai Hutang.`
        };
      }

      player.cash -= CONFIG.JAIL_PAY_FAIL_3X;
      const petiRes = depositToPeti(state, CONFIG.JAIL_PAY_FAIL_3X, 'Denda Penjara (Gagal 3× Double)');
      player.inJail = false;

      return {
        ok: true,
        status: 'FREED_PENALTY_3X',
        dice: [d1, d2],
        attemptNo: CONFIG.JAIL_MAX_ATTEMPTS,
        paid: CONFIG.JAIL_PAY_FAIL_3X,
        toPeti: true,
        petiTotal: petiRes.newTotal,
        endTurn: true,
        message: `⛓️ ${player.name} gagal 3× cubaan (${d1}+${d2})! Bayar denda RM${CONFIG.JAIL_PAY_FAIL_3X} (→ Peti) dan bebas. Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Pulangkan senarai pilihan tindakan Penjara yang tersedia untuk UI.
   */
  function getJailOptions(state, playerId) {
    const player = state.players[playerId];
    if (!player || !player.inJail) return null;
    const attempts = state.jailAttempts || 0;
    const remaining = Math.max(0, CONFIG.JAIL_MAX_ATTEMPTS - attempts);
    const hasE07 = Boolean(player.cards && player.cards.jailFree > 0);
    return {
      canUseE07: hasE07 && attempts === 0,
      canPayDirect: attempts === 0 && player.cash >= CONFIG.JAIL_PAY_DIRECT,
      directCost: CONFIG.JAIL_PAY_DIRECT,
      fail3xCost: CONFIG.JAIL_PAY_FAIL_3X,
      attemptsUsed: attempts,
      remainingAttempts: remaining,
      canRollDouble: remaining > 0
    };
  }

  /** Reset status Penjara & skipTurns pemain apabila mengisytihar bankrap. */
  function clearPlayerKat4OnBankrupt(player) {
    if (!player) return;
    player.inJail = false;
    player.skipTurns = 0;
  }

  // ==========================================================================
  // 6. UJIAN KENDALIAN PANTAS (SELF-TEST) UNTUK PENGESAHAN DI CONSOLE
  // ==========================================================================
  function runSelfTest() {
    const testState = {
      players: [
        { id: 0, name: 'Ujian P1', pos: 0, cash: 20000, round: 1, inJail: false, skipTurns: 0, bankrupt: false, cards: { rentShield: 0, jailFree: 1 }, activeGlobalEvent: 'E20' },
        { id: 1, name: 'Ujian P2', pos: 0, cash: 25000, round: 2, inJail: false, skipTurns: 0, bankrupt: false, cards: { rentShield: 0, jailFree: 0 }, activeGlobalEvent: 'E20' }
      ],
      props: {
        1: { owner: 1, houses: 2, hotel: false },
        2: { owner: 1, houses: 0, hotel: true }
      },
      petiJackpot: 0,
      jailAttempts: 0,
      doubleStreak: 0
    };

    const [p1, p2] = testState.players;

    // 1) Pusingan 1 bebas cukai (#4) & balingan double bebas cukai (#14)
    const p1Skip = resolveKat4Landing(testState, 0, 4);
    const dblSkip = resolveKat4Landing(testState, 1, 14, { isDouble: true });

    // 2) Cukai Pendapatan (#4 = RM1,400), Saman JPJ (#14 = RM300), Cukai Taksiran (#66 = RM700)
    //    (P2 ada E20 aktif — pastikan TIADA gandaan 2× berlaku!)
    const rIncome = resolveKat4Landing(testState, 1, 4);
    const rJpj = resolveKat4Landing(testState, 1, 14);
    const rAssess = resolveKat4Landing(testState, 1, 66);

    // 3) Audit LHDN (#54): P2 (2 rumah + 1 hotel) = 500 + 1000 = RM1,500; P1 (P2, 0 bangunan) = RM0
    const rAuditP2 = resolveKat4Landing(testState, 1, 54);
    p1.round = 2;
    const rAuditP1 = resolveKat4Landing(testState, 0, 54);

    // 4) Cukai Jutawan (#74): semak 3 kes contoh dokumen (RM10k->500, RM25k->1250, RM4k->400)
    const m10k = calculateMillionaireTax(10000).amount === 500;
    const m25k = calculateMillionaireTax(25000).amount === 1250;
    const m4k = calculateMillionaireTax(4000).amount === 400;

    // 5) Zon Bencana (#36): pilihan 'skip' tambah 1 skipTurn & dimakan pada giliran seterusnya
    const rDisPrompt = resolveKat4Landing(testState, 0, 36);
    const rDisSkip = resolveDisasterChoice(testState, 0, 'skip');
    const rConsume = consumeSkipTurnIfAny(p1);

    // 6) Penjara (#60 -> #20): E07 untuk P1, dan gagal 3× double (RM1,600) untuk P2
    sendPlayerToJail(testState, 0, { reason: 'Ujian E07' });
    const rE07 = useJailFreeCard(testState, 0);

    sendPlayerToJail(testState, 1, { reason: 'Ujian 3× gagal' });
    const j1 = attemptJailDoubleRoll(testState, 1, [3, 9]);
    const j2 = attemptJailDoubleRoll(testState, 1, [4, 11]);
    const j3 = attemptJailDoubleRoll(testState, 1, [1, 12]);

    // Jumlah Peti sepatutnya: 1400 + 300 + 700 + 1500 + 1600 = 5500
    const expectedPeti = 1400 + 300 + 700 + 1500 + 1600;

    const checks = {
      p1DanDoubleBebasCukai: p1Skip.status === 'SKIPPED' && dblSkip.status === 'SKIPPED',
      kadarTetapTiadaGandaanGlobal: rIncome.amount === 1400 && rJpj.amount === 300 && rAssess.amount === 700,
      auditLhdnTepatDanBebasJikaKosong: rAuditP2.amount === 1500 && rAuditP1.status === 'EXEMPT' && rAuditP1.amount === 0,
      cukaiJutawan5PeratusMinRM400: m10k && m25k && m4k,
      zonBencanaSkip1Giliran: rDisPrompt.status === 'CHOICE_REQUIRED' && rDisSkip.status === 'SKIP_TURN_APPLIED' && rConsume.skipped === true && p1.skipTurns === 0,
      penjaraE07DanGagal3xRM1600: rE07.ok && !p1.inJail && j1.status === 'RETRY_REQUIRED' && j2.status === 'RETRY_REQUIRED' && j3.status === 'FREED_PENALTY_3X' && j3.paid === 1600,
      aliran100PeratusMasukPetiJackpot: testState.petiJackpot === expectedPeti
    };

    const allPassed = Object.values(checks).every(Boolean);
    return { allPassed, checks, petiTotal: testState.petiJackpot };
  }

  // ==========================================================================
  // 7. EKSPORT MODUL (BROWSER GLOBAL & COMMONJS)
  // ==========================================================================
  const SaidinaKat4 = Object.freeze({
    VERSION: 'Kat4-v2.0',
    CONFIG,
    KAT4_TILES,
    ACTIONABLE_LANDING_INDICES,
    getKat4Tile,
    isKat4ActionTile,
    createPlayerKat4Fields,
    ensurePlayerKat4Fields,
    depositToPeti,
    countPlayerBuildings,
    calculateMillionaireTax,
    calculateLhdnAudit,
    canTriggerKat4Tile,
    chargeTaxToPeti,
    resolveKat4Landing,
    resolveDisasterChoice,
    consumeSkipTurnIfAny,
    sendPlayerToJail,
    payJailDirect,
    useJailFreeCard,
    attemptJailDoubleRoll,
    getJailOptions,
    clearPlayerKat4OnBankrupt,
    runSelfTest
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaidinaKat4;
  } else {
    global.SaidinaKat4 = SaidinaKat4;
  }
})(typeof window !== 'undefined' ? window : globalThis);
