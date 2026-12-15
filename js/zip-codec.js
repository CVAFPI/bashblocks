// Pure JavaScript ZIP encoder/decoder (STORE method + CRC-32)
window.ZipCodec = (() => {
  const crcTable = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function concatUint8(arrays) {
    const total = arrays.reduce((sum, a) => sum + a.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const a of arrays) {
      out.set(a, offset);
      offset += a.length;
    }
    return out;
  }

  function u16(v) {
    const b = new Uint8Array(2);
    new DataView(b.buffer).setUint16(0, v, true);
    return b;
  }

  function u32(v) {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v >>> 0, true);
    return b;
  }

  // entries: Array<{ path: string, data: Uint8Array | string }>
  function createZip(entries) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.path);
      const dataBytes = typeof entry.data === 'string'
        ? encoder.encode(entry.data)
        : entry.data;
      const checksum = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (signature 0x04034b50)
      const localHeader = concatUint8([
        u32(0x04034b50),
        u16(20),        // version needed
        u16(0x0800),    // UTF-8 flag
        u16(0),         // compression 0 = STORE
        u16(0),         // mod time
        u16(0x0021),    // mod date
        u32(checksum),
        u32(size),
        u32(size),
        u16(nameBytes.length),
        u16(0),         // extra len
        nameBytes
      ]);

      localParts.push(localHeader, dataBytes);

      // Central directory header (signature 0x02014b50)
      const centralHeader = concatUint8([
        u32(0x02014b50),
        u16(20),        // version made by
        u16(20),        // version needed
        u16(0x0800),    // UTF-8 flag
        u16(0),         // STORE
        u16(0),
        u16(0x0021),
        u32(checksum),
        u32(size),
        u32(size),
        u16(nameBytes.length),
        u16(0),         // extra len
        u16(0),         // comment len
        u16(0),         // disk start
        u16(0),         // internal attrs
        u32(0),         // external attrs
        u32(offset),
        nameBytes
      ]);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBytes.length;
    }

    const centralDir = concatUint8(centralParts);
    const eocd = concatUint8([
      u32(0x06054b50),
      u16(0),
      u16(0),
      u16(entries.length),
      u16(entries.length),
      u32(centralDir.length),
      u32(offset),
      u16(0)
    ]);

    return new Blob([concatUint8([...localParts, centralDir, eocd])], {
      type: 'application/zip'
    });
  }

  // Returns Map<string, Uint8Array>
  async function readZip(fileOrBlob) {
    const buf = await fileOrBlob.arrayBuffer();
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);
    const decoder = new TextDecoder();
    const files = new Map();

    // Find End of Central Directory (0x06054b50) from tail
    let eocdOffset = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) {
      throw new Error('Invalid ZIP / archive header (EOCD not found).');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let cdPos = view.getUint32(eocdOffset + 16, true);

    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(cdPos, true) !== 0x02014b50) {
        throw new Error('Corrupt central directory entry.');
      }
      const method = view.getUint16(cdPos + 10, true);
      const compSize = view.getUint32(cdPos + 20, true);
      const nameLen = view.getUint16(cdPos + 28, true);
      const extraLen = view.getUint16(cdPos + 30, true);
      const commentLen = view.getUint16(cdPos + 32, true);
      const localHeaderOffset = view.getUint32(cdPos + 42, true);

      const name = decoder.decode(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen));

      // Read local file header to get data start
      const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
      const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;

      if (!name.endsWith('/')) {
        if (method !== 0) {
          throw new Error(`Unsupported compression method (${method}) in "${name}". Only STORE (0) is supported.`);
        }
        files.set(name, bytes.slice(dataStart, dataStart + compSize));
      }

      cdPos += 46 + nameLen + extraLen + commentLen;
    }

    return files;
  }

  return { createZip, readZip };
})();