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

  // Built-in: Command (text holder for command/verb)
  registerBlock({
    type: 'command',
    label: 'Command',
    color: '#1f6feb',
    isMod: false,
    defaultData: () => ({ cmd: 'mv' }),
    fields: [
      { key: 'cmd', label: 'Command', type: 'text', placeholder: 'mv, cp, ls, echo' }
    ],
    renderText(block) {
      return String(block.data.cmd || '').trim();
    }
  });

  // Built-in: Directory (automatically ensures trailing /)
  registerBlock({
    type: 'directory',
    label: 'Directory (/)',
    color: '#238636',
    isMod: false,
    defaultData: () => ({ path: '/song' }),
    fields: [
      { key: 'path', label: 'Folder path', type: 'text', placeholder: '/song or favorites' }
    ],
    renderText(block) {
      return shellQuote(normalizeDir(block.data.path));
    }
  });

  // Built-in: Any / Glob (*, *.mp3, */)
  registerBlock({
    type: 'glob',
    label: 'Any / Glob (*)',
    color: '#8957e5',
    isMod: false,
    defaultData: () => ({ pattern: '*.mp3' }),
    fields: [
      { key: 'pattern', label: 'Glob pattern', type: 'text', placeholder: '*.mp3, *, */' }
    ],
    renderText(block) {
      // Globs stay unquoted so Bash expands them
      return String(block.data.pattern || '*').trim();
    }
  });

  // Built-in: $HOME block
  registerBlock({
    type: 'home',
    label: 'Home ($HOME)',
    color: '#9e6a03',
    isMod: false,
    defaultData: () => ({ subpath: 'Music' }),
    fields: [
      { key: 'subpath', label: 'Subpath (optional)', type: 'text', placeholder: 'Music or Downloads' }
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
    defaultData: () => ({ left: '10', op: '+', right: '5' }),
    fields: [
      { key: 'left', label: 'Left', type: 'text', placeholder: '10 or count' },
      {
        key: 'op',
        label: 'Operator',
        type: 'select',
        options: ['+', '-', '*', '/', '%', '**']
      },
      { key: 'right', label: 'Right', type: 'text', placeholder: '5' }
    ],
    renderText(block) {
      const l = String(block.data.left || '0').trim();
      const op = String(block.data.op || '+').trim();
      const r = String(block.data.right || '0').trim();
      return `$(( ${l} ${op} ${r} ))`;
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
      command || '# Add blocks on the canvas to generate commands'
    ].join('\n');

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