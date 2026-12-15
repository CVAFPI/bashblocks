// Core built-in block definitions and Bash output compiler
window.BlocksCore = (() => {
  const registry = new Map();

  function registerBlock(def) {
    registry.set(def.type, def);
  }

  function getBlock(type) {
    return registry.get(type);
  }

  function getAllBlocks() {
    return Array.from(registry.values());
  }

  function shellQuote(val) {
    const s = String(val ?? '');
    return "'" + s.replace(/'/g, "'\\''") + "'";
  }

  function normalizeDir(raw) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed || trimmed === '/') return '/';
    return trimmed.endsWith('/') ? trimmed : trimmed + '/';
  }

  function isIntegerInRange(raw, max) {
    const value = String(raw ?? '');
    return /^\d+$/.test(value) && value.length <= String(max).length && Number(value) <= max;
  }

  // Built-in: Command (text holder for command/verb)
  registerBlock({
    type: 'command',
    label: 'Command',
    color: '#1f6feb',
    isMod: false,
    defaultData: () => ({ cmd: '' }),
    fields: [
      { key: 'cmd', label: 'Command', type: 'text', placeholder: 'e.g. ls' }
    ],
    renderText(block) {
      return String(block.data.cmd || '').trim();
    }
  });

  // Built-in: Directory (automatically ensures trailing /)
  registerBlock({
    type: 'text',
    label: 'Text / Flag',
    color: '#46566b',
    isMod: false,
    defaultData: () => ({ text: '' }),
    fields: [
      { key: 'text', label: 'Text or flag', type: 'text', placeholder: 'e.g. -la or hello world' }
    ],
    renderText(block) {
      const value = String(block.data.text || '');
      return value ? shellQuote(value) : '';
    }
  });

  registerBlock({
    type: 'variable',
    label: 'Shell Variable',
    color: '#59636e',
    isMod: false,
    defaultData: () => ({ name: '' }),
    fields: [
      { key: 'name', label: 'Variable name', type: 'text', placeholder: 'e.g. HOME' }
    ],
    renderText(block) {
      const name = String(block.data.name || '').trim();
      return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name) ? `"$${name}"` : '';
    }
  });

  registerBlock({
    type: 'number',
    label: 'Number',
    color: '#59636e',
    isMod: false,
    defaultData: () => ({ value: '' }),
    fields: [
      { key: 'value', label: 'Number', type: 'text', placeholder: 'e.g. 42' }
    ],
    renderText(block) {
      const value = String(block.data.value ?? '').trim();
      return /^-?\d+(?:\.\d+)?$/.test(value) ? value : '';
    }
  });

  registerBlock({
    type: 'ipv4',
    label: 'IPv4 Address',
    color: '#0e7490',
    isMod: false,
    defaultData: () => ({ octet1: '', octet2: '', octet3: '', octet4: '' }),
    fields: [
      { key: 'octet1', label: 'Octet 1', type: 'text', placeholder: '0-255' },
      { key: 'octet2', label: 'Octet 2', type: 'text', placeholder: '0-255' },
      { key: 'octet3', label: 'Octet 3', type: 'text', placeholder: '0-255' },
      { key: 'octet4', label: 'Octet 4', type: 'text', placeholder: '0-255' }
    ],
    renderText(block) {
      const octets = [1, 2, 3, 4].map((index) => String(block.data[`octet${index}`] ?? ''));
      return octets.every((octet) => isIntegerInRange(octet, 255))
        ? octets.join('.')
        : '';
    }
  });

  registerBlock({
    type: 'octet',
    label: 'IPv4 Octet (0-255)',
    color: '#0e7490',
    isMod: false,
    defaultData: () => ({ value: '' }),
    fields: [
      { key: 'value', label: 'Number (0-255)', type: 'text', placeholder: 'e.g. 255' }
    ],
    renderText(block) {
      const value = String(block.data.value ?? '');
      return isIntegerInRange(value, 255) ? value : '';
    }
  });

  registerBlock({
    type: 'port',
    label: 'Port (0-65535)',
    color: '#0e7490',
    isMod: false,
    defaultData: () => ({ value: '' }),
    fields: [
      { key: 'value', label: 'Port number', type: 'text', placeholder: 'e.g. 8080' }
    ],
    renderText(block) {
      const value = String(block.data.value ?? '');
      return isIntegerInRange(value, 65535) ? value : '';
    }
  });

  registerBlock({
    type: 'directory',
    label: 'Directory (/)',
    color: '#238636',
    isMod: false,
    defaultData: () => ({ path: '' }),
    fields: [
      { key: 'path', label: 'Folder path', type: 'text', placeholder: 'e.g. /tmp' }
    ],
    renderText(block) {
      const raw = String(block.data.path || '').trim();
      return raw ? shellQuote(normalizeDir(raw)) : '';
    }
  });

  // Built-in: Any / Glob
  registerBlock({
    type: 'glob',
    label: 'Any / Glob (*)',
    color: '#8957e5',
    isMod: false,
    defaultData: () => ({ pattern: '' }),
    fields: [
      { key: 'pattern', label: 'Glob pattern', type: 'text', placeholder: 'e.g. *.txt' }
    ],
    renderText(block) {
      // Globs stay unquoted so Bash expands them
      return String(block.data.pattern || '').trim();
    }
  });

  // Built-in: $HOME block
  registerBlock({
    type: 'home',
    label: 'Home ($HOME)',
    color: '#9e6a03',
    isMod: false,
    defaultData: () => ({ subpath: '' }),
    fields: [
      { key: 'subpath', label: 'Subpath (optional)', type: 'text', placeholder: 'e.g. Music' }
    ],
    renderText(block) {
      const sub = String(block.data.subpath || '').trim().replace(/^\/+/, '');
      return sub ? `"$HOME"/${sub}` : '"$HOME"';
    }
  });

  // Built-in: Math ($(( ... )) - JS-like arithmetic)
  registerBlock({
    type: 'math',
    label: 'Math $((...))',
    color: '#bf4b8a',
    isMod: false,
    defaultData: () => ({ left: '', op: '+', right: '' }),
    fields: [
      { key: 'left', label: 'Left', type: 'text', placeholder: 'Value' },
      {
        key: 'op',
        label: 'Operator',
        type: 'select',
        options: ['+', '-', '*', '/', '%', '**']
      },
      { key: 'right', label: 'Right', type: 'text', placeholder: 'Value' }
    ],
    renderText(block) {
      const l = String(block.data.left || '').trim();
      const op = String(block.data.op || '+').trim();
      const r = String(block.data.right || '').trim();
      if (!l || !r) return '';
      return `$(( ${l || '0'} ${op} ${r || '0'} ))`;
    }
  });

  // Built-in: Proceed if success (&&)
  registerBlock({
    type: 'and_then',
    label: 'Proceed if Success (&&)',
    color: '#b62324',
    isMod: false,
    defaultData: () => ({}),
    fields: [],
    renderText() {
      return '&&';
    }
  });

  // Sort blocks visually (top-to-bottom bands, then left-to-right)
  function sortBlocksByPosition(blocks) {
    return [...blocks].sort((a, b) => {
      const rowDiff = Math.round((a.y - b.y) / 40);
      if (rowDiff !== 0) return rowDiff;
      return a.x - b.x;
    });
  }

  function compileOutput(blocks, ctx = {}) {
    const ordered = sortBlocksByPosition(blocks);
    const parts = [];

    for (const block of ordered) {
      const def = getBlock(block.type);
      if (!def || typeof def.renderText !== 'function') {
        parts.push(`# [Missing block type: ${block.type}]`);
        continue;
      }
      const chunk = def.renderText(block, ctx);
      if (chunk !== undefined && chunk !== null && String(chunk).length > 0) {
        parts.push(String(chunk));
      }
    }

    const command = parts.join(' ').trim();
    const script = [
      '#!/usr/bin/env bash',
      'set -u',
      '',
      command
    ].filter((line, index) => index < 3 || line).join('\n');

    return { command, script, ordered };
  }

  return {
    registerBlock,
    getBlock,
    getAllBlocks,
    compileOutput,
    sortBlocksByPosition
  };
})();