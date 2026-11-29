const STORAGE_KEY = "voltageEnquiries";
const API_URL = "https://jsonplaceholder.typicode.com/posts";

const header = document.getElementById("header");
const navItems = document.querySelectorAll("#main-nav ul li");
const trackedSections = document.querySelectorAll("section[id], .footer-bottom[id]");
const form = document.querySelector(".booking-form form");
const formNote = document.querySelector(".form-note");
const dateInput = document.getElementById("date");

const savedBox = document.createElement("div");
savedBox.style.cssText = "margin-top:25px;color:#999;font-size:12px;";
form.insertAdjacentElement("afterend", savedBox);

const enquiryCounter = createCounter(getSavedEnquiries().length);

init();

function init() {
    dateInput.min = getTodayString();
    setupHeaderShadow();
    setupSmoothScroll();
    setupActiveNav();
    setupRevealAnimation();
    setupFormSubmit();
    setupSavedListEvents();
    renderSavedEnquiries();
    console.log("Voltage Club script loaded");
}

function createCounter(start = 0) {
    let count = start;
    return {
        next() {
            count++;
            return count;
        },
        current() {
            return count;
        }
    };
}

function debounce(fn, delay = 80) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function getTodayString() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    const date = new Date(dateString + "T00:00:00");
    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getGuestLabel(value) {
    switch (value) {
        case "2":
            return "Couple table";
        case "3-5":
            return "Small group";
        case "6-10":
            return "Big group";
        case "10+":
            return "Party";
        default:
            return "Guests";
    }
}

function setupHeaderShadow() {
    window.addEventListener("scroll", () => {
        const scrolled = window.scrollY > 50;
        header.style.boxShadow = scrolled ? "0 2px 15px rgba(245, 31, 53, 0.35)" : "none";
    });
}

function setupSmoothScroll() {
    document.addEventListener("click", (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;

        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;

        event.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY - header.offsetHeight;
        window.scrollTo({ top, behavior: "smooth" });
    });
}

function setupActiveNav() {
    const updateActive = () => {
        let current = "home";

        trackedSections.forEach((section) => {
            const top = section.getBoundingClientRect().top + window.scrollY - 150;
            if (window.scrollY >= top) {
                current = section.id;
            }
        });

        navItems.forEach((item) => {
            const href = item.querySelector("a").getAttribute("href");
            item.classList.toggle("active", href === `#${current}`);
        });
    };

    window.addEventListener("scroll", debounce(updateActive));
}

function setupRevealAnimation() {
    const items = document.querySelectorAll(".about-wrapper, .event-card, .gallery-item, .booking-wrapper");

    items.forEach((item) => {
        item.style.opacity = "0";
        item.style.transform = "translateY(40px)";
        item.style.transition = "opacity 0.8s ease, transform 0.8s ease";
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = "1";
                entry.target.style.transform = "translateY(0)";
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    items.forEach((item) => observer.observe(item));
}

class Enquiry {
    constructor({ name, phone, guests, date, message = "" }) {
        this.id = Date.now();
        this.name = name.trim();
        this.phone = phone.trim();
        this.guests = guests;
        this.date = date;
        this.message = message.trim();
        this.createdAt = new Date().toISOString();
    }

    getSummary() {
        return `${this.name} | ${getGuestLabel(this.guests)} | ${formatDate(this.date)}`;
    }
}

function validateEnquiry({ name, phone, date }) {
    const errors = {};

    if (name.trim().length < 3) {
        errors.name = "Name must be at least 3 letters.";
    } else if (!/^[A-Za-z ]+$/.test(name.trim())) {
        errors.name = "Name can only have letters and spaces.";
    }

    if (!/^[6-9][0-9]{9}$/.test(phone.trim())) {
        errors.phone = "Enter a valid 10 digit mobile number.";
    }

    if (!date) {
        errors.date = "Please choose a date.";
    } else if (date < getTodayString()) {
        errors.date = "Date cannot be in the past.";
    }

    return errors;
}

function showFieldError(fieldId, text) {
    const field = document.getElementById(fieldId);
    const error = document.createElement("span");

    error.className = "error-msg";
    error.textContent = text;
    error.style.cssText = "display:block;color:#f51f35;font-size:11px;margin-top:6px;";

    field.insertAdjacentElement("afterend", error);
    field.style.borderColor = "#f51f35";
}

function clearErrors() {
    document.querySelectorAll(".error-msg").forEach((el) => el.remove());
    form.querySelectorAll("input, textarea").forEach((field) => {
        field.style.borderColor = "";
    });
}

function setNote(text, isError = false) {
    formNote.textContent = text;
    formNote.style.color = isError ? "#f51f35" : "#4caf50";
}

function getSavedEnquiries() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return JSON.parse(raw) ?? [];
    } catch (error) {
        console.error("Could not read saved enquiries:", error);
        return [];
    }
}

function saveEnquiry(enquiry) {
    const updatedList = [...getSavedEnquiries(), enquiry];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
}

function deleteEnquiry(id) {
    const updatedList = getSavedEnquiries().filter((item) => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
}

async function sendEnquiry(enquiry) {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify(enquiry)
    });

    if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
    }

    return response.json();
}

function setupFormSubmit() {
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearErrors();

        const {
            Name: name,
            Phone: phone,
            Guests: guests,
            Date: date,
            Message: message
        } = Object.fromEntries(new FormData(form));

        const errors = validateEnquiry({ name, phone, date });
        const errorKeys = Object.keys(errors);

        if (errorKeys.length > 0) {
            errorKeys.forEach((key) => showFieldError(key, errors[key]));
            setNote("Please fix the highlighted fields.", true);
            return;
        }

        const enquiry = new Enquiry({ name, phone, guests, date, message });
        const button = form.querySelector(".submit-btn");

        button.disabled = true;
        setNote("Sending your enquiry...");

        try {
            const [serverReply] = await Promise.all([sendEnquiry(enquiry), wait(600)]);
            console.log("Server reply:", serverReply);
            console.table([{ summary: enquiry.getSummary() }]);

            saveEnquiry(enquiry);
            renderSavedEnquiries();
            form.reset();
            setNote(`Thank you, ${enquiry.name}! Enquiry #${enquiryCounter.next()} received.`);
        } catch (error) {
            console.error("Enquiry failed:", error);
            setNote("Could not send right now. Please try again.", true);
        } finally {
            button.disabled = false;
        }
    });
}

function renderSavedEnquiries() {
    const list = getSavedEnquiries();
    savedBox.replaceChildren();

    if (list.length === 0) return;

    const title = document.createElement("h4");
    title.textContent = `Your recent enquiries (${list.length})`;
    title.style.cssText = "color:#fff;font-size:13px;margin-bottom:10px;";

    const ul = document.createElement("ul");

    list.forEach(({ id, name, guests, date }) => {
        const li = document.createElement("li");
        li.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #25262b;";

        const text = document.createElement("span");
        text.textContent = `${name} | ${getGuestLabel(guests)} | ${formatDate(date)}`;

        const removeBtn = document.createElement("button");
        removeBtn.textContent = "Remove";
        removeBtn.dataset.id = id;
        removeBtn.style.cssText = "background:none;border:1px solid #444;color:#ccc;padding:3px 8px;border-radius:4px;cursor:pointer;font-size:11px;";

        li.append(text, removeBtn);
        ul.appendChild(li);
    });

    savedBox.append(title, ul);
}

function setupSavedListEvents() {
    savedBox.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-id]");
        if (!button) return;

        deleteEnquiry(Number(button.dataset.id));
        renderSavedEnquiries();
    });
}