const API = "http://localhost:5000/api";

let token = localStorage.getItem("taskFlowToken");
let currentUser =
    JSON.parse(localStorage.getItem("taskFlowUser")) || null;

let projects = [];
let tasks = [];
let authMode = "login";

// ===============================
// ELEMENTS
// ===============================

const authContainer = document.getElementById("authContainer");
const appContainer = document.getElementById("appContainer");

const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");

const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authSubmit = document.getElementById("authSubmit");

const projectModal = document.getElementById("projectModal");
const taskModal = document.getElementById("taskModal");

const createProjectBtn =
    document.getElementById("createProjectBtn");

const createTaskBtn =
    document.getElementById("createTaskBtn");

// ===============================
// LOGIN / REGISTER MODE
// ===============================

document.getElementById("loginTab").addEventListener("click", () => {
    setAuthMode("login");
});

document.getElementById("registerTab").addEventListener("click", () => {
    setAuthMode("register");
});

function setAuthMode(mode) {
    authMode = mode;

    document.getElementById("loginTab").classList.toggle(
        "active",
        mode === "login"
    );

    document.getElementById("registerTab").classList.toggle(
        "active",
        mode === "register"
    );

    nameInput.hidden = mode === "login";
    nameInput.required = mode === "register";

    authSubmit.textContent =
        mode === "login" ? "Login" : "Create Account";

    authMessage.textContent = "";
}

// ===============================
// AUTHENTICATION
// ===============================

authForm.addEventListener("submit", async event => {
    event.preventDefault();

    const endpoint =
        authMode === "login"
            ? "/auth/login"
            : "/auth/register";

    const body = {
        email: emailInput.value.trim(),
        password: passwordInput.value
    };

    if (authMode === "register") {
        body.name = nameInput.value.trim();
    }

    try {
        const response = await fetch(API + endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Authentication failed"
            );
        }

        if (authMode === "register") {
            authMessage.style.color = "green";
            authMessage.textContent =
                "Account created successfully! Please login.";

            setAuthMode("login");
            passwordInput.value = "";
            return;
        }

        token = data.token;
        currentUser = data.user;

        localStorage.setItem("taskFlowToken", token);
        localStorage.setItem(
            "taskFlowUser",
            JSON.stringify(currentUser)
        );

        showApp();

    } catch (error) {
        authMessage.style.color = "#d04444";
        authMessage.textContent = error.message;
    }
});

// ===============================
// SHOW APPLICATION
// ===============================

function showApp() {
    authContainer.hidden = true;
    appContainer.hidden = false;

    document.getElementById("welcomeText").textContent =
        `Welcome back, ${currentUser?.name || "User"}!`;

    document.getElementById("settingsName").textContent =
        `Name: ${currentUser?.name || "User"}`;

    document.getElementById("settingsEmail").textContent =
        `Email: ${currentUser?.email || "Not available"}`;

    showPage("dashboard");

    loadDashboard();
}

// ===============================
// API REQUEST HELPER
// ===============================

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(API + endpoint, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const responseText = await response.text();

    let data = {};

    try {
        data = JSON.parse(responseText);
    } catch {
        data = {
            message: responseText
        };
    }

    if (response.status === 401) {
        logout();
        throw new Error("Please login again.");
    }

    if (!response.ok) {
        throw new Error(
            `HTTP ${response.status}: ${
                data.message || "Request failed"
            }`
        );
    }

    return data;
}

// ===============================
// LOAD PROJECTS AND TASKS
// ===============================

async function loadDashboard() {
    try {
        projects = await apiRequest("/projects");

        tasks = [];

        for (const project of projects) {
            const projectTasks = await apiRequest(
                `/tasks/project/${project._id}`
            );

            tasks.push(...projectTasks);
        }

        renderProjects();
        renderTasks();
        updateStats();
        updateProjectOptions();

    } catch (error) {
        console.error("Dashboard error:", error);
        alert(error.message);
    }
}

// ===============================
// RENDER PROJECTS
// ===============================

function renderProjects() {
    const projectList =
        document.getElementById("projectList");

    if (!projects.length) {
        projectList.innerHTML =
            "<p>No projects yet. Create your first project!</p>";
        return;
    }

    projectList.innerHTML = projects.map(project => `
        <div class="project-card">
            <h3>${escapeHTML(project.name)}</h3>

            <p>
                ${escapeHTML(
                    project.description || "No description"
                )}
            </p>

            <small>
                ${
                    project.deadline
                        ? "Deadline: " +
                          new Date(
                              project.deadline
                          ).toLocaleDateString()
                        : "No deadline"
                }
            </small>

            <button
                type="button"
                class="delete-project-btn"
                data-id="${project._id}">
                Delete Project
            </button>
        </div>
    `).join("");

    // DELETE PROJECT
    projectList
        .querySelectorAll(".delete-project-btn")
        .forEach(button => {
            button.addEventListener("click", async () => {
                const confirmed = confirm(
                    "Delete this project and all its tasks and comments?"
                );

                if (!confirmed) return;

                try {
                    await apiRequest(
                        `/projects/${button.dataset.id}`,
                        {
                            method: "DELETE"
                        }
                    );

                    alert("Project deleted successfully!");

                    await loadDashboard();

                } catch (error) {
                    alert(error.message);
                }
            });
        });
}

