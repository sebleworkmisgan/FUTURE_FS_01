// =====================================
// SHARED ADMIN CODE (used by every admin page)
// =====================================

const API_BASE_URL = "";

let refreshPromise = null;

// ---------- small helpers ----------

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

function toast(message, type = "success") {
    let box = document.querySelector("#toast-box");

    if (!box) {
        box = el("div", "toast-box");
        box.id = "toast-box";
        box.setAttribute("role", "status");
        document.body.appendChild(box);
    }

    const item = el("div", `toast toast-${type}`, message);
    box.appendChild(item);

    setTimeout(() => item.remove(), 3500);
}

function confirmDialog(message, { confirmText = "Confirm", danger = false } = {}) {
    return new Promise(resolve => {
        const dialog = el("dialog", "modal modal-small");
        const body = el("p", "confirm-text", message);
        const actions = el("div", "modal-actions");

        const cancel = el("button", "btn btn-ghost", "Cancel");
        const ok = el("button", danger ? "btn btn-danger" : "btn btn-primary", confirmText);

        cancel.type = ok.type = "button";

        const finish = result => {
            dialog.close();
            dialog.remove();
            resolve(result);
        };

        cancel.addEventListener("click", () => finish(false));
        ok.addEventListener("click", () => finish(true));
        dialog.addEventListener("cancel", event => {
            event.preventDefault();
            finish(false);
        });

        actions.append(cancel, ok);
        dialog.append(body, actions);
        document.body.appendChild(dialog);
        dialog.showModal();
        cancel.focus();
    });
}

// ---------- session & authenticated requests ----------

async function endAdminSession() {
    const accessToken = sessionStorage.getItem("adminToken");

    try {
        if (accessToken) {
            await fetch(`${API_BASE_URL}/api/auth/logout`, {
                method: "POST",
                credentials: "include",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    Accept: "application/json"
                }
            });
        }
    } catch (error) {
        // Continue local logout if the server is unavailable.
    } finally {
        sessionStorage.removeItem("adminToken");
        window.location.replace("login.html");
    }
}

async function refreshAccessToken() {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
        let response;

        try {
            response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
                method: "POST",
                credentials: "include",
                headers: { Accept: "application/json" }
            });
        } catch (error) {
            throw new Error("Unable to connect to the authentication server.");
        }

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.accessToken) {
            await endAdminSession();
            throw new Error("Your session has expired. Please log in again.");
        }

        sessionStorage.setItem("adminToken", result.accessToken);
        return result.accessToken;
    })();

    try {
        return await refreshPromise;
    } finally {
        refreshPromise = null;
    }
}

async function requestAdmin(endpoint, options = {}) {
    let accessToken = sessionStorage.getItem("adminToken");

    if (!accessToken) accessToken = await refreshAccessToken();

    const send = token => fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            Accept: "application/json",
            ...options.headers,
            Authorization: `Bearer ${token}`
        }
    });

    let response = await send(accessToken);

    if (response.status === 401) {
        accessToken = await refreshAccessToken();
        response = await send(accessToken);
    }

    if (response.status === 401) {
        await endAdminSession();
        throw new Error("Authentication failed. Please log in again.");
    }

    return response;
}

async function readAdminResponse(response) {
    const raw = await response.text();
    let result;

    try {
        result = JSON.parse(raw);
    } catch {
        throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
    }

    if (!response.ok) throw new Error(result.message || "The request failed.");

    return result;
}

const fetchAdminData = async endpoint => readAdminResponse(await requestAdmin(endpoint));

async function sendAdmin(endpoint, method, body) {
    const options = { method };

    if (body !== undefined) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
    }

    return readAdminResponse(await requestAdmin(endpoint, options));
}

// ---------- dropdown menu (used for project and message actions) ----------

function closeAllMenus(except) {
    document.querySelectorAll(".menu.is-open").forEach(menu => {
        if (menu === except) return;
        menu.classList.remove("is-open");
        menu.querySelector(".menu-trigger").setAttribute("aria-expanded", "false");
        menu.closest(".dashboard-item")?.classList.remove("menu-open");
    });
}

