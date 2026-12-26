const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('qwApp', {
  getVersion: () => ipcRenderer.invoke('qw-app:version'),
});
