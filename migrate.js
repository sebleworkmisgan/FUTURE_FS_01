const fs = require("fs");
const path = require("path");
const db = require("./db");
const { hashPassword } = require("./passwords");

async function hasColumn(table, column) {
    const [rows] = await db.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
        [table, column]
    );
    return rows.length > 0;
}

// Safe to run on every start: creates missing tables/columns and seeds the admin once.
module.exports = async function migrate() {
    const schema = fs.readFileSync(path.join(__dirname, "database", "schema.sql"), "utf8");
    for (const statement of schema.split(";").filter((s) => s.trim())) {
        await db.query(statement);
    }

    // Older databases: add the message status column (and carry over archived messages).
    if (!(await hasColumn("messages", "status"))) {
        await db.query("ALTER TABLE messages ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'inbox'");
        if (await hasColumn("messages", "is_archived")) {
            await db.query("UPDATE messages SET status = 'archived' WHERE is_archived = 1");
        }
    }

    // Older admin tables: add the column that signs out other sessions after a password change.
    if (!(await hasColumn("admin_users", "token_version"))) {
        await db.query("ALTER TABLE admin_users ADD COLUMN token_version INT NOT NULL DEFAULT 0");
    }

    // First run: create the admin account from .env. After that the database is the source of truth,
    // so changing username/email/password in the admin page is never overwritten by .env.
    const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM admin_users");
    if (!total) {
        const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
        if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
            throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD in .env to create the first admin.");
        }
        await db.query(
            "INSERT INTO admin_users (username, email, password_hash) VALUES (?, ?, ?)",
            [ADMIN_USERNAME, (ADMIN_EMAIL || "").toLowerCase(), hashPassword(ADMIN_PASSWORD)]
        );
    }
};
