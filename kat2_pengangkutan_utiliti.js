/**
 * ============================================================================
 * SAIDINA EXTREME 20x20 — MODUL KATEGORI 2 (PENGANGKUTAN, UTILITI & LADANG)
 * ============================================================================
 * Fail modul kendiri (plug-and-play) untuk:
 *  1. Data lengkap 12 aset bukan tanah:
 *     - 4 Hab Pengangkutan Baru (#10, #30, #50, #70) — RM1,600 | Sewa RM250–RM2,000
 *     - 4 Utiliti Moden (2 Asal + 2 Baru: #3, #26, #53, #71) — RM1,000 | Sewa RM180–RM990
 *     - 4 Ladang Asal (#5, #25, #45, #65) — RM1,400 | Sewa RM180–RM1,400
 *  2. Enjin beli aset, kiraan sewa bertingkat automatik (1–4 unit aktif),
 *     pengecualian P1 / double / gadai / beku / pemilik di petak sama,
 *     serta sokongan pengubah Acara Pasaran Global (E16/E17/E18).
 *  3. Urus gadaian (50%), tebus (+20% faedah), kiraan Net Worth,
 *     data Surat Hakmilik, dan pelepasan aset Bankrap v1.4 (pulang ke Bank).
 *
 * Cara sambung dalam index.html (GitHub Pages):
 *   <script src="kat1_tanah_gaji.js"></script>
 *   <script src="kat2_pengangkutan_utiliti.js"></script>
 *   // Akses melalui objek global: window.SaidinaKat2
 * ============================================================================
 */

