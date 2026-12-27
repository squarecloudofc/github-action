import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";

import { resolveVersion } from "./cli.ts";
import { assetName, checkVersion, checksumOf, getInputs } from "./context.ts";

test("every runner maps to a CLI release archive", () => {
  assert.equal(assetName("linux", "x64"), "squarecloud_linux_amd64.tar.gz");
  assert.equal(assetName("linux", "arm64"), "squarecloud_linux_arm64.tar.gz");
  assert.equal(assetName("linux", "arm"), "squarecloud_linux_armv7.tar.gz");
  assert.equal(assetName("linux", "ia32"), "squarecloud_linux_386.tar.gz");
  assert.equal(assetName("darwin", "arm64"), "squarecloud_darwin_arm64.tar.gz");
  assert.equal(assetName("darwin", "x64"), "squarecloud_darwin_amd64.tar.gz");
  assert.equal(assetName("win32", "x64"), "squarecloud_windows_amd64.zip");
  assert.equal(assetName("win32", "arm64"), "squarecloud_windows_arm64.zip");
  assert.throws(() => assetName("freebsd", "x64"), /no build for freebsd/);
  assert.throws(() => assetName("linux", "riscv64"), /no build for linux on riscv64/);
});

test("a pinned version must read SQUARECLOUD_API_KEY", () => {
  for (const ok of ["3.1.0", "3.1.2", "3.10.0", "4.0.0"]) assert.equal(checkVersion(ok), ok);
  for (const old of ["3.0.1", "2.5.9", "1.0.0"]) assert.throws(() => checkVersion(old), /3\.1\.0 or later/);
});

test("a pinned version has all three numbers", () => {
  for (const bad of ["3", "3.5", "3.x", "^3.5.0", "3.5.0/../x", "newest"]) {
    assert.throws(() => checkVersion(bad), /Write all three numbers/);
  }
});

test("`cwd`, the name read up to 2.1.2, still sets the folder", (t) => {
  t.after(() => {
    for (const name of ["TOKEN", "INSTALL-ONLY", "WORKDIR", "CWD"]) delete process.env[`INPUT_${name}`];
  });
  Object.assign(process.env, { INPUT_TOKEN: "x", "INPUT_INSTALL-ONLY": "false", INPUT_WORKDIR: "." });
  assert.equal(getInputs().workdir, ".");
  process.env.INPUT_CWD = "bot";
  assert.equal(getInputs().workdir, "bot");
  process.env.INPUT_WORKDIR = "website";
  assert.equal(getInputs().workdir, "website");
});

test("the latest version is looked up through the runner's proxy", async (t) => {
  const asked: string[] = [];
  const proxy = createServer().on("connect", (request, socket) => {
    asked.push(request.url ?? "");
    socket.end("HTTP/1.1 502 Bad Gateway\r\n\r\n");
  });
  await new Promise<void>((done) => proxy.listen(0, "127.0.0.1", done));
  const saved = { https_proxy: process.env.https_proxy, no_proxy: process.env.no_proxy };
  t.after(() => {
    proxy.close();
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  process.env.https_proxy = `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`;
  process.env.no_proxy = "";

  await assert.rejects(resolveVersion("latest"));
  assert.deepEqual(asked, ["github.com:443"]);
});

test("the checksum is read for the exact archive name", () => {
  const checksums = [
    "aaa  squarecloud_linux_amd64.tar.gz",
    "bbb  squarecloud_linux_arm64.tar.gz",
    "",
  ].join("\n");
  assert.equal(checksumOf(checksums, "squarecloud_linux_arm64.tar.gz"), "bbb");
  assert.equal(checksumOf(checksums, "squarecloud_linux_amd64.tar"), undefined);
});
