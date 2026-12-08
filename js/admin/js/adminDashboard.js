
const API_BASE_URL = "http://127.0.0.1:5000";

// Shared refresh request prevents multiple simultaneous refreshes
let refreshPromise = null;

// 1. Dashboard elements
const logoutButton = document.querySelector("#logout-button");
const addProjectButton = document.querySelector("#add-project-button");
const projectFormContainer = document.querySelector("#project-form-container");
const projectForm = document.querySelector("#project-form");
const cancelProjectButton = document.querySelector("#cancel-project-button");
const projectFormStatus = document.querySelector("#project-form-status");
const saveProjectButton = document.querySelector("#save-project-button");

let editingProjectId = null;


// 2. Logout when the session expires

async function endAdminSession() {
    const accessToken = sessionStorage.getItem("adminToken");
    console.log("Logout function started");
    try {
        if (accessToken) {
            console.log("Sending logout request to backend");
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
        // Continue local logout even if the server is unavailable.
    } finally {
        sessionStorage.removeItem("adminToken");

        // Remove any old refresh token from the previous system
        sessionStorage.removeItem("adminRefreshToken");

        window.location.replace("login.html");
    }
}


// 3. Request a new access token
async function refreshAccessToken() {
    // Reuse an existing refresh request if one is already running
    if (refreshPromise) {
        return refreshPromise;
    }

    refreshPromise = (async () => {
        let response;

        try {
            response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
                method: "POST",
                credentials: "include",
                headers: {
                    Accept: "application/json"
                }
            });
        } catch (error) {
            throw new Error("Unable to connect to the authentication server.");
        }

        const result = await response.json();

        if (!response.ok || !result.accessToken) {
            await endAdminSession();

            throw new Error("Your session has expired. Please log in again.");
        }

        // Store only the new access token.
        // The browser handles the HTTP-only refresh cookie.
        sessionStorage.setItem("adminToken", result.accessToken);

        // Remove any refresh token left by the previous system
        sessionStorage.removeItem("adminRefreshToken");

        return result.accessToken;
    })();

    try {
        return await refreshPromise;
    } finally {
        refreshPromise = null;
    }
}


// 4. Send authenticated requests
async function requestAdmin(endpoint, options = {}) {
    let accessToken = sessionStorage.getItem("adminToken");

    // If no access token exists, try refreshing it
    if (!accessToken) {
        accessToken = await refreshAccessToken();
    }

    const sendRequest = (token) => {
        return fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                Accept: "application/json",
                ...options.headers,
                Authorization: `Bearer ${token}`
            }
        });
    };

    // First request
    let response = await sendRequest(accessToken);

    // If access token expired, refresh and retry once
    if (response.status === 401) {
        accessToken = await refreshAccessToken();

        response = await sendRequest(accessToken);
    }

    // If the new token is also rejected, end the session
    if (response.status === 401) {
    await endAdminSession();

    throw new Error("Authentication failed. Please log in again.");
}

    return response;
}


// 5. Protect dashboard
// If there is no access token, loadDashboardData() will try
// to obtain one using the HTTP-only refresh-token cookie.
loadDashboardData();


// 6. Logout
if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        endAdminSession();
    });
}


// 7. Fetch protected data
async function fetchAdminData(endpoint) {
    const response = await requestAdmin(endpoint);

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Unable to load dashboard data.");
    }

    return result;
}


// 8. Load dashboard data
async function loadDashboardData() {
    try {
        const [projectResult, messageResult] = await Promise.all([
            fetchAdminData("/api/projects/admin"),
            fetchAdminData("/api/contact/admin")
        ]);

        const projects = projectResult.projects || [];
        const messages = messageResult.contacts || [];

        updateStatistics(projects, messages);
        displayProjects(projects);
        displayMessages(messages);

    } catch (error) {
        document.querySelector("#projects-list").textContent = error.message;
        document.querySelector("#messages-list").textContent = error.message;
    }
}


// 9. Update statistics
function updateStatistics(projects, messages) {
    document.querySelector("#total-projects").textContent = projects.length;

    document.querySelector("#published-projects").textContent =
        projects.filter(project => project.isPublished).length;

    document.querySelector("#total-messages").textContent = messages.length;

    document.querySelector("#unread-messages").textContent =
        messages.filter(message => !message.isRead).length;
}


// 10. Display projects
function displayProjects(projects) {
    const container = document.querySelector("#projects-list");
    container.replaceChildren();

    if (projects.length === 0) {
        container.textContent = "You haven't added any projects yet.";
        container.className = "dashboard-list empty-message";
        return;
    }

    container.className = "dashboard-list";

    projects.forEach(project => {
        const item = document.createElement("article");
        item.className = "dashboard-item";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = project.title;

        const description = document.createElement("p");
        description.textContent = project.status || "No status";

        details.append(title, description);

        const actions = document.createElement("div");
        actions.className = "project-actions";

        const badge = document.createElement("span");
        badge.className = project.isPublished
            ? "status-label status-published"
            : "status-label status-draft";

        badge.textContent = project.isPublished
            ? "Published"
            : "Unpublished";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-project-button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editProject(project);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-project-button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteProject(project._id, project.title);
        });

        actions.append(badge, editButton, deleteButton);
        item.append(details, actions);
        container.appendChild(item);
    });
}