(function (global) {
  'use strict';

  // ==========================================================================
  // 1. TETAPAN ASAS KATEGORI 2
  // ==========================================================================
  const CONFIG = Object.freeze({
    MAX_CASH_ON_HAND: 50000,      // Selari dengan had tunai di tangan Kategori 1
    MORTGAGE_RATE: 0.50,          // Gadaian tepat 50% daripada harga beli
    MORTGAGE_INTEREST_RATE: 0.20, // Faedah tebus tepat 20% daripada nilai gadaian
    UTILITY_RENT_STEP: 270        // Kenaikan sekata +RM270 bagi setiap Utiliti Moden
  });

  // ==========================================================================
  // 2. DATA 3 KUMPULAN ASET BUKAN TANAH (12 TAPAK KESELURUHAN)
  // ==========================================================================
  const ASSET_GROUPS = Object.freeze({
    transport: Object.freeze({
      type: 'transport',
      group: 'Hab Pengangkutan',
      color: '#0284c7',
      price: 1600,
      mortgage: 800,
      interest: 160,
      redeemCost: 960,
      rentTable: Object.freeze([250, 500, 1000, 2000]),
      tiles: Object.freeze([
        { idx: 10, name: 'KLIA',        fullName: 'Lapangan Terbang Antarabangsa KL (KLIA)', icon: '✈️', isNewKat2: true },
        { idx: 30, name: 'PEL. KLANG',  fullName: 'Pelabuhan Klang',                         icon: '🚢', isNewKat2: true },
        { idx: 50, name: 'KL SENTRAL',  fullName: 'Stesen Hab KL Sentral',                   icon: '🚆', isNewKat2: true },
        { idx: 70, name: 'L.RAYA PLUS', fullName: 'Lebuhraya Utara-Selatan (PLUS)',          icon: '🛣️', isNewKat2: true }
      ])
    }),

    utility: Object.freeze({
      type: 'utility',
      group: 'Utiliti Moden',
      color: '#ca8a04',
      price: 1000,
      mortgage: 500,
      interest: 100,
      redeemCost: 600,
      // Kenaikan sekata +RM270: 180 -> 450 -> 720 -> 990
      rentTable: Object.freeze([180, 450, 720, 990]),
      tiles: Object.freeze([
        { idx: 3,  name: 'BEKALAN AIR',      fullName: 'Bekalan Air (Water Supply)',           icon: '💧', isNewKat2: false, deedNo: 23 },
        { idx: 26, name: 'RANGKAIAN 5G',     fullName: 'Rangkaian Telekomunikasi 5G',          icon: '📡', isNewKat2: true },
        { idx: 53, name: 'TENAGA SOLAR',     fullName: 'Stesen Jana Kuasa Tenaga Solar',       icon: '☀️', isNewKat2: true },
        { idx: 71, name: 'BEKALAN ELEKTRIK', fullName: 'Bekalan Elektrik (Electricity Supply)',icon: '⚡', isNewKat2: false, deedNo: 24 }
      ])
    }),

    plantation: Object.freeze({
      type: 'plantation',
      group: 'Ladang',
      color: '#16a34a',
      price: 1400,
      mortgage: 700,
      interest: 140,
      redeemCost: 840,
      rentTable: Object.freeze([180, 350, 700, 1400]),
      tiles: Object.freeze([
        { idx: 5,  name: 'LADANG GETAH',  fullName: 'Ladang Getah (Rubber Plantation)',         icon: '🌳', isNewKat2: false, deedNo: 27 },
        { idx: 25, name: 'LADANG KELAPA', fullName: 'Ladang Kelapa (Coconut Plantation)',       icon: '🥥', isNewKat2: false, deedNo: 28 },
        { idx: 45, name: 'LADANG SAWIT',  fullName: 'Ladang Kelapa Sawit (Oil Palm Plantation)',icon: '🌴', isNewKat2: false, deedNo: 25 },
        { idx: 65, name: 'LADANG NENAS',  fullName: 'Ladang Nenas (Pineapple Plantation)',      icon: '🍍', isNewKat2: false, deedNo: 26 }
      ])
    })
  });

  // Bina jadual carian pantas untuk semua 12 aset bukan tanah
  const ASSET_TILES = [];
  const ASSET_BY_IDX = {};
  const TYPE_TO_INDICES = { transport: [], utility: [], plantation: [] };

  Object.values(ASSET_GROUPS).forEach((grp) => {
    grp.tiles.forEach((t) => {
      const assetObj = Object.freeze({
        idx: t.idx,
        name: t.name,
        fullName: t.fullName,
        icon: t.icon,
        type: grp.type,
        group: grp.group,
        color: grp.color,
        isNewKat2: t.isNewKat2,
        deedNo: t.deedNo || null,
        price: grp.price,
        mortgage: grp.mortgage,
        interest: grp.interest,
        redeemCost: grp.redeemCost,
        rentTable: grp.rentTable,
        canBuild: false // Aset Kategori 2 tidak mempunyai pembinaan rumah/hotel
      });
      ASSET_TILES.push(assetObj);
      ASSET_BY_IDX[t.idx] = assetObj;
      TYPE_TO_INDICES[grp.type].push(t.idx);
    });
  });

  // ==========================================================================
  // 3. FUNGSI PEMBANTU DATA, HAD TUNAI & KEADAAN AWAL
  // ==========================================================================

  /**
   * Tambah tunai dengan had RM50,000 (guna SaidinaKat1 jika tersedia untuk konsistensi).
   */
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

  /** Dapatkan maklumat aset Kategori 2 mengikut nombor petak (null jika bukan). */
  function getAssetByIdx(tileIdx) {
    return ASSET_BY_IDX[tileIdx] || null;
  }

  /** Semak sama ada petak tersebut ialah aset Kategori 2 (Pengangkutan/Utiliti/Ladang). */
  function isKat2Tile(tileIdx) {
    return Boolean(ASSET_BY_IDX[tileIdx]);
  }

  /** Dapatkan senarai nombor petak bagi jenis kategori tertentu. */
  function getIndicesByType(type) {
    return TYPE_TO_INDICES[type] ? [...TYPE_TO_INDICES[type]] : [];
  }

  /**
   * Jana struktur keadaan awal (`props`) bagi kesemua 12 tapak Kategori 2.
   * Serasi 100% dengan `state.props` daripada Modul Kategori 1.
   */
  function createInitialAssetStates() {
    const props = {};
    ASSET_TILES.forEach((asset) => {
      props[asset.idx] = {
        owner: null,      // ID pemain pemilik (null = kosong / milik Bank)
        mortgaged: false, // Status GADAI (kekal milik asal selagi belum bankrap)
        houses: 0,        // Sentiasa 0 (tiada rumah/hotel untuk Kategori 2)
        hotel: false,     // Sentiasa false
        frozenRounds: 0   // Sokongan beku sewa (Boikot E03 / Pasaran Gelap)
      };
    });
    return props;
  }

  /**
   * Kira bilangan tapak yang dimiliki oleh pemain dalam kategori tertentu.
   * Secara lalai hanya mengira tapak AKTIF (tidak digadai) untuk pengiraan kadar sewa.
   */
  function countOwnedInType(state, playerId, type, { activeOnly = true } = {}) {
    const indices = TYPE_TO_INDICES[type];
    if (!indices) return 0;
    return indices.filter((idx) => {
      const st = state.props[idx];
      if (!st || st.owner !== playerId) return false;
      if (activeOnly && st.mortgaged) return false;
      return true;
    }).length;
  }

  /** Semak sama ada pemain memegang monopoli penuh (4/4) bagi kategori tersebut. */
  function ownsFullCategory(state, playerId, type, requireUnmortgaged = true) {
    const indices = TYPE_TO_INDICES[type];
    if (!indices || indices.length === 0) return false;
    return countOwnedInType(state, playerId, type, { activeOnly: requireUnmortgaged }) === indices.length;
  }

  /**
   * Ringkasan pegangan Kategori 2 seorang pemain (untuk UI Bancian Aset & Barter).
   */
  function getCategorySummary(state, playerId) {
    const summary = {};
    ['transport', 'utility', 'plantation'].forEach((type) => {
      const grp = ASSET_GROUPS[type];
      const totalOwned = countOwnedInType(state, playerId, type, { activeOnly: false });
      const activeOwned = countOwnedInType(state, playerId, type, { activeOnly: true });
      const currentRent = activeOwned > 0 ? grp.rentTable[activeOwned - 1] : 0;
      summary[type] = {
        group: grp.group,
        totalOwned,
        activeOwned,
        maxUnits: grp.tiles.length,
        isMonopoly: activeOwned === grp.tiles.length,
        currentRent
      };
    });
    return summary;
  }

  // ==========================================================================
  // 4. ENJIN URUSNIAGA: BELI, SEWA BERTINGKAT, GADAI, TEBUS & BANKRAP
  // ==========================================================================

  /**
   * Beli tapak Hab Pengangkutan, Utiliti Moden atau Ladang kosong daripada Bank.
   * Syarat: Pusingan >= 2, bukan hasil balingan double, tapak kosong, dan tunai cukup.
   */
  function buyAsset(state, playerId, tileIdx, { isDouble = false } = {}) {
    try {
      const asset = getAssetByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!asset || !st) return { ok: false, reason: 'Petak bukan aset Kategori 2 yang sah.' };
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      if ((player.round || 1) < 2) return { ok: false, reason: 'Pusingan 1 bebas pembelian aset.' };
      if (isDouble) return { ok: false, reason: 'Balingan double tidak boleh membeli aset.' };
      if (st.owner !== null) return { ok: false, reason: 'Aset ini sudah dimiliki pemain lain.' };
      if (player.cash < asset.price) {
        return { ok: false, reason: `Tunai tidak mencukupi (Perlukan RM${asset.price}).` };
      }

      player.cash -= asset.price;
      st.owner = playerId;
      st.mortgaged = false;
      st.frozenRounds = 0;

      const activeCount = countOwnedInType(state, playerId, asset.type, { activeOnly: true });
      const newRentTier = asset.rentTable[Math.min(activeCount - 1, asset.rentTable.length - 1)];
      const isMonopoly = activeCount === TYPE_TO_INDICES[asset.type].length;

      return {
        ok: true,
        tileIdx,
        type: asset.type,
        pricePaid: asset.price,
        activeCount,
        newRentTier,
        isMonopoly,
        message: `${player.name} membeli ${asset.icon} ${asset.name} (#${tileIdx}) pada harga RM${asset.price} (${activeCount}/4 ${asset.group} • Sewa kini RM${newRentTier}${isMonopoly ? ' • 🏆 MONOPOLI!' : ''}).`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Kira kadar sewa bertingkat (1–4 unit) apabila `payerId` mendarat di `tileIdx`.
   * Menguatkuasakan semua peraturan pengecualian & Acara Pasaran Global (E16/E17/E18).
   */
  function calculateAssetRent(state, tileIdx, payerId, { isDouble = false } = {}) {
    const asset = getAssetByIdx(tileIdx);
    const st = state.props[tileIdx];
    const payer = state.players[payerId];

    if (!asset || !st || st.owner === null) {
      return { payable: false, amount: 0, reason: 'Tapak kosong milik Bank' };
    }
    if (st.owner === payerId) {
      return { payable: false, amount: 0, reason: 'Aset milik sendiri' };
    }
    if (isDouble) {
      return { payable: false, amount: 0, reason: 'Balingan double — bebas sewa' };
    }
    if (payer && (payer.round || 1) < 2) {
      return { payable: false, amount: 0, reason: 'Pusingan 1 — bebas sewa' };
    }
    if (st.mortgaged) {
      return { payable: false, amount: 0, reason: 'Aset sedang DIGADAI — tiada sewa' };
    }
    if (st.frozenRounds > 0) {
      return { payable: false, amount: 0, reason: `Aset DIBEKUKAN (${st.frozenRounds} pusingan)` };
    }

    const owner = state.players[st.owner];
    if (!owner || owner.bankrupt) {
      return { payable: false, amount: 0, reason: 'Pemilik tidak aktif' };
    }

    // Peraturan khas: Jika pemilik berada di petak yang sama, sewa dikecualikan
    if (owner.pos === tileIdx && !owner.inJail) {
      return {
        payable: false,
        amount: 0,
        ownerId: owner.id,
        reason: `Pemilik (${owner.name}) berada di petak sama — sewa dikecualikan`
      };
    }

    // Kira kadar asas berdasarkan bilangan aset aktif kategori sama dimiliki pemilik
    const activeCount = countOwnedInType(state, owner.id, asset.type, { activeOnly: true });
    const tierIdx = Math.max(0, Math.min(activeCount - 1, asset.rentTable.length - 1));
    const baseRent = asset.rentTable[tierIdx];
    const baseReason = `${activeCount}/4 ${asset.group} Aktif${activeCount === 4 ? ' (Monopoli)' : ''}`;

    // Pengubah Acara Pasaran Global (Kategori 3)
    if (payer && payer.activeGlobalEvent === 'E18') {
      return { payable: false, amount: 0, ownerId: owner.id, baseRent, activeCount, reason: `${baseReason} • 🕊️ Zon Bebas Sewa (RM0)` };
    }
    if (payer && payer.activeGlobalEvent === 'E16') {
      return { payable: true, amount: Math.round(baseRent * 1.5), ownerId: owner.id, baseRent, activeCount, reason: `${baseReason} • 🔥 Booming (×1.5)` };
    }
    if (payer && payer.activeGlobalEvent === 'E17') {
      return { payable: true, amount: Math.round(baseRent * 0.5), ownerId: owner.id, baseRent, activeCount, reason: `${baseReason} • 📉 Krisis (-50%)` };
    }

    return { payable: true, amount: baseRent, ownerId: owner.id, baseRent, activeCount, reason: baseReason };
  }

  /**
   * Gadai aset Kategori 2 kepada Bank (50% harga beli).
   * Kekal milik pemilik asal selagi belum mengisytihar bankrap.
   */
  function mortgageAsset(state, playerId, tileIdx) {
    try {
      const asset = getAssetByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!asset || !st || st.owner !== playerId) return { ok: false, reason: 'Bukan aset milik anda.' };
      if (st.mortgaged) return { ok: false, reason: 'Aset ini sudah digadai.' };

      st.mortgaged = true;
      const credit = addCashCapped(player, asset.mortgage);
      return {
        ok: true,
        tileIdx,
        mortgageValue: asset.mortgage,
        received: credit.received,
        overflow: credit.overflow,
        message: `${player.name} menggadai ${asset.icon} ${asset.name} → terima +RM${credit.received} (tebus: RM${asset.redeemCost}).`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Tebus semula aset Kategori 2 yang digadai (Nilai Gadaian + Faedah 20%).
   */
  function redeemAsset(state, playerId, tileIdx) {
    try {
      const asset = getAssetByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!asset || !st || st.owner !== playerId) return { ok: false, reason: 'Bukan aset milik anda.' };
      if (!st.mortgaged) return { ok: false, reason: 'Aset ini tidak berada dalam status gadai.' };
      if (player.cash < asset.redeemCost) {
        return { ok: false, reason: `Tunai tidak mencukupi (Jumlah tebus: RM${asset.redeemCost}).` };
      }

      player.cash -= asset.redeemCost;
      st.mortgaged = false;
      return {
        ok: true,
        tileIdx,
        redeemPaid: asset.redeemCost,
        message: `${player.name} menebus ${asset.icon} ${asset.name} (RM${asset.mortgage} + RM${asset.interest} faedah 20% = RM${asset.redeemCost}).`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * PERATURAN BANKRAP v1.4:
   * Sebaik pemain bankrap, kesemua aset Kategori 2 miliknya (aktif & gadai)
   * pulang terus ke Bank menjadi kosong dan terbuka untuk dibeli semula.
   */
  function releasePlayerAssetsToBank(state, playerId) {
    let returnedCount = 0;
    ASSET_TILES.forEach((asset) => {
      const st = state.props[asset.idx];
      if (!st || st.owner !== playerId) return;
      st.owner = null;
      st.mortgaged = false;
      st.frozenRounds = 0;
      returnedCount += 1;
    });
    return { returnedCount };
  }

  /**
   * Kira jumlah nilai kekayaan (Net Worth) khusus bagi aset Kategori 2 milik pemain.
   */
  function calculateAssetNetWorth(state, playerId) {
    let count = 0;
    let totalValue = 0;

    ASSET_TILES.forEach((asset) => {
      const st = state.props[asset.idx];
      if (!st || st.owner !== playerId) return;
      count += 1;
      totalValue += st.mortgaged ? asset.mortgage : asset.price;
    });

    return { count, totalValue };
  }

  /**
   * Pulangkan butiran lengkap Surat Hakmilik (untuk paparan popup klik petak).
   */
  function getDeedSummary(tileIdx) {
    const asset = getAssetByIdx(tileIdx);
    if (!asset) return null;
    return {
      idx: asset.idx,
      name: asset.name,
      fullName: asset.fullName,
      icon: asset.icon,
      group: asset.group,
      color: asset.color,
      price: asset.price,
      mortgage: asset.mortgage,
      interest: asset.interest,
      redeemCost: asset.redeemCost,
      tiers: asset.rentTable.map((rent, i) => ({
        units: i + 1,
        label: `Miliki ${i + 1} ${asset.group}`,
        rent
      }))
    };
  }

  // ==========================================================================
  // 5. UJIAN KENDALIAN PANTAS (SELF-TEST) UNTUK PENGESAHAN DI CONSOLE
  // ==========================================================================
  function runSelfTest() {
    const testState = {
      players: [
        { id: 0, name: 'Ujian P1', pos: 0, cash: 20000, round: 2, inJail: false, bankrupt: false, activeGlobalEvent: null },
        { id: 1, name: 'Ujian P2', pos: 10, cash: 20000, round: 2, inJail: false, bankrupt: false, activeGlobalEvent: null }
      ],
      props: createInitialAssetStates()
    };

    // Beli 4 Utiliti untuk sahkan tangga sewa +RM270 (180 -> 450 -> 720 -> 990)
    const u1 = buyAsset(testState, 0, 3);
    const u2 = buyAsset(testState, 0, 26);
    const u3 = buyAsset(testState, 0, 53);
    const u4 = buyAsset(testState, 0, 71);
    const utilMonopolyRent = calculateAssetRent(testState, 71, 1);

    // Beli 2 Hab Pengangkutan (#10 & #30) -> sewa sepatutnya RM500
    buyAsset(testState, 0, 10);
    buyAsset(testState, 0, 30);
    const transportRent2 = calculateAssetRent(testState, 10, 1);

    // Pindah pemilik (P1) ke petak #10 -> sewa dikecualikan sebab pemilik di petak sama
    testState.players[0].pos = 10;
    const sameTileExempt = calculateAssetRent(testState, 10, 1);

    const checks = {
      jumlahAsetKat2Tepat12: ASSET_TILES.length === 12,
      empatHabEmpatUtilitiEmpatLadang:
        TYPE_TO_INDICES.transport.length === 4 &&
        TYPE_TO_INDICES.utility.length === 4 &&
        TYPE_TO_INDICES.plantation.length === 4,
      utilitiKenaikanSekataRM270:
        u1.newRentTier === 180 &&
        u2.newRentTier === 450 &&
        u3.newRentTier === 720 &&
        u4.newRentTier === 990 &&
        utilMonopolyRent.amount === 990,
      habPengangkutanDuaUnitRM500: transportRent2.amount === 500,
      pemilikDiPetakSamaBebasSewa: sameTileExempt.payable === false && sameTileExempt.amount === 0,
      ladangGadaianDanTebusTepat: getAssetByIdx(5).mortgage === 700 && getAssetByIdx(5).redeemCost === 840
    };

    const allPassed = Object.values(checks).every(Boolean);
    return { allPassed, checks };
  }

  // ==========================================================================
  // 6. EKSPORT MODUL (BROWSER GLOBAL & COMMONJS)
  // ==========================================================================
  const SaidinaKat2 = Object.freeze({
    VERSION: 'Kat2-v2.0',
    CONFIG,
    ASSET_GROUPS,
    ASSET_TILES: Object.freeze(ASSET_TILES),
    getAssetByIdx,
    isKat2Tile,
    getIndicesByType,
    createInitialAssetStates,
    countOwnedInType,
    ownsFullCategory,
    getCategorySummary,
    buyAsset,
    calculateAssetRent,
    mortgageAsset,
    redeemAsset,
    releasePlayerAssetsToBank,
    calculateAssetNetWorth,
    getDeedSummary,
    runSelfTest
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaidinaKat2;
  } else {
    global.SaidinaKat2 = SaidinaKat2;
  }
})(typeof window !== 'undefined' ? window : globalThis);
