// Blockly block definitions, workspace setup, and Bash generation.
window.BashBlockly = (() => {
  const coreTypes = {
    command: 'bash_command',
    text: 'bash_value_text',
    variable: 'bash_value_variable',
    number: 'bash_value_number',
    ipv4: 'bash_value_ipv4',
    octet: 'bash_value_octet',
    port: 'bash_value_port',
    directory: 'bash_value_directory',
    glob: 'bash_value_glob',
    home: 'bash_value_home',
    math: 'bash_value_math',
    and_then: 'bash_and_then'
  };
  const valueTypes = new Set([
    'bash_value_text',
    'bash_value_variable',
    'bash_value_number',
    'bash_value_ipv4',
    'bash_value_octet',
    'bash_value_port',
    'bash_value_directory',
    'bash_value_glob',
    'bash_value_home',
    'bash_value_math'
  ]);
  const modTypes = new Map();
  let workspace;
  let workspaceContainer;
  let workspaceOptions = {};
  let toolboxWidth = 250;
  let toolboxResizeHandler = () => {};
  let toolboxSearch = '';

  const commandGroups = [
    {
      name: 'Everyday',
      colour: '#1f6feb',
      commands: ['echo', 'printf', 'pwd', 'cd', 'ls', 'clear', 'history', 'date', 'whoami', 'sleep', 'seq', 'yes']
    },
    {
      name: 'Files & Folders',
      colour: '#238636',
      commands: ['mkdir', 'rmdir', 'touch', 'cp', 'mv', 'rm', 'ln', 'readlink', 'realpath', 'basename', 'dirname', 'stat', 'file', 'chmod', 'chown', 'df', 'du']
    },
    {
      name: 'Text & Search',
      colour: '#8957e5',
      commands: ['cat', 'less', 'head', 'tail', 'grep', 'find', 'sort', 'uniq', 'wc', 'cut', 'tr', 'sed', 'awk', 'xargs', 'tee', 'diff', 'cmp']
    },
    {
      name: 'System & Processes',
      colour: '#9e6a03',
      commands: ['ps', 'top', 'kill', 'free', 'uname', 'uptime', 'id', 'env', 'printenv', 'which', 'type', 'test', 'timeout', 'time', 'command']
    },
    {
      name: 'Shell Built-ins',
      colour: '#d29922',
      commands: ['read', 'export', 'source', 'unset', 'set', 'shift', 'alias', 'type', 'help', 'jobs', 'wait', 'pushd', 'popd', 'exit']
    },
    {
      name: 'Network & Archives',
      colour: '#0e7490',
      commands: ['ip', 'ss', 'hostname', 'dig', 'nslookup', 'nc', 'curl', 'wget', 'ping', 'ssh', 'scp', 'tar', 'gzip', 'gunzip', 'zip', 'unzip']
    },
    {
      name: 'Git',
      colour: '#f0883e',
      commands: ['git status', 'git log', 'git diff', 'git add', 'git commit', 'git pull', 'git push']
    }
  ];

  const commandHelp = {
    echo: 'Print text to the terminal.',
    printf: 'Print formatted text without relying on echo-specific behavior.',
    sleep: 'Pause for a specified amount of time.',
    seq: 'Print a sequence of numbers.',
    yes: 'Repeatedly print a string until stopped.',
    pwd: 'Print the current working directory.',
    cd: 'Change the current working directory.',
    ls: 'List files and folders.',
    clear: 'Clear the terminal screen.',
    history: 'Show commands from the interactive shell history.',
    date: 'Print or format the current date and time.',
    whoami: 'Print the current effective username.',
    mkdir: 'Create a directory.',
    rmdir: 'Remove an empty directory.',
    touch: 'Create a file or update its timestamp.',
    cp: 'Copy files or directories.',
    mv: 'Move or rename files and directories.',
    rm: 'Remove files or directories.',
    ln: 'Create a hard link or symbolic link.',
    readlink: 'Print the target of a symbolic link.',
    realpath: 'Print a canonical path.',
    basename: 'Print the final component of a path.',
    dirname: 'Print the directory component of a path.',
    stat: 'Show file or filesystem status.',
    file: 'Identify a file by inspecting its contents.',
    chmod: 'Change file permission bits.',
    chown: 'Change file owner and group.',
    df: 'Show available disk space by filesystem.',
    du: 'Estimate file and directory disk usage.',
    cat: 'Print or combine file contents.',
    less: 'View text one screen at a time.',
    head: 'Print the first lines of a file.',
    tail: 'Print the last lines of a file.',
    grep: 'Search text for lines matching a pattern.',
    find: 'Search directory trees for files.',
    sort: 'Sort lines of text.',
    uniq: 'Filter or count adjacent repeated lines.',
    wc: 'Count lines, words, or bytes.',
    cut: 'Extract columns or character ranges from lines.',
    tr: 'Translate or delete characters from input.',
    sed: 'Edit or transform text streams.',
    awk: 'Process text by fields and patterns.',
    xargs: 'Build command arguments from standard input.',
    tee: 'Write input to both a file and standard output.',
    diff: 'Compare files line by line.',
    cmp: 'Compare files byte by byte.',
    ps: 'Show running processes.',
    top: 'Monitor processes and system activity interactively.',
    kill: 'Send a signal to a process.',
    free: 'Show memory usage.',
    uname: 'Print system information.',
    uptime: 'Show how long the system has been running.',
    id: 'Show the current user and group IDs.',
    env: 'Run a command with an environment or list environment values.',
    printenv: 'Print environment variables.',
    which: 'Locate a command in the executable search path.',
    type: 'Describe how the shell interprets a command name.',
    test: 'Evaluate a file, string, or numeric condition.',
    timeout: 'Run a command with a time limit.',
    time: 'Measure how long a command takes.',
    command: 'Run a command while bypassing shell functions with the same name.',
    read: 'Read a line from standard input into shell variables.',
    export: 'Set or export a shell variable for child processes.',
    source: 'Run a file in the current shell.',
    unset: 'Remove a shell variable or function.',
    set: 'Set shell options or positional parameters.',
    shift: 'Shift positional parameters.',
    alias: 'Define or display a shell command alias.',
    help: 'Show help for a shell built-in.',
    jobs: 'List jobs started by the current shell.',
    wait: 'Wait for a background process to finish.',
    pushd: 'Change directory and save the old directory on the stack.',
    popd: 'Return to the directory at the top of the directory stack.',
    exit: 'Exit the current shell.',
    curl: 'Transfer data to or from a URL.',
    wget: 'Download files from URLs.',
    ip: 'Show or configure network interfaces, routes, and addresses.',
    ss: 'Show socket and network connection information.',
    hostname: 'Show or set the system hostname.',
    dig: 'Query DNS records.',
    nslookup: 'Look up DNS information for a host.',
    nc: 'Read or write data over network connections.',
    ping: 'Check whether a host responds over the network.',
    ssh: 'Open a secure remote shell session.',
    scp: 'Copy files securely between hosts.',
    tar: 'Create or extract tar archives.',
    gzip: 'Compress files using gzip.',
    gunzip: 'Decompress gzip files.',
    zip: 'Create ZIP archives.',
    unzip: 'Extract ZIP archives.',
    'git status': 'Show changed and untracked files in a Git repository.',
    'git log': 'Show commit history.',
    'git diff': 'Show changes between revisions or the working tree.',
    'git add': 'Stage file changes for a Git commit.',
    'git commit': 'Record staged changes as a Git commit.',
    'git pull': 'Fetch and integrate changes from a remote.',
    'git push': 'Send local commits to a remote.'
  };

  const blockHelp = {
    bash_argument: 'Add one connected value to a command\'s arguments.',
    bash_value_text: 'Add text or a flag as a safely quoted shell argument.',
    bash_value_variable: 'Expand a valid shell variable name as an argument.',
    bash_value_number: 'Add an unquoted integer or decimal number.',
    bash_value_ipv4: 'Build an IPv4 address from four validated 0–255 octets.',
    bash_value_octet: 'A single IPv4 address octet from 0 to 255.',
    bash_value_port: 'A TCP/UDP port number from 0 to 65535.',
    bash_value_directory: 'A folder path; output is quoted and ends in a slash.',
    bash_value_glob: 'A Bash glob pattern that remains unquoted for expansion.',
    bash_value_home: 'A path rooted at the current user\'s $HOME directory.',
    bash_value_math: 'A Bash arithmetic expression.',
    bash_and_then: 'Run the next command only if the previous command succeeds.',
    bash_operator: 'Choose how the next connected command is joined.'
  };

  function registerCoreBlocks() {
    Blockly.Blocks.bash_command = {
      init() {
        this.appendDummyInput()
          .appendField('run')
          .appendField(new Blockly.FieldTextInput(''), 'COMMAND');
        this.appendStatementInput('ARGS')
          .setCheck('BASH_ARGUMENT')
          .appendField('with');
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setColour('#1f6feb');
        this.setTooltip((block) => {
          const command = String(block.getFieldValue('COMMAND') || '').trim();
          return commandHelp[command] || 'Run a shell command and attach arguments below.';
        });
      }
    };

    const octetValidator = (value) => (
      value === '' || (/^\d{1,3}$/.test(value) && Number(value) <= 255) ? value : null
    );
    const portValidator = (value) => (
      value === '' || (/^\d{1,5}$/.test(value) && Number(value) <= 65535) ? value : null
    );

    Blockly.Blocks.bash_value_ipv4 = {
      init() {
        const input = this.appendDummyInput().appendField('IPv4');
        for (let index = 1; index <= 4; index++) {
          if (index > 1) input.appendField('.');
          input.appendField(new Blockly.FieldTextInput('', octetValidator), `OCTET_${index}`);
        }
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#0e7490');
        this.setTooltip(blockHelp.bash_value_ipv4);
      }
    };

    Blockly.Blocks.bash_value_octet = {
      init() {
        this.appendDummyInput()
          .appendField('IPv4 octet (0-255)')
          .appendField(new Blockly.FieldTextInput('', octetValidator), 'VALUE');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#0e7490');
        this.setTooltip(blockHelp.bash_value_octet);
      }
    };

    Blockly.Blocks.bash_value_port = {
      init() {
        this.appendDummyInput()
          .appendField('port (0-65535)')
          .appendField(new Blockly.FieldTextInput('', portValidator), 'VALUE');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#0e7490');
        this.setTooltip(blockHelp.bash_value_port);
      }
    };

    Blockly.Blocks.bash_operator = {
      init() {
        this.appendDummyInput()
          .appendField('operator')
          .appendField(new Blockly.FieldDropdown([
            ['&& success', '&&'],
            ['|| failure', '||'],
            ['| pipe', '|'],
            ['; next', ';']
          ]), 'OP');
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setColour('#b62324');
        this.setTooltip(blockHelp.bash_operator);
      }
    };

    Blockly.Blocks.bash_argument = {
      init() {
        this.appendValueInput('VALUE')
          .setCheck('BASH_VALUE')
          .appendField('argument');
        this.setPreviousStatement(true, 'BASH_ARGUMENT');
        this.setNextStatement(true, 'BASH_ARGUMENT');
        this.setColour('#303f58');
        this.setTooltip(blockHelp.bash_argument);
      }
    };

    Blockly.Blocks.bash_value_text = {
      init() {
        this.appendDummyInput()
          .appendField('text / flag')
          .appendField(new Blockly.FieldTextInput(''), 'TEXT');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#46566b');
        this.setTooltip('A safely quoted text value or command flag.');
      }
    };

    Blockly.Blocks.bash_value_variable = {
      init() {
        this.appendDummyInput()
          .appendField('variable $')
          .appendField(new Blockly.FieldTextInput('', (value) => (
            value === '' || /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value) ? value : null
          )), 'NAME');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#59636e');
        this.setTooltip(blockHelp.bash_value_variable);
      }
    };

    Blockly.Blocks.bash_value_number = {
      init() {
        this.appendDummyInput()
          .appendField('number')
          .appendField(new Blockly.FieldTextInput('', (value) => (
            value === '' || /^-?\d+(?:\.\d+)?$/.test(value) ? value : null
          )), 'VALUE');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#59636e');
        this.setTooltip(blockHelp.bash_value_number);
      }
    };

    Blockly.Blocks.bash_value_directory = {
      init() {
        this.appendDummyInput()
          .appendField('folder')
          .appendField(new Blockly.FieldTextInput(''), 'PATH');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#238636');
        this.setTooltip(blockHelp.bash_value_directory);
      }
    };

    Blockly.Blocks.bash_value_glob = {
      init() {
        this.appendDummyInput()
          .appendField('glob')
          .appendField(new Blockly.FieldTextInput(''), 'PATTERN');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#8957e5');
        this.setTooltip(blockHelp.bash_value_glob);
      }
    };

    Blockly.Blocks.bash_value_home = {
      init() {
        this.appendDummyInput()
          .appendField('$HOME')
          .appendField(new Blockly.FieldTextInput(''), 'SUBPATH');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#9e6a03');
        this.setTooltip(blockHelp.bash_value_home);
      }
    };

    Blockly.Blocks.bash_value_math = {
      init() {
        this.appendDummyInput()
          .appendField('math')
          .appendField(new Blockly.FieldTextInput(''), 'LEFT')
          .appendField(new Blockly.FieldDropdown([
            ['+', '+'], ['-', '-'], ['×', '*'], ['÷', '/'], ['%', '%'], ['**', '**']
          ]), 'OP')
          .appendField(new Blockly.FieldTextInput(''), 'RIGHT');
        this.setOutput(true, 'BASH_VALUE');
        this.setColour('#bf4b8a');
        this.setTooltip(blockHelp.bash_value_math);
      }
    };

    Blockly.Blocks.bash_and_then = {
      init() {
        this.appendDummyInput().appendField('and then  &&');
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setColour('#b62324');
        this.setTooltip(blockHelp.bash_and_then);
      }
    };
  }

  function commandBlock(name) {
    return {
      kind: 'block',
      type: coreTypes.command,
      fields: { COMMAND: name }
    };
  }

  function matchesSearch(query, ...values) {
    return !query || values.join(' ').toLowerCase().includes(query);
  }

  function coreToolbox(search = '') {
    const query = search.trim().toLowerCase();
    const contents = [];

    for (const group of commandGroups) {
      const commands = group.commands.filter((name) => (
        matchesSearch(query, group.name, name, commandHelp[name])
      ));
      if (!query && group.name === 'Everyday') {
        commands.unshift('');
      }
      if (!commands.length) continue;
      contents.push({
        kind: 'category',
        name: group.name,
        colour: group.colour,
        contents: commands.map((name) => name ? commandBlock(name) : { kind: 'block', type: coreTypes.command })
      });
    }

    const argumentBlocks = [
      ['bash_argument', 'Argument connector', 'argument'],
      [coreTypes.text, 'Text or flag', 'text flag string argument'],
      [coreTypes.variable, 'Shell variable', 'variable $VAR environment'],
      [coreTypes.number, 'Number', 'number integer decimal'],
      [coreTypes.directory, 'Directory path', 'directory folder path'],
      [coreTypes.glob, 'Glob pattern', 'glob wildcard pattern'],
      [coreTypes.home, 'Home path', 'home user path'],
      [coreTypes.math, 'Math expression', 'math arithmetic']
    ].filter(([type, label, keywords]) => matchesSearch(query, label, keywords, blockHelp[type]));
    if (argumentBlocks.length) {
      contents.push({
        kind: 'category',
        name: 'Arguments & Text',
        colour: '#46566b',
        contents: argumentBlocks.map(([type]) => ({ kind: 'block', type }))
      });
    }

    const addressBlocks = [
      [coreTypes.ipv4, 'IPv4 address', 'ip ipv4 address internet protocol four octets'],
      [coreTypes.octet, 'IPv4 octet', 'octet byte number 0-255 255'],
      [coreTypes.port, 'Port number', 'port tcp udp number 0-65535']
    ].filter(([type, label, keywords]) => matchesSearch(query, label, keywords, blockHelp[type]));
    if (addressBlocks.length) {
      contents.push({
        kind: 'category',
        name: 'IP & Network Values',
        colour: '#0e7490',
        contents: addressBlocks.map(([type]) => ({ kind: 'block', type }))
      });
    }

    const flowBlocks = [
      [coreTypes.and_then, 'Proceed if Success', 'and then success &&'],
      ['bash_operator', 'Bash operator', 'flow pipe or redirect']
    ].filter(([type, label, keywords]) => matchesSearch(query, label, keywords, blockHelp[type]));
    if (flowBlocks.length) {
      contents.push({
        kind: 'category',
        name: 'Flow & Operators',
        colour: '#b62324',
        contents: flowBlocks.flatMap(([type]) => type === 'bash_operator'
          ? ['&&', '||', '|', ';'].map((operator) => ({
              kind: 'block',
              type,
              fields: { OP: operator }
            }))
          : [{ kind: 'block', type }])
      });
    }

    const extensionBlocks = Array.from(modTypes.entries())
      .filter(([, def]) => matchesSearch(
        query,
        def.label || def.type,
        def.type,
        (def.fields || []).map((field) => field.label).join(' ')
      ))
      .map(([type, def]) => ({
        kind: 'block',
        type,
        blockLabel: def.label || def.type
      }));
    if (extensionBlocks.length) {
      contents.push({
        kind: 'category',
        name: 'Extensions',
        colour: '#0e7490',
        contents: extensionBlocks
      });
    }

    if (query && contents.length === 0) {
      contents.push({ kind: 'label', text: 'No matching blocks' });
    }
    return { kind: 'categoryToolbox', contents };
  }

  function registerModBlock(def) {
    if (!def || !def.isMod) return;
    const type = `bash_mod_${String(def.type).replace(/[^a-zA-Z0-9_]/g, '_')}`;
    if (modTypes.has(type)) return;
    modTypes.set(type, def);

    Blockly.Blocks[type] = {
      init() {
        const defaults = typeof def.defaultData === 'function' ? def.defaultData() : (def.defaultData || {});
        const input = this.appendDummyInput().appendField(def.label || def.type);
        for (const field of def.fields || []) {
          input.appendField(field.label || field.key);
          if (field.type === 'select') {
            const options = (field.options || []).map((option) => [option, option]);
            if (options.length) {
              input.appendField(new Blockly.FieldDropdown(options), field.key);
            }
          } else {
            input.appendField(new Blockly.FieldTextInput(String(defaults[field.key] ?? '')), field.key);
          }
        }
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setColour(def.color || '#0e7490');
        this.setTooltip(def.tooltip || `Run the ${def.label || def.type} extension block.`);
      }
    };
  }

  function getToolboxBlockCount(definition) {
    return (definition.contents || []).reduce((count, item) => {
      if (item.kind === 'block') return count + 1;
      if (item.kind === 'category') return count + getToolboxBlockCount(item);
      return count;
    }, 0);
  }

  function refreshToolbox(search = toolboxSearch) {
    if (!workspace) return;
    toolboxSearch = search;
    const activeSearch = workspace.getToolbox()?.HtmlDiv?.querySelector('.blocklyToolboxSearchInput');
    const wasSearchFocused = typeof document !== 'undefined' && activeSearch === document.activeElement;
    const selectionStart = activeSearch?.selectionStart;
    const toolbox = coreToolbox(toolboxSearch);
    workspace.updateToolbox(toolbox);
    ensureToolboxControls();
    const toolboxDiv = workspace.getToolbox()?.HtmlDiv;
    const searchResults = toolboxDiv?.querySelector('.blocklyToolboxSearchResults');
    if (searchResults) {
      const count = getToolboxBlockCount(toolbox);
      searchResults.textContent = toolboxSearch
        ? count ? `${count} matching blocks`
          : 'No matching blocks'
        : 'Search commands and blocks';
    }
    if (wasSearchFocused) {
      const input = toolboxDiv?.querySelector('.blocklyToolboxSearchInput');
      input?.focus();
      if (input && Number.isInteger(selectionStart)) input.setSelectionRange(selectionStart, selectionStart);
    }
  }

  function setToolboxWidth(width, notify = false) {
    const toolbox = workspace?.getToolbox();
    if (!toolbox?.HtmlDiv) return;
    toolboxWidth = Math.max(180, Math.min(420, Math.round(width)));
    toolbox.HtmlDiv.style.width = `${toolboxWidth}px`;
    toolbox.getWidth = () => toolboxWidth;
    const handle = toolbox.HtmlDiv.querySelector('.blocklyToolboxResize');
    handle?.setAttribute('aria-valuenow', String(toolboxWidth));
    toolbox.position();
    workspace.resize();
    if (notify) toolboxResizeHandler(toolboxWidth);
  }

  function ensureToolboxControls() {
    const toolbox = workspace?.getToolbox();
    const toolboxDiv = toolbox?.HtmlDiv;
    if (!toolboxDiv) return;

    if (!toolboxDiv.querySelector('.blocklyToolboxSearch')) {
      const searchPanel = document.createElement('div');
      searchPanel.className = 'blocklyToolboxSearch';
      const input = document.createElement('input');
      input.className = 'blocklyToolboxSearchInput';
      input.type = 'search';
      input.placeholder = 'Search blocks...';
      input.setAttribute('aria-label', 'Search toolbox blocks');
      input.value = toolboxSearch;
      const results = document.createElement('span');
      results.className = 'blocklyToolboxSearchResults';
      searchPanel.append(input, results);
      input.addEventListener('input', () => refreshToolbox(input.value));
      toolboxDiv.prepend(searchPanel);
    }

    if (!toolboxDiv.querySelector('.blocklyToolboxResize')) {
      const handle = document.createElement('div');
      handle.className = 'blocklyToolboxResize';
      handle.setAttribute('role', 'separator');
      handle.tabIndex = 0;
      handle.setAttribute('aria-label', 'Resize block toolbox');
      handle.setAttribute('aria-orientation', 'vertical');
      handle.setAttribute('aria-valuemin', '180');
      handle.setAttribute('aria-valuemax', '420');
      handle.title = 'Drag to resize the toolbox';
      handle.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const startX = event.clientX;
        const startWidth = toolboxWidth;
        handle.setPointerCapture(event.pointerId);
        const onMove = (moveEvent) => setToolboxWidth(startWidth + moveEvent.clientX - startX);
        const onUp = () => {
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
          toolboxResizeHandler(toolboxWidth);
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      });
      handle.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        setToolboxWidth(toolboxWidth + direction * (event.shiftKey ? 32 : 12), true);
      });
      toolboxDiv.appendChild(handle);
    }
    setToolboxWidth(toolboxWidth);
  }

  function init(container, options = {}) {
    if (!window.Blockly) {
      throw new Error('Blockly could not be loaded. Check your internet connection and reload.');
    }
    workspaceContainer = container;
    workspaceOptions = { ...options };
    toolboxWidth = Number.isFinite(options.toolboxWidth)
      ? Math.max(180, Math.min(420, Math.round(options.toolboxWidth)))
      : toolboxWidth;
    registerCoreBlocks();
    workspace = Blockly.inject(container, {
      toolbox: coreToolbox(),
      renderer: 'geras',
      grid: { spacing: options.gridSize || 24, length: 0, colour: 'transparent', snap: true },
      zoom: {
        controls: true,
        wheel: true,
        startScale: 1,
        maxScale: 2,
        minScale: 0.4,
        scaleSpeed: 1.2
      },
      move: { scrollbars: true, drag: true, wheel: true },
      trashcan: true,
      sounds: options.sounds !== false,
      media: 'https://unpkg.com/blockly@11.2.2/media/'
    });
    ensureToolboxControls();
    refreshToolbox();
    return workspace;
  }

  function setToolboxResizeHandler(handler) {
    toolboxResizeHandler = typeof handler === 'function' ? handler : () => {};
  }

  function reconfigure(options) {
    const savedState = Blockly.serialization.workspaces.save(workspace);
    workspace.dispose();
    init(workspaceContainer, options);
    Blockly.serialization.workspaces.load(savedState, workspace);
    return workspace;
  }

  function compileValue(block) {
    if (!block) return '';
    const type = block.type;
    if (!valueTypes.has(type)) return '';
    const defType = Object.keys(coreTypes).find((key) => coreTypes[key] === type);
    const def = window.BlocksCore.getBlock(defType);
    const keys = {
      bash_value_text: { text: 'TEXT' },
      bash_value_variable: { name: 'NAME' },
      bash_value_number: { value: 'VALUE' },
      bash_value_ipv4: {
        octet1: 'OCTET_1',
        octet2: 'OCTET_2',
        octet3: 'OCTET_3',
        octet4: 'OCTET_4'
      },
      bash_value_octet: { value: 'VALUE' },
      bash_value_port: { value: 'VALUE' },
      bash_value_directory: { path: 'PATH' },
      bash_value_glob: { pattern: 'PATTERN' },
      bash_value_home: { subpath: 'SUBPATH' },
      bash_value_math: { left: 'LEFT', op: 'OP', right: 'RIGHT' }
    }[type];
    const data = {};
    for (const [key, field] of Object.entries(keys)) {
      data[key] = block.getFieldValue(field);
    }
    return def.renderText({ data }, {});
  }

  function compileCommand(block) {
    const command = String(block.getFieldValue('COMMAND') || '').trim();
    if (!command) return '';
    const args = [];
    let argument = block.getInputTargetBlock('ARGS');
    while (argument) {
      const value = compileValue(argument.getInputTargetBlock('VALUE'));
      if (value) args.push(value);
      argument = argument.getNextBlock();
    }
    return [command, ...args].filter(Boolean).join(' ');
  }

  function compileMod(block) {
    const def = modTypes.get(block.type);
    if (!def) return '';
    const defaults = typeof def.defaultData === 'function' ? def.defaultData() : (def.defaultData || {});
    const data = { ...defaults };
    for (const field of def.fields || []) {
      data[field.key] = block.getFieldValue(field.key) ?? data[field.key];
    }
    return String(def.renderText({ type: def.type, data }, {}) || '').trim();
  }

  function generateCommand() {
    let output = '';
    for (const topBlock of workspace.getTopBlocks(true)) {
      let block = topBlock;
      let pendingOperator = '';
      while (block) {
        if (block.type === coreTypes.and_then) {
          pendingOperator = '&&';
        } else if (block.type === 'bash_operator') {
          pendingOperator = block.getFieldValue('OP') || '&&';
        } else {
          const command = block.type === coreTypes.command
            ? compileCommand(block)
            : modTypes.has(block.type)
              ? compileMod(block)
              : '';
          if (command) {
            if (output && pendingOperator) {
              output += ` ${pendingOperator}\n${command}`;
            } else {
              output += `${output ? '\n' : ''}${command}`;
            }
            pendingOperator = '';
          }
        }
        block = block.getNextBlock();
      }
    }
    return output;
  }

  function generateScript() {
    const command = generateCommand();
    return {
      command,
      script: ['#!/usr/bin/env bash', 'set -u', '', command].join('\n')
    };
  }

  function getUsedModFiles() {
    if (!workspace) return [];
    const used = new Set();
    for (const block of workspace.getAllBlocks(false)) {
      const def = modTypes.get(block.type);
      if (def?.modFile) used.add(def.modFile);
    }
    return Array.from(used);
  }

  function loadLegacyBlocks(blocks) {
    if (!workspace) return;
    workspace.clear();
    const ordered = [...blocks].sort((a, b) => (Number(a.y) || 0) - (Number(b.y) || 0) || (Number(a.x) || 0) - (Number(b.x) || 0));
    let currentCommand = null;
    let previousArgument = null;

    for (const legacy of ordered) {
      const blockType = coreTypes[legacy.type];
      if (!blockType) continue;
      if (legacy.type === 'command') {
        const block = workspace.newBlock(blockType);
        block.setFieldValue(String(legacy.data?.cmd || ''), 'COMMAND');
        block.initSvg();
        block.render();
        block.moveBy(Number(legacy.x) || 40, Number(legacy.y) || 40);
        currentCommand = block;
        previousArgument = null;
      } else if (legacy.type === 'and_then') {
        const block = workspace.newBlock(blockType);
        block.initSvg();
        block.render();
        block.moveBy(Number(legacy.x) || 40, Number(legacy.y) || 40);
        if (currentCommand) currentCommand.nextConnection.connect(block.previousConnection);
        currentCommand = block;
        previousArgument = null;
      } else if (currentCommand && valueTypes.has(blockType)) {
        const argument = workspace.newBlock('bash_argument');
        const value = workspace.newBlock(blockType);
        const fieldMap = {
          text: { text: 'TEXT' },
          variable: { name: 'NAME' },
          number: { value: 'VALUE' },
          ipv4: {
            octet1: 'OCTET_1',
            octet2: 'OCTET_2',
            octet3: 'OCTET_3',
            octet4: 'OCTET_4'
          },
          octet: { value: 'VALUE' },
          port: { value: 'VALUE' },
          directory: { path: 'PATH' },
          glob: { pattern: 'PATTERN' },
          home: { subpath: 'SUBPATH' },
          math: { left: 'LEFT', op: 'OP', right: 'RIGHT' }
        }[legacy.type];
        for (const [key, field] of Object.entries(fieldMap)) {
          const valueToSet = legacy.data?.[key];
          if (valueToSet !== undefined) value.setFieldValue(String(valueToSet), field);
        }
        argument.initSvg();
        value.initSvg();
        argument.render();
        value.render();
        argument.getInput('VALUE').connection.connect(value.outputConnection);
        const target = previousArgument
          ? previousArgument.nextConnection
          : currentCommand.getInput('ARGS').connection;
        target.connect(argument.previousConnection);
        previousArgument = argument;
      }
    }
  }

  return {
    init,
    registerModBlock,
    refreshToolbox,
    setToolboxResizeHandler,
    generateScript,
    getUsedModFiles,
    loadLegacyBlocks,
    reconfigure,
    get workspaceOptions() {
      return workspaceOptions;
    },
    get workspace() {
      return workspace;
    }
  };
})();
