import fs from 'fs';

try {
  if (fs.existsSync('nadesiko3-bundle.mjs')) {
    let content = fs.readFileSync('nadesiko3-bundle.mjs', 'utf8');

    // 1. 完全ダミー fs 定義
    const dummyFs = `{ default: { constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1, O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128 }, existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), lstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), fstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {}, rmdirSync: () => {}, realpathSync: Object.assign(() => '', { native: () => '' }), realpath: Object.assign(() => '', { native: () => '' }), promises: { readFile: async () => '', writeFile: async () => {}, realpath: Object.assign(async () => '', { native: async () => '' }) } }, constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1, O_RDONLY: 0, O_WRONLY: 1, O_RDWR: 2, O_CREAT: 64, O_EXCL: 128 }, existsSync: () => false, readFileSync: () => '', writeFileSync: () => {}, statSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), lstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), fstatSync: () => ({ isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }), readdirSync: () => [], mkdirSync: () => {}, unlinkSync: () => {}, rmdirSync: () => {}, realpathSync: Object.assign(() => '', { native: () => '' }), realpath: Object.assign(() => '', { native: () => '' }), promises: { readFile: async () => '', writeFile: async () => {}, realpath: Object.assign(async () => '', { native: async () => '' }) } }`;

    // 2. 完全ダミー child_process 定義
    const dummyChildProcess = `{ default: { exec: () => {}, execSync: () => '', spawn: () => ({ stdout: { on: () => {} }, stderr: { on: () => {} }, on: () => {} }), spawnSync: () => ({ stdout: '', stderr: '', status: 0 }), fork: () => ({ send: () => {}, on: () => {} }), execFile: () => {}, execFileSync: () => '' }, exec: () => {}, execSync: () => '', spawn: () => ({ stdout: { on: () => {} }, stderr: { on: () => {} }, on: () => {} }), spawnSync: () => ({ stdout: '', stderr: '', status: 0 }), fork: () => ({ send: () => {}, on: () => {} }), execFile: () => {}, execFileSync: () => '' }`;

    // 3. 完全ダミー os 定義
    const dummyOs = `{ default: { EOL: '\\n', arch: () => 'x64', platform: () => 'linux', type: () => 'Linux', release: () => '5.10.0', hostname: () => 'worker', homedir: () => '/tmp', tmpdir: () => '/tmp', cpus: () => [{ model: 'V8 Isolate', speed: 2400 }], totalmem: () => 1073741824, freemem: () => 536870912, uptime: () => 3600, userInfo: () => ({ username: 'worker', homedir: '/tmp', shell: null }), networkInterfaces: () => ({}), constants: { signals: {}, errno: {}, priority: {} } }, EOL: '\\n', arch: () => 'x64', platform: () => 'linux', type: () => 'Linux', release: () => '5.10.0', hostname: () => 'worker', homedir: () => '/tmp', tmpdir: () => '/tmp', cpus: () => [{ model: 'V8 Isolate', speed: 2400 }], totalmem: () => 1073741824, freemem: () => 536870912, uptime: () => 3600, userInfo: () => ({ username: 'worker', homedir: '/tmp', shell: null }), networkInterfaces: () => ({}), constants: { signals: {}, errno: {}, priority: {} } }`;

    // 4. 完全ダミー net / tls 定義
    const dummyNet = `{ default: { Socket: function() {}, connect: () => ({ on: () => {} }), createServer: () => ({ listen: () => {}, on: () => {} }) }, Socket: function() {}, connect: () => ({ on: () => {} }), createServer: () => ({ listen: () => {}, on: () => {} }) }`;

    const lines = content.split('\n').map(line => {
      // .native 参照の安全化
      if (line.includes('.native')) {
        line = line.replace(/([a-zA-Z0-9_$.]+)\.native(?!\s*=[^=])/g, '($1 ? $1.native : undefined)');
      }

      // hasOwnProperty の完全安全化
      if (line.includes('.hasOwnProperty(')) {
        line = line.replace(/([a-zA-Z0-9_$.]+)\.hasOwnProperty\(/g, 'Object.prototype.hasOwnProperty.call($1, ');
      }

      // 5. fs / node:fs の置換
      if (line.includes('fs')) {
        line = line.replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);
        line = line.replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?fs['"];?/g, `var $1 = ${dummyFs};`);
        line = line.replace(/__toESM\s*\(\s*(?:__require|require)\s*\(\s*['"](?:node:)?fs['"]\s*\)\s*\)/g, dummyFs);
        line = line.replace(/require\(['"](?:node:)?fs['"]\)/g, dummyFs);
      }

      // 6. child_process / node:child_process の置換
      if (line.includes('child_process')) {
        line = line.replace(/import\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?child_process['"];?/g, `var $1 = ${dummyChildProcess};`);
        line = line.replace(/import\s+\*\s+as\s+([a-zA-Z0-9_$]+)\s+from\s+['"](?:node:)?child_process['"];?/g, `var $1 = ${dummyChildProcess};`);
        line = line.replace(/__toESM\s*\(\
