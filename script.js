const STORAGE_KEY = "personalDirectoryRecords";

const form = document.getElementById("personForm");
const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const emailInput = document.getElementById("email");
const courseInput = document.getElementById("course");
const cityInput = document.getElementById("city");
const editingIdInput = document.getElementById("editingId");
const recordsBody = document.getElementById("recordsBody");
const recordCount = document.getElementById("recordCount");
const searchInput = document.getElementById("searchInput");
const emptyState = document.getElementById("emptyState");
const formTitle = document.getElementById("formTitle");
const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");
const toast = document.getElementById("toast");

let records = loadRecords();

function loadRecords() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function saveRecords() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getInitials(name) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function validate() {
    const fields = {
        name: { input: nameInput, message: "Please enter a name." },
        phone: { input: phoneInput, message: "Enter a valid 10-digit phone number." },
        email: { input: emailInput, message: "Enter a valid email address." },
        course: { input: courseInput, message: "Please enter a course." },
        city: { input: cityInput, message: "Please enter a city." }
    };
    let valid = true;

    Object.values(fields).forEach(({ input }) => {
        document.getElementById(`${input.id}Error`).textContent = "";
        input.removeAttribute("aria-invalid");
    });

    if (!nameInput.value.trim()) {
        document.getElementById("nameError").textContent = fields.name.message;
        nameInput.setAttribute("aria-invalid", "true");
        valid = false;
    }
    if (!/^\d{10}$/.test(phoneInput.value.replace(/\D/g, ""))) {
        document.getElementById("phoneError").textContent = fields.phone.message;
        phoneInput.setAttribute("aria-invalid", "true");
        valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
        document.getElementById("emailError").textContent = fields.email.message;
        emailInput.setAttribute("aria-invalid", "true");
        valid = false;
    }
    if (!courseInput.value.trim()) {
        document.getElementById("courseError").textContent = fields.course.message;
        courseInput.setAttribute("aria-invalid", "true");
        valid = false;
    }
    if (!cityInput.value.trim()) {
        document.getElementById("cityError").textContent = fields.city.message;
        cityInput.setAttribute("aria-invalid", "true");
        valid = false;
    }

    return valid;
}

function render() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = records.filter((record) =>
        Object.values(record).some((value) =>
            String(value).toLowerCase().includes(query)
        )
    );

    recordCount.textContent = records.length;
    recordsBody.innerHTML = filtered.map((record) => `
        <tr>
            <td>
                <div class="person-cell">
                    <span class="avatar">${escapeHtml(getInitials(record.name))}</span>
                    <div>
                        <span class="person-name">${escapeHtml(record.name)}</span>
                        <span class="person-meta">ID • ${escapeHtml(record.id.slice(-5).toUpperCase())}</span>
                    </div>
                </div>
            </td>
            <td>
                <strong>${escapeHtml(record.phone)}</strong>
                <span class="contact-meta">${escapeHtml(record.email)}</span>
            </td>
            <td>${escapeHtml(record.course)}</td>
            <td>${escapeHtml(record.city)}</td>
            <td>
                <div class="row-actions">
                    <button class="icon-button" type="button" data-action="edit" data-id="${record.id}" title="Edit" aria-label="Edit ${escapeHtml(record.name)}">✎</button>
                    <button class="icon-button" type="button" data-action="delete" data-id="${record.id}" title="Delete" aria-label="Delete ${escapeHtml(record.name)}">⌫</button>
                </div>
            </td>
        </tr>
    `).join("");

    emptyState.classList.toggle("visible", filtered.length === 0);
}

function resetForm() {
    form.reset();
    editingIdInput.value = "";
    formTitle.textContent = "Add a person";
    submitButton.innerHTML = "Save person <span>→</span>";
    cancelButton.hidden = true;
    document.querySelectorAll(".error").forEach((error) => error.textContent = "");
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validate()) return;

    const record = {
        id: editingIdInput.value || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
        name: nameInput.value.trim(),
        phone: phoneInput.value.replace(/\D/g, ""),
        email: emailInput.value.trim(),
        course: courseInput.value.trim(),
        city: cityInput.value.trim()
    };

    if (editingIdInput.value) {
        records = records.map((item) => item.id === editingIdInput.value ? record : item);
        showToast("Record updated");
    } else {
        records.unshift(record);
        showToast("Person added");
    }

    saveRecords();
    resetForm();
    render();
});

recordsBody.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const record = records.find((item) => item.id === button.dataset.id);
    if (!record) return;

    if (button.dataset.action === "edit") {
        editingIdInput.value = record.id;
        nameInput.value = record.name;
        phoneInput.value = record.phone;
        emailInput.value = record.email;
        courseInput.value = record.course;
        cityInput.value = record.city;
        formTitle.textContent = "Edit person";
        submitButton.innerHTML = "Update person <span>→</span>";
        cancelButton.hidden = false;
        nameInput.focus();
    }

    if (button.dataset.action === "delete") {
        if (window.confirm(`Delete ${record.name}?`)) {
            records = records.filter((item) => item.id !== record.id);
            saveRecords();
            render();
            if (editingIdInput.value === record.id) resetForm();
            showToast("Record deleted");
        }
    }
});

cancelButton.addEventListener("click", resetForm);
searchInput.addEventListener("input", render);

document.getElementById("themeButton").addEventListener("click", (event) => {
    document.body.classList.toggle("dark");
    const dark = document.body.classList.contains("dark");
    event.currentTarget.textContent = dark ? "☀" : "☾";
    localStorage.setItem("personalDirectoryTheme", dark ? "dark" : "light");
});

if (localStorage.getItem("personalDirectoryTheme") === "dark") {
    document.body.classList.add("dark");
    document.getElementById("themeButton").textContent = "☀";
}

render();
