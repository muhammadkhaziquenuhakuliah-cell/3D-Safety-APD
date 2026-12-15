export type AppMode = 'presentation' | 'hud';
export type ViewMode = 'ISOMETRIC' | 'X-RAY' | 'SCHEMATIC' | 'CLAIMS';
export type MachineState = 'IDLE' | 'HOLD' | 'CAPTURED' | 'GREEN';

export interface PatentStepSpec {
  label: string;
  value: string;
}

export interface PatentStep {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
  bullets?: string[];
  claims?: string[];
  specs: PatentStepSpec[];
  showSnapshot?: boolean;
  camPos: [number, number, number];
  target: [number, number, number];
  hotspotPos: [number, number, number];
  hotspotLabel: string;
  machineState: MachineState;
}

export const PATENT_STEPS: PatentStep[] = [
  {
    id: 1,
    badge: 'STEP 01 · OVERVIEW PATEN',
    title: 'Smart Safety Monitoring PPE',
    subtitle: 'Usulan Hak Paten · Politeknik Gajah Tunggal, 2026',
    summary:
      'Sistem gerbang akses keselamatan kerja cerdas yang menggabungkan visi komputer YOLOv8 dan sensor taktil pijakan sepatu berbasis Arduino Uno sebagai interlock perangkat keras.',
    bullets: [
      'Deteksi multi-modal: Helm & Rompi (Optik) + Sepatu Safety (Taktil)',
      'Menutup celah spoofing kamera dengan verifikasi pijakan fisik Pin 3',
      'Gerbang turnstile otomatis hanya terbuka saat seluruh APD terverifikasi',
    ],
    specs: [
      { label: 'SUBJEK PATEN', value: 'Hybrid Vision + Tactile Interlock' },
      { label: 'INSTITUSI', value: 'Teknik Elektronika · PGT 2026' },
    ],
    camPos: [7.2, 5.2, 8.2],
    target: [0.4, 1.3, 0.0],
    hotspotPos: [-2.2, 2.5, 0.4],
    hotspotLabel: '1. Overview',
    machineState: 'GREEN',
  },
  {
    id: 2,
    badge: 'STEP 02 · KLAIM 1 & 2 (VISI YOLOv8)',
    title: 'Deteksi Optik Helm & Rompi',
    subtitle: 'Holographic Bounding Box & Anti-Flicker',
    summary:
      'Modul kamera 800×600 menjalankan inferensi YOLOv8 secara real-time untuk mendeteksi Safety_Helmet (0.94) dan Vest (0.92) dengan filter anti-flicker.',
    bullets: [
      'Ambang kepercayaan deteksi: CONF >= 0.50 untuk akurasi tinggi',
      'Toleransi kedipan frame: MISS_LIMIT = 5 frames (anti-flicker)',
      'Jendela stabilisasi HOLD_SECONDS = 10s sebelum akses disetujui',
    ],
    specs: [
      { label: 'DETEKSI HELM', value: 'Safety_Helmet: 0.94' },
      { label: 'DETEKSI ROMPI', value: 'Vest: 0.92 · 5-Frame Smooth' },
    ],
    camPos: [2.4, 2.75, 3.2],
    target: [0.0, 2.05, 0.3],
    hotspotPos: [0.35, 2.45, 0.35],
    hotspotLabel: '2. Visi YOLOv8',
    machineState: 'HOLD',
  },
  {
    id: 3,
    badge: 'STEP 03 · KLAIM 3 (LATCHING SEPATU)',
    title: 'Sensor Matras Pijakan Sepatu',
    subtitle: 'Arduino Pin 3 · INPUT_PULLUP Active-LOW',
    summary:
      'Matras tekanan di lantai mendeteksi pijakan sepatu safety pekerja. Ketika tertekan, Pin 3 tertarik ke LOW dan mengunci status shoes_latched secara persisten.',
    bullets: [
      'Konfigurasi Pin 3: INPUT_PULLUP (normal HIGH, aktif LOW saat diinjak)',
      'Stateful shoes_latched menjaga status sepatu tetap valid selama siklus',
      'Mencegah gerbang terbuka jika pekerja tidak berdiri di zona verifikasi',
    ],
    specs: [
      { label: 'PIN SENSOR', value: 'Arduino Pin 3 (INPUT_PULLUP)' },
      { label: 'SINYAL AKTIF', value: 'RX: S_ON (LOW / Grounded)' },
    ],
    camPos: [2.8, 1.8, 3.4],
    target: [0.0, 0.25, 0.35],
    hotspotPos: [-0.85, 0.25, 1.15],
    hotspotLabel: '3. Sensor Mat',
    machineState: 'CAPTURED',
  },
  {
    id: 4,
    badge: 'STEP 04 · ARSITEKTUR SERIAL UART',
    title: 'Jembatan Serial Arduino Uno',
    subtitle: 'PySerial Bridge · COM3 · 9600 Baud',
    summary:
      'Unit pemrosesan visi berkomunikasi dua arah dengan mikrokontroler Arduino Uno melalui kabel USB serial menggunakan protokol karakter deterministik.',
    bullets: [
      'Koneksi UART stabil pada port COM3 dengan baud rate 9600 bps',
      'TX dari Python ke Arduino: R (Red/Idle), G (Green/Open), N (Hold)',
      'RX dari Arduino ke Python: S_ON saat sensor pijakan sepatu aktif',
    ],
    specs: [
      { label: 'PROTOKOL', value: 'COM3 · 9600 Baud UART' },
      { label: 'COMMAND SET', value: 'TX: R/G/N | RX: S_ON' },
    ],
    camPos: [3.2, 1.6, 2.8],
    target: [1.85, 0.22, 1.15],
    hotspotPos: [1.45, 0.52, 1.55],
    hotspotLabel: '4. Arduino Uno',
    machineState: 'CAPTURED',
  },
  {
    id: 5,
    badge: 'STEP 05 · AKTUASI PIN 8 & 9',
    title: 'Modul Relay 2-Channel Active-LOW',
    subtitle: 'Hardware Interlock Aktuator Gerbang',
    summary:
      'Modul relay 2-channel mengisolasi sinyal logika 5V Arduino dari beban aktuator gerbang turnstile dan lampu indikator status.',
    bullets: [
      'Pin 8 (Channel 1): Relay Hijau AKTIF (LED Hijau menyala, gerbang buka)',
      'Pin 9 (Channel 2): Relay Merah NON-AKTIF saat akses diberikan',
      'Logika Active-LOW memastikan kondisi fail-safe saat daya terputus',
    ],
    specs: [
      { label: 'PIN 8 (CH1)', value: 'Green Relay ON (Active-LOW)' },
      { label: 'PIN 9 (CH2)', value: 'Red Indicator OFF' },
    ],
    camPos: [3.8, 1.45, 2.1],
    target: [2.65, 0.24, 0.65],
    hotspotPos: [2.95, 0.52, 0.35],
    hotspotLabel: '5. Relay 2-CH',
    machineState: 'GREEN',
  },
  {
    id: 6,
    badge: 'STEP 06 · KLAIM 4 (SIKLUS AKSES 13s)',
    title: 'Gerbang Turnstile & Bukti Audit',
    subtitle: 'State Machine 4-Tahap & Snapshot Otomatis',
    summary:
      'Setelah verifikasi lengkap, penghalang kaca turnstile terbuka selama 13 detik, menyimpan bukti foto otomatis, dan memutar audio panduan.',
    bullets: [
      'Mesin status deterministik: IDLE -> HOLD (10s) -> CAPTURED -> GREEN (13s)',
      'Menyimpan frame bukti otomatis ke captures/APD_2026_12_15_1740.jpg',
      'Memutar feedback suara apd_sudah_lengkap.mp3 [2x] lalu auto-reset ke IDLE',
    ],
    specs: [
      { label: 'DURASI BUKA', value: 'GREEN (13s) Auto-Reset' },
      { label: 'BUKTI AUDIT', value: 'captures/APD_2026_12_15_1740.jpg' },
    ],
    showSnapshot: true,
    camPos: [-3.4, 2.4, 3.6],
    target: [-0.9, 1.25, -0.8],
    hotspotPos: [-1.55, 1.55, -1.15],
    hotspotLabel: '6. Turnstile',
    machineState: 'GREEN',
  },
  {
    id: 7,
    badge: 'STEP 07 · RINGKASAN KLAIM PATEN',
    title: '4 Pokok Klaim Paten Utama',
    subtitle: 'Smart Safety Monitoring PPE · Politeknik Gajah Tunggal',
    summary:
      'Keseluruhan sistem membentuk arsitektur proteksi APD yang andal, anti-spoofing, dan siap diimplementasikan pada gerbang masuk area industri.',
    claims: [
      'Klaim 1: Sistem Interlock Hybrid Visi Komputer (YOLOv8) + Sensor Taktil',
      'Klaim 2: Algoritma Anti-Flicker 5-Frame & Verifikasi Tahan 10 Detik',
      'Klaim 3: Penguncian Status Sepatu (Pin 3 INPUT_PULLUP) Persisten',
      'Klaim 4: Siklus Akses Turnstile 13s dengan Audit Foto & Auto-Reset',
    ],
    specs: [
      { label: 'STATUS USULAN', value: 'PATENT NOVELTY VERIFIED' },
      { label: 'TEKNOLOGI', value: 'YOLOv8 · Arduino · PySerial' },
    ],
    camPos: [7.6, 5.4, 8.6],
    target: [0.3, 1.25, 0.0],
    hotspotPos: [1.1, 2.75, -1.4],
    hotspotLabel: '7. Ringkasan',
    machineState: 'GREEN',
  },
];

