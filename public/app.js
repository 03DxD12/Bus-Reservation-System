document.addEventListener("DOMContentLoaded", () => {
  const originSelect = document.getElementById("origin");
  const destinationSelect = document.getElementById("destination");
  const originInput = document.getElementById("origin-input");
  const destinationInput = document.getElementById("destination-input");
  const discountSelect = document.getElementById("discount-type");
  const searchForm = document.getElementById("search-form");
  const resultsSection = document.getElementById("results-section");
  const resultsContainer = document.getElementById("results-container");
  const resultCount = document.getElementById("result-count");
  const bookingModal = document.getElementById("booking-modal");
  const bookingForm = document.getElementById("booking-form");
  const seatMap = document.getElementById("seat-map");
  const seatHelp = document.getElementById("seat-help");
  const modalTotal = document.getElementById("modal-total");
  const selectedSeatLabel = document.getElementById("selected-seat-label");
  const lookupResult = document.getElementById("lookup-result");
  const searchFeedback = document.getElementById("search-feedback");
  const modalFeedback = document.getElementById("modal-feedback");

  let currentTrip = null;
  let selectedSeats = [];
  let currentUser = null;
  let lastTriggerButton = null;
  let activeTrackerRaf = null;
  let loadedTerminals = [];
  let currentLang = "EN";
  let lowDataMode = false;
  let currentSelectedFleetTrip = null;

  const I18N = {
    EN: {
      from: "From",
      to: "To",
      date: "Date",
      findTrips: "Find Available Trips",
    },
    FIL: {
      from: "Saan galing?",
      to: "Saan papunta?",
      date: "Petsa ng Biyahe",
      findTrips: "Maghanap ng Biyahe",
    },
  };

  function getCampusTip(destName = "") {
    const d = destName.toLowerCase();
    if (d.includes("baguio")) return "From Gov. Pack Terminal: 5-min walk to SLU / UC / Session Road";
    if (d.includes("calamba") || d.includes("turbina")) return "From Turbina Terminal: 15-min Jeepney to UPLB Gate (₱20)";
    if (d.includes("batangas")) return "From Batangas Grand Terminal: 10-min Jeepney to Batangas State U (₱15)";
    if (d.includes("legazpi")) return "From Legazpi Grand Terminal: 8-min Tricycle to Bicol University (₱20)";
    if (d.includes("naga")) return "From Bicol Central Station: 10-min Jeepney to Ateneo de Naga / UNC (₱15)";
    if (d.includes("dau") || d.includes("clark")) return "From Dau Terminal: 10-min Jeepney to Angeles / HAU / Clark (₱18)";
    return "Terminal connecting Jeepneys & Tricycles available at main arrival bay";
  }

  init();

  const DEFAULT_TERMINALS = [
    { id: "lz-cubao", name: "Cubao, Quezon City", city: "Araneta City Bus Port", region: "Metro Manila", lat: 14.6196, lng: 121.0531 },
    { id: "lz-pitx", name: "Parañaque (PITX)", city: "Parañaque Integrated Terminal Exchange", region: "Metro Manila", lat: 14.5101, lng: 120.9912 },
    { id: "lz-pasay", name: "Pasay (Buendia / Taft)", city: "DLTB / Jac Liner Terminal", region: "Metro Manila", lat: 14.5547, lng: 120.9971 },
    { id: "lz-sampaloc", name: "Sampaloc, Manila", city: "Florida / Dangwa Terminal", region: "Metro Manila", lat: 14.6091, lng: 120.9950 },
    { id: "lz-baguio", name: "Baguio City", city: "Gov. Pack Road Terminal", region: "Northern Luzon", lat: 16.4088, lng: 120.5985 },
    { id: "lz-sagada", name: "Sagada / Banaue", city: "Banaue Town Terminal", region: "Northern Luzon", lat: 16.9248, lng: 121.0560 },
    { id: "lz-vigan", name: "Vigan City", city: "Partas Vigan Terminal", region: "Northern Luzon", lat: 17.5747, lng: 120.3869 },
    { id: "lz-laoag", name: "Laoag City", city: "Laoag Central Terminal", region: "Northern Luzon", lat: 18.1987, lng: 120.5937 },
    { id: "lz-tuguegarao", name: "Tuguegarao City", city: "Victory Liner / Florida Terminal", region: "Northern Luzon", lat: 17.6132, lng: 121.7270 },
    { id: "lz-launion", name: "San Fernando, La Union", city: "Partas / Sebron Stop", region: "Northern Luzon", lat: 16.6159, lng: 120.3209 },
    { id: "lz-dau", name: "Clark / Dau", city: "Dau Bus Terminal, Mabalacat", region: "Central Luzon", lat: 15.1764, lng: 120.5887 },
    { id: "lz-olongapo", name: "Olongapo / Subic Bay", city: "Victory Liner Olongapo Terminal", region: "Central Luzon", lat: 14.8292, lng: 120.2828 },
    { id: "lz-baler", name: "Baler", city: "Genesis Baler Terminal", region: "Central Luzon", lat: 15.7586, lng: 121.5621 },
    { id: "lz-calamba", name: "Calamba / Turbina", city: "Turbina Bus Terminal", region: "Southern Luzon", lat: 14.1877, lng: 121.1251 },
    { id: "lz-batangas", name: "Batangas City", city: "Batangas City Grand Terminal", region: "Southern Luzon", lat: 13.7885, lng: 121.0645 },
    { id: "lz-lucena", name: "Lucena City", city: "Lucena Grand Central Terminal", region: "Southern Luzon", lat: 13.9414, lng: 121.6234 },
    { id: "lz-naga", name: "Naga City", city: "Bicol Central Station", region: "Southern Luzon", lat: 13.6218, lng: 123.1948 },
    { id: "lz-legazpi", name: "Legazpi City", city: "Legazpi Grand Central Terminal", region: "Southern Luzon", lat: 13.1391, lng: 123.7438 },
  ];

  const BUS_AMENITIES = {
    DELUXE: ["Wi-Fi", "AC", "USB Charging", "Recliner"],
    "FIRST CLASS SLEEPER": ["Wi-Fi", "AC", "USB Charging", "Sleeper Berth", "Restroom"],
    REGULAR: ["AC", "Overhead Rack"],
  };

  async function init() {
    const dateInput = document.getElementById("date");
    const todayIso = new Date().toISOString().slice(0, 10);
    const minDate = todayIso > "2026-12-05" ? todayIso : "2026-12-05";
    dateInput.min = minDate;
    if (!dateInput.value || dateInput.value < minDate) dateInput.value = minDate;
    setupCombobox(originInput, originSelect, document.getElementById("origin-list"));
    setupCombobox(destinationInput, destinationSelect, document.getElementById("destination-list"));
    seedDemoBookingIfEmpty();
    initCommuterTools();
    initLiveBoard();
    renderOfflineWallet();
    await loadCurrentUser();
    await fetchTerminals();
  }

  async function loadCurrentUser() {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      currentUser = data.user;
    } catch {
      currentUser = null;
    }
    const chip = document.getElementById("auth-chip");
    if (!currentUser) {
      chip.innerHTML = '<a class="btn primary small" href="login.html">Login</a>';
      return;
    }
    chip.innerHTML = `
      <span>${escapeHtml(currentUser.username)}</span>
      <button class="btn ghost small" id="logout-btn" type="button">Logout</button>
    `;
    document.getElementById("logout-btn").addEventListener("click", async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      location.reload();
    });
  }

  function loadCustomTerminals() {
    try {
      const raw = localStorage.getItem("voyage_custom_terminals");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  async function fetchTerminals() {
    let apiTerminals = [];
    try {
      const res = await fetch("/api/terminals");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) apiTerminals = data;
      }
    } catch {
      // Fallback to default + custom terminals when API is offline
    }

    const merged = [...apiTerminals];
    const seen = new Set(merged.map((t) => t.name.toLowerCase()));
    for (const terminal of [...loadCustomTerminals(), ...DEFAULT_TERMINALS]) {
      if (!seen.has(terminal.name.toLowerCase())) {
        seen.add(terminal.name.toLowerCase());
        merged.push(terminal);
      }
    }
    loadedTerminals = merged;
  }

  function saveCustomTerminal(name, city = "Custom Terminal") {
    const cleanName = name.trim();
    if (cleanName.length < 2) return null;
    const existing = loadedTerminals.find(
      (t) => t.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (existing) return existing;

    const newTerminal = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      city: city.trim() || "Luzon",
      province: "Custom",
      lat: 14.5995,
      lng: 120.9842,
    };
    loadedTerminals.unshift(newTerminal);
    try {
      const custom = loadCustomTerminals();
      custom.unshift(newTerminal);
      localStorage.setItem("voyage_custom_terminals", JSON.stringify(custom));
    } catch {}
    return newTerminal;
  }

  function setupCombobox(inputEl, hiddenEl, listEl) {
    let activeIndex = -1;

    function renderList(filter = "") {
      const query = filter.trim().toLowerCase();
      const matches = loadedTerminals.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.city.toLowerCase().includes(query) ||
          (t.province || "").toLowerCase().includes(query)
      );
      activeIndex = -1;
      const optionHtml = matches
        .map(
          (t, idx) => `
            <button
              type="button"
              class="combobox-option"
              role="option"
              aria-selected="false"
              data-index="${idx}"
              data-id="${escapeHtml(t.id)}"
              data-label="${escapeHtml(t.name)} (${escapeHtml(t.city)})"
            >
              <span>${escapeHtml(t.name)}</span>
              <small>${escapeHtml(t.province || t.city)}</small>
            </button>
          `
        )
        .join("");

      const addLabel = filter.trim()
        ? `+ Add "${escapeHtml(filter.trim())}" as custom location`
        : "+ Add custom location / terminal";
      const addHtml = `
        <button
          type="button"
          class="combobox-option combobox-add"
          data-add-custom="true"
        >
          <span>${addLabel}</span>
          <small>Custom</small>
        </button>
      `;

      listEl.innerHTML =
        (optionHtml ||
          '<div class="muted" style="padding: 8px 10px; font-size: 0.88rem;">No matching Luzon terminals</div>') +
        addHtml;
      listEl.classList.remove("hidden");
      inputEl.setAttribute("aria-expanded", "true");
    }

    function selectOption(optionEl) {
      if (optionEl.dataset.addCustom === "true") {
        const typed = inputEl.value.trim() || window.prompt("Enter custom terminal or city name:");
        if (!typed) return;
        const created = saveCustomTerminal(typed);
        if (created) {
          hiddenEl.value = String(created.id);
          inputEl.value = `${created.name} (${created.city})`;
        }
        listEl.classList.add("hidden");
        inputEl.setAttribute("aria-expanded", "false");
        return;
      }
      hiddenEl.value = optionEl.dataset.id;
      inputEl.value = optionEl.dataset.label;
      listEl.classList.add("hidden");
      inputEl.setAttribute("aria-expanded", "false");
    }

    inputEl.addEventListener("focus", () => renderList(inputEl.value));
    inputEl.addEventListener("input", () => {
      hiddenEl.value = "";
      renderList(inputEl.value);
    });
    inputEl.addEventListener("keydown", (event) => {
      const options = [...listEl.querySelectorAll(".combobox-option")];
      if (!options.length) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        activeIndex = (activeIndex + 1) % options.length;
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        activeIndex = (activeIndex - 1 + options.length) % options.length;
      } else if (event.key === "Enter" && activeIndex >= 0) {
        event.preventDefault();
        selectOption(options[activeIndex]);
        return;
      } else if (event.key === "Escape") {
        listEl.classList.add("hidden");
        inputEl.setAttribute("aria-expanded", "false");
        return;
      } else {
        return;
      }
      options.forEach((opt, i) => opt.setAttribute("aria-selected", String(i === activeIndex)));
      options[activeIndex]?.scrollIntoView({ block: "nearest" });
    });

    listEl.addEventListener("mousedown", (event) => {
      const optionEl = event.target.closest(".combobox-option");
      if (optionEl) {
        event.preventDefault();
        selectOption(optionEl);
      }
    });

    document.addEventListener("click", (event) => {
      if (!inputEl.contains(event.target) && !listEl.contains(event.target)) {
        listEl.classList.add("hidden");
        inputEl.setAttribute("aria-expanded", "false");
      }
    });
  }

  function resolveTerminal(hiddenEl, inputEl) {
    if (hiddenEl.value) {
      const byId = loadedTerminals.find((t) => String(t.id) === String(hiddenEl.value));
      if (byId) return byId;
    }
    const text = inputEl.value.trim().toLowerCase();
    if (!text) return null;
    const match = loadedTerminals.find(
      (t) =>
        `${t.name} (${t.city})`.toLowerCase() === text ||
        t.name.toLowerCase().includes(text) ||
        t.city.toLowerCase().includes(text)
    );
    if (match) hiddenEl.value = String(match.id);
    return match || null;
  }

  document.getElementById("swap-route").addEventListener("click", () => {
    const tempId = originSelect.value;
    const tempText = originInput.value;
    originSelect.value = destinationSelect.value;
    originInput.value = destinationInput.value;
    destinationSelect.value = tempId;
    destinationInput.value = tempText;
  });

  function estimateDistanceKm(a, b) {
    if (!a?.lat || !b?.lat) return 220;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.max(45, Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 1.25));
  }

  function buildDemoTrips(originTerminal, destTerminal, date) {
    const baseDate = new Date(`${date}T00:00:00`);
    const distanceKm = estimateDistanceKm(originTerminal, destTerminal);
    const hours = Math.max(1.5, Math.round((distanceKm / 46) * 2) / 2);
    const regularFare = Math.max(160, Math.round((distanceKm * 2.55) / 10) * 10);
    return [
      { offsetHours: 6.5, busType: "REGULAR", price: regularFare, capacity: 40, seatsAvailable: 28 },
      { offsetHours: 13, busType: "DELUXE", price: regularFare + 220, capacity: 20, seatsAvailable: 14 },
      { offsetHours: 21.5, busType: "FIRST CLASS SLEEPER", price: regularFare + 380, capacity: 20, seatsAvailable: 11 },
    ].map((slot, idx) => {
      const dep = new Date(baseDate.getTime() + slot.offsetHours * 3600000);
      const arr = new Date(dep.getTime() + hours * 3600000);
      return {
        id: `demo-${originTerminal.id}-${destTerminal.id}-${idx}`,
        isDemo: true,
        distanceKm,
        departureTime: dep.toISOString(),
        arrivalTime: arr.toISOString(),
        busType: slot.busType,
        price: slot.price,
        capacity: slot.capacity,
        seatsAvailable: slot.seatsAvailable,
        route: { origin: originTerminal, destination: destTerminal },
      };
    });
  }

  searchForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setFeedback(searchFeedback, "");
    const originTerminal = resolveTerminal(originSelect, originInput);
    const destTerminal = resolveTerminal(destinationSelect, destinationInput);
    const date = document.getElementById("date").value;

    if (!originTerminal || !destTerminal) {
      setFeedback(searchFeedback, "Please choose valid origin and destination terminals from the list.");
      return;
    }

    if (String(originTerminal.id) === String(destTerminal.id)) {
      setFeedback(searchFeedback, "Origin and destination cannot be the same.");
      return;
    }

    resultsSection.classList.remove("hidden");
    resultCount.textContent = "";
    showInline(resultsContainer, "Searching trips...");

    const isNumericPair =
      Number.isInteger(Number(originTerminal.id)) && Number.isInteger(Number(destTerminal.id));

    if (!isNumericPair) {
      displayTrips(buildDemoTrips(originTerminal, destTerminal, date));
      return;
    }

    try {
      const res = await fetch(
        `/api/trips?originId=${originTerminal.id}&destinationId=${destTerminal.id}&date=${date}`
      );
      const trips = await res.json();
      if (!res.ok) throw new Error(trips.error || "Unable to search trips");
      displayTrips(trips.length ? trips : buildDemoTrips(originTerminal, destTerminal, date));
    } catch {
      displayTrips(buildDemoTrips(originTerminal, destTerminal, date));
    }
  });

  function displayTrips(trips) {
    resultsContainer.innerHTML = "";
    resultCount.textContent = `${trips.length} trip${trips.length === 1 ? "" : "s"} found`;

    if (trips.length === 0) {
      showInline(resultsContainer, "No trips found for this route and date.");
      return;
    }

    for (const trip of trips) {
      const departure = new Date(trip.departureTime);
      const arrival = new Date(trip.arrivalTime);
      const duration = Math.abs(arrival - departure) / 36e5;
      const amenities = BUS_AMENITIES[trip.busType] || BUS_AMENITIES.REGULAR;
      const card = document.createElement("article");
      card.className = "trip-card";
      card.innerHTML = `
        <div class="trip-card-top">
          <span class="bus-pill">${escapeHtml(trip.busType)}</span>
          <strong>${formatCurrency(trip.price)}</strong>
        </div>
        <h3>${escapeHtml(trip.route.origin.name)} <i class="ri-arrow-right-line" aria-hidden="true"></i> ${escapeHtml(
        trip.route.destination.name
      )}</h3>
        <div class="route-line-mini" aria-hidden="true">
          <span class="route-dot"></span>
          <span class="route-track-mini"><i class="ri-bus-fill"></i></span>
          <span class="route-dot destination"></span>
        </div>
        <div class="amenity-list">
          ${amenities.map((a) => `<span class="amenity-pill">${escapeHtml(a)}</span>`).join("")}
        </div>
        <p class="campus-tip"><i class="ri-graduation-cap-line" aria-hidden="true"></i> ${escapeHtml(
          getCampusTip(trip.route.destination.name)
        )}</p>
        <div class="trip-meta">
          <span><i class="ri-time-line" aria-hidden="true"></i> ${formatTime(departure)}</span>
          <span><i class="ri-route-line" aria-hidden="true"></i> ${duration}h</span>
          <span><i class="ri-armchair-fill" aria-hidden="true"></i> ${trip.seatsAvailable}/${trip.capacity}</span>
        </div>
        <button class="btn secondary full" type="button">Select Seats</button>
      `;
      const selectButton = card.querySelector("button");
      selectButton.addEventListener("click", () => openBookingModal(trip, selectButton));
      resultsContainer.appendChild(card);
    }

    resultsSection.scrollIntoView({ behavior: "smooth" });
  }

  async function openBookingModal(trip, triggerButton = null) {
    if (!currentUser && !trip.isDemo) {
      location.href = "login.html";
      return;
    }

    lastTriggerButton = triggerButton;
    currentTrip = trip;
    selectedSeats = [];
    setFeedback(modalFeedback, "");
    document.getElementById("modal-trip-id").value = trip.id;
    document.getElementById("modal-route").textContent = `${trip.route.origin.name} to ${trip.route.destination.name}`;
    document.getElementById("modal-details").textContent = `${formatTime(
      new Date(trip.departureTime)
    )} • ${trip.busType} • ${formatCurrency(trip.price)} per seat`;
    document.getElementById("passenger-name").value = currentUser?.username || "";
    document.getElementById("contact-email").value = currentUser?.email || "";
    document.getElementById("contact-phone").value = currentUser?.phone || "";
    const verified = getStudentProfile();
    if (discountSelect) discountSelect.value = verified ? verified.category : "NONE";
    bookingModal.classList.remove("hidden");
    document.querySelector(".close-modal").focus();
    await renderSeatMap(trip);
    updateTotal();
  }

  async function renderSeatMap(trip) {
    seatMap.innerHTML = "";
    seatHelp.textContent = "Loading seat map...";

    if (trip.isDemo) {
      let walkinTaken = [];
      try {
        const allWalkins = JSON.parse(localStorage.getItem("voyage_walkin_seats") || "{}");
        walkinTaken = allWalkins[trip.busType] || [];
      } catch {}
      const taken = new Set([2, 5, 8, 12, ...walkinTaken]);
      for (let seat = 1; seat <= trip.capacity; seat += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "seat";
        if (seat <= 4) button.classList.add("priority");
        button.textContent = seat;
        button.disabled = taken.has(seat);
        button.setAttribute("aria-label", `Seat ${seat}${seat <= 4 ? " (Priority)" : ""}${button.disabled ? " (taken)" : ""}`);
        button.setAttribute("aria-pressed", "false");
        if (button.disabled) button.classList.add("taken");
        button.addEventListener("click", () => toggleSeat(button, seat));
        seatMap.appendChild(button);
      }
      seatHelp.textContent = `${trip.capacity - taken.size} seats available`;
      return;
    }

    try {
      const res = await fetch(`/api/trips/${trip.id}/seats`);
      const data = await res.json();
      if (!res.ok) {
        seatHelp.textContent = data.error || "Unable to load seats";
        return;
      }

      const taken = new Set(data.takenSeats);
      for (let seat = 1; seat <= data.capacity; seat += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "seat";
        if (seat <= 4) button.classList.add("priority");
        button.textContent = seat;
        button.disabled = taken.has(seat);
        button.setAttribute("aria-label", `Seat ${seat}${seat <= 4 ? " (Priority)" : ""}${button.disabled ? " (taken)" : ""}`);
        button.setAttribute("aria-pressed", "false");
        if (button.disabled) button.classList.add("taken");
        button.addEventListener("click", () => toggleSeat(button, seat));
        seatMap.appendChild(button);
      }
      seatHelp.textContent = `${data.seatsAvailable} seats available`;
    } catch {
      seatHelp.textContent = "Unable to load seats";
    }
  }

  function toggleSeat(button, seat) {
    setFeedback(modalFeedback, "");
    if (selectedSeats.includes(seat)) {
      selectedSeats = selectedSeats.filter((item) => item !== seat);
      button.classList.remove("selected");
      button.setAttribute("aria-pressed", "false");
    } else {
      if (selectedSeats.length >= 10) {
        setFeedback(modalFeedback, "You can reserve up to 10 seats per booking.");
        return;
      }
      selectedSeats.push(seat);
      button.classList.add("selected");
      button.setAttribute("aria-pressed", "true");
    }
    selectedSeats.sort((a, b) => a - b);
    updateTotal();
  }

  function updateTotal() {
    const discountType = discountSelect ? discountSelect.value : "NONE";
    const multiplier = ["STUDENT", "SENIOR", "PWD"].includes(discountType) ? 0.8 : 1;
    const total = Math.round((currentTrip?.price || 0) * selectedSeats.length * multiplier);
    selectedSeatLabel.textContent =
      selectedSeats.length === 0
        ? "No seats selected"
        : `Seats ${selectedSeats.join(", ")}${multiplier < 1 ? " (20% off)" : ""}`;
    modalTotal.textContent = formatCurrency(total);

    const splitBox = document.getElementById("barkada-split-box");
    const splitAmount = document.getElementById("barkada-split-amount");
    if (splitBox && splitAmount) {
      if (selectedSeats.length >= 2) {
        splitBox.classList.remove("hidden");
        splitAmount.textContent = `${formatCurrency(Math.ceil(total / selectedSeats.length))} / person (${selectedSeats.length} pax)`;
      } else {
        splitBox.classList.add("hidden");
      }
    }
  }

  discountSelect?.addEventListener("change", updateTotal);

  document.querySelector(".close-modal").addEventListener("click", closeModal);
  bookingModal.addEventListener("click", (event) => {
    if (event.target === bookingModal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !bookingModal.classList.contains("hidden")) {
      closeModal();
    }
  });

  function closeModal() {
    bookingModal.classList.add("hidden");
    if (lastTriggerButton) {
      lastTriggerButton.focus();
      lastTriggerButton = null;
    }
  }

  bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setFeedback(modalFeedback, "");
    if (selectedSeats.length === 0) {
      setFeedback(modalFeedback, "Select at least one seat.");
      return;
    }

    try {
      if (currentTrip?.isDemo) {
        const discountType = discountSelect ? discountSelect.value : "NONE";
        const multiplier = ["STUDENT", "SENIOR", "PWD"].includes(discountType) ? 0.8 : 1;
        const paymentMethod = document.getElementById("payment-method").value;
        const isCashHold = paymentMethod === "CASH_OTC_2HR";
        const isDiscounted = ["STUDENT", "SENIOR", "PWD"].includes(discountType);
        const verifiedProfile = getStudentProfile();
        const booking = {
          reference: `VOY-2026-1205-${Math.floor(1000 + Math.random() * 9000)}`,
          passengerName: document.getElementById("passenger-name").value.trim(),
          contactEmail: document.getElementById("contact-email").value.trim(),
          contactPhone: document.getElementById("contact-phone").value.trim(),
          seatNumbers: [...selectedSeats],
          totalPrice: Math.round(currentTrip.price * selectedSeats.length * multiplier),
          status: isCashHold ? "PENDING_CASH" : "CONFIRMED",
          paymentStatus: isCashHold
            ? "PENDING_CASH_2HR"
            : paymentMethod === "PAY_ON_BOARD"
              ? "PENDING"
              : "PAID",
          holdExpiresAt: isCashHold ? Date.now() + 2 * 60 * 60 * 1000 : null,
          provisionalIdCheck: isDiscounted && !verifiedProfile,
          discountType,
          tripDetails: {
            route: `${currentTrip.route.origin.name} -> ${currentTrip.route.destination.name}`,
            origin: currentTrip.route.origin.name,
            destination: currentTrip.route.destination.name,
            date: currentTrip.departureTime.slice(0, 10),
            time: formatTime(new Date(currentTrip.departureTime)),
            departureTime: currentTrip.departureTime,
            arrivalTime: currentTrip.arrivalTime,
            busType: currentTrip.busType,
            tracking: {
              tripStatus: "SCHEDULED",
              progress: 0,
              currentLocation: currentTrip.route.origin.name,
              etaMinutes: 240,
            },
          },
        };
        closeModal();
        renderBookingResult(booking, true);
        lookupResult.scrollIntoView({ behavior: "smooth" });
        return;
      }

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: document.getElementById("modal-trip-id").value,
          passengerName: document.getElementById("passenger-name").value,
          contactEmail: document.getElementById("contact-email").value,
          contactPhone: document.getElementById("contact-phone").value,
          discountType: discountSelect ? discountSelect.value : "NONE",
          paymentMethod: document.getElementById("payment-method").value,
          seatNumbers: selectedSeats,
        }),
      });
      const booking = await res.json();
      if (!res.ok) throw new Error(booking.error || "Booking failed");

      closeModal();
      searchForm.dispatchEvent(new Event("submit"));
      renderBookingResult(booking, true);
      lookupResult.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      setFeedback(modalFeedback, error.message);
    }
  });

  document.getElementById("lookup-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const reference = document.getElementById("lookup-reference").value.trim().toUpperCase();
    const contact = document.getElementById("lookup-contact").value.trim().toLowerCase();
    const localMatch = findOfflineBooking(reference, contact);
    try {
      const res = await fetch("/api/bookings/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, contact }),
      });
      const booking = await res.json();
      if (!res.ok) throw new Error(booking.error || "Booking not found");
      renderBookingResult(booking);
    } catch (error) {
      if (localMatch) {
        renderBookingResult(localMatch);
        return;
      }
      lookupResult.classList.remove("hidden");
      lookupResult.innerHTML = `<div class="notice">${escapeHtml(error.message)}</div>`;
    }
  });

  document.getElementById("quick-track-btn")?.addEventListener("click", () => {
    const ref = document.getElementById("lookup-reference").value.trim();
    const contact = document.getElementById("lookup-contact").value.trim();
    if (!ref || !contact) {
      lookupResult.classList.remove("hidden");
      lookupResult.innerHTML = '<div class="notice">Enter your booking reference and email or mobile number to track your bus.</div>';
      lookupResult.scrollIntoView({ behavior: "smooth" });
      return;
    }
    document.getElementById("lookup-form").requestSubmit();
  });

  document.getElementById("track-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const reference = document.getElementById("track-reference").value;
    const contact = document.getElementById("track-contact").value;
    document.getElementById("lookup-reference").value = reference;
    document.getElementById("lookup-contact").value = contact;
    try {
      const res = await fetch("/api/bookings/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, contact }),
      });
      const booking = await res.json();
      if (!res.ok) throw new Error(booking.error || "Booking not found");
      renderBookingResult(booking);
      lookupResult.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      lookupResult.classList.remove("hidden");
      lookupResult.innerHTML = `<div class="notice">${escapeHtml(error.message)}</div>`;
      lookupResult.scrollIntoView({ behavior: "smooth" });
    }
  });

  document.querySelectorAll(".popular-card").forEach((card) => {
    card.addEventListener("click", () => {
      const originName = card.dataset.origin.toLowerCase();
      const destName = card.dataset.destination.toLowerCase();
      const originTerminal = loadedTerminals.find((t) => t.name.toLowerCase().includes(originName));
      const destTerminal = loadedTerminals.find((t) => t.name.toLowerCase().includes(destName));
      if (originTerminal) {
        originSelect.value = String(originTerminal.id);
        originInput.value = `${originTerminal.name} (${originTerminal.city})`;
      }
      if (destTerminal) {
        destinationSelect.value = String(destTerminal.id);
        destinationInput.value = `${destTerminal.name} (${destTerminal.city})`;
      }
      const dateInput = document.getElementById("date");
      if (!dateInput.value) {
        dateInput.value = new Date().toISOString().slice(0, 10);
      }
      searchForm.scrollIntoView({ behavior: "smooth" });
    });
  });

  document.getElementById("contact-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const feedback = document.getElementById("contact-feedback");
    const name = document.getElementById("contact-name").value.trim();
    if (feedback) {
      feedback.textContent = `Thanks, ${name || "traveler"}! Your message has been logged for our support team.`;
      feedback.classList.remove("hidden");
      feedback.classList.add("ok");
    }
    event.target.reset();
  });

  function renderBookingResult(booking, isNew = false) {
    if (booking.status !== "CANCELLED") {
      saveOfflineTicket(booking);
    }
    let swapBanner = "";
    try {
      const swaps = JSON.parse(localStorage.getItem("voyage_bus_swaps") || "{}");
      const firstSwap = Object.values(swaps)[0];
      if (firstSwap) {
        swapBanner = `<div class="swap-alert-banner"><i class="ri-alert-line" aria-hidden="true"></i> Operational Update: Bus unit updated to ${escapeHtml(firstSwap.replacement)} &middot; Your seat (${escapeHtml(booking.seatNumbers.join(", "))}) remains confirmed.</div>`;
      }
    } catch {}
    const cashHoldBanner =
      booking.status === "PENDING_CASH"
        ? `<div class="cash-hold-banner">
            <span><strong>Pending Cash Payment (2-Hr Hold):</strong> Pay at any Terminal Booth or 7-Eleven before timer expires.</span>
            <button type="button" class="btn primary small" id="sim-cash-paid-btn">Simulate Cash Payment Received</button>
          </div>`
        : "";
    const idBadge = booking.provisionalIdCheck
      ? `<span class="status boarding">Verify School / Senior / PWD ID at Gate</span>`
      : "";

    lookupResult.classList.remove("hidden");
    lookupResult.innerHTML = `
      <article class="ticket-card">
        ${swapBanner}
        <div class="live-trip-top">
          <div>
            <p class="eyebrow">${isNew ? "Reservation confirmed" : "Booking details"}</p>
            <h2>${escapeHtml(booking.reference)}</h2>
            <p class="muted">${escapeHtml(booking.tripDetails.route)} • ${escapeHtml(booking.tripDetails.date)} ${escapeHtml(booking.tripDetails.time)}</p>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            ${idBadge}
            <span class="offline-shield-badge"><i class="ri-shield-check-fill" aria-hidden="true"></i> Available Offline · +50 Miles</span>
          </div>
        </div>
        ${cashHoldBanner}
        <p class="campus-tip"><i class="ri-graduation-cap-line" aria-hidden="true"></i> ${escapeHtml(
          getCampusTip(booking.tripDetails.destination)
        )}</p>
        <div class="route-tracker" id="route-tracker">
          <div class="route-tracker-head">
            <span class="route-status" id="route-status-text">Scheduled</span>
            <div class="route-tracker-controls">
              <span class="route-percent" id="route-percent">0%</span>
              ${
                booking.status !== "CANCELLED"
                  ? '<button class="btn ghost small" id="simulate-route-btn" type="button"><i class="ri-play-fill" aria-hidden="true"></i> Preview Route</button>'
                  : ""
              }
            </div>
          </div>
          <div class="route-endpoints">
            <span><strong>${escapeHtml(booking.tripDetails.origin)}</strong></span>
            <span class="muted" id="route-location-text">${escapeHtml(
              booking.tripDetails.tracking?.currentLocation || booking.tripDetails.origin
            )}</span>
            <span><strong>${escapeHtml(booking.tripDetails.destination)}</strong></span>
          </div>
          <div
            class="route-track"
            id="route-track"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="0"
            aria-label="Bus journey progress from ${escapeHtml(booking.tripDetails.origin)} to ${escapeHtml(booking.tripDetails.destination)}"
          >
            <div class="route-track-fill" id="route-track-fill"></div>
            <div class="bus-marker" id="bus-marker">
              <i class="ri-bus-fill" aria-hidden="true"></i>
            </div>
          </div>
          <div class="route-meta-row muted">
            <span id="route-eta-text">ETA: --</span>
            <span id="route-updated-text">Schedule-based</span>
          </div>
        </div>
        <div class="ticket-grid">
          <div><span>Passenger</span><strong>${escapeHtml(booking.passengerName)}</strong></div>
          <div><span>Seats</span><strong>${escapeHtml(booking.seatNumbers.join(", "))}</strong></div>
          <div><span>Total</span><strong>${formatCurrency(booking.totalPrice)}</strong></div>
          <div><span>Status</span><strong>${escapeHtml(booking.status)}</strong></div>
          <div><span>Payment</span><strong>${escapeHtml(booking.paymentStatus)}</strong></div>
        </div>
        ${booking.ticketQrData ? `<img class="ticket-qr" src="${booking.ticketQrData}" alt="Ticket QR code" />` : ""}
        <div class="ticket-actions">
          <button class="btn ghost" type="button" onclick="window.print()">Print / PDF</button>
          <button class="btn secondary" id="share-ticket-family-btn" type="button">
            <i class="ri-share-forward-line" aria-hidden="true"></i> Share Live Trip with Family
          </button>
          ${
            booking.status !== "CANCELLED"
              ? '<button class="btn danger" id="cancel-booking" type="button">Cancel Booking</button>'
              : ""
          }
        </div>
      </article>
    `;

    document.getElementById("sim-cash-paid-btn")?.addEventListener("click", () => {
      booking.status = "CONFIRMED";
      booking.paymentStatus = "PAID";
      saveOfflineTicket(booking);
      renderBookingResult(booking);
    });

    document.getElementById("share-ticket-family-btn")?.addEventListener("click", () => {
      openFamilyModal({
        id: booking.reference,
        origin: booking.tripDetails.origin,
        destination: booking.tripDetails.destination,
        checkpoint: booking.tripDetails.tracking?.currentLocation || booking.tripDetails.origin,
        speedKmh: booking.tripDetails.tracking?.tripStatus === "ON_THE_WAY" ? 68 : 0,
        eta: booking.tripDetails.time,
        seats: booking.seatNumbers.join(", "),
        statusLabel: booking.tripDetails.tracking?.tripStatus || booking.status,
      });
    });

    const cancelButton = document.getElementById("cancel-booking");
    if (cancelButton) {
      const bookingContact = booking.contactEmail || booking.contactPhone || "";
      cancelButton.addEventListener("click", () => cancelBooking(booking.reference, bookingContact));
    }

    initRouteTracker(booking);
  }

  function initRouteTracker(booking) {
    if (activeTrackerRaf) {
      cancelAnimationFrame(activeTrackerRaf);
      activeTrackerRaf = null;
    }

    const track = document.getElementById("route-track");
    const fill = document.getElementById("route-track-fill");
    const marker = document.getElementById("bus-marker");
    const statusText = document.getElementById("route-status-text");
    const percentText = document.getElementById("route-percent");
    const locationText = document.getElementById("route-location-text");
    const etaText = document.getElementById("route-eta-text");
    const updatedText = document.getElementById("route-updated-text");
    const simulateBtn = document.getElementById("simulate-route-btn");
    if (!track || !fill || !marker || !statusText || !percentText) return;

    const serverTracking = booking.tripDetails.tracking || {};

    function computeLiveProgress() {
      if (booking.status === "CANCELLED" || serverTracking.tripStatus === "CANCELLED") return 0;
      if (typeof serverTracking.progress === "number") return serverTracking.progress;
      const dep = new Date(booking.tripDetails.departureTime).getTime();
      const arr = new Date(booking.tripDetails.arrivalTime).getTime();
      if (!Number.isFinite(dep) || !Number.isFinite(arr) || arr <= dep) return 0;
      return Math.min(1, Math.max(0, (Date.now() - dep) / (arr - dep)));
    }

    function applyProgress(progress, mode = "live") {
      const clamped = Math.min(1, Math.max(0, progress));
      const pct = Math.round(clamped * 100);
      fill.style.width = `${pct}%`;
      marker.style.left = `${clamped * 100}%`;
      track.setAttribute("aria-valuenow", String(pct));
      percentText.textContent = `${pct}%`;

      const tripStatus = serverTracking.tripStatus || "SCHEDULED";
      if (booking.status === "CANCELLED" || tripStatus === "CANCELLED") {
        statusText.textContent = "Trip cancelled";
      } else if (mode === "preview") {
        statusText.textContent =
          clamped >= 1
            ? `Arrived at ${booking.tripDetails.destination}`
            : `En route to ${booking.tripDetails.destination}`;
      } else if (tripStatus === "DELAYED") {
        statusText.textContent = `Delayed · En route to ${booking.tripDetails.destination}`;
      } else if (tripStatus === "BOARDING") {
        statusText.textContent = `Boarding at ${booking.tripDetails.origin}`;
      } else if (tripStatus === "ARRIVED" || clamped >= 1) {
        statusText.textContent = `Arrived at ${booking.tripDetails.destination}`;
      } else if (tripStatus === "ON_THE_WAY" || clamped > 0) {
        statusText.textContent = `On the Way to ${booking.tripDetails.destination}`;
      } else {
        statusText.textContent = `Scheduled · Departs ${booking.tripDetails.time}`;
      }

      if (locationText) {
        locationText.textContent =
          mode === "preview"
            ? clamped >= 1
              ? booking.tripDetails.destination
              : `${pct}% along route`
            : serverTracking.currentLocation || booking.tripDetails.origin;
      }
      if (etaText) {
        const mins =
          mode === "preview"
            ? Math.round((1 - clamped) * 240)
            : serverTracking.etaMinutes;
        etaText.textContent =
          typeof mins === "number"
            ? mins <= 0
              ? "ETA: Arrived"
              : `ETA: ~${mins} min`
            : "ETA: --";
      }
      if (updatedText) {
        updatedText.textContent = serverTracking.updatedAt
          ? `Updated ${formatTime(new Date(serverTracking.updatedAt))}`
          : "Schedule-based";
      }
    }

    applyProgress(computeLiveProgress(), "live");

    if (!simulateBtn) return;
    let isSimulating = false;

    simulateBtn.addEventListener("click", () => {
      if (isSimulating) {
        cancelAnimationFrame(activeTrackerRaf);
        activeTrackerRaf = null;
        isSimulating = false;
        simulateBtn.innerHTML = '<i class="ri-play-fill" aria-hidden="true"></i> Preview Route';
        applyProgress(computeLiveProgress(), "live");
        return;
      }

      isSimulating = true;
      simulateBtn.innerHTML = '<i class="ri-stop-fill" aria-hidden="true"></i> Stop Preview';
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        applyProgress(1, "preview");
        isSimulating = false;
        simulateBtn.innerHTML = '<i class="ri-restart-line" aria-hidden="true"></i> Replay Route';
        return;
      }

      const durationMs = 5000;
      const start = performance.now();

      function step(now) {
        const elapsed = now - start;
        const progress = Math.min(1, elapsed / durationMs);
        applyProgress(progress, "preview");
        if (progress < 1) {
          activeTrackerRaf = requestAnimationFrame(step);
        } else {
          isSimulating = false;
          activeTrackerRaf = null;
          simulateBtn.innerHTML = '<i class="ri-restart-line" aria-hidden="true"></i> Replay Route';
        }
      }

      activeTrackerRaf = requestAnimationFrame(step);
    });
  }

  async function cancelBooking(reference, fallbackContact = "") {
    const contact =
      document.getElementById("lookup-contact").value ||
      fallbackContact ||
      document.getElementById("contact-email").value ||
      document.getElementById("contact-phone").value;
    if (!confirm("Cancel this booking and release the selected seats?")) return;

    try {
      const res = await fetch(`/api/bookings/${encodeURIComponent(reference)}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cancellation failed");
      renderBookingResult(data);
    } catch (error) {
      lookupResult.classList.remove("hidden");
      showInline(lookupResult, error.message);
    }
  }

  function setFeedback(element, message) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("hidden", !message);
  }

  function showInline(container, message) {
    container.innerHTML = `<div class="notice">${escapeHtml(message)}</div>`;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(value);
  }

  function formatTime(date) {
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  }

  function initLiveBoard() {
    const listEl = document.getElementById("live-trips-list");
    const filterButtons = document.querySelectorAll("[data-board-filter]");
    const simBtn = document.getElementById("simulate-live-btn");
    const trafficBtn = document.getElementById("cycle-traffic-btn");
    const deadzoneBtn = document.getElementById("simulate-deadzone-btn");
    const modeBtn = document.getElementById("toggle-map-mode-btn");
    if (!listEl) return;

    const TRAFFIC_META = {
      LIGHT: { label: "Light Traffic", color: "#0d9488", badge: "traffic-light", delay: 0, speed: 74, segments: ["clear", "clear", "clear"] },
      MODERATE: { label: "Moderate Traffic", color: "#d97706", badge: "traffic-moderate", delay: 12, speed: 46, segments: ["clear", "moderate", "clear"] },
      HEAVY: { label: "Heavy Traffic", color: "#e11d48", badge: "traffic-heavy", delay: 25, speed: 18, segments: ["clear", "heavy", "moderate"] },
    };

    const activeTrips = [
      {
        id: "VOY-104",
        corridor: "NORTHBOUND",
        busClass: "First Class Sleeper",
        origin: "Cubao, QC",
        destination: "Baguio City",
        heading: "Northbound via TPLEX",
        stops: ["Cubao", "NLEX Dau", "TPLEX Pozorrubio", "Baguio"],
        waypoints: [[14.6196, 121.0531], [15.1764, 120.5887], [16.1155, 120.5465], [16.4088, 120.5985]],
        checkpoint: "TPLEX Pozorrubio Exit",
        status: "ARRIVING_SOON",
        statusLabel: "Arriving Soon",
        motionState: "MOVING",
        dwellNote: "",
        dwellMins: 0,
        trafficLevel: "LIGHT",
        trafficContext: "TPLEX Rosario Exit",
        eta: "9:30 PM",
        totalKm: 250,
        distanceLeftKm: 38,
        speedKmh: 74,
        progress: 0.85,
        lastPing: "Live · Updated just now",
      },
      {
        id: "VOY-208",
        corridor: "SOUTHBOUND",
        busClass: "Deluxe Aircon",
        origin: "PITX, Parañaque",
        destination: "Legazpi City",
        heading: "Southbound via Maharlika Hwy",
        stops: ["PITX", "Turbina", "Lucena", "Naga", "Legazpi"],
        waypoints: [[14.5101, 120.9912], [14.1877, 121.1251], [13.9414, 121.6234], [13.6218, 123.1948], [13.1391, 123.7438]],
        checkpoint: "Lucena Grand Terminal",
        status: "ON_THE_WAY",
        statusLabel: "Rest Stop",
        motionState: "STOPPED_REST",
        dwellNote: "12-min Rest Stop at Lucena Grand Terminal · Resuming in 6 mins",
        dwellMins: 6,
        trafficLevel: "MODERATE",
        trafficContext: "Maharlika Hwy, Tiaong / Sariaya",
        eta: "5:45 AM",
        totalKm: 480,
        distanceLeftKm: 245,
        speedKmh: 0,
        progress: 0.49,
        lastPing: "Live · Updated 4s ago",
      },
      {
        id: "VOY-312",
        corridor: "SOUTHBOUND",
        busClass: "Regular Aircon",
        origin: "Pasay",
        destination: "Batangas City Port",
        heading: "Southbound via SLEX",
        stops: ["Pasay", "Alabang", "Calamba", "Batangas Port"],
        waypoints: [[14.5547, 120.9971], [14.4170, 121.0450], [14.1877, 121.1251], [13.7565, 121.0486]],
        checkpoint: "SLEX Calamba–Turbina Bottleneck",
        status: "DELAYED",
        statusLabel: "Delayed",
        motionState: "STOPPED_TRAFFIC",
        dwellNote: "Slow crawl · SLEX Calamba–Turbina Bottleneck (+22m delay)",
        dwellMins: 0,
        trafficLevel: "HEAVY",
        trafficContext: "SLEX Calamba / Turbina Junction",
        eta: "8:50 PM",
        totalKm: 110,
        distanceLeftKm: 44,
        speedKmh: 18,
        progress: 0.6,
        lastPing: "Live · Updated 2s ago",
      },
      {
        id: "VOY-405",
        corridor: "NORTHBOUND",
        busClass: "First Class Sleeper",
        origin: "Cubao, QC",
        destination: "Vigan City",
        heading: "Northbound via McArthur Hwy",
        stops: ["Cubao", "Dau", "La Union", "Vigan"],
        waypoints: [[14.6196, 121.0531], [15.1764, 120.5887], [16.6159, 120.3209], [17.5747, 120.3869]],
        checkpoint: "McArthur Hwy, San Fernando, La Union",
        status: "ON_THE_WAY",
        statusLabel: "On the Way",
        motionState: "MOVING",
        dwellNote: "",
        dwellMins: 0,
        trafficLevel: "LIGHT",
        trafficContext: "San Fernando Bypass",
        eta: "11:15 PM",
        totalKm: 405,
        distanceLeftKm: 135,
        speedKmh: 68,
        progress: 0.67,
        lastPing: "Live · Updated just now",
      },
      {
        id: "VOY-510",
        corridor: "NORTHBOUND",
        busClass: "Deluxe Aircon",
        origin: "Baguio City",
        destination: "Cubao, QC",
        heading: "Southbound via NLEX",
        stops: ["Baguio", "Pozorrubio", "Tarlac", "Cubao"],
        waypoints: [[16.4088, 120.5985], [16.1155, 120.5465], [15.4755, 120.5963], [14.6196, 121.0531]],
        checkpoint: "NLEX Tarlac–Concepcion Stretch",
        status: "ON_THE_WAY",
        statusLabel: "On the Way",
        motionState: "MOVING",
        dwellNote: "",
        dwellMins: 0,
        trafficLevel: "LIGHT",
        trafficContext: "NLEX Concepcion Exit",
        eta: "9:10 PM",
        totalKm: 250,
        distanceLeftKm: 98,
        speedKmh: 65,
        progress: 0.61,
        lastPing: "Live · Updated 3s ago",
      },
      {
        id: "VOY-615",
        corridor: "NORTHBOUND",
        busClass: "Regular Aircon",
        origin: "Cubao, QC",
        destination: "Olongapo / Subic Bay",
        heading: "Westbound via SCTEX",
        stops: ["Cubao", "San Fernando", "Dinalupihan", "Subic Bay"],
        waypoints: [[14.6196, 121.0531], [15.0286, 120.6898], [14.8783, 120.4648], [14.8292, 120.2828]],
        checkpoint: "Araneta City Bus Port Bay 4",
        status: "BOARDING",
        statusLabel: "Boarding",
        motionState: "STOPPED_REST",
        dwellNote: "Boarding at Araneta City Bus Port Bay 4 · Departing in 8 mins",
        dwellMins: 8,
        trafficLevel: "LIGHT",
        trafficContext: "NLEX Balintawak",
        eta: "10:40 PM",
        totalKm: 125,
        distanceLeftKm: 125,
        speedKmh: 0,
        progress: 0.04,
        lastPing: "Gate open",
      },
      {
        id: "VOY-722",
        corridor: "NORTHBOUND",
        busClass: "Deluxe Aircon",
        origin: "Sampaloc, Manila",
        destination: "Tuguegarao City",
        heading: "Northbound via Cagayan Valley",
        stops: ["Sampaloc", "San Jose", "Dalton Pass", "Tuguegarao"],
        waypoints: [[14.6091, 120.9950], [15.7916, 120.9917], [16.1219, 120.9462], [17.6132, 121.7270]],
        checkpoint: "Dalton Pass · Weak Signal Area",
        status: "ON_THE_WAY",
        statusLabel: "Weak Signal",
        motionState: "WEAK_SIGNAL",
        dwellNote: "Last seen at Dalton Pass · Buffering GPS packets offline until signal returns",
        dwellMins: 0,
        trafficLevel: "LIGHT",
        trafficContext: "Santa Fe / Dalton Pass",
        eta: "6:15 AM",
        totalKm: 480,
        distanceLeftKm: 265,
        speedKmh: 48,
        progress: 0.45,
        lastPing: "Buffered · Last seen 4m ago",
      },
    ];

    let currentFilter = "ALL";
    let selectedId = activeTrips[0].id;
    let mapMode = "ALL_FLEET";
    let isRunning = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let simTimer = null;

    function getVisibleTrips() {
      if (currentFilter === "NORTHBOUND") return activeTrips.filter((t) => t.corridor === "NORTHBOUND");
      if (currentFilter === "SOUTHBOUND") return activeTrips.filter((t) => t.corridor === "SOUTHBOUND");
      if (currentFilter === "MOVING") return activeTrips.filter((t) => t.motionState === "MOVING");
      if (currentFilter === "STOPPED") return activeTrips.filter((t) => t.motionState !== "MOVING" || t.status === "DELAYED");
      return activeTrips;
    }

    function statusClass(status) {
      if (status === "ARRIVING_SOON") return "arriving";
      if (status === "BOARDING") return "boarding";
      if (status === "DELAYED") return "delayed";
      return "ontheway";
    }

    function translateLabel(label) {
      if (currentLang !== "FIL") return label;
      const map = {
        "On the Way": "Nasa Biyahe",
        "Arriving Soon": "Malapit nang Dumating",
        Boarding: "Sumasakay na",
        Delayed: "Naantala",
        "Rest Stop": "Huminto (Rest Stop)",
        "Light Traffic": "Maluwag ang Trapiko",
        "Moderate Traffic": "Katamtamang Trapiko",
        "Heavy Traffic": "Mabigat ang Trapiko",
      };
      return map[label] || label;
    }

    function pinColorFor(trip) {
      if (trip.trafficLevel === "HEAVY" || trip.motionState === "STOPPED_TRAFFIC") return "#e11d48";
      if (trip.motionState === "STOPPED_REST" || trip.trafficLevel === "MODERATE") return "#d97706";
      return "#0d9488";
    }

    function motionPillHtml(trip) {
      if (trip.motionState === "WEAK_SIGNAL") {
        const lbl = currentLang === "FIL" ? "Mahina ang Signal" : "Weak Signal Area";
        return `<span class="motion-pill weak-signal"><span class="dot"></span> ${lbl}</span>`;
      }
      if (trip.motionState === "STOPPED_REST") {
        const lbl = currentLang === "FIL" ? "Huminto" : "Stopped";
        return `<span class="motion-pill stopped-rest"><span class="dot"></span> ${lbl} · 0 km/h</span>`;
      }
      if (trip.motionState === "STOPPED_TRAFFIC") {
        const lbl = currentLang === "FIL" ? "Naipit sa Trapiko" : "Slow / Hold";
        return `<span class="motion-pill stopped-traffic"><span class="dot"></span> ${lbl} · ${trip.speedKmh} km/h</span>`;
      }
      const lbl = currentLang === "FIL" ? "Nasa Biyahe" : "Moving";
      return `<span class="motion-pill moving"><span class="dot"></span> ${lbl} · ${trip.speedKmh} km/h</span>`;
    }

    let leafletMap = null;
    let routeLayerGroup = null;
    let markerLayerGroup = null;
    const busMarkers = new Map();

    if (typeof window.L !== "undefined" && document.getElementById("luzon-leaflet-map")) {
      leafletMap = window.L.map("luzon-leaflet-map", { zoomControl: true }).setView([15.2, 121.05], 7);
      const googleStreets = window.L.tileLayer("https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        subdomains: ["0", "1", "2", "3"],
        attribution: "&copy; Google Maps",
        maxZoom: 20,
      });
      const googleHybrid = window.L.tileLayer("https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
        subdomains: ["0", "1", "2", "3"],
        attribution: "&copy; Google Maps",
        maxZoom: 20,
      });
      const osmFallback = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 19,
      });

      googleStreets.addTo(leafletMap);
      googleStreets.on("tileerror", () => {
        if (!leafletMap.hasLayer(osmFallback)) {
          osmFallback.addTo(leafletMap);
        }
      });

      window.L.control.layers(
        { "Google Maps": googleStreets, Satellite: googleHybrid, OpenStreetMap: osmFallback },
        null,
        { position: "bottomright" }
      ).addTo(leafletMap);

      routeLayerGroup = window.L.layerGroup().addTo(leafletMap);
      markerLayerGroup = window.L.layerGroup().addTo(leafletMap);
      setTimeout(() => leafletMap?.invalidateSize(), 200);
    }

    function interpolateLatLng(waypoints, t) {
      if (!waypoints || waypoints.length < 2) return { latLng: [14.6196, 121.0531], arrow: "↑" };
      const segCount = waypoints.length - 1;
      const scaled = Math.min(segCount - 0.0001, Math.max(0, t * segCount));
      const idx = Math.floor(scaled);
      const frac = scaled - idx;
      const [lat1, lng1] = waypoints[idx];
      const [lat2, lng2] = waypoints[idx + 1];
      const dLat = lat2 - lat1;
      const dLng = lng2 - lng1;
      let arrow = "↑";
      if (Math.abs(dLat) >= Math.abs(dLng)) {
        arrow = dLat >= 0 ? (dLng > 0.15 ? "↗" : dLng < -0.15 ? "↖" : "↑") : dLng > 0.15 ? "↘" : dLng < -0.15 ? "↙" : "↓";
      } else {
        arrow = dLng >= 0 ? "→" : "←";
      }
      return {
        latLng: [lat1 + dLat * frac, lng1 + dLng * frac],
        arrow,
      };
    }

    function createBusIcon(trip, arrow, color, isSel) {
      const busSvg = `
        <svg class="bus-svg-badge" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="4" y="5" width="28" height="22" rx="6" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>
          <rect x="8" y="9" width="20" height="8" rx="2" fill="#ffffff" fill-opacity="0.9"/>
          <circle cx="11" cy="24" r="2.2" fill="#ffffff"/>
          <circle cx="25" cy="24" r="2.2" fill="#ffffff"/>
        </svg>
      `;
      return window.L.divIcon({
        className: "",
        iconSize: [96, 56],
        iconAnchor: [48, 20],
        html: `
          <div class="bus-div-marker">
            ${busSvg}
            <div class="bus-marker-pill ${isSel ? "selected" : ""}">
              <span style="color: ${isSel ? "#5eead4" : color};">${arrow}</span>
              <span>${escapeHtml(trip.id)}</span>
            </div>
          </div>
        `,
      });
    }

    function renderMap() {
      const visible = getVisibleTrips();
      const selected = activeTrips.find((t) => t.id === selectedId) || visible[0] || activeTrips[0];
      currentSelectedFleetTrip = selected;
      const traffic = TRAFFIC_META[selected.trafficLevel] || TRAFFIC_META.LIGHT;

      const busCodeEl = document.getElementById("map-bus-code");
      const routeTitleEl = document.getElementById("map-route-title");
      const headingEl = document.getElementById("map-heading");
      const statusPillEl = document.getElementById("map-status-pill");
      const speedEl = document.getElementById("map-speed");
      const trafficEl = document.getElementById("map-traffic");
      const etaEl = document.getElementById("map-eta");
      const pingEl = document.getElementById("map-ping");
      const dwellEl = document.getElementById("map-dwell-note");

      if (busCodeEl) {
        busCodeEl.textContent =
          mapMode === "ALL_FLEET"
            ? `All Luzon Fleet · ${visible.length} Active Buses`
            : `Focused Route · ${selected.id} · ${selected.busClass}`;
      }
      if (routeTitleEl) routeTitleEl.textContent = `${selected.id}: ${selected.origin} → ${selected.destination}`;
      if (headingEl) headingEl.textContent = `${selected.heading} · ${selected.checkpoint}`;
      if (statusPillEl) {
        statusPillEl.textContent = translateLabel(selected.statusLabel);
        statusPillEl.className = `status ${statusClass(selected.status)}`;
      }
      if (speedEl) {
        speedEl.textContent =
          selected.motionState === "WEAK_SIGNAL"
            ? "Last seen · Buffering GPS"
            : selected.motionState === "MOVING"
              ? `Moving (${selected.speedKmh} km/h)`
              : selected.motionState === "STOPPED_REST"
                ? "Stopped (0 km/h — Rest/Boarding)"
                : `Traffic Hold (${selected.speedKmh} km/h)`;
      }
      if (trafficEl) {
        trafficEl.innerHTML = `<span class="traffic-dot ${traffic.badge}"></span> ${escapeHtml(translateLabel(traffic.label))} · ${escapeHtml(selected.trafficContext)}`;
      }
      if (etaEl) {
        const delayTag = traffic.delay > 0 ? ` (+${traffic.delay}m)` : " (On time)";
        etaEl.textContent = `${selected.eta}${delayTag} · ${selected.distanceLeftKm} km left`;
      }
      if (pingEl) pingEl.textContent = selected.lastPing;
      if (dwellEl) {
        dwellEl.textContent = selected.dwellNote || "";
        dwellEl.classList.toggle("hidden", !selected.dwellNote);
      }

      const gmapsLink = document.getElementById("open-gmaps-link");
      if (gmapsLink && selected.waypoints) {
        const { latLng } = interpolateLatLng(selected.waypoints, selected.progress);
        gmapsLink.href = `https://www.google.com/maps?q=${latLng[0].toFixed(5)},${latLng[1].toFixed(5)}`;
      }

      if (!leafletMap || !routeLayerGroup || !markerLayerGroup) return;

      routeLayerGroup.clearLayers();
      markerLayerGroup.clearLayers();
      busMarkers.clear();

      const segColors = { clear: "#0d9488", moderate: "#f59e0b", heavy: "#e11d48" };

      if (mapMode === "FOCUS_ROUTE") {
        const wps = selected.waypoints;
        for (let i = 0; i < wps.length - 1; i += 1) {
          const segType = traffic.segments[Math.min(i, traffic.segments.length - 1)];
          window.L.polyline([wps[i], wps[i + 1]], {
            color: segColors[segType] || "#0d9488",
            weight: 6,
            lineCap: "round",
            opacity: 0.92,
          }).addTo(routeLayerGroup);
        }

        selected.stops.forEach((stopName, idx) => {
          const wp = wps[Math.min(idx, wps.length - 1)];
          const frac = wps.length > 1 ? idx / (wps.length - 1) : 0;
          const passed = frac <= selected.progress;
          const etaLabel = passed
            ? "PASSED"
            : idx === Math.ceil(selected.progress * (wps.length - 1))
              ? "ETA: 12 MIN"
              : `ETA: ${selected.eta}`;
          const stopIcon = window.L.divIcon({
            className: "",
            iconSize: [86, 46],
            iconAnchor: [43, 12],
            html: `
              <div class="stop-div-marker">
                <div class="stop-circle ${passed ? "passed" : ""}">${idx + 1}</div>
                <div class="stop-eta-pill">${etaLabel}</div>
              </div>
            `,
          });
          const stopMarker = window.L.marker(wp, { icon: stopIcon }).addTo(markerLayerGroup);
          stopMarker.bindPopup(
            `<strong>${idx + 1}. ${escapeHtml(stopName)}</strong><br/>${escapeHtml(getCampusTip(stopName))}`
          );
        });

        const { latLng, arrow } = interpolateLatLng(wps, selected.progress);
        const color = pinColorFor(selected);
        const busMarker = window.L.marker(latLng, {
          icon: createBusIcon(selected, arrow, color, true),
          zIndexOffset: 1000,
        }).addTo(markerLayerGroup);
        busMarker.bindPopup(
          `<strong>${escapeHtml(selected.id)}</strong> · ${escapeHtml(selected.origin)} &rarr; ${escapeHtml(selected.destination)}<br/>${escapeHtml(selected.checkpoint)}`
        );
      } else {
        visible.forEach((trip) => {
          const isSel = trip.id === selected.id;
          const color = pinColorFor(trip);
          window.L.polyline(trip.waypoints, {
            color: isSel ? color : "#94a3b8",
            weight: isSel ? 5 : 2.5,
            dashArray: isSel ? null : "5 6",
            opacity: isSel ? 0.9 : 0.6,
            lineCap: "round",
          }).addTo(routeLayerGroup);

          const { latLng, arrow } = interpolateLatLng(trip.waypoints, trip.progress);
          const marker = window.L.marker(latLng, {
            icon: createBusIcon(trip, arrow, color, isSel),
            zIndexOffset: isSel ? 1000 : 100,
          }).addTo(markerLayerGroup);

          marker.on("click", () => {
            selectedId = trip.id;
            renderList();
            renderMap();
          });
          busMarkers.set(trip.id, marker);
        });
      }
    }

    function renderList() {
      const visible = getVisibleTrips();
      listEl.innerHTML = visible
        .map((trip) => {
          const pct = Math.round(trip.progress * 100);
          const isSelected = trip.id === selectedId;
          const traffic = TRAFFIC_META[trip.trafficLevel] || TRAFFIC_META.LIGHT;
          const markerColor = pinColorFor(trip);
          return `
            <button
              type="button"
              class="live-trip-card ${isSelected ? "selected" : ""}"
              data-trip-id="${escapeHtml(trip.id)}"
              aria-pressed="${String(isSelected)}"
            >
              <div class="live-trip-top">
                <span class="bus-pill">${escapeHtml(trip.id)} · ${escapeHtml(trip.busClass)}</span>
                <span class="status ${statusClass(trip.status)}">${escapeHtml(translateLabel(trip.statusLabel))}</span>
              </div>
              <strong>${escapeHtml(trip.origin)} &rarr; ${escapeHtml(trip.destination)}</strong>
              <div class="live-trip-badges">
                ${motionPillHtml(trip)}
                <span class="traffic-pill ${traffic.badge}"><span class="traffic-dot ${traffic.badge}"></span> ${escapeHtml(translateLabel(traffic.label))}</span>
              </div>
              <span class="live-trip-checkpoint">${escapeHtml(trip.dwellNote || trip.checkpoint)}</span>
              <div class="route-segments-bar" aria-hidden="true">
                ${traffic.segments.map((s) => `<span class="seg-${s}"></span>`).join("")}
                <div class="bus-marker" style="left: ${pct}%; width: 24px; height: 24px; background: ${markerColor};">
                  <i class="ri-bus-fill" aria-hidden="true" style="font-size: 0.8rem;"></i>
                </div>
              </div>
              <div class="live-trip-meta">
                <span>Est. Arrival: ${escapeHtml(trip.eta)} · ${trip.distanceLeftKm} km left</span>
                <span>${pct}%</span>
              </div>
            </button>
          `;
        })
        .join("");

      listEl.querySelectorAll(".live-trip-card").forEach((card) => {
        card.addEventListener("click", () => {
          selectedId = card.dataset.tripId;
          renderList();
          renderMap();
        });
      });
    }

    function tickFleet() {
      for (const trip of activeTrips) {
        if (trip.motionState === "MOVING") {
          const baseSpeed = (TRAFFIC_META[trip.trafficLevel] || TRAFFIC_META.LIGHT).speed;
          const jitter = Math.floor(Math.random() * 7) - 3;
          trip.speedKmh = Math.max(12, baseSpeed + jitter);
          const step = trip.trafficLevel === "HEAVY" ? 0.004 : trip.trafficLevel === "MODERATE" ? 0.008 : 0.012;
          trip.progress = trip.progress >= 0.98 ? 0.06 : +(trip.progress + step).toFixed(3);
          trip.distanceLeftKm = Math.max(2, Math.round((1 - trip.progress) * trip.totalKm));
          if (trip.progress >= 0.8) {
            trip.status = "ARRIVING_SOON";
            trip.statusLabel = "Arriving Soon";
          } else if (trip.trafficLevel === "HEAVY") {
            trip.status = "DELAYED";
            trip.statusLabel = "Delayed";
          } else {
            trip.status = "ON_THE_WAY";
            trip.statusLabel = "On the Way";
          }
          trip.lastPing = "Live · Updated just now";
        }
      }
      renderList();
      renderMap();
    }

    function startFleetLoop() {
      if (simTimer) clearInterval(simTimer);
      simTimer = setInterval(tickFleet, 1200);
      if (simBtn) simBtn.innerHTML = '<i class="ri-pause-circle-line" aria-hidden="true"></i> Pause Live Fleet';
    }

    function stopFleetLoop() {
      if (simTimer) {
        clearInterval(simTimer);
        simTimer = null;
      }
      if (simBtn) simBtn.innerHTML = '<i class="ri-play-circle-line" aria-hidden="true"></i> Resume Live Fleet';
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.dataset.boardFilter;
        filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
        const visible = getVisibleTrips();
        if (visible.length && !visible.some((t) => t.id === selectedId)) {
          selectedId = visible[0].id;
        }
        renderList();
        renderMap();
      });
    });

    modeBtn?.addEventListener("click", () => {
      mapMode = mapMode === "ALL_FLEET" ? "FOCUS_ROUTE" : "ALL_FLEET";
      modeBtn.textContent = mapMode === "ALL_FLEET" ? "Focus Route" : "← View All Buses";
      if (leafletMap) {
        if (mapMode === "FOCUS_ROUTE") {
          const sel = activeTrips.find((t) => t.id === selectedId);
          if (sel?.waypoints) leafletMap.fitBounds(sel.waypoints, { padding: [36, 36] });
        } else {
          leafletMap.setView([15.2, 121.05], 7);
        }
      }
      renderMap();
    });

    document.querySelectorAll("[data-map-seg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.dataset.mapSeg;
        document.querySelectorAll("[data-map-seg]").forEach((b) => b.classList.toggle("active", b === btn));
        filterButtons.forEach((b) => b.classList.toggle("active", b.dataset.boardFilter === currentFilter));
        renderList();
        renderMap();
      });
    });

    simBtn?.addEventListener("click", () => {
      isRunning = !isRunning;
      if (isRunning) startFleetLoop();
      else stopFleetLoop();
    });

    trafficBtn?.addEventListener("click", () => {
      const trip = activeTrips.find((t) => t.id === selectedId);
      if (!trip) return;
      const order = ["LIGHT", "MODERATE", "HEAVY"];
      const next = order[(order.indexOf(trip.trafficLevel) + 1) % order.length];
      trip.trafficLevel = next;
      const meta = TRAFFIC_META[next];
      if (next === "HEAVY") {
        trip.motionState = "STOPPED_TRAFFIC";
        trip.speedKmh = 14;
        trip.status = "DELAYED";
        trip.statusLabel = "Delayed";
        trip.dwellNote = `Heavy congestion at ${trip.trafficContext} (+25m delay)`;
      } else {
        trip.motionState = "MOVING";
        trip.speedKmh = meta.speed;
        trip.dwellNote = "";
        trip.status = trip.progress >= 0.8 ? "ARRIVING_SOON" : "ON_THE_WAY";
        trip.statusLabel = trip.progress >= 0.8 ? "Arriving Soon" : "On the Way";
      }
      trip.lastPing = "Live · Updated just now";
      renderList();
      renderMap();
    });

    try {
      const overrides = JSON.parse(localStorage.getItem("voyage_fleet_overrides") || "{}");
      for (const trip of activeTrips) {
        if (overrides[trip.id]) {
          Object.assign(trip, overrides[trip.id]);
        }
      }
    } catch {}

    deadzoneBtn?.addEventListener("click", () => {
      const trip = activeTrips.find((t) => t.id === selectedId);
      if (!trip) return;
      if (trip.motionState === "WEAK_SIGNAL") {
        trip.motionState = "MOVING";
        trip.statusLabel = trip.progress >= 0.8 ? "Arriving Soon" : "On the Way";
        trip.dwellNote = "";
        trip.lastPing = "Live · Reconnected just now";
      } else {
        trip.motionState = "WEAK_SIGNAL";
        trip.statusLabel = "Weak Signal";
        trip.dwellNote = `Weak Cellular Area (${trip.checkpoint}) · Estimating arrival via corridor speed`;
        trip.lastPing = "Buffered · Last seen 4m ago";
      }
      renderList();
      renderMap();
    });

    renderList();
    renderMap();
    if (isRunning) startFleetLoop();
    else stopFleetLoop();
  }

  function seedDemoBookingIfEmpty() {
    try {
      const existing = JSON.parse(localStorage.getItem("voyage_offline_tickets") || "[]");
      if (existing.length > 0) return;
      const demoBooking = {
        reference: "VOY-2026-1205-104",
        passengerName: "Maria Clara Santos",
        contactEmail: "maria.santos@up.edu.ph",
        contactPhone: "0917-555-0192",
        seatNumbers: [2, 3],
        totalPrice: 1890,
        status: "CONFIRMED",
        paymentStatus: "PAID",
        tripDetails: {
          route: "Cubao, Quezon City -> Baguio City",
          origin: "Cubao, Quezon City",
          destination: "Baguio City",
          date: "2026-12-05",
          time: "04:00 PM",
          departureTime: "2026-12-05T16:00:00+08:00",
          arrivalTime: "2026-12-05T21:30:00+08:00",
          busType: "FIRST CLASS SLEEPER",
          tracking: {
            tripStatus: "ON_THE_WAY",
            progress: 0.78,
            currentLocation: "Passing TPLEX Pozorrubio Exit",
            etaMinutes: 35,
          },
        },
      };
      localStorage.setItem("voyage_offline_tickets", JSON.stringify([demoBooking]));
    } catch {}
  }

  function findOfflineBooking(reference, contact) {
    try {
      const tickets = JSON.parse(localStorage.getItem("voyage_offline_tickets") || "[]");
      return tickets.find(
        (t) =>
          t.reference?.toUpperCase() === reference &&
          [t.contactEmail?.toLowerCase(), t.contactPhone?.toLowerCase()].includes(contact)
      );
    } catch {
      return null;
    }
  }

  function getStudentProfile() {
    try {
      const raw = localStorage.getItem("voyage_student_profile");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveOfflineTicket(booking) {
    try {
      const existing = JSON.parse(localStorage.getItem("voyage_offline_tickets") || "[]");
      const filtered = existing.filter((t) => t.reference !== booking.reference);
      filtered.unshift(booking);
      localStorage.setItem("voyage_offline_tickets", JSON.stringify(filtered.slice(0, 5)));
      renderOfflineWallet();
    } catch {}
  }

  function renderOfflineWallet() {
    const section = document.getElementById("offline-wallet-section");
    const list = document.getElementById("offline-wallet-list");
    if (!section || !list) return;
    let tickets = [];
    try {
      tickets = JSON.parse(localStorage.getItem("voyage_offline_tickets") || "[]");
    } catch {}
    if (!tickets.length) {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");
    list.innerHTML = tickets
      .map(
        (t) => `
        <button type="button" class="popular-card" data-wallet-ref="${escapeHtml(t.reference)}">
          <span class="offline-shield-badge"><i class="ri-shield-check-fill" aria-hidden="true"></i> Cached Offline</span>
          <strong>${escapeHtml(t.reference)}</strong>
          <span class="muted">${escapeHtml(t.tripDetails.route)} · Seats ${escapeHtml(t.seatNumbers.join(", "))}</span>
        </button>
      `
      )
      .join("");
    list.querySelectorAll("[data-wallet-ref]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const match = tickets.find((t) => t.reference === btn.dataset.walletRef);
        if (match) {
          renderBookingResult(match);
          lookupResult.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }

  function openFamilyModal(tripInfo) {
    const modal = document.getElementById("family-modal");
    const body = document.getElementById("family-preview-body");
    const statusEl = document.getElementById("family-copy-status");
    if (!modal || !body) return;
    const shareText = `Voyage Safety Share: Bus ${tripInfo.id} (${tripInfo.origin} -> ${tripInfo.destination}) | Status: ${tripInfo.statusLabel} (${tripInfo.speedKmh} km/h) | Location: ${tripInfo.checkpoint} | Est. Arrival: ${tripInfo.eta}${tripInfo.seats ? ` | Seats: ${tripInfo.seats}` : ""} | Track: ${location.origin}/#live-board-section`;
    body.innerHTML = `
      <div class="live-trip-top">
        <span class="bus-pill">${escapeHtml(tripInfo.id)}</span>
        <span class="status ontheway">${escapeHtml(tripInfo.statusLabel)}</span>
      </div>
      <h3 style="margin: 10px 0 4px;">${escapeHtml(tripInfo.origin)} &rarr; ${escapeHtml(tripInfo.destination)}</h3>
      <p class="muted" style="margin: 0;">Current Checkpoint: <strong>${escapeHtml(tripInfo.checkpoint)}</strong></p>
      <p class="muted" style="margin: 6px 0 0;">Speed: <strong>${tripInfo.speedKmh} km/h</strong> · Est. Arrival: <strong>${escapeHtml(tripInfo.eta)}</strong></p>
    `;
    if (statusEl) statusEl.classList.add("hidden");
    modal.classList.remove("hidden");

    const copyBtn = document.getElementById("copy-family-msg-btn");
    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(shareText);
        } catch {}
        if (statusEl) {
          statusEl.textContent = "Safety share link & trip summary copied for Messenger / SMS!";
          statusEl.classList.remove("hidden");
        }
      };
    }
  }

  function initCommuterTools() {
    const langBtn = document.getElementById("lang-toggle-btn");
    const lowDataBtn = document.getElementById("low-data-btn");
    const studentBtn = document.getElementById("verify-student-btn");
    const passVerifyBtn = document.getElementById("open-pass-verify-btn");
    const studentModal = document.getElementById("student-modal");
    const familyModal = document.getElementById("family-modal");

    function updateStudentBadge() {
      const profile = getStudentProfile();
      if (studentBtn && profile) {
        studentBtn.innerHTML = `<i class="ri-verified-badge-fill" aria-hidden="true"></i> Verified ${escapeHtml(profile.category)} (20%)`;
      }
    }
    updateStudentBadge();

    langBtn?.addEventListener("click", () => {
      currentLang = currentLang === "EN" ? "FIL" : "EN";
      langBtn.textContent = currentLang === "EN" ? "EN / FIL" : "FIL / EN";
      const dict = I18N[currentLang];
      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.dataset.i18n;
        if (dict[key]) el.textContent = dict[key];
      });
    });

    const mobileNavBtn = document.getElementById("mobile-nav-btn");
    const primaryNavLinks = document.getElementById("primary-nav-links");
    function setDrawer(open) {
      primaryNavLinks?.classList.toggle("open", open);
      mobileNavBtn?.setAttribute("aria-expanded", String(open));
      const icon = mobileNavBtn?.querySelector("i");
      if (icon) {
        icon.className = open ? "ri-close-line" : "ri-menu-line";
      }
    }
    mobileNavBtn?.addEventListener("click", (event) => {
      event.stopPropagation();
      setDrawer(!primaryNavLinks?.classList.contains("open"));
    });
    primaryNavLinks?.querySelectorAll("a, button").forEach((item) => {
      item.addEventListener("click", () => setDrawer(false));
    });
    document.addEventListener("click", (event) => {
      if (
        primaryNavLinks?.classList.contains("open") &&
        !primaryNavLinks.contains(event.target) &&
        !mobileNavBtn?.contains(event.target)
      ) {
        setDrawer(false);
      }
    });
    document.getElementById("mobile-student-btn")?.addEventListener("click", openStudentModal);

    const legendToggle = document.getElementById("mobile-legend-toggle");
    const legendCard = document.getElementById("map-legend-card");
    legendToggle?.addEventListener("click", () => {
      const open = legendCard?.classList.toggle("mobile-open");
      legendToggle.setAttribute("aria-expanded", String(Boolean(open)));
    });

    lowDataBtn?.addEventListener("click", () => {
      lowDataMode = !lowDataMode;
      lowDataBtn.setAttribute("aria-pressed", String(lowDataMode));
      lowDataBtn.classList.toggle("active", lowDataMode);
      document.querySelector(".luzon-map-wrap")?.classList.toggle("hidden", lowDataMode);
    });

    function openStudentModal() {
      studentModal?.classList.remove("hidden");
    }
    studentBtn?.addEventListener("click", openStudentModal);
    passVerifyBtn?.addEventListener("click", openStudentModal);
    document.querySelector(".close-student-modal")?.addEventListener("click", () => studentModal?.classList.add("hidden"));

    document.getElementById("student-verify-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const school = document.getElementById("student-school").value.trim();
      const idNum = document.getElementById("student-id-num").value.trim();
      const category = document.getElementById("student-category").value;
      try {
        localStorage.setItem("voyage_student_profile", JSON.stringify({ school, idNum, category }));
      } catch {}
      updateStudentBadge();
      studentModal?.classList.add("hidden");
    });

    document.getElementById("share-family-map-btn")?.addEventListener("click", () => {
      if (currentSelectedFleetTrip) {
        openFamilyModal({
          id: currentSelectedFleetTrip.id,
          origin: currentSelectedFleetTrip.origin,
          destination: currentSelectedFleetTrip.destination,
          checkpoint: currentSelectedFleetTrip.checkpoint,
          speedKmh: currentSelectedFleetTrip.speedKmh,
          eta: currentSelectedFleetTrip.eta,
          statusLabel: currentSelectedFleetTrip.statusLabel,
        });
      }
    });

    document.querySelector(".close-family-modal")?.addEventListener("click", () => familyModal?.classList.add("hidden"));
    document.querySelector(".close-family-modal-btn")?.addEventListener("click", () => familyModal?.classList.add("hidden"));
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
      return map[char];
    });
  }
});
