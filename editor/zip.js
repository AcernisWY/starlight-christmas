// ZIP32, stored (uncompressed) entries. All input is plain UTF-8 text.
(() => {
  "use strict";
  const LIMIT = 100 * 1024 * 1024;
  const utf8 = new TextEncoder();
  const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
    for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
    return i;
  });

  function pathBytes(path, files, folders) {
    const parts = path.split("/");
    const device = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *(?:\.|$)/i;
    if (path.length > 65535 || parts.some(part =>
      !part || part.length > 255 || /[. ]$/.test(part) ||
      /[\x00-\x1f<>:"\\|?*]/.test(part) || device.test(part))) {
      throw new Error("压缩包中需要使用合法的相对文件路径。");
    }
    // Windows extraction is case-insensitive. Files must not shadow folders.
    const key = path.normalize("NFC").toLowerCase();
    if (files.has(key) || folders.has(key)) throw new Error("压缩包中存在同名文件或目录。");
    for (let i = key.indexOf("/"); i >= 0; i = key.indexOf("/", i + 1)) {
      const folder = key.slice(0, i);
      if (files.has(folder)) throw new Error("压缩包的文件路径与目录冲突。");
      folders.add(folder);
    }
    files.add(key);
    const bytes = utf8.encode(path);
    if (bytes.length > 65535) throw new Error("压缩包中的文件路径过长。");
    return bytes;
  }

  function checkSize(size) {
    if (size > LIMIT) throw new Error("压缩包超过 100 MB，请减少素材或压缩视频。");
  }

  function pack(entries) {
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
      throw new TypeError("请提供文件名与文本内容组成的对象。");
    }
    const paths = Object.keys(entries);
    if (!paths.length || paths.length >= 65535) throw new Error("压缩包需要 1 到 65534 个文件。");
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const year = Math.max(1980, Math.min(2107, now.getFullYear()));
    const date = ((year - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const files = new Set(), folders = new Set(), records = [], directory = [];
    let offset = 0, directorySize = 0;

    for (const path of paths) {
      const text = entries[path];
      if (typeof text !== "string") throw new TypeError("压缩包仅接受字符串内容。");
      const name = pathBytes(path, files, folders);
      const local = new DataView(new ArrayBuffer(30));
      const central = new DataView(new ArrayBuffer(46));
      const overhead = offset + directorySize + 30 + 46 + 2 * name.length + 22;
      checkSize(overhead + text.length);
      records.push(local, name);

      // Bound temporary allocations even for a long, multibyte message.
      let size = 0, crc = 0xffffffff;
      for (let i = 0; i < text.length;) {
        let end = Math.min(i + 1048576, text.length);
        const last = text.charCodeAt(end - 1);
        if (end < text.length && last >= 0xd800 && last <= 0xdbff) end--;
        const bytes = utf8.encode(text.slice(i, end));
        size += bytes.length;
        checkSize(overhead + size);
        for (let j = 0; j < bytes.length; j++) {
          crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[j]) & 255];
        }
        records.push(bytes);
        i = end;
      }
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true); // UTF-8 filenames
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc ^ 0xffffffff, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, name.length, true);

      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      new Uint8Array(central.buffer, 6, 26).set(new Uint8Array(local.buffer, 4, 26));
      central.setUint32(42, offset, true);
      directory.push(central, name);
      directorySize += central.byteLength + name.length;
      offset += local.byteLength + name.length + size;
    }

    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, paths.length, true);
    end.setUint16(10, paths.length, true);
    end.setUint32(12, directorySize, true);
    end.setUint32(16, offset, true);
    return new Blob([...records, ...directory, end], { type: "application/zip" });
  }

  window.StarZip = { pack };
})();
