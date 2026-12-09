/* =========================================
   PORTFOLIO FRONTEND
   Public API contract:
   GET  /api/projects  -> { projects: [{ title, description, status,
        technologies: [], image, liveUrl, githubUrl }] }
   POST /api/contact  -> { message: "..." }
========================================= */

const API_BASE_URL = "https://future-fs-01-portfolio-backend.onrender.com";
function apiUrl(path) {
    return `${API_BASE_URL}${path}`;
}

/* =========================================
   1. ACTIVE NAVIGATION
========================================= */

const sections = document.querySelectorAll("main section");
const navLinks = document.querySelectorAll(".nav-links a");

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            navLinks.forEach((link) => link.classList.remove("active"));

            const activeLink = document.querySelector(
                `.nav-links a[href="#${entry.target.id}"]`
            );

            if (activeLink) activeLink.classList.add("active");
        });
    }, {
        rootMargin: "-35% 0px -55% 0px"
    });

    sections.forEach((section) => observer.observe(section));
}

/* =========================================
   2. PROJECTS
   The preview data keeps the section populated while the backend
   is being developed. Once GET /api/projects responds, API data
   replaces this temporary preview automatically.
========================================= */

const projectGrid = document.querySelector("#projects-grid");
const projectsStatus = document.querySelector("#projects-status");

const PROJECT_PREVIEW_DATA = [
    {
        title: "Personal Portfolio Website",
        description: "A responsive portfolio showcasing my background, technical skills, and development journey. The backend and project management features are being developed.",
        status: "In Progress",
        technologies: ["HTML", "CSS", "JavaScript", "Node.js", "Express", "MongoDB"],
        image: "assets/images/project-1.jpg",
        liveUrl: "",
        githubUrl: ""
    },
    {
        title: "LeadFlow CRM",
        description: "A lead management application with lead tracking, status updates, follow-up notes, REST APIs, and JWT-protected access.",
        status: "Completed",
        technologies: ["HTML", "CSS", "JavaScript", "Node.js", "Express", "MongoDB", "JWT"],
        image: "assets/images/leadflow-crm.jpg",
        liveUrl: "",
        githubUrl: "https://github.com/sebleworkmisgan/FUTURE_FS_02"
    },
    {
        title: "ABOL BUNA",
        description: "An Ethiopian coffee website concept inspired by traditional coffee culture, designed to showcase coffee products and the Ethiopian coffee ceremony.",
        status: "In Progress",
        technologies: ["HTML", "CSS", "JavaScript"],
        image: "assets/images/project-2.jpg",
        liveUrl: "",
        githubUrl: ""
    },
    {
        title: "Ethiopian Recommendation Platform",
        description: "A recommendation platform concept designed to help users discover useful resources based on their interests.",
        status: "In Progress",
        technologies: ["HTML", "CSS", "JavaScript"],
        image: "assets/images/project-3.jpg",
        liveUrl: "",
        githubUrl: ""
    }
];

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = text;
    return element;
}

function safeExternalUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";

    try {
        const url = new URL(value, window.location.origin);
        if (url.protocol !== "http:" && url.protocol !== "https:") return "";
        return url.href;
    } catch {
        return "";
    }
}

function createProjectCard(project) {
    const card = createElement("article", "project-card");
    const imageContainer = createElement("div", "project-image");
    const title = typeof project.title === "string" && project.title.trim()
        ? project.title.trim()
        : "Untitled Project";

    if (typeof project.image === "string" && project.image.trim()) {
        const image = document.createElement("img");
        image.src = project.image;
        image.alt = `${title} preview`;
        image.loading = "lazy";
        image.addEventListener("error", () => {
            image.remove();
            imageContainer.appendChild(
                createElement("div", "project-image-placeholder", title)
            );
        }, { once: true });
        imageContainer.appendChild(image);
    } else {
        imageContainer.appendChild(
            createElement("div", "project-image-placeholder", title)
        );
    }

    const content = createElement("div", "project-content");
    const statusText = typeof project.status === "string" ? project.status : "In Progress";
    const normalizedStatus = statusText.toLowerCase().replace(/\s+/g, "-");
    const statusClass = normalizedStatus === "completed"
        ? "completed"
        : normalizedStatus === "in-progress"
            ? "in-progress"
            : "";

    content.appendChild(createElement(
        "span",
        `project-status ${statusClass}`.trim(),
        statusText
    ));
    content.appendChild(createElement("h3", "", title));
    content.appendChild(createElement(
        "p",
        "",
        typeof project.description === "string" ? project.description : ""
    ));

    const technologies = Array.isArray(project.technologies)
        ? project.technologies
        : [];

    if (technologies.length) {
        const techContainer = createElement("div", "project-tech");
        technologies.forEach((technology) => {
            if (typeof technology === "string" && technology.trim()) {
                techContainer.appendChild(createElement("span", "", technology.trim()));
            }
        });
        content.appendChild(techContainer);
    }

    const links = createElement("div", "project-links");
    const liveUrl = safeExternalUrl(project.liveUrl);
    const githubUrl = safeExternalUrl(project.githubUrl);

    if (liveUrl) {
        const liveLink = createElement("a", "", "Live Demo");
        liveLink.href = liveUrl;
        liveLink.target = "_blank";
        liveLink.rel = "noopener noreferrer";
        links.appendChild(liveLink);
    }

    if (githubUrl) {
        const githubLink = createElement("a", "", "GitHub");
        githubLink.href = githubUrl;
        githubLink.target = "_blank";
        githubLink.rel = "noopener noreferrer";
        links.appendChild(githubLink);
    }

    if (!liveUrl && !githubUrl) {
        links.appendChild(createElement("span", "disabled-link", "Coming Soon"));
    }

    content.appendChild(links);
    card.append(imageContainer, content);
    return card;
}

