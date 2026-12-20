// Messages page: Inbox / Archived / Spam / Blocked folders.

const FOLDER_INFO = {
    inbox: ["Inbox", "Messages from your portfolio contact form."],
    archived: ["Archived", "Messages you've set aside. Move them back to the inbox at any time."],
    spam: ["Spam", "Messages marked as spam. Use \"Not spam\" to bring one back."],
    blocked: ["Blocked", "Senders you've blocked. New messages from these addresses are discarded."]
};

const messagesList = document.querySelector("#messages-list");
const inboxFilter = document.querySelector("#inbox-filter");

let currentFolder = "inbox";
let unreadOnly = false;

function folderFromHash() {
    const name = location.hash.slice(1);
    return FOLDER_INFO[name] ? name : "inbox";
}

function updateChrome(counts) {
    document.querySelectorAll(".tab").forEach(tab => {
        const active = tab.dataset.folder === currentFolder;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
    });

    if (counts) {
        document.querySelectorAll("[data-count]").forEach(badge => {
            badge.textContent = counts[badge.dataset.count] ?? 0;
        });
    }

    document.querySelector("#folder-heading").textContent = FOLDER_INFO[currentFolder][0];
    document.querySelector("#folder-description").textContent = FOLDER_INFO[currentFolder][1];
    inboxFilter.hidden = currentFolder !== "inbox";
}

async function loadMessages() {
    updateChrome();

    try {
        const { contacts, counts } = await fetchAdminData(`/api/contact/admin?folder=${currentFolder}`);
        const shown = currentFolder === "inbox" && unreadOnly
            ? contacts.filter(message => !message.isRead)
            : contacts;

        updateChrome(counts);
        messagesList.replaceChildren();

        if (!shown.length) {
            messagesList.className = "dashboard-list empty-message";
            messagesList.textContent = unreadOnly && currentFolder === "inbox"
                ? "No unread messages."
                : `Nothing in ${FOLDER_INFO[currentFolder][0].toLowerCase()}.`;
            return;
        }

        messagesList.className = "dashboard-list";
        shown.forEach(message => messagesList.appendChild(renderMessage(message, loadMessages)));

    } catch (error) {
        messagesList.textContent = error.message;
    }
}

document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
        location.hash = tab.dataset.folder;
    });
});

window.addEventListener("hashchange", () => {
    currentFolder = folderFromHash();
    unreadOnly = false;
    inboxFilter.querySelectorAll(".filter-button").forEach(button =>
        button.classList.toggle("active", button.dataset.filter === "all"));
    loadMessages();
});

inboxFilter.querySelectorAll(".filter-button").forEach(button => {
    button.addEventListener("click", () => {
        unreadOnly = button.dataset.filter === "unread";
        inboxFilter.querySelectorAll(".filter-button").forEach(other =>
            other.classList.toggle("active", other === button));
        loadMessages();
    });
});

currentFolder = folderFromHash();

initShell();
loadMessages();
