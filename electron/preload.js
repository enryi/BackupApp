const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close:    () => ipcRenderer.send('window-close'),

  selectPaths:       mode  => ipcRenderer.invoke('dialog:selectPaths', mode),
  selectDestination: ()    => ipcRenderer.invoke('dialog:selectDestination'),

  getJobs:      ()    => ipcRenderer.invoke('store:getJobs'),
  saveJob:      job   => ipcRenderer.invoke('store:saveJob', job),
  deleteJob:    id    => ipcRenderer.invoke('store:deleteJob', id),

  getLogs:      ()    => ipcRenderer.invoke('store:getLogs'),
  clearLogs:    ()    => ipcRenderer.invoke('store:clearLogs'),
  deleteLogs:   ids   => ipcRenderer.invoke('store:deleteLogs', ids),   // new: selective delete

  getSettings:  ()    => ipcRenderer.invoke('store:getSettings'),
  saveSettings: s     => ipcRenderer.invoke('store:saveSettings', s),

  runBackup:        job   => ipcRenderer.invoke('backup:run', job),
  stopBackup:       jobId => ipcRenderer.invoke('backup:stop', jobId),
  resetIncremental: jobId => ipcRenderer.invoke('backup:resetIncremental', jobId),

  onBackupStarted:   cb => ipcRenderer.on('backup:started',   (_, d) => cb(d)),  // new
  onBackupProgress:  cb => ipcRenderer.on('backup:progress',  (_, d) => cb(d)),
  onBackupCompleted: cb => ipcRenderer.on('backup:completed', (_, d) => cb(d)),
  onBackupSkipped:   cb => ipcRenderer.on('backup:skipped',   (_, d) => cb(d)),

  showFile: p => ipcRenderer.send('shell:showFile', p),
});