// ===============================
// RENDER TASKS
// ===============================

function renderTasks() {
    const todo = document.getElementById("todoTasks");
    const progress = document.getElementById("progressTasks");
    const done = document.getElementById("doneTasks");

    todo.innerHTML = "";
    progress.innerHTML = "";
    done.innerHTML = "";

    if (!tasks.length) {
        todo.innerHTML = "<p>No tasks created yet.</p>";
        return;
    }

    tasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        card.innerHTML = `
            <h4>${escapeHTML(task.title)}</h4>

            <p>
                ${escapeHTML(
                    task.description || "No description"
                )}
            </p>

            <span class="priority">
                ${escapeHTML(task.priority || "Medium")}
            </span>

            <select class="status-select">
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
            </select>

            <div class="comments-section">
                <button
                    type="button"
                    class="comments-toggle">
                    💬 Comments
                </button>

                <div class="comments-content" hidden>
                    <div class="comments-list">
                        Loading comments...
                    </div>

                    <form class="comment-form">
                        <input
                            type="text"
                            class="comment-input"
                            placeholder="Write a comment..."
                            required
                        >

                        <button type="submit">Send</button>
                    </form>
                </div>
            </div>
        `;

        // TASK STATUS
        const statusSelect =
            card.querySelector(".status-select");

        statusSelect.value = task.status;

        statusSelect.addEventListener("change", async () => {
            await updateTaskStatus(
                task._id,
                statusSelect.value
            );
        });

        // COMMENTS
        const toggle =
            card.querySelector(".comments-toggle");

        const content =
            card.querySelector(".comments-content");

        const commentsList =
            card.querySelector(".comments-list");

        toggle.addEventListener("click", async () => {
            content.hidden = !content.hidden;

            if (!content.hidden) {
                await loadComments(
                    task._id,
                    commentsList
                );
            }
        });

        // ADD COMMENT
        const commentForm =
            card.querySelector(".comment-form");

        commentForm.addEventListener("submit", async event => {
            event.preventDefault();

            const input =
                card.querySelector(".comment-input");

            const text = input.value.trim();

            if (!text) return;

            try {
                await apiRequest(
                    `/comments/${task._id}`,
                    {
                        method: "POST",
                        body: JSON.stringify({ text })
                    }
                );

                input.value = "";

                await loadComments(
                    task._id,
                    commentsList
                );

            } catch (error) {
                alert(error.message);
            }
        });

        // PLACE TASK IN CORRECT COLUMN
        if (task.status === "In Progress") {
            progress.appendChild(card);
        } else if (task.status === "Completed") {
            done.appendChild(card);
        } else {
            todo.appendChild(card);
        }
    });
}

// ===============================
// LOAD COMMENTS
// ===============================

async function loadComments(taskId, container) {
    try {
        const comments =
            await apiRequest(`/comments/${taskId}`);

        if (!comments.length) {
            container.innerHTML =
                "<p>No comments yet.</p>";
            return;
        }

        container.innerHTML = comments.map(comment => {
            const authorId =
                comment.author?._id || comment.author;

            const userId =
                currentUser?._id || currentUser?.id;

            const isOwner =
                String(authorId) === String(userId);

            return `
                <div class="comment-item">
                    <strong>
                        ${escapeHTML(
                            comment.author?.name || "User"
                        )}
                    </strong>

                    <p>${escapeHTML(comment.text)}</p>

                    <small>
                        ${new Date(
                            comment.createdAt
                        ).toLocaleString()}
                    </small>

                    ${
                        isOwner
                            ? `
                                <button
                                    type="button"
                                    class="delete-comment-btn"
                                    data-id="${comment._id}">
                                    Delete
                                </button>
                            `
                            : ""
                    }
                </div>
            `;
        }).join("");

        // DELETE COMMENT
        container
            .querySelectorAll(".delete-comment-btn")
            .forEach(button => {
                button.addEventListener("click", async () => {
                    if (!confirm("Delete this comment?")) {
                        return;
                    }

                    try {
                        await apiRequest(
                            `/comments/${button.dataset.id}`,
                            {
                                method: "DELETE"
                            }
                        );

                        await loadComments(
                            taskId,
                            container
                        );

                    } catch (error) {
                        alert(error.message);
                    }
                });
            });

    } catch (error) {
        console.error("Comments error:", error);
        container.textContent = error.message;
    }
}

