
"use strict";

const AUTH_API_BASE =
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
        ? "http://127.0.0.1:3000/api"
        : "https://stardrift-krav.onrender.com/api";

const TOKEN_KEY = "stardrift_token";

function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

function saveToken(token) {
    sessionStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
    sessionStorage.removeItem(TOKEN_KEY);
}

function redirectToLogin() {
    const currentPage =
        window.location.pathname.split("/").pop() +
        window.location.search;

    window.location.replace(
        `login.html?redirect=${encodeURIComponent(currentPage)}`
    );
}

function requireLogin() {
    if (!getToken()) {
        redirectToLogin();
        return false;
    }

    return true;
}

function getRedirectPage() {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect") || "details.html";

    if (/^(journal|details|edit)\.html(\?[^#]*)?$/.test(redirect)) {
        return redirect;
    }

    return "details.html";
}

async function authenticatedFetch(url, options = {}) {
    const target = new URL(url);
    const trusted = new URL(AUTH_API_BASE);

    if (
        target.origin !== trusted.origin ||
        !/^\/api\/entries(?:\/[^/]+)?\/?$/.test(target.pathname)
    ) {
        throw new Error("Invalid journal API URL.");
    }

    if (!requireLogin()) {
        throw new Error("Please unlock your journal first.");
    }

    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${getToken()}`);

    const response = await fetch(url, {
        ...options,
        headers,
        redirect: "error"
    });

    if (response.status === 401) {
        clearToken();
        redirectToLogin();
        throw new Error("Your session has expired.");
    }

    return response;
}

function logout() {
    clearToken();
    window.location.href = "explore.html";
}

const loginForm = document.querySelector("#login-form");

if (loginForm) {
    const passwordInput = document.querySelector("#password");
    const loginButton = document.querySelector("#login-button");
    const loginError = document.querySelector("#error-message");

    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        loginError.hidden = true;
        loginButton.disabled = true;
        loginButton.textContent = "Unlocking...";

        try {
            const response = await fetch(`${AUTH_API_BASE}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    password: passwordInput.value
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to log in.");
            }

            if (typeof data.token !== "string" || !data.token) {
                throw new Error("No session token received.");
            }

            saveToken(data.token);
            passwordInput.value = "";

            window.location.replace(getRedirectPage());

        } catch (error) {
            loginError.textContent = error.message;
            loginError.hidden = false;
            passwordInput.value = "";
            passwordInput.focus();

        } finally {
            loginButton.disabled = false;
            loginButton.textContent = "Unlock Journal";
        }
    });
}