document.addEventListener("click", event => {
    closeAllMenus(event.target.closest(".menu"));
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeAllMenus();
});

// items: [{ text, className?, onClick }]
function createMenu(items, { label = "Actions", kebab = false } = {}) {
    const menu = el("div", "menu");
    const trigger = el("button", kebab ? "menu-trigger menu-kebab" : "menu-trigger");
    const list = el("div", "menu-list");

    trigger.type = "button";
    trigger.setAttribute("aria-haspopup", "true");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-label", label);
    trigger.title = label;
    trigger.textContent = kebab ? "⋮" : `${label} ▾`;

    list.setAttribute("role", "menu");

    items.forEach(item => {
        const button = el("button", `menu-item ${item.className || ""}`, item.text);
        button.type = "button";
        button.setAttribute("role", "menuitem");

        button.addEventListener("click", async () => {
            closeAllMenus();
            await item.onClick();
        });

        list.appendChild(button);
    });

    trigger.addEventListener("click", event => {
        event.stopPropagation();

        const opening = !menu.classList.contains("is-open");
        closeAllMenus(opening ? menu : undefined);

        menu.classList.toggle("is-open", opening);
        trigger.setAttribute("aria-expanded", String(opening));
        menu.closest(".dashboard-item")?.classList.toggle("menu-open", opening);
    });

    menu.append(trigger, list);
    return menu;
}

// ---------- project form (modal) and project card ----------

function openProjectForm(project, onSaved) {
    const isEditing = Boolean(project);
    const dialog = el("dialog", "modal modal-wide");

    dialog.innerHTML = `
        <h3>${isEditing ? "Edit Project" : "Add New Project"}</h3>
        <form id="project-form">
            <div class="project-form-grid">
                <div class="project-input-group">
                    <label for="project-title">Project Title *</label>
                    <input type="text" id="project-title" placeholder="Enter project title" maxlength="120" required>
                </div>
                <div class="project-input-group">
                    <label for="project-status">Project Status</label>
                    <select id="project-status">
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                    </select>
                </div>
                <div class="project-input-group full-width">
                    <label for="project-description">Project Description *</label>
                    <textarea id="project-description" rows="4" maxlength="2000" placeholder="Describe your project..." required></textarea>
                </div>
                <div class="project-input-group full-width">
                    <label for="project-technologies">Technologies Used</label>
                    <input type="text" id="project-technologies" placeholder="HTML, CSS, JavaScript, Node.js">
                    <small>Separate technologies with commas.</small>
                </div>
                <div class="project-input-group full-width">
                    <label for="project-image">Project Image URL</label>
                    <input type="url" id="project-image" placeholder="https://example.com/image.jpg">
                </div>
                <div class="project-input-group">
                    <label for="project-github">GitHub Repository URL</label>
                    <input type="url" id="project-github" placeholder="https://github.com/username/project">
                </div>
                <div class="project-input-group">
                    <label for="project-live">Live Project URL</label>
                    <input type="url" id="project-live" placeholder="https://example.com">
                </div>
                <div class="project-input-group">
                    <label for="project-sort-order">Display Order</label>
                    <input type="number" id="project-sort-order" value="0" min="0">
                </div>
                <div class="project-input-group publish-option">
                    <label for="project-published">
                        <input type="checkbox" id="project-published" checked>
                        Publish this project
                    </label>
                </div>
            </div>
            <p id="project-form-status" role="status" aria-live="polite"></p>
            <div class="modal-actions">
                <button type="button" class="btn btn-ghost" id="cancel-project-button">Cancel</button>
                <button type="submit" class="btn btn-primary" id="save-project-button">
                    ${isEditing ? "Save Changes" : "Save Project"}
                </button>
            </div>
        </form>`;

    const q = selector => dialog.querySelector(selector);

    if (isEditing) {
        q("#project-title").value = project.title || "";
        q("#project-status").value = project.status || "In Progress";
        q("#project-description").value = project.description || "";
        q("#project-technologies").value = (project.technologies || []).join(", ");
        q("#project-image").value = project.image || "";
        q("#project-github").value = project.githubUrl || "";
        q("#project-live").value = project.liveUrl || "";
        q("#project-sort-order").value = project.sortOrder ?? 0;
        q("#project-published").checked = Boolean(project.isPublished);
    }

    const close = () => {
        dialog.close();
        dialog.remove();
    };

    q("#cancel-project-button").addEventListener("click", close);

    q("#project-form").addEventListener("submit", async event => {
        event.preventDefault();

        const status = q("#project-form-status");
        const save = q("#save-project-button");

        const data = {
            title: q("#project-title").value.trim(),
            status: q("#project-status").value,
            description: q("#project-description").value.trim(),
            technologies: q("#project-technologies").value
                .split(",").map(item => item.trim()).filter(Boolean),
            image: q("#project-image").value.trim(),
            githubUrl: q("#project-github").value.trim(),
            liveUrl: q("#project-live").value.trim(),
            sortOrder: Number(q("#project-sort-order").value) || 0,
            isPublished: q("#project-published").checked
        };

        if (!data.title || !data.description) {
            status.className = "is-error";
            status.textContent = "Please enter the project title and description.";
            return;
        }

        save.disabled = true;
        save.textContent = "Saving...";
        status.className = "";
        status.textContent = "";

        try {
            await sendAdmin(
                isEditing ? `/api/projects/${encodeURIComponent(project._id)}` : "/api/projects",
                isEditing ? "PUT" : "POST",
                data
            );

            close();
            toast(isEditing ? "Project updated." : "Project added.");
            await onSaved();
        } catch (error) {
            status.className = "is-error";
            status.textContent = error.message;
            save.disabled = false;
            save.textContent = isEditing ? "Save Changes" : "Save Project";
        }
    });

    document.body.appendChild(dialog);
    dialog.showModal();
    q("#project-title").focus();
}

