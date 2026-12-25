/**
 * ============================================================================
 * SAIDINA EXTREME 20x20 — MODUL KATEGORI 1 (TANAH, GAJI & BANGUNAN)
 * ============================================================================
 * Fail modul kendiri (plug-and-play) untuk:
 *  1. Tetapan kewangan asas (Modal RM20,000, Had Tunai RM50,000, Stok 60/24).
 *  2. Data lengkap 40 tapak tanah (14 set warna: 8 set asal + 6 set baharu).
 *  3. Peraturan 2 tapak gaji (#0 MULA +RM2,800 & #40 GAJI 1/2 +RM1,800 / +RM1,400).
 *  4. Enjin beli tanah, kiraan sewa bertingkat, bina rumah (1-4), naik taraf hotel,
 *     jual bangunan 50%, gadai/tebus (+20% faedah tepat), & bankrap pulang ke Bank.
 *
 * Cara sambung dalam index.html (GitHub Pages):
 *   <script src="kat1_tanah_gaji.js"></script>
 *   // Akses melalui objek global: window.SaidinaKat1
 * ============================================================================
 */

(function (global) {
  'use strict';

  // ==========================================================================
  // 1. TETAPAN ASAS EKONOMI & PERATURAN KATEGORI 1
  // ==========================================================================
  const CONFIG = Object.freeze({
    START_CASH: 20000,            // Duit permulaan setiap pemain
    MAX_CASH_ON_HAND: 50000,      // Had maksimum tunai di tangan (elak inflasi)
    BANK_MAX_HOUSES: 60,          // Stok maksimum rumah Bank (papan 20x20)
    BANK_MAX_HOTELS: 24,          // Stok maksimum hotel Bank (papan 20x20)
    SALARY_FULL: 2800,            // Petak #0 MULA (lintas atau mendarat)
    SALARY_HALF: 1800,            // Petak #40 GAJI 1/2 (lintas penuh)
    SPLIT_FINE: 400,              // Tolakan denda bila mendarat tepat #40 (P2+)
    MORTGAGE_RATE: 0.50,          // Gadaian tepat 50% harga beli (kekal nilai RM5)
    MORTGAGE_INTEREST_RATE: 0.20, // Faedah tebus tepat 20% daripada nilai gadaian
    SELL_BUILDING_RATE: 0.50,     // Jual balik rumah/hotel = 50% harga beli seunit
    MAX_HOUSES_PER_TILE: 4        // Maksimum 4 rumah sebelum naik taraf ke Hotel
  });

  // ==========================================================================
  // 2. DATA 14 SET WARNA TANAH (8 SET ASAL + 6 SET BAHARU KATEGORI 1)
  // ==========================================================================
  // Nota: Semua kadar gadaian & faedah mengekalkan ketepatan RM5 tanpa bundar.
  const LAND_SETS = Object.freeze([
    // --- SET 1 (ASAL) ---
    {
      id: 'hijau_muda',
      group: 'Hijau Muda',
      isNewKat1: false,
      color: '#4ade80',
      price: 400,
      mortgage: 200,
      interest: 40,
      landRent: [20, 40],
      buildCost: 400,
      houseRent: [100, 300, 950, 1700],
      hotelRent: 2500,
      tiles: [
        { idx: 1, name: 'KANGAR', road: 'Jalan Kangar' },
        { idx: 2, name: 'BATU PAHAT', road: 'Jalan Rahmat' }
      ]
    },
    // --- SET 2 (BARU KATEGORI 1) ---
    {
      id: 'pekan_warisan',
      group: 'Pekan & Warisan',
      isNewKat1: true,
      color: '#b45309',
      price: 550,
      mortgage: 275,
      interest: 55,
      landRent: [40, 80, 120],
      buildCost: 400,
      houseRent: [170, 480, 1500, 2300],
      hotelRent: 3300,
      tiles: [
        { idx: 6, name: 'MUAR', road: 'Bandar Maharani' },
        { idx: 7, name: 'KLUANG', road: 'Jalan Dato Teoh Siew Khor' },
        { idx: 8, name: 'SG. PETANI', road: 'Jalan Ibrahim' }
      ]
    },
    // --- SET 3 (ASAL) ---
    {
      id: 'kuning',
      group: 'Kuning',
      isNewKat1: false,
      color: '#facc15',
      price: 700,
      mortgage: 350,
      interest: 70,
      landRent: [50, 100, 150],
      buildCost: 400,
      houseRent: [230, 650, 2000, 2900],
      hotelRent: 4000,
      tiles: [
        { idx: 11, name: 'SIBU', road: 'Jalan Central' },
        { idx: 12, name: 'BUTTERWORTH', road: 'Jalan Bagan Luar' },
        { idx: 13, name: 'TAIPING', road: 'Jalan Kota' }
      ]
    },
    // --- SET 4 (ASAL) ---
    {
      id: 'merah_jambu',
      group: 'Merah Jambu',
      isNewKat1: false,
      color: '#b91c5c',
      price: 1000,
      mortgage: 500,
      interest: 100,
      landRent: [70, 140, 210],
      buildCost: 700,
      houseRent: [370, 1100, 3300, 4600],
      hotelRent: 5600,
      tiles: [
        { idx: 17, name: 'SANDAKAN', road: 'Jalan Dua' },
        { idx: 18, name: 'TELUK INTAN', road: 'Jalan Ah Cheong' },
        { idx: 19, name: 'SHAH ALAM', road: 'Persiaran Sultan' }
      ]
    },
    // --- SET 5 (BARU KATEGORI 1) ---
    {
      id: 'borneo_ptimur',
      group: 'Borneo & P.Timur',
      isNewKat1: true,
      color: '#ea580c',
      price: 1150,
      mortgage: 575,
      interest: 115,
      landRent: [90, 180, 270],
      buildCost: 700,
      houseRent: [440, 1250, 3650, 5000],
      hotelRent: 6200,
      tiles: [
        { idx: 21, name: 'MIRI', road: 'Jalan Bendahara' },
        { idx: 22, name: 'TAWAU', road: 'Jalan Dunlop' },
        { idx: 23, name: 'KEMAMAN', road: 'Jalan Sulaimani' }
      ]
    },
    // --- SET 6 (ASAL) ---
    {
      id: 'ungu',
      group: 'Ungu',
      isNewKat1: false,
      color: '#9333ea',
      price: 1300,
      mortgage: 650,
      interest: 130,
      landRent: [100, 200, 300],
      buildCost: 700,
      houseRent: [500, 1400, 4000, 5400],
      hotelRent: 6800,
      tiles: [
        { idx: 27, name: 'KELANG', road: 'Jalan Kapar' },
        { idx: 28, name: 'K. TERENGGANU', road: 'Jalan Tengku Mizan' },
        { idx: 29, name: 'K. KINABALU', road: 'Jalan Gaya' }
      ]
    },
    // --- SET 7 (ASAL) ---
    {
      id: 'biru_muda',
      group: 'Biru Muda',
      isNewKat1: false,
      color: '#38bdf8',
      price: 1600,
      mortgage: 800,
      interest: 160,
      landRent: [130, 260, 390],
      buildCost: 1000,
      houseRent: [650, 1900, 5000, 6200],
      hotelRent: 7500,
      tiles: [
        { idx: 33, name: 'KUCHING', road: 'Jalan Pandungan' },
        { idx: 34, name: 'SEREMBAN', road: 'Jalan Dato Bandar Tunggal' },
        { idx: 35, name: 'ALOR SETAR', road: 'Jalan Langgar' }
      ]
    },
    // --- SET 8 (BARU KATEGORI 1) ---
    {
      id: 'pelancongan_pulau',
      group: 'Pelancongan & Pulau',
      isNewKat1: true,
      color: '#0d9488',
      price: 1750,
      mortgage: 875,
      interest: 175,
      landRent: [140, 280, 420],
      buildCost: 1000,
      houseRent: [720, 2150, 5350, 6550],
      hotelRent: 7850,
      tiles: [
        { idx: 37, name: 'LANGKAWI', road: 'Pantai Cenang' },
        { idx: 38, name: 'PORT DICKSON', road: 'Jalan Pantai' },
        { idx: 39, name: 'CAMERON H.', road: 'Jalan Brinchang' }
      ]
    },
    // --- SET 9 (ASAL) ---
    {
      id: 'biru_tua',
      group: 'Biru Tua',
      isNewKat1: false,
      color: '#0284c7',
      price: 1900,
      mortgage: 950,
      interest: 190,
      landRent: [150, 300, 450],
      buildCost: 1000,
      houseRent: [790, 2400, 5700, 6900],
      hotelRent: 8200,
      tiles: [
        { idx: 42, name: 'KUANTAN', road: 'Jalan Besar' },
        { idx: 43, name: 'KOTA BHARU', road: 'Jalan Temenggong' },
        { idx: 44, name: 'PETALING JAYA', road: 'Jalan Utara' }
      ]
    },
    // --- SET 10 (ASAL) ---
    {
      id: 'kelabu',
      group: 'Kelabu',
      isNewKat1: false,
      color: '#94a3b8',
      price: 2200,
      mortgage: 1100,
      interest: 220,
      landRent: [190, 380, 570],
      buildCost: 1400,
      houseRent: [960, 2900, 6500, 7900],
      hotelRent: 9200,
      tiles: [
        { idx: 48, name: 'B. MELAKA', road: 'Jalan Hang Tuah' },
        { idx: 49, name: 'JOHOR BAHRU', road: 'Jalan Wong Ah Fook' },
        { idx: 51, name: 'IPOH', road: 'Jalan Sultan Iskandar Shah' }
      ]
    },
    // --- SET 11 (BARU KATEGORI 1) ---
    {
      id: 'hab_moden',
      group: 'Hab Moden',
      isNewKat1: true,
      color: '#4f46e5',
      price: 2400,
      mortgage: 1200,
      interest: 240,
      landRent: [230, 460, 690],
      buildCost: 1400,
      houseRent: [1130, 3400, 7650, 9200],
      hotelRent: 10800,
      tiles: [
        { idx: 56, name: 'CYBERJAYA', road: 'Persiaran Multimedia' },
        { idx: 57, name: 'SUBANG JAYA', road: 'Persiaran Kewajipan' },
        { idx: 58, name: 'ISKANDAR P.', road: 'Medini Iskandar' }
      ]
    },
    // --- SET 12 (ASAL) ---
    {
      id: 'kelabu_gelap',
      group: 'Kelabu Gelap',
      isNewKat1: false,
      color: '#334155',
      price: 2600,
      mortgage: 1300,
      interest: 260,
      landRent: [300, 600],
      buildCost: 1400,
      houseRent: [1300, 3900, 8800, 10500],
      hotelRent: 12300,
      tiles: [
        { idx: 61, name: 'GEORGETOWN', road: 'Jalan Penang' },
        { idx: 62, name: 'KUALA LUMPUR', road: 'Jalan Tuanku Abdul Rahman' }
      ]
    },
    // --- SET 13 (BARU KATEGORI 1) ---
    {
      id: 'pusat_korporat',
      group: 'Pusat Korporat',
      isNewKat1: true,
      color: '#be123c',
      price: 3000,
      mortgage: 1500,
      interest: 300,
      landRent: [320, 640, 960],
      buildCost: 1800,
      houseRent: [1550, 4600, 10200, 12400],
      hotelRent: 15000,
      tiles: [
        { idx: 67, name: 'PUTRAJAYA', road: 'Persiaran Perdana' },
        { idx: 68, name: 'DAMANSARA', road: 'Damansara Heights' },
        { idx: 69, name: 'MONT KIARA', road: 'Jalan Kiara' }
      ]
    },
    // --- SET 14 (BARU KATEGORI 1 — ELITE) ---
    {
      id: 'zon_mega_elite',
      group: 'Zon Mega Elite',
      isNewKat1: true,
      color: '#ca8a04',
      price: 3600,
      mortgage: 1800,
      interest: 360,
      landRent: [420, 840, 1260],
      buildCost: 2200,
      houseRent: [1900, 5600, 12500, 15500],
      hotelRent: 19000,
      tiles: [
        { idx: 77, name: 'BUKIT BINTANG', road: 'Jalan Bukit Bintang' },
        { idx: 78, name: 'GENTING H.', road: 'Resorts World Genting' },
        { idx: 79, name: 'TRX', road: 'Tun Razak Exchange' }
      ]
    }
  ]);

  // Bina jadual carian pantas (40 petak tanah diindeks ikut nombor petak 0-79)
  const LAND_TILES = [];
  const LAND_BY_IDX = {};
  const GROUP_TO_INDICES = {};

  LAND_SETS.forEach((set) => {
    GROUP_TO_INDICES[set.group] = [];
    set.tiles.forEach((t) => {
      const landObj = Object.freeze({
        idx: t.idx,
        name: t.name,
        road: t.road,
        type: 'land',
        setId: set.id,
        group: set.group,
        isNewKat1: set.isNewKat1,
        color: set.color,
        price: set.price,
        mortgage: set.mortgage,
        interest: set.interest,
        redeemCost: set.mortgage + set.interest,
        landRent: Object.freeze([...set.landRent]),
        buildCost: set.buildCost,
        sellBuildingPrice: Math.floor(set.buildCost * CONFIG.SELL_BUILDING_RATE),
        houseRent: Object.freeze([...set.houseRent]),
        hotelRent: set.hotelRent
      });
      LAND_TILES.push(landObj);
      LAND_BY_IDX[t.idx] = landObj;
      GROUP_TO_INDICES[set.group].push(t.idx);
    });
  });

  // ==========================================================================
  // 3. FUNGSI PEMBANTU DATA & KEADAAN AWAL
  // ==========================================================================

  /** Dapatkan maklumat tanah mengikut nombor petak (pulangkan null jika bukan tanah). */
  function getLandByIdx(tileIdx) {
    return LAND_BY_IDX[tileIdx] || null;
  }

  /** Semak sama ada petak tersebut ialah petak tanah Kategori 1. */
  function isLandTile(tileIdx) {
    return Boolean(LAND_BY_IDX[tileIdx]);
  }

  /** Dapatkan senarai nombor petak dalam kumpulan warna yang sama. */
  function getGroupTileIndices(groupName) {
    return GROUP_TO_INDICES[groupName] ? [...GROUP_TO_INDICES[groupName]] : [];
  }

  /**
   * Jana struktur keadaan awal (`props`) untuk semua 40 tapak tanah.
   * Boleh digabung terus ke dalam `state.props` fail tunjang.
   */
  function createInitialLandStates() {
    const props = {};
    LAND_TILES.forEach((land) => {
      props[land.idx] = {
        owner: null,          // ID pemain pemilik (null = milik Bank / kosong)
        mortgaged: false,     // Status GADAI (kekal milik pemilik selagi belum bankrap)
        houses: 0,            // 0 hingga 4 unit rumah
        hotel: false,         // true = 1 Hotel (4 rumah asal dilepaskan)
        fourHousesRound: 0,   // Nombor pusingan ketika tapak mencapai 4 rumah
        frozenRounds: 0       // Sokongan beku sewa (untuk integrasi Kategori 3 & 5)
      };
    });
    return props;
  }

  /** Semak sama ada pemain memiliki keseluruhan set warna tanah. */
  function ownsFullColorSet(state, playerId, groupName, requireUnmortgaged = true) {
    const indices = GROUP_TO_INDICES[groupName];
    if (!indices || indices.length === 0) return false;
    return indices.every((idx) => {
      const st = state.props[idx];
      if (!st || st.owner !== playerId) return false;
      if (requireUnmortgaged && st.mortgaged) return false;
      return true;
    });
  }

  // ==========================================================================
  // 4. ENJIN KEWANGAN: HAD TUNAI RM50,000 & 2 TAPAK GAJI (#0 & #40)
  // ==========================================================================

  /**
   * Tambah tunai kepada pemain dengan penguatkuasaan had maksimum RM50,000.
   * Lebihan tunai diserap semula ke Bank bagi mengelakkan inflasi.
   */
  function addCashCapped(player, amount) {
    if (!player || amount <= 0) return { received: 0, overflow: 0, newCash: player ? player.cash : 0 };
    const room = Math.max(0, CONFIG.MAX_CASH_ON_HAND - player.cash);
    const received = Math.min(amount, room);
    const overflow = amount - received;
    player.cash += received;
    return { received, overflow, newCash: player.cash };
  }

  /**
   * Peraturan Petak #0 (MULA) — Gaji Penuh RM2,800.
   * Melintasi atau mendarat tepat: terima RM2,800 (+50% = RM4,200 jika acara E19 aktif),
   * dan menaikkan kiraan pusingan pemain (P1 -> P2 membuka kunci jual beli & sewa).
   */
  function processPassStart(state, player, { isFinalStep = false } = {}) {
    try {
      player.round = (player.round || 1) + 1;
      const isDoublePay = player.activeGlobalEvent === 'E19';
      const grossSalary = isDoublePay ? Math.round(CONFIG.SALARY_FULL * 1.5) : CONFIG.SALARY_FULL;
      const credit = addCashCapped(player, grossSalary);

      return {
        ok: true,
        tileIdx: 0,
        isFinalStep,
        newRound: player.round,
        unlockedRound2: player.round === 2,
        grossSalary,
        received: credit.received,
        overflow: credit.overflow,
        bonusE19: isDoublePay,
        message: `${player.name} ${isFinalStep ? 'berhenti di' : 'melintasi'} MULA (#0): +RM${credit.received}${isDoublePay ? ' (Bonus E19 +50%)' : ''} • Pusingan ${player.round}.`
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  /**
   * Peraturan Petak #40 (GAJI 1/2 / DENDA) — Dikemas Kini Kategori 1:
   *  - Melintasi (lepas) #40: terima Gaji 1/2 PENUH (+RM1,800).
   *  - Mendarat tepat #40 (Pusingan 2+): terima RM1,800 tolak RM400 ke Peti = Bersih +RM1,400.
   *  - Mendarat tepat #40 (Pusingan 1): bebas denda, terima penuh +RM1,800.
   */
  function processPassHalfSalary(state, player, { isFinalStep = false, allowSplitFine = true } = {}) {
    try {
      const isDoublePay = player.activeGlobalEvent === 'E19';
      const gross = isDoublePay ? Math.round(CONFIG.SALARY_HALF * 1.5) : CONFIG.SALARY_HALF;
      const applyFine = Boolean(isFinalStep && allowSplitFine && (player.round || 1) >= 2);

      if (applyFine) {
        const net = gross - CONFIG.SPLIT_FINE;
        const credit = addCashCapped(player, net);
        state.petiJackpot = (state.petiJackpot || 0) + CONFIG.SPLIT_FINE;
        return {
          ok: true,
          tileIdx: 40,
          landedWithFine: true,
          grossSalary: gross,
          fineToPeti: CONFIG.SPLIT_FINE,
          netPayable: net,
          received: credit.received,
          overflow: credit.overflow,
          petiTotal: state.petiJackpot,
          message: `${player.name} mendarat di #40: Gaji +RM${gross} - Denda RM${CONFIG.SPLIT_FINE} (→ Peti) = Bersih +RM${credit.received}.`
        };
      }

      const credit = addCashCapped(player, gross);
      return {
        ok: true,
        tileIdx: 40,
        landedWithFine: false,
        grossSalary: gross,
        fineToPeti: 0,
        netPayable: gross,
        received: credit.received,
        overflow: credit.overflow,
        petiTotal: state.petiJackpot || 0,
        message: `${player.name} ${isFinalStep ? 'mendarat di #40 (P1 bebas denda)' : 'melintasi #40'}: Gaji ½ Penuh +RM${credit.received}.`
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  // ==========================================================================
  // 5. ENJIN URUSNIAGA TANAH: BELI, SEWA, BINA RUMAH/HOTEL, GADAI & BANKRAP
  // ==========================================================================

  /**
   * Kira harga bina 1 rumah / 1 hotel semasa (menyokong pengubah Acara Global E17/E20).
   */
  function getEffectiveBuildCost(tileIdx, player = null) {
    const land = getLandByIdx(tileIdx);
    if (!land) return 0;
    if (player && player.activeGlobalEvent === 'E17') return Math.round(land.buildCost * 0.5);
    if (player && player.activeGlobalEvent === 'E20') return Math.round(land.buildCost * 1.5);
    return land.buildCost;
  }

  /**
   * Beli tapak tanah kosong daripada Bank.
   * Syarat: Pusingan >= 2, bukan hasil balingan double, tanah kosong, dan tunai mencukupi.
   */
  function buyLand(state, playerId, tileIdx, { isDouble = false } = {}) {
    try {
      const land = getLandByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!land || !st) return { ok: false, reason: 'Petak bukan tanah yang sah.' };
      if (!player || player.bankrupt) return { ok: false, reason: 'Pemain tidak aktif.' };
      if ((player.round || 1) < 2) return { ok: false, reason: 'Pusingan 1 bebas pembelian tanah.' };
      if (isDouble) return { ok: false, reason: 'Balingan double tidak boleh membeli tanah.' };
      if (st.owner !== null) return { ok: false, reason: 'Tanah sudah dimiliki pemain lain.' };
      if (player.cash < land.price) {
        return { ok: false, reason: `Tunai tidak mencukupi (Perlukan RM${land.price}).` };
      }

      player.cash -= land.price;
      st.owner = playerId;
      st.mortgaged = false;
      st.houses = 0;
      st.hotel = false;
      st.fourHousesRound = 0;

      const completedSet = ownsFullColorSet(state, playerId, land.group, false);
      return {
        ok: true,
        tileIdx,
        pricePaid: land.price,
        completedSet,
        message: `${player.name} membeli ${land.name} (#${tileIdx}) pada harga RM${land.price}.${completedSet ? ` ⭐ Set ${land.group} LENGKAP!` : ''}`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Kira kadar sewa tanah apabila `payerId` mendarat di `tileIdx`.
   * Menguatkuasakan semua pengecualian: Pusingan 1, Double, Gadai, Beku, Pemilik di petak sama.
   */
  function calculateLandRent(state, tileIdx, payerId, { isDouble = false } = {}) {
    const land = getLandByIdx(tileIdx);
    const st = state.props[tileIdx];
    const payer = state.players[payerId];

    if (!land || !st || st.owner === null) {
      return { payable: false, amount: 0, reason: 'Tanah kosong milik Bank' };
    }
    if (st.owner === payerId) {
      return { payable: false, amount: 0, reason: 'Tanah milik sendiri' };
    }
    if (isDouble) {
      return { payable: false, amount: 0, reason: 'Balingan double — bebas sewa' };
    }
    if (payer && (payer.round || 1) < 2) {
      return { payable: false, amount: 0, reason: 'Pusingan 1 — bebas sewa' };
    }
    if (st.mortgaged) {
      return { payable: false, amount: 0, reason: 'Tanah sedang DIGADAI — tiada sewa' };
    }
    if (st.frozenRounds > 0) {
      return { payable: false, amount: 0, reason: `Tanah DIBEKUKAN (${st.frozenRounds} pusingan)` };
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

    // Kira kadar asas (Hotel > Rumah 1-4 > Tanah Kosong ikut bilangan set warna dimiliki)
    let baseRent = 0;
    let reason = '';

    if (st.hotel) {
      baseRent = land.hotelRent;
      reason = '🏨 1 Hotel';
    } else if (st.houses > 0) {
      baseRent = land.houseRent[st.houses - 1];
      reason = `🏠 ${st.houses} Rumah`;
    } else {
      const groupIndices = GROUP_TO_INDICES[land.group];
      const ownedActive = groupIndices.filter((idx) => {
        const gSt = state.props[idx];
        return gSt && gSt.owner === owner.id && !gSt.mortgaged;
      }).length;
      const rentIdx = Math.max(0, Math.min(ownedActive - 1, land.landRent.length - 1));
      baseRent = land.landRent[rentIdx];
      reason = `Tanah Kosong (${ownedActive}/${groupIndices.length} set ${land.group})`;
    }

    // Sokongan pengubah Acara Pasaran Global (Kategori 3)
    if (payer && payer.activeGlobalEvent === 'E18') {
      return { payable: false, amount: 0, ownerId: owner.id, reason: `${reason} • 🕊️ Zon Bebas Sewa (RM0)` };
    }
    if (payer && payer.activeGlobalEvent === 'E16') {
      return { payable: true, amount: Math.round(baseRent * 1.5), ownerId: owner.id, reason: `${reason} • 🔥 Booming (×1.5)` };
    }
    if (payer && payer.activeGlobalEvent === 'E17') {
      return { payable: true, amount: Math.round(baseRent * 0.5), ownerId: owner.id, reason: `${reason} • 📉 Krisis (-50%)` };
    }

    return { payable: true, amount: baseRent, ownerId: owner.id, reason };
  }

  /**
   * Semak kelayakan membina rumah (1-4 unit) atau naik taraf Hotel pada tapak sendiri.
   * Syarat:
   *  - Pemain sedang mendarat di tapak sendiri (`player.pos === tileIdx`).
   *  - Lengkap 1 set warna & tiada tanah digadai dalam set tersebut.
   *  - Hotel: Tapak INI sahaja perlu lengkap 4 rumah dari pusingan sebelumnya (`player.round > st.fourHousesRound`).
   */
  function canBuildOrUpgrade(state, playerId, tileIdx) {
    const land = getLandByIdx(tileIdx);
    const player = state.players[playerId];
    const st = state.props[tileIdx];

    if (!land || !st || !player) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Tapak tidak sah.' };
    }
    if (st.owner !== playerId) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Bukan tanah milik anda.' };
    }
    if (player.pos !== tileIdx) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Wajib mendarat di tanah sendiri untuk membina aset.' };
    }
    if (st.mortgaged) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Tanah sedang digadai.' };
    }
    if (!ownsFullColorSet(state, playerId, land.group, true)) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: `Belum lengkap set warna ${land.group} (atau ada tapak digadai).` };
    }
    if (st.hotel) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Tapak sudah dinaik taraf ke Hotel (tahap maksimum).' };
    }

    const unitCost = getEffectiveBuildCost(tileIdx, player);

    // Semak kelayakan naik taraf Hotel (hanya 1 tapak itu sendiri lengkap 4 rumah dari pusingan sebelumnya)
    if (st.houses === CONFIG.MAX_HOUSES_PER_TILE) {
      if ((state.bankHotels || 0) <= 0) {
        return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Stok Hotel Bank telah habis (0/24).' };
      }
      if ((player.round || 1) <= st.fourHousesRound) {
        return {
          canHouse: false,
          canHotel: false,
          maxQty: 0,
          reason: '4 rumah baru disiapkan pada pusingan ini — naik taraf Hotel dibenarkan pada pusingan seterusnya.'
        };
      }
      return { canHouse: false, canHotel: true, maxQty: 1, unitCost, reason: 'Layak naik taraf ke Hotel!' };
    }

    // Semak kelayakan bina 1 hingga 4 rumah sekaligus
    const remainingSlots = CONFIG.MAX_HOUSES_PER_TILE - st.houses;
    const maxQty = Math.min(remainingSlots, state.bankHouses || 0);
    if (maxQty <= 0) {
      return { canHouse: false, canHotel: false, maxQty: 0, reason: 'Stok Rumah Bank telah habis (0/60).' };
    }

    return { canHouse: true, canHotel: false, maxQty, unitCost, reason: `Boleh bina sehingga ${maxQty} unit rumah.` };
  }

  /**
   * Bina 1-4 unit rumah pada tapak sendiri.
   * PERATURAN v1.4: Mengembalikan `endTurn: true` supaya giliran pemain terus tamat selepas bina.
   */
  function buildHouses(state, playerId, tileIdx, qty) {
    try {
      const check = canBuildOrUpgrade(state, playerId, tileIdx);
      if (!check.canHouse) return { ok: false, reason: check.reason };
      if (!Number.isInteger(qty) || qty < 1 || qty > check.maxQty) {
        return { ok: false, reason: `Kuantiti rumah mesti antara 1 hingga ${check.maxQty}.` };
      }

      const player = state.players[playerId];
      const land = getLandByIdx(tileIdx);
      const st = state.props[tileIdx];
      const totalCost = qty * check.unitCost;

      if (player.cash < totalCost) {
        return { ok: false, reason: `Tunai tidak mencukupi (Perlukan RM${totalCost}).` };
      }

      player.cash -= totalCost;
      st.houses += qty;
      state.bankHouses -= qty;
      if (st.houses === CONFIG.MAX_HOUSES_PER_TILE) {
        st.fourHousesRound = player.round || 1;
      }

      return {
        ok: true,
        tileIdx,
        qtyBuilt: qty,
        totalHouses: st.houses,
        costPaid: totalCost,
        endTurn: true, // Peraturan v1.4: lepas bina terus tamat giliran
        message: `${player.name} membina ${qty} rumah di ${land.name} (RM${totalCost}) — kini 🏠×${st.houses}. Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Naik taraf 4 rumah pada tapak sendiri kepada 1 Hotel.
   * 4 rumah asal dilepaskan kembali ke stok Bank + bayar harga 1 Hotel.
   * PERATURAN v1.4: Mengembalikan `endTurn: true` supaya giliran terus tamat.
   */
  function upgradeToHotel(state, playerId, tileIdx) {
    try {
      const check = canBuildOrUpgrade(state, playerId, tileIdx);
      if (!check.canHotel) return { ok: false, reason: check.reason };

      const player = state.players[playerId];
      const land = getLandByIdx(tileIdx);
      const st = state.props[tileIdx];
      const cost = check.unitCost;

      if (player.cash < cost) {
        return { ok: false, reason: `Tunai tidak mencukupi (Perlukan RM${cost}).` };
      }

      player.cash -= cost;
      st.houses = 0;
      st.hotel = true;
      state.bankHouses = Math.min(CONFIG.BANK_MAX_HOUSES, (state.bankHouses || 0) + CONFIG.MAX_HOUSES_PER_TILE);
      state.bankHotels -= 1;

      return {
        ok: true,
        tileIdx,
        costPaid: cost,
        endTurn: true, // Peraturan v1.4: lepas naik taraf hotel terus tamat giliran
        message: `${player.name} melepaskan 4 rumah & menaik taraf ${land.name} ke 🏨 HOTEL (RM${cost}). Giliran tamat.`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Jual balik 1 unit rumah atau 1 Hotel kepada Bank pada kadar 50% harga beli seunit.
   */
  function sellBuildingHalfPrice(state, playerId, tileIdx) {
    try {
      const land = getLandByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!land || !st || st.owner !== playerId) {
        return { ok: false, reason: 'Bukan tanah milik anda.' };
      }

      const refund = land.sellBuildingPrice; // Tepat 50% daripada harga beli bangunan

      if (st.hotel) {
        st.hotel = false;
        state.bankHotels = Math.min(CONFIG.BANK_MAX_HOTELS, (state.bankHotels || 0) + 1);
        const credit = addCashCapped(player, refund);
        return {
          ok: true,
          soldType: 'hotel',
          refund: credit.received,
          overflow: credit.overflow,
          message: `${player.name} menjual 1 Hotel di ${land.name} (50%) → +RM${credit.received}.`
        };
      }

      if (st.houses > 0) {
        st.houses -= 1;
        state.bankHouses = Math.min(CONFIG.BANK_MAX_HOUSES, (state.bankHouses || 0) + 1);
        if (st.houses < CONFIG.MAX_HOUSES_PER_TILE) st.fourHousesRound = 0;
        const credit = addCashCapped(player, refund);
        return {
          ok: true,
          soldType: 'house',
          remainingHouses: st.houses,
          refund: credit.received,
          overflow: credit.overflow,
          message: `${player.name} menjual 1 rumah di ${land.name} (50%) → +RM${credit.received} (baki 🏠×${st.houses}).`
        };
      }

      return { ok: false, reason: 'Tiada rumah atau hotel pada tapak ini untuk dijual.' };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Gadai tanah kepada Bank untuk mendapatkan tunai (50% harga beli, kekal tepat RM5).
   * PERATURAN v1.4: Selagi pemain belum bankrap, tanah kekal milik pemilik asal (status GADAI).
   */
  function mortgageLand(state, playerId, tileIdx) {
    try {
      const land = getLandByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!land || !st || st.owner !== playerId) return { ok: false, reason: 'Bukan tanah milik anda.' };
      if (st.mortgaged) return { ok: false, reason: 'Tanah ini sudah digadai.' };
      if (st.houses > 0 || st.hotel) {
        return { ok: false, reason: 'Sila jual semua rumah/hotel pada tapak ini sebelum menggadai tanah.' };
      }

      st.mortgaged = true;
      const credit = addCashCapped(player, land.mortgage);
      return {
        ok: true,
        tileIdx,
        mortgageValue: land.mortgage,
        received: credit.received,
        overflow: credit.overflow,
        message: `${player.name} menggadai ${land.name} → terima +RM${credit.received} (kekal milik asal selagi belum bankrap).`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * Tebus semula tanah yang digadai dengan membayar Nilai Gadaian + Faedah 20%.
   */
  function redeemLand(state, playerId, tileIdx) {
    try {
      const land = getLandByIdx(tileIdx);
      const player = state.players[playerId];
      const st = state.props[tileIdx];

      if (!land || !st || st.owner !== playerId) return { ok: false, reason: 'Bukan tanah milik anda.' };
      if (!st.mortgaged) return { ok: false, reason: 'Tanah ini tidak berada dalam status gadai.' };
      if (player.cash < land.redeemCost) {
        return { ok: false, reason: `Tunai tidak mencukupi (Jumlah tebus: RM${land.redeemCost}).` };
      }

      player.cash -= land.redeemCost;
      st.mortgaged = false;
      return {
        ok: true,
        tileIdx,
        redeemPaid: land.redeemCost,
        message: `${player.name} menebus ${land.name} (RM${land.mortgage} + RM${land.interest} faedah 20% = RM${land.redeemCost}).`
      };
    } catch (err) {
      return { ok: false, reason: err.message };
    }
  }

  /**
   * PERATURAN BANKRAP v1.4:
   * Sebaik pemain mengisytihar bankrap, SEMUA tanah milik pemain (aktif & gadai)
   * terus pulang menjadi hak milik Bank (kosong) dan terbuka untuk dibeli pemain lain
   * pada harga beli asal. Aset tidak diserahkan kepada penuntut sewa.
   */
  function releasePlayerLandsToBank(state, playerId) {
    let returnedLands = 0;
    let returnedHouses = 0;
    let returnedHotels = 0;

    LAND_TILES.forEach((land) => {
      const st = state.props[land.idx];
      if (!st || st.owner !== playerId) return;

      if (st.hotel) {
        returnedHotels += 1;
        state.bankHotels = Math.min(CONFIG.BANK_MAX_HOTELS, (state.bankHotels || 0) + 1);
      }
      if (st.houses > 0) {
        returnedHouses += st.houses;
        state.bankHouses = Math.min(CONFIG.BANK_MAX_HOUSES, (state.bankHouses || 0) + st.houses);
      }

      st.owner = null;
      st.mortgaged = false;
      st.houses = 0;
      st.hotel = false;
      st.fourHousesRound = 0;
      st.frozenRounds = 0;
      returnedLands += 1;
    });

    return { returnedLands, returnedHouses, returnedHotels };
  }

  /**
   * Kira nilai kekayaan (Net Worth) khusus bagi tanah & bangunan milik pemain.
   */
  function calculateLandNetWorth(state, playerId) {
    let landCount = 0;
    let landValue = 0;
    let buildingValue = 0;

    LAND_TILES.forEach((land) => {
      const st = state.props[land.idx];
      if (!st || st.owner !== playerId) return;
      landCount += 1;
      landValue += st.mortgaged ? land.mortgage : land.price;
      if (st.hotel) {
        buildingValue += land.buildCost * 5; // 4 rumah + 1 hotel
      } else if (st.houses > 0) {
        buildingValue += land.buildCost * st.houses;
      }
    });

    return { landCount, landValue, buildingValue, subtotal: landValue + buildingValue };
  }

  // ==========================================================================
  // 6. UJIAN KENDALIAN PANTAS (SELF-TEST) UNTUK PENGESAHAN DI CONSOLE
  // ==========================================================================
  function runSelfTest() {
    const testState = {
      players: [
        { id: 0, name: 'Ujian P1', pos: 0, cash: CONFIG.START_CASH, round: 1, inJail: false, bankrupt: false, activeGlobalEvent: null },
        { id: 1, name: 'Ujian P2', pos: 0, cash: CONFIG.START_CASH, round: 2, inJail: false, bankrupt: false, activeGlobalEvent: null }
      ],
      props: createInitialLandStates(),
      bankHouses: CONFIG.BANK_MAX_HOUSES,
      bankHotels: CONFIG.BANK_MAX_HOTELS,
      petiJackpot: 0
    };

    const checks = {
      jumlahSetWarna: LAND_SETS.length === 14,
      jumlahTapakTanah: LAND_TILES.length === 40,
      muarGadaianTepatRM275: getLandByIdx(6).mortgage === 275 && getLandByIdx(6).interest === 55,
      trxSewaHotelRM19000: getLandByIdx(79).hotelRent === 19000,
      lintas40DapatRM1800: processPassHalfSalary(testState, testState.players[1], { isFinalStep: false }).received === 1800,
      mendarat40DapatRM1400DanPeti400: (() => {
        const res = processPassHalfSalary(testState, testState.players[1], { isFinalStep: true });
        return res.received === 1400 && testState.petiJackpot === 400;
      })(),
      mulaNaikP2DapatRM2800: processPassStart(testState, testState.players[0], { isFinalStep: true }).received === 2800
    };

    const allPassed = Object.values(checks).every(Boolean);
    return { allPassed, checks };
  }

  // ==========================================================================
  // 7. EKSPORT MODUL (BROWSER GLOBAL & COMMONJS)
  // ==========================================================================
  const SaidinaKat1 = Object.freeze({
    VERSION: 'Kat1-v2.0',
    CONFIG,
    LAND_SETS,
    LAND_TILES: Object.freeze(LAND_TILES),
    getLandByIdx,
    isLandTile,
    getGroupTileIndices,
    createInitialLandStates,
    ownsFullColorSet,
    addCashCapped,
    processPassStart,
    processPassHalfSalary,
    getEffectiveBuildCost,
    buyLand,
    calculateLandRent,
    canBuildOrUpgrade,
    buildHouses,
    upgradeToHotel,
    sellBuildingHalfPrice,
    mortgageLand,
    redeemLand,
    releasePlayerLandsToBank,
    calculateLandNetWorth,
    runSelfTest
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SaidinaKat1;
  } else {
    global.SaidinaKat1 = SaidinaKat1;
  }
})(typeof window !== 'undefined' ? window : globalThis);
