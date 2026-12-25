const fs = require('fs');
const path = require('path');
fs.rmSync(path.join(__dirname, 'app'), { recursive: true, force: true });
fs.cpSync(path.join(__dirname, '..', 'app'), path.join(__dirname, 'app'), { recursive: true });
