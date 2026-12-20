// Projects page: every project, with edit/delete in a dropdown beside each title.

const list = document.querySelector("#projects-list");

async function loadProjects() {
    try {
        const { projects, total, published } = await fetchAdminData("/api/projects/admin");

        document.querySelector("#projects-summary").textContent =
            `${total} total · ${published} published`;

        list.replaceChildren();

        if (!projects.length) {
            list.className = "dashboard-list empty-message";
            list.textContent = "You haven't added any projects yet.";
            return;
        }

        list.className = "dashboard-list";
        projects.forEach(project => list.appendChild(renderProject(project, loadProjects)));

    } catch (error) {
        list.textContent = error.message;
    }
}

document.querySelector("#add-project-button")
    .addEventListener("click", () => openProjectForm(null, loadProjects));

initShell();
loadProjects();
