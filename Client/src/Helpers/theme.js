import { useSyncExternalStore } from "react";

const STORAGE_KEY = "theme";
// Keep in step with index.css and public/theme-init.js.
const THEMES = { light: "lms-light", dark: "lms-dark" };
const BROWSER_BAR = { light: "#ffffff", dark: "#171a2f" };

const listeners = new Set();

export function getTheme() {
    return document.documentElement.dataset.theme === THEMES.dark ? "dark" : "light";
}

function apply(theme) {
    document.documentElement.dataset.theme = THEMES[theme];
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BROWSER_BAR[theme]);
    listeners.forEach((notify) => notify());
}

export function setTheme(theme) {
    try {
        localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // storage is blocked: the choice lasts until the page is closed
    }
    apply(theme);
}

function subscribe(notify) {
    listeners.add(notify);
    return () => listeners.delete(notify);
}

/** The theme on screen, "light" or "dark". */
export function useTheme() {
    return useSyncExternalStore(subscribe, getTheme);
}

function hasChosen() {
    try {
        return Boolean(localStorage.getItem(STORAGE_KEY));
    } catch {
        return false;
    }
}

/** Follows the system until the visitor picks a theme, and follows picks made in other tabs. */
export function watchTheme() {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
        if (!hasChosen()) apply(event.matches ? "dark" : "light");
    });
    window.addEventListener("storage", (event) => {
        if (event.key === STORAGE_KEY && Object.hasOwn(THEMES, event.newValue)) apply(event.newValue);
    });
}
