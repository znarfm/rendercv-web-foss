import { describe, it, expect } from "vite-plus/test";
import { forAllAsync } from "@/test/property";
import { crc32, createZip, createZipBlob, readZipEntries } from "./zip";

const enc = new TextEncoder();
const dec = new TextDecoder();

function parseZipEntries(zip: Uint8Array): Array<{ name: string; data: Uint8Array; crc: number }> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const eocdOffset = zip.length - 22;
  expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  expect(cdOffset + cdSize).toBe(eocdOffset);

  const entries: Array<{ name: string; data: Uint8Array; crc: number }> = [];
  let cursor = cdOffset;
  for (let i = 0; i < entryCount; i++) {
    expect(view.getUint32(cursor, true)).toBe(0x02014b50);
    const flags = view.getUint16(cursor + 8, true);
    expect(flags & 0x0800).toBe(0x0800);
    const method = view.getUint16(cursor + 10, true);
    expect(method).toBe(0);
    const crc = view.getUint32(cursor + 16, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    expect(compSize).toBe(uncompSize);
    const nameLen = view.getUint16(cursor + 28, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = dec.decode(zip.subarray(cursor + 46, cursor + 46 + nameLen));

    // Verify local file header matches
    expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const data = zip.slice(dataStart, dataStart + uncompSize);
    expect(view.getUint32(localOffset + 14, true)).toBe(crc);
    expect(dec.decode(zip.subarray(localOffset + 30, localOffset + 30 + localNameLen))).toBe(name);

    entries.push({ name, data, crc });
    cursor += 46 + nameLen;
  }

  expect(cursor).toBe(eocdOffset);
  return entries;
}

describe("zip", () => {
  it("computes standard IEEE CRC-32 test vectors", () => {
    expect(crc32(new Uint8Array())).toBe(0x00000000);
    expect(crc32(enc.encode("123456789"))).toBe(0xcbf43926);
    expect(crc32(enc.encode("hello"))).toBe(0x3610a686);
  });

  it("creates a valid empty ZIP archive", () => {
    const zip = createZip([]);
    expect(zip.length).toBe(22);
    expect(parseZipEntries(zip)).toEqual([]);
  });

  it("stores multiple files with exact payloads and UTF-8 names", () => {
    const input = [
      { name: "resume.yaml", data: enc.encode("cv:\n  name: Jane Doe\n") },
      { name: "résumé_日本語.txt", data: enc.encode("hello world") },
      { name: "binary.bin", data: new Uint8Array([0, 1, 2, 255, 128, 64]) },
    ];

    const zip = createZip(input);
    const parsed = parseZipEntries(zip);

    expect(parsed).toHaveLength(3);
    for (let i = 0; i < input.length; i++) {
      expect(parsed[i].name).toBe(input[i].name);
      expect(parsed[i].data).toEqual(input[i].data);
      expect(parsed[i].crc).toBe(crc32(input[i].data));
    }
  });

  it("createZipBlob returns an application/zip Blob matching createZip", async () => {
    const entries = [{ name: "a.txt", data: enc.encode("abc") }];
    const blob = createZipBlob(entries);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/zip");
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(createZip(entries));
  });

  it("readZipEntries round-trips STORE entries created by createZip", async () => {
    const input = [
      { name: "resume.yaml", data: enc.encode("cv:\n  name: Jane Doe\n") },
      { name: "photos/résumé.png", data: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]) },
      { name: "manifest.json", data: enc.encode('{"version":1,"resumes":[]}') },
    ];
    const zip = createZip(input);
    const out = await readZipEntries(zip);
    expect(out).toEqual(input);
  });

  it("readZipEntries reads DEFLATE entries when DecompressionStream is available", async () => {
    if (typeof CompressionStream === "undefined" || typeof DecompressionStream === "undefined") {
      return;
    }
    const nameBytes = enc.encode("hello.txt");
    const raw = enc.encode("hello deflate ".repeat(20));
    const crc = crc32(raw);

    const cs = new CompressionStream("deflate-raw");
    const writer = cs.writable.getWriter();
    const wp = writer.write(raw.slice()).then(() => writer.close());
    const reader = cs.readable.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
    }
    await wp;
    const comp = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      comp.set(c, off);
      off += c.byteLength;
    }

    const localSize = 30 + nameBytes.length + comp.length;
    const cdSize = 46 + nameBytes.length;
    const zip = new Uint8Array(localSize + cdSize + 22);
    const v = new DataView(zip.buffer);
    v.setUint32(0, 0x04034b50, true);
    v.setUint16(4, 20, true);
    v.setUint16(6, 0x0800, true);
    v.setUint16(8, 8, true); // DEFLATE
    v.setUint32(14, crc, true);
    v.setUint32(18, comp.length, true);
    v.setUint32(22, raw.length, true);
    v.setUint16(26, nameBytes.length, true);
    zip.set(nameBytes, 30);
    zip.set(comp, 30 + nameBytes.length);

    v.setUint32(localSize, 0x02014b50, true);
    v.setUint16(localSize + 4, 20, true);
    v.setUint16(localSize + 6, 20, true);
    v.setUint16(localSize + 8, 0x0800, true);
    v.setUint16(localSize + 10, 8, true);
    v.setUint32(localSize + 16, crc, true);
    v.setUint32(localSize + 20, comp.length, true);
    v.setUint32(localSize + 24, raw.length, true);
    v.setUint16(localSize + 28, nameBytes.length, true);
    v.setUint32(localSize + 42, 0, true);
    zip.set(nameBytes, localSize + 46);

    const eocd = localSize + cdSize;
    v.setUint32(eocd, 0x06054b50, true);
    v.setUint16(eocd + 8, 1, true);
    v.setUint16(eocd + 10, 1, true);
    v.setUint32(eocd + 12, cdSize, true);
    v.setUint32(eocd + 16, localSize, true);

    const out = await readZipEntries(zip);
    expect(out).toEqual([{ name: "hello.txt", data: raw }]);
  });

  it("readZipEntries throws on invalid or corrupted ZIP bytes", async () => {
    await expect(readZipEntries(new Uint8Array([1, 2, 3]))).rejects.toThrow(/too short/i);
    const bad = createZip([{ name: "a.txt", data: enc.encode("abc") }]);
    bad[bad.length - 1] = 0xff;
    // Flip a payload byte to trigger CRC mismatch
    const tampered = createZip([{ name: "a.txt", data: enc.encode("abc") }]);
    tampered[30 + 5] ^= 0x01;
    await expect(readZipEntries(tampered)).rejects.toThrow(/CRC-32 mismatch/i);
  });

  it("round-trips arbitrary generated entry lists identically", async () => {
    await forAllAsync(
      40,
      (rng) =>
        rng.array(
          () => ({
            name: `${rng.string(16, "abcdefghijklmnopqrstuvwxyz0123456789_-é日") || "f"}.bin`,
            data: rng.bytes(0, 128),
          }),
          0,
          6,
        ),
      async (entries) => {
        const zip = createZip(entries);
        const readBack = await readZipEntries(zip);
        expect(readBack).toEqual(entries);
      },
    );
  });

  it("rejects single-bit payload tampering and any truncation", async () => {
    await forAllAsync(
      30,
      (rng) => {
        const name = "payload.bin";
        const data = rng.bytes(4, 64);
        const flipIndex = rng.int(0, data.length - 1);
        const zip = createZip([{ name, data }]);
        const truncateLen = rng.int(0, zip.length - 1);
        return { name, zip, flipIndex, truncateLen };
      },
      async ({ name, zip, flipIndex, truncateLen }) => {
        const tampered = zip.slice();
        tampered[30 + name.length + flipIndex] ^= 0x01;
        await expect(readZipEntries(tampered)).rejects.toThrow(/CRC-32 mismatch/i);

        const truncated = zip.subarray(0, truncateLen);
        await expect(readZipEntries(truncated)).rejects.toThrow(/Invalid ZIP|too short/i);
      },
    );
  });
});
