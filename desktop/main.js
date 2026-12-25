const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');

app.whenReady().then(() => {
  // macOS keeps its default menu, otherwise copy and paste shortcuts stop working.
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 1000, height: 760, title: 'Codefox', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
});
app.on('window-all-closed', () => app.quit());
