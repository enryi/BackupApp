# BackupMaster 🗄️

App Windows per backup automatici con interfaccia moderna.

## Funzionalità

- **Formati di archivio**: ZIP, TAR.GZ, TAR
- **Livelli di compressione**: Nessuna / Veloce / Normale / Massima
- **Sorgenti**: File singoli e/o cartelle intere (multiple)
- **Destinazione**: Cartella configurabile per ogni job
- **Scheduling**:
  - Manuale (run on demand)
  - All'avvio dell'app
  - A intervallo (ogni N minuti / ore / giorni)
  - Ogni giorno a orario fisso
  - Ogni settimana (giorno + ora)
  - Ogni mese (giorno del mese + ora)
- **Log completo** con stato, durata, dimensione, apertura rapida del file

## Setup e avvio

### Prerequisiti
- Node.js 18+
- npm

### Installazione
```bash
cd backupmaster
npm install
```

### Sviluppo (con hot-reload)
```bash
npm run electron-dev
```

### Build eseguibile Windows (.exe)
```bash
npm run dist
```
Il file installer `.exe` sarà in `dist/`.

## Struttura progetto
```
backupmaster/
├── electron/
│   ├── main.js       # Processo principale Electron (backup, scheduling, IPC)
│   └── preload.js    # Bridge sicuro renderer ↔ main
├── src/
│   ├── App.js        # Router principale React
│   ├── App.css       # Stili globali
│   ├── index.js      # Entry point React
│   ├── components/
│   │   ├── TitleBar.js   # Barra titolo custom con controlli finestra
│   │   └── Sidebar.js    # Navigazione laterale
│   └── pages/
│       ├── Dashboard.js  # Panoramica job + ultimi backup
│       ├── JobEditor.js  # Form crea/modifica job
│       └── Logs.js       # Storico backup con filtri
└── public/
    └── index.html
```

## Note tecniche

- Archivio: libreria `archiver` (stessa qualità di WinRAR per ZIP)
- Scheduling: `node-schedule` con cron expressions
- Persistenza: `electron-store` (config JSON locale)
- Sicurezza: `contextIsolation: true` + preload bridge
