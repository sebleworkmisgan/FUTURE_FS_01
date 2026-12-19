const db = require("../db");
const migrate = require("../migrate");

const web = ["HTML", "CSS", "JavaScript"];
const seed = [
    ["Personal Portfolio Website", "A full-stack portfolio with a contact form, project management and an admin dashboard.", "Completed", [...web, "Node.js", "Express", "MySQL"], ""],
    ["LeadFlow CRM", "A lead management application with lead tracking, status updates, follow-up notes, REST APIs, and JWT-protected access.", "Completed", [...web, "Node.js", "Express", "MongoDB", "JWT"], "https://github.com/sebleworkmisgan/FUTURE_FS_02"],
    ["ABOL BUNA", "An Ethiopian coffee website concept showcasing coffee products and the Ethiopian coffee ceremony.", "In Progress", web, ""],
    ["Ethiopian Recommendation Platform", "A platform concept that helps users discover useful resources based on their interests.", "In Progress", web, ""]
];

(async () => {
    // Creates/upgrades every table and the first admin account (from .env).
    await migrate();

    const [[{ total }]] = await db.query("SELECT COUNT(*) AS total FROM projects");
    if (!total) {
        for (const [i, [title, description, status, tech, github]] of seed.entries()) {
            await db.query("INSERT INTO projects (title, description, status, technologies, github_url, sort_order) VALUES (?)",
                [[title, description, status, JSON.stringify(tech), github, i + 1]]);
        }
    }
    console.log("Database ready.");
    await db.end();
})().catch((error) => { console.error(error.message); process.exit(1); });