export interface MachineStateInfo {
  label: string;
  gateStatus: string;
  icon: 'lock' | 'hourglass_top' | 'sensors' | 'lock_open';
  rxLine: string;
  txLine: string;
  gateOpen: boolean;
  matActive: boolean;
  greenLedOn: boolean;
  redLedOn: boolean;
}

export const MACHINE_STATE_CONFIG: Record<MachineState, MachineStateInfo> = {
  IDLE: {
    label: '1. IDLE (R)',
    gateStatus: 'TURNSTILE GATE: LOCKED (RED)',
    icon: 'lock',
    rxLine: 'RX: IDLE (Pin 3 HIGH)',
    txLine: 'TX: R (Pin 9 Red Relay Active)',
    gateOpen: false,
    matActive: false,
    greenLedOn: false,
    redLedOn: true,
  },
  HOLD: {
    label: '2. HOLD (10s)',
    gateStatus: 'HOLD TIMER: RE-VERIFYING (10s)',
    icon: 'hourglass_top',
    rxLine: 'RX: S_ON (Pin 3 LOW)',
    txLine: 'TX: N (10s Stabilization Hold)',
    gateOpen: false,
    matActive: true,
    greenLedOn: false,
    redLedOn: true,
  },
  CAPTURED: {
    label: '3. CAPTURED (Shoes)',
    gateStatus: 'SHOE SENSOR: LATCHED (S_ON)',
    icon: 'sensors',
    rxLine: 'RX: S_ON (Pin 3 LOW · Latched)',
    txLine: 'TX: N (Evidence Capture Ready)',
    gateOpen: false,
    matActive: true,
    greenLedOn: false,
    redLedOn: true,
  },
  GREEN: {
    label: '4. GREEN (13s)',
    gateStatus: 'TURNSTILE GATE: OPEN (GREEN)',
    icon: 'lock_open',
    rxLine: 'RX: S_ON (Pin 3 LOW)',
    txLine: 'TX: G (Pin 8 Relay Active)',
    gateOpen: true,
    matActive: true,
    greenLedOn: true,
    redLedOn: false,
  },
};

