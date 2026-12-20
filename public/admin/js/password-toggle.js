// Adds a show/hide (eye) button to every password field on the page.
// Same behaviour as most websites: the eye shows the password, the crossed eye hides it again.

(function () {
    const EYE = `<svg class="eye-open" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;

    const EYE_OFF = `<svg class="eye-closed" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
        stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18 18 0 0 1 4.1-5.1"></path>
        <path d="M9.9 5.2A9.8 9.8 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2"></path>
        <path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"></path><path d="m2 2 20 20"></path></svg>`;

    function addToggle(input) {
        if (input.parentElement.classList.contains("password-field")) return;

        const wrapper = document.createElement("div");
        wrapper.className = "password-field";
        input.parentNode.insertBefore(wrapper, input);
        wrapper.appendChild(input);

        const button = document.createElement("button");
        button.type = "button";
        button.className = "password-toggle";
        button.innerHTML = EYE + EYE_OFF;

        const update = () => {
            const visible = input.type === "text";
            button.classList.toggle("is-visible", visible);
            button.setAttribute("aria-pressed", String(visible));
            button.setAttribute("aria-label", visible ? "Hide password" : "Show password");
            button.title = visible ? "Hide password" : "Show password";
        };

        // Keep the cursor in the field when the button is clicked.
        button.addEventListener("mousedown", event => event.preventDefault());

        button.addEventListener("click", () => {
            const start = input.selectionStart;
            const end = input.selectionEnd;

            input.type = input.type === "password" ? "text" : "password";
            update();
            input.focus();

            try {
                input.setSelectionRange(start, end);
            } catch {
                // Some browsers don't allow this; ignore.
            }
        });

        update();
        wrapper.appendChild(button);
    }

    document.querySelectorAll('input[type="password"]').forEach(addToggle);
})();
