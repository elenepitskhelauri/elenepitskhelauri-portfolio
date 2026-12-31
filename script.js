const API_BASE_URL = "https://elenepitskhelauri.onrender.com";
/* =========================================
   IMAGE PREVIEW FUNCTION
========================================= */
window.openImage = function openImage(src) {
  window.open(src, "_blank", "noopener,noreferrer");
};

/* =========================================
   MAIN SCRIPT
========================================= */
document.addEventListener("DOMContentLoaded", () => {
  console.log("SCRIPT WORKING");

  /* =========================
     THEME TOGGLE
  ========================= */
  const themeToggle = document.getElementById("themeToggle");
  const themeText = document.getElementById("themeText");
  const applyTheme = (isDark) => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.body.classList.toggle("dark-mode", isDark);
    themeToggle?.setAttribute("aria-checked", String(isDark));
    if (themeText) themeText.textContent = isDark ? "Disable dark mode" : "Enable dark mode";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", isDark ? "#20141d" : "#fff4dc");
    try { localStorage.setItem("theme", isDark ? "dark" : "light"); } catch (_) {}
  };
  applyTheme(document.documentElement.dataset.theme === "dark");
  themeToggle?.addEventListener("click", () => {
    applyTheme(!document.body.classList.contains("dark-mode"));
  });

  /* =========================
     VISIT COUNTER (AUTO)
  ========================= */
if (!sessionStorage.getItem("visited")) {
  fetch(`${API_BASE_URL}/api/visit`)
    .then((res) => {
      if (!res.ok) throw new Error("Visit API failed");
      return res.json();
    })
    .then((data) => {
      console.log("Visit counted:", data.visits);
      sessionStorage.setItem("visited", "true");
    })
    .catch((error) => {
      console.log("Visit counter unavailable", error);
    });
}

  /* =========================
     SKILLS TABS
  ========================= */
  const tabButtons = document.querySelectorAll(".tab-button");
  const tabContents = document.querySelectorAll(".skills-content");

  const syncSkillTabs = () => {
    tabButtons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(button.classList.contains("active")));
      button.setAttribute("aria-controls", button.dataset.target);
    });
  };
  syncSkillTabs();
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      tabContents.forEach((content) => content.classList.remove("active"));

      button.classList.add("active");

      const target = document.getElementById(button.dataset.target);
      if (target) {
        target.classList.add("active");
      }
      syncSkillTabs();
    });
  });

  /* =========================
     DROPDOWNS
  ========================= */
  document.querySelectorAll(".dropdown").forEach((item) => {
    const submenu = item.querySelector(".sub-skill-list");
    if (!submenu) return;
    item.tabIndex = 0;
    item.setAttribute("role", "button");
    item.setAttribute("aria-expanded", "false");
    const toggle = () => {
      const isOpen = item.classList.toggle("open");
      submenu.style.display = isOpen ? "block" : "none";
      item.setAttribute("aria-expanded", String(isOpen));
    };
    item.addEventListener("click", toggle);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault(); toggle();
      }
    });
  });

  /* =========================
     PRO SEARCH
  ========================= */
  const siteSearch = document.getElementById("siteSearch");
  const searchBtn = document.getElementById("searchBtn");
  const searchSuggestions = document.getElementById("searchSuggestions");

  let currentSuggestionIndex = -1;
  let filteredResults = [];
  let lastMarkedElements = [];

  const sectionAliases = [
    { label: "Home", keywords: ["home", "top", "main"], target: "home", type: "section" },
    { label: "Selected work", keywords: ["ambavi", "emporbridge", "selected work"], target: "selected-work", type: "section" },
    { label: "About", keywords: ["about", "about me", "intro", "introduction"], target: "about", type: "section" },
    { label: "Skills", keywords: ["skills", "programming", "development", "python", "javascript", "html", "css", "c++", "robotics", "quantum", "ai", "ml", "full stack", "full-stack", "secops", "devops", "prompt engineering"], target: "skills", type: "section" },
    { label: "Projects", keywords: ["projects", "project", "github", "smartpitskhela", "about me script", "robot"], target: "projects", type: "section" },
    { label: "Education", keywords: ["education", "university", "linnaeus", "georgia", "school", "bachelor"], target: "education", type: "section" },
    { label: "Achievements", keywords: ["achievements", "achievement", "erasmus", "oxford", "cambridge", "scholarship", "stem camp", "slovenia", "norway", "borjomi"], target: "achievements", type: "section" },
    { label: "Certificates", keywords: ["certificates", "certificate", "aws", "google security", "sql", "coursera", "udemy", "openlearn"], target: "certificates", type: "section" },
    { label: "Experience", keywords: ["experience", "lab assistant", "work", "teaching", "leadership"], target: "experience", type: "section" },
    { label: "Languages", keywords: ["languages", "english", "georgian", "russian", "turkish", "czech"], target: "languages", type: "section" },
    { label: "Contact", keywords: ["contact", "email", "linkedin", "github link", "message"], target: "contact", type: "section" }
  ];

  function removeHighlights() {
    lastMarkedElements.forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
    lastMarkedElements = [];
  }

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlightTextInElement(element, query) {
    if (!element || !query) return false;

    removeHighlights();

    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parentTag = node.parentElement ? node.parentElement.tagName : "";
          if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          if (["SCRIPT", "STYLE", "NOSCRIPT", "MARK"].includes(parentTag)) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    const regex = new RegExp(`(${escapeRegExp(query)})`, "gi");
    let found = false;
    const textNodes = [];

    while (walker.nextNode()) {
      textNodes.push(walker.currentNode);
    }

    textNodes.forEach((node) => {
      regex.lastIndex = 0;
      if (!regex.test(node.nodeValue)) return;

      found = true;
      const span = document.createElement("span");
      const value = node.nodeValue;
      regex.lastIndex = 0;
      let last = 0;
      for (const match of value.matchAll(regex)) {
        span.append(document.createTextNode(value.slice(last, match.index)));
        const mark = document.createElement("mark");
        mark.className = "search-mark";
        mark.textContent = match[0];
        span.append(mark);
        lastMarkedElements.push(mark);
        last = match.index + match[0].length;
      }
      span.append(document.createTextNode(value.slice(last)));
      node.parentNode.replaceChild(span, node);
    });

    return found;
  }

  function activateSkillTabForQuery(query) {
    const q = query.toLowerCase();

    const tabMap = [
      {
        id: "programming",
        keywords: ["python", "javascript", "html", "css", "c++", "full stack", "full-stack", "assembly", "quantum", "robotics", "git", "github", "ai", "ml"]
      },
      {
        id: "corecs",
        keywords: ["algorithms", "data structures", "operating systems", "networks", "cybersecurity", "computer architecture", "office"]
      },
      {
        id: "web",
        keywords: ["web management", "engineering management", "electronics", "hardware", ".net", "mbots", "lego"]
      },
      {
        id: "academic",
        keywords: ["lecturer", "calculus", "physics", "linear algebra", "precalculus", "software engineering", "discrete mathematics"]
      },
      {
        id: "secops",
        keywords: ["soc", "secops", "threat detection", "incident response", "threat hunting", "log analysis", "yara", "detection engineering"]
      },
      {
        id: "devopssec",
        keywords: ["soar", "cloud security", "chronicle", "automation", "pipeline", "udm", "parser"]
      },
      {
        id: "prompteng",
        keywords: ["prompt engineering", "few-shot", "chain-of-thought", "responsible ai", "prompt design", "llm"]
      }
    ];

    const matchedTab = tabMap.find((tab) =>
      tab.keywords.some((keyword) => q.includes(keyword) || keyword.includes(q))
    );

    if (!matchedTab) return;

    tabButtons.forEach((button) => button.classList.remove("active"));
    tabContents.forEach((content) => content.classList.remove("active"));

    const targetContent = document.getElementById(matchedTab.id);
    const targetButton = document.querySelector(`.tab-button[data-target="${matchedTab.id}"]`);

    if (targetContent) targetContent.classList.add("active");
    if (targetButton) targetButton.classList.add("active");
    syncSkillTabs();
  }

  function scrollToTarget(targetId, query = "") {
    const target = document.getElementById(targetId);
    if (!target) {
      alert("Section not found.");
      return;
    }

    if (targetId === "skills" && query) {
      activateSkillTabForQuery(query);
    }

    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start"
    });

    target.classList.add("search-highlight");
    setTimeout(() => {
      target.classList.remove("search-highlight");
    }, 1600);

    setTimeout(() => {
      if (query) {
        highlightTextInElement(target, query);
      }
    }, 350);
  }

  function getAllSearchableElements() {
    return [
      ...document.querySelectorAll(
        "section, header, .project, .certificate, .achievement, .achievement-card, .achievement-box, .language-card, .experience-entry"
      )
    ];
  }

  function findBestContentMatch(query) {
    const q = query.toLowerCase();
    const elements = getAllSearchableElements();

    for (const el of elements) {
      const text = (el.innerText || "").toLowerCase();
      if (text.includes(q)) {
        const parentSection = el.closest("section") || el;
        return {
          label: parentSection.id
            ? parentSection.id.charAt(0).toUpperCase() + parentSection.id.slice(1)
            : "Matched Content",
          target: parentSection.id || "home",
          type: "content"
        };
      }
    }

    return null;
  }

  function buildSuggestions(query) {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    const aliasMatches = sectionAliases.filter((item) =>
      item.label.toLowerCase().includes(q) ||
      item.keywords.some((keyword) => keyword.includes(q) || q.includes(keyword))
    );

    const contentMatch = findBestContentMatch(q);
    const combined = [...aliasMatches];

    if (contentMatch && !combined.some((item) => item.target === contentMatch.target)) {
      combined.push(contentMatch);
    }

    return combined.slice(0, 8);
  }

  function hideSuggestions() {
    if (!searchSuggestions) return;
    searchSuggestions.innerHTML = "";
    searchSuggestions.style.display = "none";
    currentSuggestionIndex = -1;
  }

  function showSuggestions(results) {
    if (!searchSuggestions) return;

    searchSuggestions.innerHTML = "";

    if (!results.length) {
      hideSuggestions();
      return;
    }

    results.forEach((item, index) => {
      const li = document.createElement("li");
      li.innerHTML = `${item.label}<span class="search-result-type">${item.type}</span>`;

      if (index === currentSuggestionIndex) {
        li.classList.add("active");
      }

      li.addEventListener("click", () => {
        const query = siteSearch.value;
        hideSuggestions();
        scrollToTarget(item.target, query);
      });

      searchSuggestions.appendChild(li);
    });

    searchSuggestions.style.display = "block";
  }

  function updateSuggestions() {
    if (!siteSearch) return;

    const query = siteSearch.value.trim();
    if (!query) {
      hideSuggestions();
      removeHighlights();
      return;
    }

    filteredResults = buildSuggestions(query);
    currentSuggestionIndex = -1;
    showSuggestions(filteredResults);
  }

  function runSearch() {
    if (!siteSearch) return;

    const query = siteSearch.value.trim();
    if (!query) {
      alert("Please type something to search.");
      return;
    }

    removeHighlights();

    const exactAlias = sectionAliases.find(
      (item) =>
        item.label.toLowerCase() === query.toLowerCase() ||
        item.keywords.some((keyword) => keyword.toLowerCase() === query.toLowerCase())
    );

    if (exactAlias) {
      hideSuggestions();
      scrollToTarget(exactAlias.target, query);
      return;
    }

    const aliasSuggestion = buildSuggestions(query)[0];
    if (aliasSuggestion) {
      hideSuggestions();
      scrollToTarget(aliasSuggestion.target, query);
      return;
    }

    const contentMatch = findBestContentMatch(query);
    if (contentMatch) {
      hideSuggestions();
      scrollToTarget(contentMatch.target, query);
      return;
    }

    alert("No matching result found.");
    hideSuggestions();
  }

  if (siteSearch && searchBtn && searchSuggestions) {
    siteSearch.addEventListener("input", updateSuggestions);

    siteSearch.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && filteredResults.length) {
        e.preventDefault();
        currentSuggestionIndex = (currentSuggestionIndex + 1) % filteredResults.length;
        showSuggestions(filteredResults);
      }

      if (e.key === "ArrowUp" && filteredResults.length) {
        e.preventDefault();
        currentSuggestionIndex =
          (currentSuggestionIndex - 1 + filteredResults.length) % filteredResults.length;
        showSuggestions(filteredResults);
      }

      if (e.key === "Enter") {
        e.preventDefault();

        if (filteredResults.length && currentSuggestionIndex >= 0) {
          const selected = filteredResults[currentSuggestionIndex];
          const query = siteSearch.value;
          hideSuggestions();
          scrollToTarget(selected.target, query);
        } else {
          runSearch();
        }
      }

      if (e.key === "Escape") {
        hideSuggestions();
      }
    });

    searchBtn.addEventListener("click", runSearch);

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-box")) {
        hideSuggestions();
      }
    });
  }

  /* =========================
     CONTACT FORM
  ========================= */
  // const formStatus = document.getElementById("formStatus");

  // if (contactForm && formStatus) {
  //   contactForm.addEventListener("submit", async (e) => {
  //     e.preventDefault();

  //     const name = document.getElementById("contactName")?.value.trim() || "";
  //     const email = document.getElementById("contactEmail")?.value.trim() || "";
  //     const message = document.getElementById("contactMessage")?.value.trim() || "";

  //     if (!name || !email || !message) {
  //       formStatus.textContent = "Please fill all fields";
  //       return;
  //     }

  //     try {
  //       const res = await fetch("http://localhost:3000/api/contact", {
  //         method: "POST",
  //         headers: { "Content-Type": "application/json" },
  //         body: JSON.stringify({ name, email, message })
  //       });

  //       const data = await res.json();

  //       formStatus.textContent = res.ok
  //         ? "Message sent successfully"
  //         : data.error || "Error";

  //       if (res.ok) {
  //         contactForm.reset();
  //       }
  //     } catch {
  //       formStatus.textContent = "Server error";
  //     }
  //   });
  // }