function renderProjects(projects) {
    if (!projectGrid) return;

    projectGrid.replaceChildren();

    projects.forEach((project) => {
        if (project && typeof project === "object") {
            projectGrid.appendChild(createProjectCard(project));
        }
    });

    projectGrid.setAttribute("aria-busy", "false");

    if (projectsStatus) {
        projectsStatus.textContent = projects.length
            ? ""
            : "No projects have been published yet. Please check back soon.";
    }
}

async function loadProjects() {
    if (!projectGrid) return;

    try {
        const response = await fetch(`${API_BASE_URL}/api/projects`);

        if (!response.ok) {
            throw new Error(`Projects request failed (${response.status}).`);
        }

        const result = await response.json();

        const projects = Array.isArray(result.projects)
            ? result.projects
            : [];

        renderProjects(projects);

    } catch (error) {
        renderProjects(PROJECT_PREVIEW_DATA);

        if (projectsStatus) {
            projectsStatus.textContent =
                "Unable to load live projects. Showing preview projects.";
        }

        console.error("Projects API error:", error.message);
    }
}

loadProjects();

/* =========================================
   3. CONTACT FORM
========================================= */


const contactForm = document.querySelector("#contact-form");

if (contactForm) {
    const statusMessage = document.querySelector("#form-status");
    const submitButton = contactForm.querySelector('button[type="submit"]');

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(contactForm);

        const name = String(formData.get("name") || "").trim();
        const email = String(formData.get("email") || "").trim();
        const subject = String(formData.get("subject") || "").trim();
        const message = String(formData.get("message") || "").trim();

        // Validate required fields
        if (!name || !email || !subject || !message) {
            if (statusMessage) {
                statusMessage.textContent = "Please fill in all fields.";
                statusMessage.className = "is-error";
            }
            return;
        }

        // Validate email format
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            if (statusMessage) {
                statusMessage.textContent = "Please enter a valid email address.";
                statusMessage.className = "is-error";
            }
            return;
        }

        // Disable button while submitting
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Sending...";
        }

        if (statusMessage) {
            statusMessage.textContent = "";
            statusMessage.className = "";
        }

        try {
            const response = await fetch(apiUrl("/api/contact"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    subject,
                    message
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Unable to send your message. Please try again."
                );
            }

            if (statusMessage) {
                statusMessage.textContent =
                    result.message || "Your message was sent successfully.";

                statusMessage.className = "is-success";
            }

            contactForm.reset();

        } catch (error) {
            if (statusMessage) {
                statusMessage.textContent =
                    error.message || "Unable to connect to the server. Please try again.";

                statusMessage.className = "is-error";
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.innerHTML = 'Send Message <span>➤</span>';
            }
        }
    });
}


/* =========================================
   4. HAMBURGER MENU
========================================= */

const menuToggle = document.querySelector("#menu-toggle");
const navLinksMenu = document.querySelector("#nav-links");

if (menuToggle && navLinksMenu) {
    function closeMobileMenu() {
        navLinksMenu.classList.remove("show");
        menuToggle.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
        menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
    }

    menuToggle.addEventListener("click", () => {
        const isOpen = navLinksMenu.classList.toggle("show");
        menuToggle.classList.toggle("open", isOpen);
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close navigation menu" : "Open navigation menu"
        );
        menuToggle.innerHTML = isOpen
            ? '<span class="two-lines"><span></span><span></span></span>'
            : '<i class="fas fa-bars"></i>';
    });

    navLinksMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMobileMenu);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMobileMenu();
    });
}