async function deleteProject(project, onDone) {
    const ok = await confirmDialog(
        `Permanently delete "${project.title}"? This cannot be undone.`,
        { confirmText: "Delete", danger: true }
    );

    if (!ok) return;

    try {
        await sendAdmin(`/api/projects/${encodeURIComponent(project._id)}`, "DELETE");
        toast("Project deleted.");
        await onDone();
    } catch (error) {
        toast(error.message || "Unable to delete project.", "error");
    }
}

function renderProject(project, onChange) {
    const item = el("article", "dashboard-item project-item");

    // Title with the edit/delete dropdown right beside it
    const titleRow = el("div", "item-title-row");
    const title = el("h3", "", project.title);

    const menu = createMenu([
        { text: "Edit", className: "menu-edit", onClick: () => openProjectForm(project, onChange) },
        { text: "Delete", className: "menu-danger", onClick: () => deleteProject(project, onChange) }
    ], { label: "Project actions", kebab: true });

    titleRow.append(title, menu);

    const badges = el("div", "item-badges");
    badges.append(
        el("span", "status-label status-info", project.status || "No status"),
        el("span", project.isPublished ? "status-label status-published" : "status-label status-draft",
            project.isPublished ? "Published" : "Unpublished")
    );

    const description = el("p", "project-description", project.description);

    item.append(titleRow, badges, description);

    if ((project.technologies || []).length) {
        const chips = el("div", "chips");
        project.technologies.forEach(tech => chips.appendChild(el("span", "chip", tech)));
        item.appendChild(chips);
    }

    return item;
}

// ---------- messages ----------

// Tells the notification bell and sidebar badge to refresh.
const notifyMessagesChanged = () => window.dispatchEvent(new Event("messages-changed"));

async function moveMessage(message, status, doneText, onChange) {
    try {
        await sendAdmin(`/api/contact/${encodeURIComponent(message._id)}/status`, "PATCH", { status });
        toast(doneText);
        notifyMessagesChanged();
        await onChange();
    } catch (error) {
        toast(error.message || "Unable to update message.", "error");
    }
}

