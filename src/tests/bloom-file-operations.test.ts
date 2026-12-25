import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "fs-extra";
import os from "os";
import path from "path";

import { performBloomFileOperation } from "../common/bloom-file-operations";

let root: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "bloom-ops-"));
});

afterEach(async () => {
  await fs.remove(root);
});

describe("performBloomFileOperation", () => {
  test("replacing a folder that contains the source never deletes the source", async () => {
    // Moving <root>/b/b into <root> targets <root>/b, which holds the source.
    const source = path.join(root, "b", "b");
    await fs.outputFile(path.join(source, "keep.txt"), "keep");

    for (const operation of ["move", "copy"] as const) {
      const result = await performBloomFileOperation(operation, [source], root, true);
      expect(result.failed).toHaveLength(1);
      expect(await fs.readFile(path.join(source, "keep.txt"), "utf8")).toBe("keep");
    }
  });

  test("a large file moved onto itself keeps its content", async () => {
    const source = path.join(root, "big.bin");
    const size = 11 * 1024 * 1024;
    await fs.writeFile(source, Buffer.alloc(size, 1));

    for (const operation of ["move", "copy"] as const) {
      const result = await performBloomFileOperation(operation, [source], root, true);
      expect(result.failed).toHaveLength(1);
      expect((await fs.stat(source)).size).toBe(size);
    }
  });
});
