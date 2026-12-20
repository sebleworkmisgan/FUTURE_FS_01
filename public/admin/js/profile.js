// Profile page: change username, email and password.

const profileForm = document.querySelector("#profile-form");
const profileStatus = document.querySelector("#profile-status");
const saveProfileButton = document.querySelector("#save-profile-button");

const field = id => document.querySelector(`#profile-${id}`);

function setStatus(message, type = "") {
    profileStatus.textContent = message;
    profileStatus.className = type ? `is-${type}` : "";
}

initShell().then(profile => {
    if (!profile) return;
    field("username").value = profile.username;
    field("email").value = profile.email;
});

profileForm.addEventListener("submit", async event => {
    event.preventDefault();

    const username = field("username").value.trim();
    const email = field("email").value.trim();
    const newPassword = field("new-password").value;
    const confirmPassword = field("confirm-password").value;
    const currentPassword = field("current-password").value;

    if (!username || !email) {
        return setStatus("Username and email are required.", "error");
    }

    if (newPassword && newPassword.length < 8) {
        return setStatus("New password must be at least 8 characters.", "error");
    }

    if (newPassword !== confirmPassword) {
        return setStatus("The new passwords do not match.", "error");
    }

    if (!currentPassword) {
        return setStatus("Enter your current password to save changes.", "error");
    }

    saveProfileButton.disabled = true;
    saveProfileButton.textContent = "Saving...";
    setStatus("");

    try {
        const result = await sendAdmin("/api/admin/profile", "PUT", {
            username, email, newPassword, currentPassword
        });

        // A password change signs out other sessions; the server sends this one a fresh token.
        if (result.accessToken) sessionStorage.setItem("adminToken", result.accessToken);

        document.querySelector("#profile-chip-name").textContent = result.profile.username;
        field("new-password").value = "";
        field("confirm-password").value = "";
        field("current-password").value = "";

        setStatus(result.message, "success");
        toast(result.message);

    } catch (error) {
        setStatus(error.message, "error");

    } finally {
        saveProfileButton.disabled = false;
        saveProfileButton.textContent = "Save Changes";
    }
});