// ===============================
// UPDATE TASK STATUS
// ===============================

async function updateTaskStatus(taskId, status) {
    try {
        await apiRequest(
            `/tasks/${taskId}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({ status })
            }
        );

        await loadDashboard();

    } catch (error) {
        alert(error.message);
    }
}

// ===============================
// UPDATE STATISTICS
// ===============================

function updateStats() {
    document.getElementById("totalProjects").textContent =
        projects.length;

    document.getElementById("totalTasks").textContent =
        tasks.length;

    document.getElementById("completedTasks").textContent =
        tasks.filter(
            task => task.status === "Completed"
        ).length;
}

// ===============================
// PROJECT OPTIONS FOR TASK FORM
// ===============================

function updateProjectOptions() {
    const select =
        document.getElementById("taskProject");

    select.innerHTML =
        '<option value="">Select Project</option>';

    projects.forEach(project => {
        const option = document.createElement("option");

        option.value = project._id;
        option.textContent = project.name;

        select.appendChild(option);
    });
}

// ===============================
// NAVIGATION
// ===============================

const pageSections = {
    dashboard: document.getElementById("dashboardPage"),
    projects: document.getElementById("projectsPage"),
    tasks: document.getElementById("tasksPage"),
    settings: document.getElementById("settingsPage")
};

function showPage(pageName) {
    // Hide all pages
    Object.values(pageSections).forEach(section => {
        if (section) {
            section.hidden = true;
        }
    });

    // Show selected page
    if (pageSections[pageName]) {
        pageSections[pageName].hidden = false;
    }

    // Update active sidebar button
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    // Update page title
    const titles = {
        dashboard: "Dashboard",
        projects: "Projects",
        tasks: "My Tasks",
        settings: "Settings"
    };

    document.getElementById("pageTitle").textContent =
        titles[pageName] || "Dashboard";

    // Show correct create buttons
    createProjectBtn.hidden =
        pageName !== "projects" &&
        pageName !== "dashboard";

    createTaskBtn.hidden =
        pageName !== "tasks";
}

// Sidebar buttons
document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// ===============================
// PROJECT MODAL
// ===============================

createProjectBtn.addEventListener("click", () => {
    projectModal.hidden = false;
});

document.getElementById("closeProjectModal")
    .addEventListener("click", () => {
        projectModal.hidden = true;
    });

// ===============================
// CREATE PROJECT
// ===============================

document.getElementById("projectForm")
    .addEventListener("submit", async event => {
        event.preventDefault();

        try {
            await apiRequest("/projects", {
                method: "POST",
                body: JSON.stringify({
                    name: document.getElementById(
                        "projectName"
                    ).value,

                    description: document.getElementById(
                        "projectDescription"
                    ).value,

                    deadline: document.getElementById(
                        "projectDeadline"
                    ).value || null
                })
            });

            event.target.reset();
            projectModal.hidden = true;

            await loadDashboard();

        } catch (error) {
            alert(error.message);
        }
    });

// ===============================
// TASK MODAL
// ===============================

createTaskBtn.addEventListener("click", () => {
    if (!projects.length) {
        alert("Please create a project first.");
        return;
    }

    taskModal.hidden = false;
});

document.getElementById("closeTaskModal")
    .addEventListener("click", () => {
        taskModal.hidden = true;
    });

// ===============================
// CREATE TASK
// ===============================

document.getElementById("taskForm")
    .addEventListener("submit", async event => {
        event.preventDefault();

        try {
            await apiRequest("/tasks", {
                method: "POST",
                body: JSON.stringify({
                    title: document.getElementById(
                        "taskTitle"
                    ).value,

                    description: document.getElementById(
                        "taskDescription"
                    ).value,

                    project: document.getElementById(
                        "taskProject"
                    ).value,

                    priority: document.getElementById(
                        "taskPriority"
                    ).value,

                    deadline: document.getElementById(
                        "taskDeadline"
                    ).value || null
                })
            });

            event.target.reset();
            taskModal.hidden = true;

            await loadDashboard();

        } catch (error) {
            alert(error.message);
        }
    });

// ===============================
// LOGOUT
// ===============================

document.getElementById("logoutBtn")
    .addEventListener("click", logout);

function logout() {
    localStorage.removeItem("taskFlowToken");
    localStorage.removeItem("taskFlowUser");

    token = null;
    currentUser = null;

    appContainer.hidden = true;
    authContainer.hidden = false;

    authForm.reset();
    setAuthMode("login");
}

// ===============================
// HTML ESCAPING
// ===============================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// ===============================
// INITIALIZE
// ===============================

if (token && currentUser) {
    showApp();
} else {
    setAuthMode("login");
}