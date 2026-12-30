const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");

const { encryptHandler, decryptHandler } = require("../index");

describe("encryption handlers", () => {
  const secret = "super-secret-key";

  it("exports encryptHandler and decryptHandler from package entry point", () => {
    assert.equal(typeof encryptHandler, "function");
    assert.equal(typeof decryptHandler, "function");
  });

  it("round-trips ASCII, JSON, Unicode, empty string, Buffer, and large payloads", () => {
    const cases = [
      { input: "hello world", expected: "hello world" },
      {
        input: JSON.stringify({ id: 42, role: "admin", active: true }),
        expected: JSON.stringify({ id: 42, role: "admin", active: true }),
      },
      { input: "你好世界 🔐 こんにちは", expected: "你好世界 🔐 こんにちは" },
      { input: "", expected: "" },
      { input: Buffer.from("buffer payload", "utf8"), expected: "buffer payload" },
      { input: "a".repeat(64 * 1024), expected: "a".repeat(64 * 1024) },
    ];

    for (const { input, expected } of cases) {
      const encrypted = encryptHandler(input, secret);
      assert.equal(decryptHandler(encrypted, secret), expected);
    }
  });

  it("produces non-deterministic ciphertexts for identical input", () => {
    const first = encryptHandler("same plaintext", secret);
    const second = encryptHandler("same plaintext", secret);

    assert.notEqual(first, second);
    assert.equal(decryptHandler(first, secret), "same plaintext");
    assert.equal(decryptHandler(second, secret), "same plaintext");
  });

  it("supports hex, base64, and base64url encodings and rejects mismatches", () => {
    for (const encoding of ["hex", "base64", "base64url"]) {
      const encrypted = encryptHandler("encoded message", secret, { encoding });
      assert.equal(
        decryptHandler(encrypted, secret, { encoding }),
        "encoded message",
      );
    }

    const hexEncrypted = encryptHandler("mismatch", secret, { encoding: "hex" });
    assert.throws(
      () => decryptHandler(hexEncrypted, secret, { encoding: "base64" }),
      /Invalid encrypted data format/,
    );
  });

  it("supports optional AAD as string or Buffer and enforces matching AAD", () => {
    const encrypted = encryptHandler("secret payload", secret, {
      aad: "user:123",
    });
    assert.equal(
      decryptHandler(encrypted, secret, { aad: "user:123" }),
      "secret payload",
    );
    assert.equal(
      decryptHandler(encrypted, secret, { aad: Buffer.from("user:123", "utf8") }),
      "secret payload",
    );
    assert.throws(
      () => decryptHandler(encrypted, secret, { aad: "user:456" }),
      /Decryption failed/,
    );
    assert.throws(
      () => decryptHandler(encrypted, secret),
      /Decryption failed/,
    );
  });

  it("supports Buffer secret keys", () => {
    const keyBuffer = crypto.randomBytes(32);
    const encrypted = encryptHandler("buffer key test", keyBuffer);
    assert.equal(decryptHandler(encrypted, keyBuffer), "buffer key test");
  });

  it("rejects wrong secret keys", () => {
    const encrypted = encryptHandler("top secret", secret);
    assert.throws(
      () => decryptHandler(encrypted, "wrong-secret"),
      /Decryption failed/,
    );
  });

  it("detects tampering across salt, iv, authTag, and ciphertext", () => {
    const encrypted = encryptHandler("tamper check", secret);
    const flipByte = (hex) => {
      const buf = Buffer.from(hex, "hex");
      buf[0] ^= 0xff;
      return buf.toString("hex");
    };

    const parts = encrypted.split(":");
    for (let i = 0; i < parts.length; i++) {
      const tampered = [...parts];
      tampered[i] = flipByte(tampered[i]);
      assert.throws(
        () => decryptHandler(tampered.join(":"), secret),
        /Decryption failed/,
      );
    }
  });

  it("rejects truncated authTag and malformed payload formats", () => {
    const parts = encryptHandler("format check", secret).split(":");
    const truncatedTag = [
      parts[0],
      parts[1],
      parts[2].slice(0, parts[2].length - 2),
      parts[3],
    ].join(":");

    assert.throws(
      () => decryptHandler(truncatedTag, secret),
      /Invalid encrypted data format/,
    );
    assert.throws(
      () => decryptHandler("only:two:parts", secret),
      /Invalid encrypted data format/,
    );
    assert.throws(
      () => decryptHandler(":iv:tag:data", secret),
      /Invalid encrypted data format/,
    );

    const invalidHex = ["z".repeat(32), parts[1], parts[2], parts[3]].join(":");
    assert.throws(
      () => decryptHandler(invalidHex, secret),
      /Invalid encrypted data format/,
    );

    const oddHex = [parts[0].slice(0, -1), parts[1], parts[2], parts[3]].join(":");
    assert.throws(
      () => decryptHandler(oddHex, secret),
      /Invalid encrypted data format/,
    );
  });

  it("validates input arguments strictly", () => {
    assert.throws(() => encryptHandler(123, secret), TypeError);
    assert.throws(() => encryptHandler(null, secret), TypeError);
    assert.throws(() => decryptHandler(123, secret), TypeError);

    assert.throws(() => encryptHandler("x", ""), /Secret key is required/);
    assert.throws(() => encryptHandler("x", Buffer.alloc(0)), /Secret key is required/);
    assert.throws(() => encryptHandler("x", null), /Secret key is required/);
    assert.throws(() => decryptHandler("a:b:c:d", ""), /Secret key is required/);

    assert.throws(() => encryptHandler("x", secret, null), TypeError);
    assert.throws(() => encryptHandler("x", secret, []), TypeError);
    assert.throws(() => encryptHandler("x", secret, { encoding: "utf8" }), RangeError);
    assert.throws(() => encryptHandler("x", secret, { aad: 42 }), TypeError);
    assert.throws(() => decryptHandler("a:b:c:d", secret, { encoding: "ascii" }), RangeError);
    assert.throws(() => decryptHandler("a:b:c:d", secret, { aad: {} }), TypeError);
  });
});
