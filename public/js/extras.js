// AI chat: "Ask AI about me"

const SUGGESTIONS = [
    "What projects has she built?",
    "What are her skills?",
    "Is she open to internships?"
];

document.body.insertAdjacentHTML("beforeend", `
<div class="chat-panel" id="chat-panel" role="dialog" aria-label="Ask AI about Seblework" hidden>
    <div class="chat-header">
        <strong>Ask AI about Seblework</strong>
        <button type="button" class="chat-close" aria-label="Close chat">&times;</button>
    </div>
    <div class="chat-log" aria-live="polite">
        <p>Hi! Ask me about Seblework's skills, projects or education. AI answers can be wrong.</p>
    </div>
    <div class="chat-suggestions"></div>
    <form>
        <input maxlength="300" placeholder="Type your question" aria-label="Your question" autocomplete="off" required>
        <button>Send</button>
    </form>
</div>
<button type="button" class="chat-toggle" aria-controls="chat-panel" aria-expanded="false">Ask AI about me</button>`);

const panel = document.querySelector("#chat-panel");
const toggle = document.querySelector(".chat-toggle");
const log = panel.querySelector(".chat-log");
const form = panel.querySelector("form");
const input = panel.querySelector("input");
const send = panel.querySelector("form button");
const suggestions = panel.querySelector(".chat-suggestions");

// Last few turns, sent with each question so follow-ups like "tell me more" work.
const history = [];

function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) input.focus();
    else toggle.focus();
}

toggle.addEventListener("click", () => setOpen(panel.hidden));
panel.querySelector(".chat-close").addEventListener("click", () => setOpen(false));
panel.addEventListener("keydown", event => {
    if (event.key === "Escape") setOpen(false);
});

const add = (text, who = "") => {
    const line = Object.assign(document.createElement("p"), { textContent: text, className: who });
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
    return line;
};

async function ask(question) {
    if (!question || send.disabled) return;

    suggestions.hidden = true;
    add(question, "me");
    input.value = "";
    send.disabled = true;

    const reply = add("Thinking...", "thinking");

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question, history: history.slice(-6) })
        });

        let result = {};

        try {
            result = await response.json();
        } catch {
            // The server did not send JSON; the fallback message below is used.
        }

        if (result.answer) {
            reply.textContent = result.answer;
            history.push({ role: "user", text: question }, { role: "model", text: result.answer });
        } else {
            reply.textContent = result.message || "The assistant is unavailable. Please use the contact form.";
        }
    } catch {
        reply.textContent = "The assistant is unavailable. Please use the contact form.";
    }

    reply.classList.remove("thinking");
    log.scrollTop = log.scrollHeight;
    send.disabled = false;
    input.focus();
}

SUGGESTIONS.forEach(question => {
    const chip = Object.assign(document.createElement("button"), {
        type: "button",
        className: "chat-chip",
        textContent: question
    });

    chip.addEventListener("click", () => ask(question));
    suggestions.appendChild(chip);
});

form.addEventListener("submit", event => {
    event.preventDefault();
    ask(input.value.trim());
});
