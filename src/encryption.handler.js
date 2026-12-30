const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const HKDF_INFO = "exhandlers:encryption";
const ALLOWED_ENCODINGS = new Set(["hex", "base64", "base64url"]);

const validateSecret = (secret) => {
  if (
    (typeof secret !== "string" && !Buffer.isBuffer(secret)) ||
    secret.length === 0
  ) {
    throw new Error(
      "Secret key is required and must be a non-empty string or Buffer",
    );
  }
};

const validateOptions = (options) => {
  if (options === undefined) {
    return { encoding: "hex", aad: undefined };
  }

  if (options === null || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("Options must be a plain object");
  }

  const encoding = options.encoding === undefined ? "hex" : options.encoding;
  if (typeof encoding !== "string" || !ALLOWED_ENCODINGS.has(encoding)) {
    throw new RangeError(
      `Unsupported encoding "${encoding}". Expected one of: hex, base64, base64url`,
    );
  }

  const { aad } = options;
  if (aad !== undefined && typeof aad !== "string" && !Buffer.isBuffer(aad)) {
    throw new TypeError("AAD must be a string or Buffer");
  }

  return { encoding, aad };
};

const decodeSegment = (segment, encoding) => {
  let isValid = false;

  if (encoding === "hex") {
    isValid = /^[0-9a-fA-F]*$/.test(segment) && segment.length % 2 === 0;
  } else if (encoding === "base64") {
    isValid = /^[A-Za-z0-9+/]*={0,2}$/.test(segment) && segment.length % 4 === 0;
  } else if (encoding === "base64url") {
    isValid = /^[A-Za-z0-9_-]*$/.test(segment) && segment.length % 4 !== 1;
  }

  if (!isValid) {
    throw new Error("Invalid encrypted data format");
  }

  return Buffer.from(segment, encoding);
};

const deriveKey = (secret, salt) => {
  return Buffer.from(
    crypto.hkdfSync("sha256", secret, salt, HKDF_INFO, KEY_LENGTH),
  );
};

/**
 * Encrypts data using AES-256-GCM with a key derived via HKDF-SHA256.
 *
 * Output format is `salt:iv:authTag:ciphertext` encoded using the chosen encoding.
 *   See the official Node.js crypto module documentation for more details:
 *   @see {@link https://nodejs.org/api/crypto.html}
 *
 * @function encryptHandler
 * @param {string|Buffer} data - The plaintext string or Buffer to encrypt.
 * @param {string|Buffer} secret - Non-empty secret key used for key derivation.
 * @param {Object} [options={}] - Encryption options.
 * @param {string} [options.encoding="hex"] - Output encoding (`hex`, `base64`, or `base64url`).
 * @param {string|Buffer} [options.aad] - Optional Additional Authenticated Data.
 * @returns {string} The encrypted payload formatted as `salt:iv:authTag:ciphertext`.
 *
 * @example
 * ```js
 * const encrypted = encryptHandler("sensitive data", "mySecretKey");
 * const encryptedBase64 = encryptHandler("sensitive data", "mySecretKey", {
 *   encoding: "base64",
 * });
 * ```
 */
const encryptHandler = (data, secret, options = {}) => {
  if (typeof data !== "string" && !Buffer.isBuffer(data)) {
    throw new TypeError("Data to encrypt must be a string or Buffer");
  }

  validateSecret(secret);
  const { encoding, aad } = validateOptions(options);

  const salt = crypto.randomBytes(SALT_LENGTH);
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = deriveKey(secret, salt);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  if (aad !== undefined) {
    cipher.setAAD(typeof aad === "string" ? Buffer.from(aad, "utf8") : aad);
  }

  const plaintext = typeof data === "string" ? Buffer.from(data, "utf8") : data;
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    salt.toString(encoding),
    iv.toString(encoding),
    authTag.toString(encoding),
    encrypted.toString(encoding),
  ].join(":");
};

/**
 * Decrypts a payload produced by `encryptHandler` using AES-256-GCM and HKDF-SHA256.
 *
 * Expects input formatted as `salt:iv:authTag:ciphertext`.
 *   See the official Node.js crypto module documentation for more details:
 *   @see {@link https://nodejs.org/api/crypto.html}
 *
 * @function decryptHandler
 * @param {string} encryptedData - The encrypted payload string to decrypt.
 * @param {string|Buffer} secret - Non-empty secret key used during encryption.
 * @param {Object} [options={}] - Decryption options.
 * @param {string} [options.encoding="hex"] - Encoding used for the payload (`hex`, `base64`, or `base64url`).
 * @param {string|Buffer} [options.aad] - Optional Additional Authenticated Data matching encryption.
 * @returns {string} The decrypted plaintext decoded as a UTF-8 string.
 *
 * @example
 * ```js
 * const decrypted = decryptHandler(encrypted, "mySecretKey");
 * const decryptedBase64 = decryptHandler(encryptedBase64, "mySecretKey", {
 *   encoding: "base64",
 * });
 * ```
 */
const decryptHandler = (encryptedData, secret, options = {}) => {
  if (typeof encryptedData !== "string") {
    throw new TypeError("Encrypted data must be a string");
  }

  validateSecret(secret);
  const { encoding, aad } = validateOptions(options);

  const parts = encryptedData.split(":");
  if (
    parts.length !== 4 ||
    parts[0].length === 0 ||
    parts[1].length === 0 ||
    parts[2].length === 0
  ) {
    throw new Error("Invalid encrypted data format");
  }

  const salt = decodeSegment(parts[0], encoding);
  const iv = decodeSegment(parts[1], encoding);
  const authTag = decodeSegment(parts[2], encoding);
  const ciphertext = decodeSegment(parts[3], encoding);

  if (
    salt.length !== SALT_LENGTH ||
    iv.length !== IV_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH
  ) {
    throw new Error("Invalid encrypted data format");
  }

  const key = deriveKey(secret, salt);

  try {
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    if (aad !== undefined) {
      decipher.setAAD(typeof aad === "string" ? Buffer.from(aad, "utf8") : aad);
    }

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (err) {
    throw new Error("Decryption failed: invalid secret or corrupted data", {
      cause: err,
    });
  }
};

module.exports = { encryptHandler, decryptHandler };
