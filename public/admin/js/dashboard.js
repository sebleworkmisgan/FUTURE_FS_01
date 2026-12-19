// Dashboard: 4 most recent projects + unread and most recent messages.

const projectsContainer = document.querySelector("#projects-list");
const unreadContainer = document.querySelector("#unread-list");
const recentContainer = document.querySelector("#recent-list");

function fillList(container, items, renderItem, emptyText) {
    container.replaceChildren();

    if (!items.length) {
        container.className = "dashboard-list empty-message";
        container.textContent = emptyText;
        return;
    }

    container.className = "dashboard-list";
    items.forEach(item => container.appendChild(renderItem(item)));
}

async function loadDashboard() {
    try {
        const [projectData, messageData] = await Promise.all([
            fetchAdminData("/api/projects/admin?recent=4"),
            fetchAdminData("/api/contact/admin/overview?limit=4")
        ]);

        document.querySelector("#total-projects").textContent = projectData.total;
        document.querySelector("#published-projects").textContent = projectData.published;
        document.querySelector("#total-messages").textContent = messageData.counts.inbox;
        document.querySelector("#unread-messages").textContent = messageData.counts.unread;

        const pill = document.querySelector("#unread-count-pill");
        pill.textContent = messageData.counts.unread;
        pill.hidden = messageData.counts.unread === 0;

        fillList(projectsContainer, projectData.projects,
            project => renderProject(project, loadDashboard),
            "You haven't added any projects yet.");

        fillList(unreadContainer, messageData.unread,
            message => renderMessage(message, loadDashboard, { compact: true }),
            "You're all caught up - no unread messages.");

        fillList(recentContainer, messageData.recent,
            message => renderMessage(message, loadDashboard, { compact: true }),
            "Your inbox is empty.");

    } catch (error) {
        [projectsContainer, unreadContainer, recentContainer].forEach(container => {
            container.textContent = error.message;
        });
    }
}

document.querySelector("#add-project-button")
    .addEventListener("click", () => openProjectForm(null, loadDashboard));

initShell();
loadDashboard();
