export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const UTF8_FLAG = 0x0800;
const ZIP_VERSION = 20;
const LOCAL_FILE_HEADER_SIGNATURE = 0x04034b50;
const CENTRAL_DIR_HEADER_SIGNATURE = 0x02014b50;
const END_OF_CENTRAL_DIR_SIGNATURE = 0x06054b50;

export function createZip(entries: ZipEntry[]): Uint8Array {
  const prepared = entries.map((entry) => ({
    nameBytes: textEncoder.encode(entry.name),
    data: entry.data,
    crc: crc32(entry.data),
  }));

  let localTotalSize = 0;
  let centralTotalSize = 0;
  for (const item of prepared) {
    localTotalSize += 30 + item.nameBytes.length + item.data.length;
    centralTotalSize += 46 + item.nameBytes.length;
  }

  const output = new Uint8Array(localTotalSize + centralTotalSize + 22);
  const view = new DataView(output.buffer);

  let localOffset = 0;
  let centralOffset = localTotalSize;

  for (const item of prepared) {
    const entryOffset = localOffset;
    const size = item.data.length;
    const nameLen = item.nameBytes.length;

    // Local file header
    view.setUint32(localOffset, LOCAL_FILE_HEADER_SIGNATURE, true);
    view.setUint16(localOffset + 4, ZIP_VERSION, true);
    view.setUint16(localOffset + 6, UTF8_FLAG, true);
    view.setUint16(localOffset + 8, 0, true); // STORE (no compression)
    view.setUint16(localOffset + 10, 0, true); // mod time
    view.setUint16(localOffset + 12, 0, true); // mod date
    view.setUint32(localOffset + 14, item.crc, true);
    view.setUint32(localOffset + 18, size, true);
    view.setUint32(localOffset + 22, size, true);
    view.setUint16(localOffset + 26, nameLen, true);
    view.setUint16(localOffset + 28, 0, true); // extra length
    output.set(item.nameBytes, localOffset + 30);
    output.set(item.data, localOffset + 30 + nameLen);
    localOffset += 30 + nameLen + size;

    // Central directory header
    view.setUint32(centralOffset, CENTRAL_DIR_HEADER_SIGNATURE, true);
    view.setUint16(centralOffset + 4, ZIP_VERSION, true); // version made by
    view.setUint16(centralOffset + 6, ZIP_VERSION, true); // version needed
    view.setUint16(centralOffset + 8, UTF8_FLAG, true);
    view.setUint16(centralOffset + 10, 0, true); // STORE
    view.setUint16(centralOffset + 12, 0, true); // mod time
    view.setUint16(centralOffset + 14, 0, true); // mod date
    view.setUint32(centralOffset + 16, item.crc, true);
    view.setUint32(centralOffset + 20, size, true);
    view.setUint32(centralOffset + 24, size, true);
    view.setUint16(centralOffset + 28, nameLen, true);
    view.setUint16(centralOffset + 30, 0, true); // extra length
    view.setUint16(centralOffset + 32, 0, true); // comment length
    view.setUint16(centralOffset + 34, 0, true); // disk number start
    view.setUint16(centralOffset + 36, 0, true); // internal attrs
    view.setUint32(centralOffset + 38, 0, true); // external attrs
    view.setUint32(centralOffset + 42, entryOffset, true);
    output.set(item.nameBytes, centralOffset + 46);
    centralOffset += 46 + nameLen;
  }

  // End of central directory record
  view.setUint32(centralOffset, END_OF_CENTRAL_DIR_SIGNATURE, true);
  view.setUint16(centralOffset + 4, 0, true); // disk number
  view.setUint16(centralOffset + 6, 0, true); // central dir start disk
  view.setUint16(centralOffset + 8, prepared.length, true);
  view.setUint16(centralOffset + 10, prepared.length, true);
  view.setUint32(centralOffset + 12, centralTotalSize, true);
  view.setUint32(centralOffset + 16, localTotalSize, true);
  view.setUint16(centralOffset + 20, 0, true); // comment length

  return output;
}

export function createZipBlob(entries: ZipEntry[]): Blob {
  const bytes = createZip(entries);
  return new Blob(
    [bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer],
    {
      type: "application/zip",
    },
  );
}

function findEocdOffset(bytes: Uint8Array, view: DataView): number {
  const minOffset = Math.max(0, bytes.length - 22 - 0xffff);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (
      view.getUint32(i, true) === END_OF_CENTRAL_DIR_SIGNATURE &&
      i + 22 + view.getUint16(i + 20, true) === bytes.length
    ) {
      return i;
    }
  }
  throw new Error("Invalid ZIP file: end of central directory not found.");
}

const MAX_ZIP_ENTRY_BYTES = 50 * 1024 * 1024;

async function inflateRaw(data: Uint8Array, maxBytes: number): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Deflate decompression is not supported in this browser.");
  }
  const stream = new DecompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  const payload = data.slice();
  const writePromise = writer.write(payload).then(() => writer.close());
  writePromise.catch(() => {});
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel("Decompressed entry exceeds maximum allowed size.").catch(() => {});
      throw new Error("Invalid ZIP file: decompressed entry exceeds allowed size.");
    }
    chunks.push(value);
  }
  await writePromise;

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export async function readZipEntries(bytes: Uint8Array): Promise<ZipEntry[]> {
  if (bytes.length < 22) {
    throw new Error("Invalid ZIP file: archive is too short.");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = findEocdOffset(bytes, view);
  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);

  if (cdOffset + cdSize > eocdOffset) {
    throw new Error("Invalid ZIP file: central directory exceeds archive bounds.");
  }

  const entries: ZipEntry[] = [];
  let cursor = cdOffset;

  for (let i = 0; i < entryCount; i += 1) {
    if (cursor + 46 > eocdOffset || view.getUint32(cursor, true) !== CENTRAL_DIR_HEADER_SIGNATURE) {
      throw new Error("Invalid ZIP file: corrupt central directory header.");
    }

    const method = view.getUint16(cursor + 10, true);
    const expectedCrc = view.getUint32(cursor + 16, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);

    if (cursor + 46 + nameLen + extraLen + commentLen > eocdOffset) {
      throw new Error("Invalid ZIP file: central directory entry exceeds bounds.");
    }

    const name = textDecoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;

    if (
      localOffset + 30 > bytes.length ||
      view.getUint32(localOffset, true) !== LOCAL_FILE_HEADER_SIGNATURE
    ) {
      throw new Error(`Invalid ZIP file: corrupt local header for "${name}".`);
    }

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compSize;

    if (dataEnd > bytes.length) {
      throw new Error(`Invalid ZIP file: entry "${name}" exceeds archive bounds.`);
    }

    if (uncompSize > MAX_ZIP_ENTRY_BYTES) {
      throw new Error(`Invalid ZIP file: entry "${name}" exceeds maximum allowed size.`);
    }
    const compressed = bytes.subarray(dataStart, dataEnd);
    let data: Uint8Array;
    if (method === 0) {
      data = compressed.slice();
    } else if (method === 8) {
      data = await inflateRaw(compressed, uncompSize);
    } else {
      throw new Error(`Unsupported ZIP compression method (${method}) for "${name}".`);
    }

    if (data.byteLength !== uncompSize) {
      throw new Error(`Invalid ZIP file: size mismatch for "${name}".`);
    }
    if (crc32(data) !== expectedCrc) {
      throw new Error(`Invalid ZIP file: CRC-32 mismatch for "${name}".`);
    }

    entries.push({ name, data });
  }

  return entries;
}