export interface PatentClaim {
  id: number;
  shortTitle: string;
  fullTitle: string;
  description: string;
}

export const PATENT_CLAIMS: PatentClaim[] = [
  {
    id: 1,
    shortTitle: 'Claim 1: Hybrid Vision-Tactile PPE Interlock',
    fullTitle: 'CLAIM 1 · HYBRID VISION-TACTILE INTERLOCK',
    description:
      'Combines optical YOLOv8 upper-PPE inference with a physical Pin 3 pressure-mat shoe sensor before energizing Pin 8 turnstile relay.',
  },
  {
    id: 2,
    shortTitle: 'Claim 2: 5-Frame Miss Limit & 10s Re-Verification',
    fullTitle: 'CLAIM 2 · ANTI-FLICKER & 10s HOLD VERIFICATION',
    description:
      '5-frame miss tolerance prevents false drops; 10-second hold window confirms sustained PPE compliance prior to gate unlock.',
  },
  {
    id: 3,
    shortTitle: 'Claim 3: Stateful Shoe Latching & Auto-Reset',
    fullTitle: 'CLAIM 3 · STATEFUL SHOE LATCHING & AUTO-RESET',
    description:
      'Latches S_ON tactile confirmation and triggers a 13-second green passage timer with automatic reset to IDLE (R).',
  },
];