async function deleteMessage(message, onChange) {
    const ok = await confirmDialog(
        "Permanently delete this message? This cannot be undone.",
        { confirmText: "Delete", danger: true }
    );

    if (!ok) return;

    try {
        await sendAdmin(`/api/contact/${encodeURIComponent(message._id)}`, "DELETE");
        toast("Message deleted.");
        notifyMessagesChanged();
        await onChange();
    } catch (error) {
        toast(error.message || "Unable to delete message.", "error");
    }
}

async function markMessageRead(message, onChange) {
    try {
        await sendAdmin(`/api/contact/${encodeURIComponent(message._id)}/read`, "PATCH");
        notifyMessagesChanged();
        await onChange();
    } catch (error) {
        toast(error.message || "Unable to mark as read.", "error");
    }
}

// The actions available depend on the folder; "Mark as read" only exists for unread inbox messages.
function messageActions(message, onChange, openReply) {
    const status = message.status || "inbox";
    const items = [];

    // "Mark as read" appears only on unread messages, in any folder; read messages skip it.
    if (!message.isRead && status !== "blocked") {
        items.push({ text: "Mark as read", onClick: () => markMessageRead(message, onChange) });
    }

    if (status === "inbox") {
        items.push(
            { text: "Reply", onClick: openReply },
            { text: "Archive", onClick: () => moveMessage(message, "archived", "Message archived.", onChange) },
            { text: "Mark as spam", onClick: () => moveMessage(message, "spam", "Moved to spam.", onChange) },
            { text: "Block sender", className: "menu-danger", onClick: () => blockSender(message, onChange) }
        );
    } else if (status === "archived") {
        items.push(
            { text: "Move to inbox", onClick: () => moveMessage(message, "inbox", "Moved to inbox.", onChange) },
            { text: "Mark as spam", onClick: () => moveMessage(message, "spam", "Moved to spam.", onChange) },
            { text: "Block sender", className: "menu-danger", onClick: () => blockSender(message, onChange) }
        );
    } else if (status === "spam") {
        items.push(
            { text: "Not spam", onClick: () => moveMessage(message, "inbox", "Moved to inbox.", onChange) },
            { text: "Block sender", className: "menu-danger", onClick: () => blockSender(message, onChange) }
        );
    } else if (status === "blocked") {
        items.push(
            { text: "Unblock sender", onClick: () => moveMessage(message, "inbox", "Sender unblocked.", onChange) }
        );
    }

    items.push({ text: "Delete", className: "menu-danger", onClick: () => deleteMessage(message, onChange) });

    return items;
}

async function blockSender(message, onChange) {
    const ok = await confirmDialog(
        `Block ${message.email}? Future messages from this address will be discarded.`,
        { confirmText: "Block sender", danger: true }
    );

    if (ok) await moveMessage(message, "blocked", "Sender blocked.", onChange);
}

