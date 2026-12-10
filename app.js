const search = document.querySelector("#search");
const cityFilter = document.querySelector("#city");
const cityPicker = document.querySelector("#city-picker");
const cityTrigger = document.querySelector("#city-trigger");
const cityValue = document.querySelector("#city-value");
const cityOptions = document.querySelector("#city-options");
const count = document.querySelector("#count");
const grid = document.querySelector("#grid");
const empty = document.querySelector("#empty");

const cityAliases = {
  bangalore: "Bengaluru",
  gurgaon: "Gurugram",
  delhi: "New Delhi",
  "navi mumbai": "Mumbai",
};

let jobs = [];

function normalizeCity(city) {
  const value = String(city ?? "").trim();
  return cityAliases[value.toLocaleLowerCase("en-IN")] ?? value.toLocaleLowerCase("en-IN").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function minimumExperience(experience) {
  const value = String(experience ?? "").toLocaleLowerCase("en-IN");
  if (value.includes("fresher") || value.includes("intern")) return 0;
  const years = (value.match(/\d+/g) ?? []).map(Number);
  return years.length ? Math.min(...years) : null;
}

function prepareJobs(records) {
  const seen = new Set();
  return records
    .map((job) => ({ ...job, city: normalizeCity(job.city) }))
    .filter((job) => {
      // Remove duplicate posts before filtering, keeping the first copy.
      const key = [job.company, job.title, job.city]
        .map((value) => String(value ?? "").trim().toLocaleLowerCase("en-IN"))
        .join("\u0000");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .filter((job) => {
      // Keep posts accepting 0 or 1 years of experience.
      const years = minimumExperience(job.experience);
      return years !== null && years <= 1;
    })
    .sort((a, b) => String(b.posted_on ?? "").localeCompare(String(a.posted_on ?? "")));
}

function populateCities() {
  const cityCounts = new Map();
  for (const job of jobs) cityCounts.set(job.city, (cityCounts.get(job.city) ?? 0) + 1);

  const options = [["", `All cities (${jobs.length})`], ...[...cityCounts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([city, cityCount]) => [city, `${city} (${cityCount})`])];

  cityOptions.replaceChildren(...options.map(([value, label]) => {
    const option = document.createElement("li");
    option.className = "city-option";
    option.dataset.value = value;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(value === cityFilter.value));
    option.tabIndex = -1;
    option.textContent = label;
    return option;
  }));
  cityValue.textContent = options[0][1];
}

function closeCityOptions(returnFocus = false) {
  cityOptions.hidden = true;
  cityPicker.classList.remove("is-open", "opens-up");
  cityTrigger.setAttribute("aria-expanded", "false");
  if (returnFocus) cityTrigger.focus();
}

function openCityOptions() {
  cityOptions.hidden = false;
  cityPicker.classList.add("is-open");
  cityTrigger.setAttribute("aria-expanded", "true");

  const bounds = cityPicker.getBoundingClientRect();
  const roomBelow = window.innerHeight - bounds.bottom;
  const roomAbove = bounds.top;
  const maxHeight = Math.min(window.innerHeight * 0.45, 288);
  cityPicker.classList.toggle("opens-up", roomBelow < maxHeight && roomAbove > roomBelow);

  const options = [...cityOptions.querySelectorAll('[role="option"]')];
  const selectedIndex = options.findIndex((option) => option.dataset.value === cityFilter.value);
  options[Math.max(0, selectedIndex)]?.focus();
}

function selectCity(value) {
  const option = [...cityOptions.querySelectorAll('[role="option"]')]
    .find((item) => item.dataset.value === value);
  if (!option) return;

  cityFilter.value = value;
  for (const item of cityOptions.querySelectorAll('[role="option"]')) {
    item.setAttribute("aria-selected", String(item === option));
  }
  cityValue.textContent = option.textContent;
  cityFilter.dispatchEvent(new Event("change", { bubbles: true }));
  closeCityOptions(true);
}

function focusCityOption(index) {
  const options = [...cityOptions.querySelectorAll('[role="option"]')];
  if (!options.length) return;
  options[(index + options.length) % options.length].focus();
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

cityTrigger.addEventListener("click", () => {
  if (cityOptions.hidden) openCityOptions();
  else closeCityOptions();
});

cityTrigger.addEventListener("keydown", (event) => {
  if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
  event.preventDefault();
  openCityOptions();
  if (event.key === "ArrowUp") focusCityOption(cityOptions.children.length - 1);
});

cityOptions.addEventListener("click", (event) => {
  const option = event.target.closest('[role="option"]');
  if (option) selectCity(option.dataset.value);
});

cityOptions.addEventListener("keydown", (event) => {
  const options = [...cityOptions.querySelectorAll('[role="option"]')];
  const activeIndex = options.indexOf(event.target);
  if (event.key === "ArrowDown") focusCityOption(activeIndex + 1);
  else if (event.key === "ArrowUp") focusCityOption(activeIndex - 1);
  else if (event.key === "Home") focusCityOption(0);
  else if (event.key === "End") focusCityOption(options.length - 1);
  else if (event.key === "Enter" || event.key === " ") selectCity(event.target.dataset.value);
  else if (event.key === "Escape") closeCityOptions(true);
  else return;
  event.preventDefault();
});

document.addEventListener("pointerdown", (event) => {
  if (!cityPicker.contains(event.target)) closeCityOptions();
});

document.addEventListener("focusin", (event) => {
  if (!cityPicker.contains(event.target)) closeCityOptions();
});

window.addEventListener("resize", () => closeCityOptions());

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Recently posted";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function createJobCard(job) {
  const item = createElement("li", "card");
  item.append(createElement("h2", "", job.title || "Untitled role"));
  item.append(createElement("p", "company", `${job.company || "Company not listed"} · ${job.city}`));

  const metadata = createElement("div", "meta");
  metadata.append(createElement("span", "tag", job.experience || "Entry level"));
  metadata.append(createElement("span", "tag plain", `Posted ${formatDate(job.posted_on)}`));
  item.append(metadata);

  const link = createElement("a", "view", "View job");
  if (/^https?:\/\//i.test(job.url ?? "")) link.href = job.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", `View ${job.title || "job"} at ${job.company || "company"}`);
  item.append(link);
  return item;
}

function render() {
  const query = search.value.trim().toLocaleLowerCase("en-IN");
  const selectedCity = cityFilter.value;
  const matchingJobs = jobs.filter((job) => {
    const searchable = `${job.title} ${job.company}`.toLocaleLowerCase("en-IN");
    return (!query || searchable.includes(query)) && (!selectedCity || job.city === selectedCity);
  });

  grid.replaceChildren(...matchingJobs.map(createJobCard));
  grid.setAttribute("aria-busy", "false");
  count.textContent = `${matchingJobs.length} ${matchingJobs.length === 1 ? "job" : "jobs"}`;
  if (selectedCity) count.textContent += ` in ${selectedCity}`;
  if (query) count.textContent += ` matching "${search.value.trim()}"`;
  empty.hidden = matchingJobs.length > 0;
  empty.textContent = "No jobs match. Try a different city or search word.";
}

async function loadJobs() {
  try {
    const response = await fetch("./data/jobs.json");
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    const records = await response.json();
    if (!Array.isArray(records)) throw new Error("Expected a list of job records");

    jobs = prepareJobs(records);
    populateCities();
    render();
  } catch (error) {
    grid.setAttribute("aria-busy", "false");
    count.textContent = "The job feed could not be loaded.";
    empty.textContent = "Serve this folder with a local web server, then reload the page.";
    empty.classList.add("error");
    empty.hidden = false;
    console.error("Unable to load jobs", error);
  }
}

search.addEventListener("input", render);
cityFilter.addEventListener("change", render);

loadJobs();