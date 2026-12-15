// Application state, Blockly workspace, project archives, and local preferences.
(() => {
  const PREFERENCES_KEY = 'bashblocks.preferences.v1';
  const DEFAULT_PREFERENCES = {
    theme: 'dark',
    pattern: 'dots',
    accent: '#58a6ff',
    canvasColor: '#0d1117',
    gridSize: 24,
    toolboxWidth: 250,
    sounds: true,
    wallpaper: ''
  };

  const els = {
    workspace: document.getElementById('blockly-workspace'),
    canvas: document.getElementById('canvas'),
    canvasEmpty: document.getElementById('canvas-empty'),
    outCommand: document.getElementById('out-command'),
    outScript: document.getElementById('out-script'),
    outManifest: document.getElementById('out-manifest'),
    statusMsg: document.getElementById('status-msg'),
    btnSaveBshblk: document.getElementById('btn-save-bshblk'),
    btnExportSh: document.getElementById('btn-export-sh'),
    btnSettings: document.getElementById('btn-settings'),
    settingsDialog: document.getElementById('settings-dialog'),
    settingsStatus: document.getElementById('settings-status'),
    settingTheme: document.getElementById('setting-theme'),
    settingPattern: document.getElementById('setting-pattern'),
    settingAccent: document.getElementById('setting-accent'),
    settingCanvasColor: document.getElementById('setting-canvas-color'),
    settingGridSize: document.getElementById('setting-grid-size'),
    settingGridSizeOutput: document.getElementById('setting-grid-size-output'),
    settingSounds: document.getElementById('setting-sounds'),
    settingWallpaper: document.getElementById('setting-wallpaper'),
    btnResetSettings: document.getElementById('btn-reset-settings'),
    inputOpenBshblk: document.getElementById('input-open-bshblk'),
    inputImportMod: document.getElementById('input-import-mod'),
    btnCopyCmd: document.getElementById('btn-copy-cmd'),
    btnDlSh: document.getElementById('btn-dl-sh'),
    btnClear: document.getElementById('btn-clear')
  };

  let preferences = readPreferences();

  function setStatus(text) {
    els.statusMsg.textContent = text;
  }

  function readPreferences() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || '{}');
      const saved = parsed && typeof parsed === 'object' ? parsed : {};
      return {
        ...DEFAULT_PREFERENCES,
        ...saved,
        theme: ['dark', 'light', 'midnight'].includes(saved.theme) ? saved.theme : DEFAULT_PREFERENCES.theme,
        pattern: ['dots', 'grid', 'plain'].includes(saved.pattern) ? saved.pattern : DEFAULT_PREFERENCES.pattern,
        accent: /^#[0-9a-f]{6}$/i.test(saved.accent || '') ? saved.accent : DEFAULT_PREFERENCES.accent,
        canvasColor: /^#[0-9a-f]{6}$/i.test(saved.canvasColor || '') ? saved.canvasColor : DEFAULT_PREFERENCES.canvasColor,
        gridSize: Number.isInteger(saved.gridSize) && saved.gridSize >= 12 && saved.gridSize <= 48
          ? saved.gridSize
          : DEFAULT_PREFERENCES.gridSize,
        toolboxWidth: Number.isInteger(saved.toolboxWidth) && saved.toolboxWidth >= 180 && saved.toolboxWidth <= 420
          ? saved.toolboxWidth
          : DEFAULT_PREFERENCES.toolboxWidth,
        sounds: typeof saved.sounds === 'boolean' ? saved.sounds : DEFAULT_PREFERENCES.sounds,
        wallpaper: typeof saved.wallpaper === 'string' && saved.wallpaper.startsWith('data:image/')
          ? saved.wallpaper
          : ''
      };
    } catch (error) {
      setStatus(`Settings could not be loaded: ${error.message}`);
      return { ...DEFAULT_PREFERENCES };
    }
  }

  function writePreferences(next) {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
    } catch (error) {
      els.settingsStatus.textContent = `Could not save settings in this browser: ${error.message}`;
      setStatus('Settings were not saved');
      return false;
    }
    preferences = next;
    els.settingsStatus.textContent = 'Settings saved on this device.';
    return true;
  }

  function updateWorkspaceEmptyState() {
    els.canvasEmpty.hidden = window.BashBlockly.workspace.getAllBlocks(false).length > 0;
  }

  function updateOutputs() {
    const generated = window.BashBlockly.generateScript();
    els.outCommand.textContent = generated.command || 'No command yet';
    els.outScript.textContent = generated.script;
    els.outManifest.textContent = JSON.stringify(buildManifestObject(), null, 2);
    updateWorkspaceEmptyState();
  }

  function attachWorkspaceListener() {
    window.BashBlockly.workspace.addChangeListener((event) => {
      if (event.isUiEvent) return;
      updateOutputs();
    });
  }

  function buildManifestObject() {
    return {
      format: 'bash-blocks-project',
      version: 2,
      usedMods: window.BashBlockly.getUsedModFiles(),
      workspaceState: Blockly.serialization.workspaces.save(window.BashBlockly.workspace)
    };
  }

  function syncSettingsForm() {
    els.settingTheme.value = preferences.theme;
    els.settingPattern.value = preferences.pattern;
    els.settingAccent.value = preferences.accent;
    els.settingCanvasColor.value = preferences.canvasColor;
    els.settingGridSize.value = String(preferences.gridSize);
    els.settingGridSizeOutput.value = `${preferences.gridSize} px`;
    els.settingGridSizeOutput.textContent = `${preferences.gridSize} px`;
    els.settingSounds.value = String(preferences.sounds);
  }

  function applyPreferences() {
    document.body.dataset.theme = preferences.theme;
    document.documentElement.style.setProperty('--accent', preferences.accent);
    document.documentElement.style.setProperty('--accent-strong', preferences.accent);
    els.workspace.style.backgroundColor = preferences.canvasColor;
    const spacing = preferences.gridSize;
    const gridColor = preferences.theme === 'light' ? 'rgba(80, 90, 105, .2)' : 'rgba(139, 148, 158, .2)';
    const patterns = {
      dots: `radial-gradient(${gridColor} 1px, transparent 1px)`,
      grid: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
      plain: 'none'
    };
    const layers = [];
    if (preferences.wallpaper) {
      const shade = preferences.theme === 'light'
        ? 'rgba(246, 248, 250, .32)'
        : 'rgba(13, 17, 23, .42)';
      layers.push(`linear-gradient(${shade}, ${shade})`);
      layers.push(`url("${preferences.wallpaper}")`);
    }
    if (preferences.pattern !== 'plain') layers.unshift(patterns[preferences.pattern]);
    els.workspace.style.backgroundImage = layers.length ? layers.join(', ') : 'none';
    els.workspace.style.backgroundSize = [
      ...(preferences.pattern === 'dots' ? [`${spacing}px ${spacing}px`] : preferences.pattern === 'grid' ? [`${spacing}px ${spacing}px`, `${spacing}px ${spacing}px`] : []),
      ...(preferences.wallpaper ? ['cover', 'cover'] : [])
    ].join(', ') || 'auto';
    els.workspace.style.backgroundPosition = 'center';
  }

  function saveSettingsFromForm() {
    const next = {
      ...preferences,
      theme: els.settingTheme.value,
      pattern: els.settingPattern.value,
      accent: els.settingAccent.value,
      canvasColor: els.settingCanvasColor.value,
      gridSize: Number(els.settingGridSize.value),
      sounds: els.settingSounds.value === 'true'
    };
    if (!writePreferences(next)) return;
    const workspaceOptions = window.BashBlockly.workspaceOptions;
    if (workspaceOptions.gridSize !== next.gridSize || workspaceOptions.sounds !== next.sounds) {
      window.BashBlockly.reconfigure({
        gridSize: next.gridSize,
        sounds: next.sounds,
        toolboxWidth: next.toolboxWidth
      });
      attachWorkspaceListener();
    }
    applyPreferences();
    updateOutputs();
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveBshblk() {
    const manifest = buildManifestObject();
    const entries = [{
      path: 'manifest.json',
      data: JSON.stringify(manifest, null, 2)
    }];

    for (const modFile of manifest.usedMods) {
      const modMeta = window.ModLoader.getLoadedMod(modFile);
      if (modMeta) {
        entries.push({
          path: `importsmods/${modMeta.filename}`,
          data: modMeta.rawBytes
        });
      }
    }

    triggerDownload(window.ZipCodec.createZip(entries), 'project.bshblk');
    setStatus(`Saved project.bshblk (${manifest.usedMods.length} used mod(s))`);
  }

  async function openBshblk(file) {
    const entries = await window.ZipCodec.readZip(file);
    const manifestBytes = entries.get('manifest.json');
    if (!manifestBytes) throw new Error('Archive is missing manifest.json.');

    for (const [path, bytes] of entries.entries()) {
      if (path.startsWith('importsmods/') && !path.endsWith('/')) {
        const modName = path.slice('importsmods/'.length);
        await window.ModLoader.loadModFromBytes(modName, bytes);
      }
    }
    window.BashBlockly.refreshToolbox();

    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    if (manifest.workspaceState) {
      window.BashBlockly.workspace.clear();
      Blockly.serialization.workspaces.load(manifest.workspaceState, window.BashBlockly.workspace);
    } else if (Array.isArray(manifest.blocks)) {
      window.BashBlockly.loadLegacyBlocks(manifest.blocks);
    } else {
      throw new Error('Project manifest does not contain a workspace.');
    }
    updateOutputs();
    setStatus(`Loaded ${file.name}`);
  }

  function updateWallpaper(file) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      els.settingsStatus.textContent = 'Choose a PNG, JPEG, WebP, or GIF image for wallpaper.';
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      els.settingsStatus.textContent = 'Wallpaper must be 1.5 MB or smaller.';
      return;
    }
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const next = { ...preferences, wallpaper: String(reader.result || '') };
      if (writePreferences(next)) {
        applyPreferences();
        els.settingsStatus.textContent = 'Wallpaper saved on this device.';
      }
      els.settingWallpaper.value = '';
    });
    reader.addEventListener('error', () => {
      els.settingsStatus.textContent = 'Could not read the selected wallpaper.';
      els.settingWallpaper.value = '';
    });
    reader.readAsDataURL(file);
  }

  els.btnSettings.addEventListener('click', () => {
    syncSettingsForm();
    els.settingsStatus.textContent = '';
    els.settingsDialog.showModal();
  });

  for (const setting of [
    els.settingTheme,
    els.settingPattern,
    els.settingAccent,
    els.settingCanvasColor,
    els.settingGridSize,
    els.settingSounds
  ]) {
    setting.addEventListener(setting === els.settingGridSize ? 'input' : 'change', () => {
      if (setting === els.settingGridSize) {
        els.settingGridSizeOutput.value = `${setting.value} px`;
        els.settingGridSizeOutput.textContent = `${setting.value} px`;
      }
      if (setting !== els.settingGridSize) saveSettingsFromForm();
    });
    if (setting === els.settingGridSize) setting.addEventListener('change', saveSettingsFromForm);
  }

  els.settingWallpaper.addEventListener('change', (event) => updateWallpaper(event.target.files?.[0]));
  els.btnResetSettings.addEventListener('click', () => {
    const next = { ...DEFAULT_PREFERENCES };
    if (writePreferences(next)) {
      syncSettingsForm();
      applyPreferences();
      window.BashBlockly.reconfigure({
        gridSize: next.gridSize,
        sounds: next.sounds,
        toolboxWidth: next.toolboxWidth
      });
      attachWorkspaceListener();
      updateOutputs();
    }
  });

  els.btnSaveBshblk.addEventListener('click', () => {
    saveBshblk().catch((error) => setStatus(`Save failed: ${error.message}`));
  });

  els.inputOpenBshblk.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await openBshblk(file);
    } catch (error) {
      setStatus(`Open failed: ${error.message}`);
    }
    event.target.value = '';
  });

  els.inputImportMod.addEventListener('change', async (event) => {
    for (const file of Array.from(event.target.files || [])) {
      try {
        const mod = await window.ModLoader.loadModFile(file);
        window.BashBlockly.refreshToolbox();
        setStatus(`Imported mod: ${mod.filename}`);
      } catch (error) {
        setStatus(`Mod import failed: ${error.message}`);
      }
    }
    event.target.value = '';
  });

  els.btnCopyCmd.addEventListener('click', async () => {
    const text = els.outCommand.textContent;
    if (!text || text === 'No command yet') return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied command to clipboard');
    } catch (error) {
      setStatus(`Copy failed: ${error.message}`);
    }
  });

  els.btnExportSh.addEventListener('click', () => {
    triggerDownload(new Blob([els.outScript.textContent], { type: 'text/x-sh' }), 'script.sh');
    setStatus('Downloaded script.sh');
  });
  els.btnDlSh.addEventListener('click', () => {
    triggerDownload(new Blob([els.outScript.textContent], { type: 'text/x-sh' }), 'script.sh');
    setStatus('Downloaded script.sh');
  });

  els.btnClear.addEventListener('click', () => {
    window.BashBlockly.workspace.clear();
    updateOutputs();
    setStatus('Workspace cleared');
  });

  try {
    window.BashBlockly.setToolboxResizeHandler((width) => {
      const next = { ...preferences, toolboxWidth: width };
      if (writePreferences(next)) setStatus(`Toolbox width saved (${width}px)`);
    });
    window.BashBlockly.init(els.workspace, preferences);
    applyPreferences();
    syncSettingsForm();
    attachWorkspaceListener();
    updateOutputs();
    if (els.statusMsg.textContent.startsWith('Settings could not be loaded:')) return;
    setStatus('Ready');
  } catch (error) {
    setStatus(`Workspace failed to start: ${error.message}`);
    els.canvasEmpty.hidden = false;
    els.canvasEmpty.querySelector('strong').textContent = 'Workspace unavailable';
    els.canvasEmpty.querySelector('p').textContent = 'Reload when Blockly is available.';
  }
})();
