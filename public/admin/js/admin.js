
(() => {
  "use strict";

  const STORAGE_KEY = "boardwalk-clay-headquarters-v1";

  const emptyData = () => ({
    bookings: [],
    performances: [],
    events: []
  });

  function loadData() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (
        data &&
        Array.isArray(data.bookings) &&
        Array.isArray(data.performances) &&
        Array.isArray(data.events)
      ) {
        return data;
      }
    } catch (error) {
      console.warn("Dashboard storage error:", error);
    }
    return emptyData();
  }

  let data = loadData();

  const pages = [...document.querySelectorAll(".page")];
  const navButtons = [...document.querySelectorAll(".nav-btn")];
  const sidebar = document.getElementById("sidebar");
  const toast = document.getElementById("toast");

  const pageTitles = {
    overview: "Overview",
    inbox: "Inbox",
    bookings: "Bookings",
    performances: "Performances",
    ticketing: "Ticketing & Entry",
    radio: "Boardwalk Skate Radio",
    games: "Video Games",
    media: "Media & Licensing",
    business: "Business",
    settings: "Settings"
  };

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      alert("Unable to save local data: " + error.message);
      return false;
    }
  }

  function notify(message) {
    toast.textContent = message;
    toast.style.display = "block";
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => {
      toast.style.display = "none";
    }, 2500);
  }

  function showPage(id) {
    if (!pageTitles[id]) return;

    pages.forEach(page => {
      page.classList.toggle("active", page.id === id);
    });

    navButtons.forEach(button => {
      button.classList.toggle("active", button.dataset.page === id);
    });

    document.getElementById("pageTitle").textContent = pageTitles[id];
    sidebar.classList.remove("open");
    window.scrollTo(0, 0);
  }

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

  document.getElementById("menuToggle").addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") sidebar.classList.remove("open");
  });

  function toggleEditor(id) {
    document.getElementById(id).classList.toggle("hidden");
  }

  document.getElementById("toggleBookingForm").onclick =
    () => toggleEditor("bookingEditor");

  document.getElementById("togglePerformanceForm").onclick =
    () => toggleEditor("performanceEditor");

  document.getElementById("toggleEventForm").onclick =
    () => toggleEditor("eventEditor");

  document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
      document.getElementById(button.dataset.close).classList.add("hidden");
    });
  });

  function value(id) {
    return document.getElementById(id).value.trim();
  }

  function makeId() {
    return crypto.randomUUID();
  }

  function addRecord(type, record, form, editorId) {
    const item = {
      id: makeId(),
      createdAt: new Date().toISOString(),
      ...record
    };

    data[type].push(item);

    if (!saveData()) {
      data[type].pop();
      return;
    }

    form.reset();
    document.getElementById(editorId).classList.add("hidden");
    renderAll();
    notify("Record saved locally");
  }

  // BOOKINGS

  document.getElementById("bookingForm").addEventListener("submit", event => {
    event.preventDefault();

    addRecord("bookings", {
      client: value("bookingClient"),
      contact: value("bookingContact"),
      date: value("bookingDate"),
      venue: value("bookingVenue"),
      fee: value("bookingFee"),
      status: value("bookingStatus"),
      notes: value("bookingNotes")
    }, event.target, "bookingEditor");
  });

  // PERFORMANCES

  document.getElementById("performanceForm").addEventListener("submit", event => {
    event.preventDefault();

    addRecord("performances", {
      title: value("performanceTitle"),
      date: value("performanceDate"),
      time: value("performanceTime"),
      venue: value("performanceVenue"),
      notes: value("performanceNotes")
    }, event.target, "performanceEditor");
  });

  // TICKET EVENT PLANNING

  document.getElementById("eventForm").addEventListener("submit", event => {
    event.preventDefault();

    addRecord("events", {
      title: value("eventTitle"),
      date: value("eventDate"),
      venue: value("eventVenue"),
      capacity: Number(value("eventCapacity")),
      price: Number(value("eventPrice")),
      type: value("eventType")
    }, event.target, "eventEditor");
  });

  function el(tag, text, className = "") {
    const node = document.createElement(tag);
    node.textContent = text ?? "";
    if (className) node.className = className;
    return node;
  }

  function deleteRecord(type, id) {
    if (!confirm("Delete this record?")) return;

    const previous = data[type];
    data[type] = previous.filter(item => item.id !== id);

    if (!saveData()) {
      data[type] = previous;
      return;
    }

    renderAll();
    notify("Record deleted");
  }

  function changeBookingStatus(item) {
    const statuses = [
      "Inquiry", "Quoted", "Confirmed", "Completed", "Canceled"
    ];

    const input = prompt(
      "Booking status:\n" + statuses.join(", "),
      item.status
    );

    if (input === null) return;

    const selected = statuses.find(
      status => status.toLowerCase() === input.trim().toLowerCase()
    );

    if (!selected) {
      alert("Invalid booking status.");
      return;
    }

    const previous = item.status;
    item.status = selected;

    if (!saveData()) {
      item.status = previous;
      return;
    }

    renderAll();
    notify("Booking status updated");
  }

  function recordElement(type, item) {
    const row = el("div", "", "record");
    const info = el("div", "", "record-info");

    info.appendChild(el(
      "strong",
      type === "bookings" ? item.client : item.title
    ));

    info.appendChild(el(
      "small",
      [item.date, item.time, item.venue, item.status]
        .filter(Boolean).join(" · ")
    ));

    if (type === "bookings") {
      if (item.contact) info.appendChild(el("small", item.contact));
      if (item.fee !== "") {
        info.appendChild(el("small", "Quoted fee: $" + item.fee));
      }
    }

    if (type === "events") {
      info.appendChild(el(
        "small",
        `Capacity: ${item.capacity} · $${Number(item.price).toFixed(2)} · ${item.type}`
      ));
    }

    if (item.notes) info.appendChild(el("p", item.notes));

    const actions = el("div", "", "record-actions");

    if (type === "bookings") {
      const statusBtn = el("button", "Change Status");
      statusBtn.type = "button";
      statusBtn.onclick = () => changeBookingStatus(item);
      actions.appendChild(statusBtn);
    }

    const deleteBtn = el("button", "Delete");
    deleteBtn.type = "button";
    deleteBtn.onclick = () => deleteRecord(type, item.id);
    actions.appendChild(deleteBtn);

    row.append(info, actions);
    return row;
  }

  function renderList(type, containerId) {
    const container = document.getElementById(containerId);
    container.replaceChildren();

    const records = [...data[type]].sort(
      (a, b) => String(a.date || "").localeCompare(String(b.date || ""))
    );

    if (!records.length) {
      const empty = el("div", "", "empty-state");
      empty.appendChild(el("h3", "Nothing here yet"));
      empty.appendChild(el("p", "Your saved records will appear here."));
      container.appendChild(empty);
      return;
    }

    records.forEach(item => {
      container.appendChild(recordElement(type, item));
    });
  }

  function localToday() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function renderSchedule() {
    const container = document.getElementById("dashboardSchedule");
    container.replaceChildren();

    const today = localToday();

    const entries = [
      ...data.performances.map(item => ({
        title: item.title,
        date: item.date,
        venue: item.venue,
        type: "Performance"
      })),
      ...data.events.map(item => ({
        title: item.title,
        date: item.date,
        venue: item.venue,
        type: "Ticket Event"
      })),
      ...data.bookings
        .filter(item => item.status === "Confirmed")
        .map(item => ({
          title: item.client,
          date: item.date,
          venue: item.venue,
          type: "Booking"
        }))
    ]
      .filter(item => item.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);

    if (!entries.length) {
      const empty = el("div", "", "empty-state");
      empty.appendChild(el("h3", "Your schedule is clear"));
      empty.appendChild(el(
        "p",
        "Confirmed bookings, performances, and planned events will show here."
      ));
      container.appendChild(empty);
      return;
    }

    entries.forEach(item => {
      const row = el("div", "", "record");
      const info = el("div", "", "record-info");
      info.appendChild(el("strong", item.title));
      info.appendChild(el(
        "small",
        [item.type, item.date, item.venue].filter(Boolean).join(" · ")
      ));
      row.appendChild(info);
      container.appendChild(row);
    });
  }

  function renderMetrics() {
    const today = localToday();

    document.getElementById("bookingCount").textContent =
      data.bookings.filter(item =>
        item.status !== "Completed" && item.status !== "Canceled"
      ).length;

    document.getElementById("performanceCount").textContent =
      data.performances.filter(item => item.date >= today).length;

    document.getElementById("eventCount").textContent =
      data.events.length;
  }

  function renderAll() {
    renderMetrics();
    renderList("bookings", "bookingList");
    renderList("performances", "performanceList");
    renderList("events", "eventList");
    renderSchedule();
  }

  function exportJSON(filename, content) {
    const blob = new Blob(
      [JSON.stringify(content, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  document.getElementById("exportBookings").onclick = () => {
    exportJSON("boardwalk-bookings.json", data.bookings);
  };

  document.getElementById("exportAll").onclick = () => {
    exportJSON("boardwalk-headquarters-data.json", {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...data
    });
  };

  renderAll();
})();