// 11. Delete project
async function deleteProject(projectId, projectTitle) {
    const confirmed = window.confirm(
        `Are you sure you want to permanently delete "${projectTitle}"?`
    );

    if (!confirmed) return;

    try {
        const response = await requestAdmin(
            `/api/projects/${encodeURIComponent(projectId)}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Failed to delete project.");
        }

        await loadDashboardData();
        alert("Project deleted successfully!");

    } catch (error) {
        alert(error.message || "Unable to delete project.");
    }
}


// 12. Display messages
function displayMessages(messages) {
    const container = document.querySelector("#messages-list");
    container.replaceChildren();

    if (messages.length === 0) {
        container.textContent = "You haven't received any messages yet.";
        container.className = "dashboard-list empty-message";
        return;
    }

    container.className = "dashboard-list";

    messages.forEach(message => {
        const item = document.createElement("article");
        item.className = "dashboard-item";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = message.subject;

        const description = document.createElement("p");
        description.textContent = `${message.name} · ${message.email}`;

        details.append(title, description);

        const badge = document.createElement("span");
        badge.className = message.isRead
            ? "status-label status-published"
            : "status-label status-unread";

        badge.textContent = message.isRead ? "Read" : "Unread";

        item.append(details, badge);
        container.appendChild(item);
    });
}


// 13. Open Add Project form
if (addProjectButton) {
    addProjectButton.addEventListener("click", () => {
        editingProjectId = null;
        projectForm.reset();

        document.querySelector("#project-form-title").textContent =
            "Add New Project";

        saveProjectButton.textContent = "Save Project";
        projectFormStatus.textContent = "";

        projectFormContainer.hidden = false;

        projectFormContainer.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });
}


// 14. Close project form
if (cancelProjectButton) {
    cancelProjectButton.addEventListener("click", () => {
        projectForm.reset();
        editingProjectId = null;

        projectFormContainer.hidden = true;
        projectFormStatus.textContent = "";
        saveProjectButton.textContent = "Save Project";
    });
}


// 15. Edit existing project
function editProject(project) {
    editingProjectId = project._id;

    document.querySelector("#project-form-title").textContent =
        "Edit Project";

    document.querySelector("#project-title").value =
        project.title || "";

    document.querySelector("#project-status").value =
        project.status || "In Progress";

    document.querySelector("#project-description").value =
        project.description || "";

    document.querySelector("#project-technologies").value =
        (project.technologies || []).join(", ");

    document.querySelector("#project-image").value =
        project.image || "";

    document.querySelector("#project-github").value =
        project.githubUrl || "";

    document.querySelector("#project-live").value =
        project.liveUrl || "";

    document.querySelector("#project-sort-order").value =
        project.sortOrder ?? 0;

    document.querySelector("#project-published").checked =
        Boolean(project.isPublished);

    saveProjectButton.textContent = "Save Changes";
    projectFormStatus.textContent = "";

    projectFormContainer.hidden = false;

    projectFormContainer.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// 16. Create or update project
if (projectForm) {
    projectForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const projectData = {
            title: document.querySelector("#project-title").value.trim(),

            status: document.querySelector("#project-status").value,

            description: document.querySelector("#project-description").value.trim(),

            technologies: document.querySelector("#project-technologies").value
                .split(",")
                .map(item => item.trim())
                .filter(item => item !== ""),

            image: document.querySelector("#project-image").value.trim(),

            githubUrl: document.querySelector("#project-github").value.trim(),

            liveUrl: document.querySelector("#project-live").value.trim(),

            sortOrder: Number(
                document.querySelector("#project-sort-order").value
            ) || 0,

            isPublished: document.querySelector("#project-published").checked
        };

        if (!projectData.title || !projectData.description) {
            projectFormStatus.textContent =
                "Please enter the project title and description.";
            return;
        }

        try {
            saveProjectButton.disabled = true;
            saveProjectButton.textContent = "Saving...";
            projectFormStatus.textContent = "Saving your project...";

            const isEditing = Boolean(editingProjectId);

            const endpoint = isEditing
                ? `/api/projects/${encodeURIComponent(editingProjectId)}`
                : "/api/projects";

            const method = isEditing ? "PUT" : "POST";

            const response = await requestAdmin(endpoint, {
                method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(projectData)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to save project.");
            }

            const successMessage = isEditing
                ? "Project updated successfully!"
                : "Project created successfully!";

            projectForm.reset();
            projectFormContainer.hidden = true;
            editingProjectId = null;
            projectFormStatus.textContent = "";
            saveProjectButton.textContent = "Save Project";

            await loadDashboardData();

            alert(successMessage);

        } catch (error) {
            projectFormStatus.textContent = error.message;

        } finally {
            saveProjectButton.disabled = false;

            if (!editingProjectId) {
                saveProjectButton.textContent = "Save Project";
            }
        }
    });
}


// 17. Sidebar active navigation
const sidebarLinks = document.querySelectorAll(".sidebar-nav .nav-link");

sidebarLinks.forEach(link => {
    link.addEventListener("click", () => {
        sidebarLinks.forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});
