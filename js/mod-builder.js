// Builds a .bshblkmod archive from a custom block definition.
(() => {
  const els = {
    form: document.getElementById('mod-form'),
    name: document.getElementById('mod-name'),
    label: document.getElementById('block-label'),
    type: document.getElementById('block-id'),
    color: document.getElementById('block-color'),
    template: document.getElementById('command-template'),
    fieldList: document.getElementById('field-list'),
    addField: document.getElementById('add-field'),
    manifestPreview: document.getElementById('manifest-preview'),
    scriptPreview: document.getElementById('script-preview'),
    status: document.getElementById('build-status')
  };

  function slugify(value) {
    return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
  }

  function readFields() {
    return [...els.fieldList.querySelectorAll('.custom-field')].map((row) => ({
      key: row.querySelector('[data-field-key]').value.trim(),
      label: row.querySelector('[data-field-label]').value.trim(),
      defaultValue: row.querySelector('[data-field-default]').value
    }));
  }

  function validateFields(fields) {
    const seen = new Set();
    for (const field of fields) {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field.key)) {
        return 'Each field key must begin with a letter or underscore and contain only letters, numbers, and underscores.';
      }
      if (!field.label) return `Add a label for the "${field.key}" field.`;
      if (seen.has(field.key)) return `The field key "${field.key}" is used more than once.`;
      seen.add(field.key);
    }

    const placeholders = [...els.template.value.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]);
    const unknown = placeholders.find((key) => !seen.has(key));
    if (unknown) return `Add a text field with the key "${unknown}" or remove its placeholder.`;
    return '';
  }

  function buildDefinition() {
    const fields = readFields();
    const error = validateFields(fields);
    if (error) throw new Error(error);

    const escapedTemplate = JSON.stringify(els.template.value);
    const replacements = [...els.template.value.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g)];
    let cursor = 0;
    const pieces = [];
    for (const match of replacements) {
      if (match.index > cursor) pieces.push(JSON.stringify(els.template.value.slice(cursor, match.index)));
      pieces.push(`quote(String(block.data[${JSON.stringify(match[1])}] ?? ''))`);
      cursor = match.index + match[0].length;
    }
    if (cursor < els.template.value.length) pieces.push(JSON.stringify(els.template.value.slice(cursor)));
    const expression = pieces.length ? pieces.join(' + ') : escapedTemplate;

    const definition = `const blockDef = {
  type: ${JSON.stringify(`mod_${els.type.value}`)},
  label: ${JSON.stringify(els.label.value.trim())},
  color: ${JSON.stringify(els.color.value)},
  defaultData: () => (${JSON.stringify(Object.fromEntries(fields.map((field) => [field.key, field.defaultValue])), null, 2)}),
  fields: ${JSON.stringify(fields.map((field) => ({
    key: field.key,
    label: field.label,
    type: 'text',
    placeholder: field.label
  })), null, 2)},
  renderText(block) {
    const quote = (value) => "'" + value.replace(/'/g, "'\\\\''") + "'";
    return ${expression};
  }
};`;

    const manifest = {
      name: els.name.value.trim(),
      version: '1.0.0',
      entry: 'block.js',
      color: els.color.value
    };
    return { manifest, definition };
  }

  function updatePreview() {
    try {
      const { manifest, definition } = buildDefinition();
      els.manifestPreview.textContent = JSON.stringify(manifest, null, 2);
      els.scriptPreview.textContent = definition;
      els.status.textContent = '';
      return { manifest, definition };
    } catch (error) {
      els.status.textContent = error.message;
      els.manifestPreview.textContent = '';
      els.scriptPreview.textContent = '';
      return null;
    }
  }

  function addField(field = {}) {
    const row = document.createElement('div');
    row.className = 'custom-field';

    for (const [label, key, placeholder] of [
      ['Key', 'key', 'message'],
      ['Label', 'label', 'Message'],
      ['Default', 'default', '']
    ]) {
      const wrapper = document.createElement('label');
      wrapper.className = 'field-control';
      wrapper.append(document.createTextNode(label));
      const input = document.createElement('input');
      input.type = 'text';
      input.dataset[`field${key[0].toUpperCase()}${key.slice(1)}`] = '';
      input.placeholder = placeholder;
      input.value = field[key] || '';
      input.maxLength = key === 'default' ? 120 : 40;
      input.addEventListener('input', () => {
        if (key === 'key') {
          const clean = slugify(input.value);
          if (clean !== input.value) input.value = clean;
        }
        updatePreview();
      });
      wrapper.append(input);
      row.append(wrapper);
    }

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-field';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove text field');
    remove.addEventListener('click', () => {
      row.remove();
      updatePreview();
    });
    row.append(remove);
    els.fieldList.append(row);
    updatePreview();
  }

  els.name.addEventListener('input', () => {
    if (!els.type.dataset.edited) els.type.value = slugify(els.name.value) || 'my_command';
    updatePreview();
  });
  els.type.addEventListener('input', () => {
    els.type.dataset.edited = 'true';
    els.type.value = slugify(els.type.value);
    updatePreview();
  });
  for (const input of [els.label, els.color, els.template]) {
    input.addEventListener('input', updatePreview);
  }
  els.addField.addEventListener('click', () => addField());

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!els.form.reportValidity()) return;
    const result = updatePreview();
    if (!result) return;

    try {
      const archive = window.ZipCodec.createZip([
        { path: 'manifest.json', data: JSON.stringify(result.manifest, null, 2) },
        { path: 'block.js', data: result.definition }
      ]);
      const url = URL.createObjectURL(archive);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${slugify(els.name.value) || 'bash-block-mod'}.bshblkmod`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      els.status.textContent = 'Mod downloaded. Import it from the workspace.';
    } catch (error) {
      els.status.textContent = `Could not build the mod: ${error.message}`;
    }
  });

  addField({ key: 'message', label: 'Message' });
  updatePreview();
})();
