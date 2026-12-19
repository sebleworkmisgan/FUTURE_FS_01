const crypto = require("crypto");

// Format: scrypt$<salt hex>$<hash hex>
exports.hashPassword = (password) => {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(String(password), salt, 64);
    return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
};

exports.verifyPassword = (password, stored) => {
    const [algorithm, salt, hash] = String(stored || "").split("$");
    if (algorithm !== "scrypt" || !salt || !hash) return false;

    const expected = Buffer.from(hash, "hex");
    const actual = crypto.scryptSync(
        String(password ?? ""),
        Buffer.from(salt, "hex"),
        expected.length
    );

    return crypto.timingSafeEqual(actual, expected);
};
