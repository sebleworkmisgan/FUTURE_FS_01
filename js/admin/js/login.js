
const API_BASE_URL = "http://127.0.0.1:5000";

const loginForm = document.querySelector("#login-form");
const loginStatus = document.querySelector("#login-status");
const loginButton = document.querySelector("#login-button");


if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(loginForm);

        const identifier = String(
            formData.get("identifier") || ""
        ).trim();

        const password = String(
            formData.get("password") || ""
        );

        if (!identifier || !password) {
            loginStatus.textContent = "Please enter your login details.";
            loginStatus.className = "is-error";
            return;
        }

        loginButton.disabled = true;
        loginButton.textContent = "Signing in...";

        loginStatus.textContent = "";
        loginStatus.className = "";

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/auth/login`,
                {
                    method: "POST",
                    credentials: "include",  //tells the browser to accept and send cookies for cross-origin requests.
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({
                        identifier,
                        password
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Login failed. Check your credentials."
                );
            }

            if (!result.accessToken) {
                throw new Error(
                    "The server did not return an access token."
                );
            }

            // Store only the access token
            sessionStorage.setItem(
                "adminToken",
                result.accessToken
            );

            // Remove any old refresh token from the previous system
            sessionStorage.removeItem("adminRefreshToken");

            loginStatus.textContent = "Login successful!";
            loginStatus.className = "is-success";

            window.location.href = "dashboard.html";

        } catch (error) {
            loginStatus.textContent =
                error.message || "Unable to connect to the server.";

            loginStatus.className = "is-error";

        } finally {
            loginButton.disabled = false;
            loginButton.innerHTML = 'Sign In <span>→</span>';
        }
    });
}
