import { describe, it, expect } from "vite-plus/test";
import { crc32, createZip, createZipBlob } from "./zip";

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
});
