// Main application state, canvas interaction, and .bshblk archive save/load
(() => {
  const state = {
    blocks: [],
    nextId: 1
  };

  const els = {
    corePalette: document.getElementById('core-palette'),
    modPalette: document.getElementById('mod-palette'),
    canvas: document.getElementById('canvas'),
    outCommand: document.getElementById('out-command'),
    outScript: document.getElementById('out-script'),
    outManifest: document.getElementById('out-manifest'),
    statusMsg: document.getElementById('status-msg'),
    btnSaveBshblk: document.getElementById('btn-save-bshblk'),
    inputOpenBshblk: document.getElementById('input-open-bshblk'),
    inputImportMod: document.getElementById('input-import-mod'),
    btnSampleMod: document.getElementById('btn-sample-mod'),
    btnCopyCmd: document.getElementById('btn-copy-cmd'),
    btnDlSh: document.getElementById('btn-dl-sh'),
    btnClear: document.getElementById('btn-clear')
  };

  function setStatus(text) {
    els.statusMsg.textContent = text;
  }

  function addBlock(type, x = 40, y = 40, customData = null) {
    const def = window.BlocksCore.getBlock(type);
    if (!def) {
      setStatus(`Unknown block type: ${type}`);
      return;
    }
    const baseData = typeof def.defaultData === 'function' ? def.defaultData() : {};
    const block = {
      id: `blk_${state.nextId++}`,
      type,
      x,
      y,
      data: { ...baseData, ...(customData || {}) }
    };
    state.blocks.push(block);
    renderCanvas();
    updateOutputs();
  }

  function removeBlock(id) {
    state.blocks = state.blocks.filter((b) => b.id !== id);
    renderCanvas();
    updateOutputs();
  }

  function renderPalettes() {
    els.corePalette.innerHTML = '';
    els.modPalette.innerHTML = '';

    const allBlocks = window.BlocksCore.getAllBlocks();
    const modBlocks = allBlocks.filter((b) => b.isMod);
    const coreBlocks = allBlocks.filter((b) => !b.isMod);

    coreBlocks.forEach((def, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-item';
      btn.style.background = def.color;
      btn.textContent = def.label;
      btn.addEventListener('click', () => {
        const offset = (state.blocks.length % 8) * 24;
        addBlock(def.type, 36 + offset, 36 + idx * 14 + offset);
      });
      els.corePalette.appendChild(btn);
    });

    if (modBlocks.length === 0) {
      els.modPalette.innerHTML = '<p class="muted">No .bshblkmod loaded yet.</p>';
    } else {
      modBlocks.forEach((def) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'palette-item';
        btn.style.background = def.color;
        btn.textContent = def.label;
        btn.addEventListener('click', () => {
          const offset = (state.blocks.length % 8) * 24;
          addBlock(def.type, 60 + offset, 60 + offset);
        });
        els.modPalette.appendChild(btn);
      });
    }
  }

  function renderCanvas() {
    els.canvas.innerHTML = '';

    for (const block of state.blocks) {
      const def = window.BlocksCore.getBlock(block.type) || {
        label: `Missing: ${block.type}`,
        color: '#484f58',
        fields: []
      };

      const node = document.createElement('div');
      node.className = 'block-node';
      node.style.left = `${block.x}px`;
      node.style.top = `${block.y}px`;
      node.style.background = def.color;

      const header = document.createElement('div');
      header.className = 'block-header';

      const title = document.createElement('span');
      title.textContent = def.label;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'block-del';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeBlock(block.id);
      });

      header.append(title, delBtn);
      node.appendChild(header);

      const body = document.createElement('div');
      body.className = 'block-body';

      for (const field of def.fields || []) {
        const label = document.createElement('label');
        label.textContent = field.label;

        let input;
        if (field.type === 'select') {
          input = document.createElement('select');
          for (const opt of field.options || []) {
            const optionEl = document.createElement('option');
            optionEl.value = opt;
            optionEl.textContent = opt;
            if (block.data[field.key] === opt) optionEl.selected = true;
            input.appendChild(optionEl);
          }
          input.addEventListener('change', (e) => {
            block.data[field.key] = e.target.value;
            updateOutputs();
          });
        } else {
          input = document.createElement('input');
          input.type = 'text';
          input.placeholder = field.placeholder || '';
          input.value = block.data[field.key] ?? '';
          input.addEventListener('input', (e) => {
            block.data[field.key] = e.target.value;
            updateOutputs();
          });
        }

        label.appendChild(input);
        body.appendChild(label);
      }

      node.appendChild(body);
      attachDrag(node, header, block);
      els.canvas.appendChild(node);
    }
  }

  function attachDrag(node, handle, block) {
    handle.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = block.x;
      const origY = block.y;

      function onMove(moveEvent) {
        block.x = Math.max(0, origX + (moveEvent.clientX - startX));
        block.y = Math.max(0, origY + (moveEvent.clientY - startY));
        node.style.left = `${block.x}px`;
        node.style.top = `${block.y}px`;
      }

      function onUp() {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        updateOutputs();
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }

  function getUsedModFiles() {
    const used = new Set();
    for (const block of state.blocks) {
      const def = window.BlocksCore.getBlock(block.type);
      if (def && def.isMod && def.modFile) {
        used.add(def.modFile);
      }
    }
    return Array.from(used);
  }

  function buildManifestObject() {
    return {
      format: 'bash-blocks-project',
      version: 1,
      usedMods: getUsedModFiles(),
      blocks: state.blocks.map((b) => ({
        id: b.id,
        type: b.type,
        x: b.x,
        y: b.y,
        data: b.data
      }))
    };
  }

  function updateOutputs() {
    const compiled = window.BlocksCore.compileOutput(state.blocks);
    els.outCommand.textContent = compiled.command || '(empty)';
    els.outScript.textContent = compiled.script;
    els.outManifest.textContent = JSON.stringify(buildManifestObject(), null, 2);
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveBshblk() {
    const manifest = buildManifestObject();
    const entries = [
      {
        path: 'manifest.json',
        data: JSON.stringify(manifest, null, 2)
      }
    ];

    for (const modFile of manifest.usedMods) {
      const modMeta = window.ModLoader.getLoadedMod(modFile);
      if (modMeta) {
        entries.push({
          path: `importsmods/${modMeta.filename}`,
          data: modMeta.rawBytes
        });
      }
    }

    const zipBlob = window.ZipCodec.createZip(entries);
    triggerDownload(zipBlob, 'project.bshblk');
    setStatus(`Saved project.bshblk (${manifest.usedMods.length} used mod(s) in importsmods/)`);
  }

  async function openBshblk(file) {
    const entries = await window.ZipCodec.readZip(file);
    const manifestBytes = entries.get('manifest.json');
    if (!manifestBytes) {
      throw new Error('Archive is missing manifest.json.');
    }

    // First load any .bshblkmod files inside importsmods/
    for (const [path, bytes] of entries.entries()) {
      if (path.startsWith('importsmods/') && !path.endsWith('/')) {
        const modName = path.slice('importsmods/'.length);
        await window.ModLoader.loadModFromBytes(modName, bytes);
      }
    }

    renderPalettes();

    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    state.blocks = Array.isArray(manifest.blocks)
      ? manifest.blocks.map((b, i) => ({
          id: b.id || `blk_${i + 1}`,
          type: b.type,
          x: Number(b.x) || 40,
          y: Number(b.y) || 40,
          data: b.data || {}
        }))
      : [];

    state.nextId = state.blocks.length + 1;
    renderCanvas();
    updateOutputs();
    setStatus(`Loaded ${file.name}`);
  }

  // Event listeners
  els.btnSaveBshblk.addEventListener('click', () => {
    saveBshblk().catch((err) => setStatus(`Save failed: ${err.message}`));
  });

  els.inputOpenBshblk.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await openBshblk(file);
    } catch (err) {
      setStatus(`Open failed: ${err.message}`);
    }
    e.target.value = '';
  });

  els.inputImportMod.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        const mod = await window.ModLoader.loadModFile(file);
        renderPalettes();
        updateOutputs();
        setStatus(`Imported mod: ${mod.filename}`);
      } catch (err) {
        setStatus(`Mod import failed: ${err.message}`);
      }
    }
    e.target.value = '';
  });

  els.btnSampleMod.addEventListener('click', () => {
    const blob = window.ModLoader.createSampleModBlob();
    triggerDownload(blob, 'echo_quote.bshblkmod');
    setStatus('Downloaded sample echo_quote.bshblkmod');
  });

  els.btnCopyCmd.addEventListener('click', async () => {
    const text = els.outCommand.textContent;
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setStatus('Copied command to clipboard');
  });

  els.btnDlSh.addEventListener('click', () => {
    const blob = new Blob([els.outScript.textContent], { type: 'text/x-sh' });
    triggerDownload(blob, 'script.sh');
    setStatus('Downloaded script.sh');
  });

  els.btnClear.addEventListener('click', () => {
    state.blocks = [];
    renderCanvas();
    updateOutputs();
    setStatus('Canvas cleared');
  });

  // Initial seed blocks
  renderPalettes();
  addBlock('command', 30, 30, { cmd: 'mv' });
  addBlock('directory', 250, 30, { path: '/song' });
  addBlock('glob', 470, 30, { pattern: '*.mp3' });
  addBlock('directory', 690, 30, { path: '/favorites' });
  addBlock('and_then', 30, 150, {});
  addBlock('command', 250, 150, { cmd: 'echo' });
  setStatus('Ready');
})();