// options: { compact } - compact trims the text for dashboard lists
function renderMessage(message, onChange, { compact = false } = {}) {
    const unread = (message.status || "inbox") === "inbox" && !message.isRead;
    const item = el("article", `dashboard-item message-item${unread ? " is-unread" : ""}`);

    const head = el("div", "item-title-row message-head");
    const titleWrap = el("div", "message-title");

    if (unread) {
        const dot = el("span", "unread-dot");
        dot.title = "Unread";
        titleWrap.appendChild(dot);
    }

    titleWrap.appendChild(el("h3", "", message.subject || "No subject"));

    // Reply form (only used for inbox messages)
    const replyForm = el("form", "reply-form");
    replyForm.hidden = true;

    const textarea = el("textarea", "reply-textarea");
    textarea.rows = 5;
    textarea.maxLength = 5000;
    textarea.required = true;
    textarea.placeholder = "Write your email reply here...";

    const replyStatus = el("p", "reply-status");
    replyStatus.setAttribute("role", "status");

    const send = el("button", "btn btn-primary", "Send Reply");
    const cancel = el("button", "btn btn-ghost", "Cancel");
    send.type = "submit";
    cancel.type = "button";

    const buttons = el("div", "reply-form-actions");
    buttons.append(send, cancel);

    replyForm.append(
        el("label", "", `Reply to ${message.name || "Contact"}`),
        textarea,
        buttons,
        replyStatus
    );

    cancel.addEventListener("click", () => {
        replyForm.reset();
        replyForm.hidden = true;
        replyStatus.textContent = "";
    });

    replyForm.addEventListener("submit", async event => {
        event.preventDefault();

        send.disabled = true;
        send.textContent = "Sending...";
        replyStatus.textContent = "";

        try {
            await sendAdmin(
                `/api/contact/${encodeURIComponent(message._id)}/reply`,
                "POST",
                { message: textarea.value.trim() }
            );

            toast("Reply sent.");
            notifyMessagesChanged();
            await onChange();
        } catch (error) {
            replyStatus.textContent = error.message;
            send.disabled = false;
            send.textContent = "Send Reply";
        }
    });

    const menu = createMenu(
        messageActions(message, onChange, () => {
            replyForm.hidden = !replyForm.hidden;
            if (!replyForm.hidden) textarea.focus();
        }),
        { label: "Actions" }
    );

    head.append(titleWrap, menu);

    const meta = el("p", "message-meta",
        `${message.name || "Unknown"} · ${message.email || "No email"} · ${formatDate(message.createdAt)}`);

    const body = el("div", compact ? "message-body message-body-compact" : "message-body",
        message.message || "No message content.");

    item.append(head, meta, body, replyForm);
    return item;
}

// ---------- page shell: sidebar badge, notification bell, profile chip, logout ----------

const NOTIFY_REFRESH_MS = 30000;

function renderNotifications(data) {
    const badge = document.querySelector("#notify-badge");
    const list = document.querySelector("#notify-list");
    const unread = data.counts.unread;

    if (badge) {
        badge.textContent = unread > 99 ? "99+" : unread;
        badge.hidden = unread === 0;
    }

    document.querySelector("#notify-button")?.setAttribute(
        "aria-label",
        unread ? `Notifications, ${unread} unread messages` : "Notifications, no unread messages"
    );

    if (!list) return;

    list.replaceChildren();

    if (!data.unread.length) {
        list.appendChild(el("p", "notify-empty", "No new messages."));
        return;
    }

    data.unread.forEach(message => {
        const preview = (message.message || "").replace(/\s+/g, " ").slice(0, 80);
        const link = el("a", "notify-item");
        link.href = "messages.html#inbox";
        link.append(
            el("strong", "", message.subject || "No subject"),
            el("span", "notify-preview", preview + ((message.message || "").length > 80 ? "…" : "")),
            el("span", "", `${message.name || "Unknown"} · ${formatDate(message.createdAt)}`)
        );
        list.appendChild(link);
    });
}

async function refreshNotifications() {
    try {
        renderNotifications(await fetchAdminData("/api/contact/admin/overview?limit=5"));
    } catch (error) {
        // The bell is non-critical; keep the page usable if this request fails.
    }
}

async function initShell() {
    document.querySelector("#logout-button")?.addEventListener("click", endAdminSession);

    const bell = document.querySelector("#notify-button");
    const panel = document.querySelector("#notify-panel");

    if (bell && panel) {
        bell.addEventListener("click", event => {
            event.stopPropagation();
            panel.hidden = !panel.hidden;
            bell.setAttribute("aria-expanded", String(!panel.hidden));
            if (!panel.hidden) refreshNotifications();
        });

        document.addEventListener("click", event => {
            if (!panel.hidden && !event.target.closest(".notify-wrap")) {
                panel.hidden = true;
                bell.setAttribute("aria-expanded", "false");
            }
        });
    }

    window.addEventListener("messages-changed", refreshNotifications);
    setInterval(refreshNotifications, NOTIFY_REFRESH_MS);

    refreshNotifications();

    try {
        const { profile } = await fetchAdminData("/api/admin/profile");
        const chip = document.querySelector("#profile-chip-name");
        if (chip) chip.textContent = profile.username;
        return profile;
    } catch (error) {
        return null;
    }
}
