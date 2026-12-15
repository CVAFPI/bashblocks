// Loads .bshblkmod archives (manifest + JS renderer) and creates a sample mod zip
window.ModLoader = (() => {
  const decoder = new TextDecoder();

  // Store raw mod file bytes so they can be bundled into .bshblk/importsmods/
  const loadedMods = new Map(); // filename -> { filename, manifest, code, rawBytes }

  function registerModDefinition(modDef, meta) {
    if (!modDef || !modDef.type) {
      throw new Error('Mod JS must return an object with a "type" string.');
    }
    if (typeof modDef.renderText !== 'function') {
      throw new Error(`Mod "${modDef.type}" must define a renderText(block, ctx) function.`);
    }

    window.BlocksCore.registerBlock({
      type: modDef.type,
      label: modDef.label || meta.manifest.name || modDef.type,
      color: modDef.color || meta.manifest.color || '#0e7490',
      isMod: true,
      modFile: meta.filename,
      defaultData: typeof modDef.defaultData === 'function'
        ? modDef.defaultData
        : () => ({ ...(modDef.defaultData || {}) }),
      fields: Array.isArray(modDef.fields) ? modDef.fields : [],
      renderText: modDef.renderText
    });
    window.BashBlockly?.registerModBlock(window.BlocksCore.getBlock(modDef.type));
  }

  function executeModScript(jsCode, meta) {
    // Runs inside a function scope; mod script returns a block definition object
    const factory = new Function('ctx', `${jsCode}\nreturn typeof blockDef !== 'undefined' ? blockDef : null;`);
    const result = factory({
      registerBlock: (def) => registerModDefinition(def, meta)
    });
    if (result) {
      registerModDefinition(result, meta);
    }
  }

  async function loadModFromBytes(filename, rawBytes) {
    const blob = new Blob([rawBytes], { type: 'application/zip' });
    const entries = await window.ZipCodec.readZip(blob);

    const manifestBytes = entries.get('manifest.json') || entries.get('mod.json');
    if (!manifestBytes) {
      throw new Error(`"${filename}" is missing manifest.json.`);
    }
    const manifest = JSON.parse(decoder.decode(manifestBytes));
    const scriptName = manifest.entry || manifest.script || 'block.js';
    const scriptBytes = entries.get(scriptName);
    if (!scriptBytes) {
      throw new Error(`"${filename}" is missing script "${scriptName}".`);
    }

    const code = decoder.decode(scriptBytes);
    const meta = { filename, manifest, code, rawBytes };
    executeModScript(code, meta);
    loadedMods.set(filename, meta);
    return meta;
  }

  async function loadModFile(file) {
    const buf = await file.arrayBuffer();
    return loadModFromBytes(file.name, new Uint8Array(buf));
  }

  function getLoadedMod(filename) {
    return loadedMods.get(filename);
  }

  function getAllLoadedMods() {
    return Array.from(loadedMods.values());
  }

  // Creates a downloadable sample .bshblkmod zip (Echo Quote block)
  function createSampleModBlob() {
    const manifest = {
      name: 'Echo Quote Block',
      version: '1.0.0',
      entry: 'block.js',
      color: '#0e7490'
    };

    const blockJs = `
const blockDef = {
  type: 'mod_echo_quote',
  label: 'Echo Message (Mod)',
  color: '#0e7490',
  defaultData: () => ({ message: '' }),
  fields: [
    { key: 'message', label: 'Message text', type: 'text', placeholder: 'Text to print' }
  ],
  renderText(block) {
    const safe = String(block.data.message ?? '').replace(/"/g, '\\\\"');
    return 'echo "' + safe + '"';
  }
};
`.trim();

    return window.ZipCodec.createZip([
      { path: 'manifest.json', data: JSON.stringify(manifest, null, 2) },
      { path: 'block.js', data: blockJs }
    ]);
  }

  return {
    loadModFromBytes,
    loadModFile,
    getLoadedMod,
    getAllLoadedMods,
    createSampleModBlob
  };
})();