/* ========================= 
ADMIN PANEL 
========================= */
function showAdminPanel(adminKey) {
  const adminBox = document.getElementById("adminCounter");
  if (!adminBox) return;

  adminBox.style.display = "block";
  adminBox.innerHTML = "Loading...";

  fetch(`${API_BASE_URL}/api/admin/visits?key=${encodeURIComponent(adminKey)}`)
    .then((res) => {
      if (!res.ok) {
        throw new Error("Unauthorized or server error");
      }
      return res.json();
    })
    .then((data) => {
      adminBox.innerHTML = `
        👀 Visitors: <strong>${data.visits}</strong><br>
        <button id="logoutBtn">Logout</button>
      `;

      document.getElementById("logoutBtn")?.addEventListener("click", () => {
        sessionStorage.removeItem("adminKey");
        adminBox.style.display = "none";
        location.reload();
      });
    })
    .catch(() => {
      adminBox.innerHTML = "❌ Wrong key or cannot connect to server";
      sessionStorage.removeItem("adminKey");
    });
}

window.handleAdminClick = function handleAdminClick() {
  const input = prompt("Enter admin key:");
  if (!input) return;

  sessionStorage.setItem("adminKey", input);
  showAdminPanel(input);
};

const savedAdminKey = sessionStorage.getItem("adminKey");
if (savedAdminKey) showAdminPanel(savedAdminKey);
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

if (menuToggle && navMenu) {
  const setMenu = (open) => {
    navMenu.classList.toggle("active", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  };
  menuToggle.addEventListener("click", () => setMenu(!navMenu.classList.contains("active")));
  navMenu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setMenu(false);
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".site-bar")) setMenu(false);
  });
}
});
