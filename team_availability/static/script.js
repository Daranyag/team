document.addEventListener("DOMContentLoaded", () => {
  const teamGrid = document.getElementById("team-grid");
  const loadingState = document.getElementById("loading-state");
  const totalCountEl = document.getElementById("total-count");
  const availableCountEl = document.getElementById("available-count");
  const unavailableCountEl = document.getElementById("unavailable-count");
  const errorBanner = document.getElementById("error-banner");
  const errorMessageEl = document.getElementById("error-message");
  const dismissErrorBtn = document.getElementById("dismiss-error");

  // Store the latest server-confirmed list of team members
  let membersState = [];

  dismissErrorBtn.addEventListener("click", hideError);

  function showError(message) {
    errorMessageEl.textContent = message;
    errorBanner.hidden = false;
  }

  function hideError() {
    errorBanner.hidden = true;
    errorMessageEl.textContent = "";
  }

  /**
   * Update the summary counters at the top of the dashboard
   * based on server-confirmed member states.
   */
  function updateSummaryCounters() {
    const total = membersState.length;
    const available = membersState.filter((member) => member.available).length;
    const unavailable = total - available;

    totalCountEl.textContent = String(total);
    availableCountEl.textContent = String(available);
    unavailableCountEl.textContent = String(unavailable);
  }

  /**
   * Apply confirmed availability styling and text to a member card.
   */
  function applyCardState(card, statusTextEl, toggleInput, isAvailable) {
    card.classList.toggle("available", isAvailable);
    card.classList.toggle("unavailable", !isAvailable);
    statusTextEl.textContent = isAvailable ? "AVAILABLE" : "NOT AVAILABLE";
    toggleInput.checked = isAvailable;
    toggleInput.setAttribute("aria-checked", String(isAvailable));
  }

  /**
   * Create a DOM card element for a single team member.
   */
  function createMemberCard(member) {
    const card = document.createElement("article");
    card.className = "member-card";
    card.dataset.memberId = String(member.id);

    const header = document.createElement("div");
    header.className = "card-header";

    const nameEl = document.createElement("h2");
    nameEl.className = "member-name";
    nameEl.textContent = member.name;

    const roleEl = document.createElement("p");
    roleEl.className = "member-role";
    roleEl.textContent = member.role;

    header.append(nameEl, roleEl);

    const footer = document.createElement("div");
    footer.className = "card-footer";

    const statusBadge = document.createElement("span");
    statusBadge.className = "status-badge";

    const statusDot = document.createElement("span");
    statusDot.className = "status-dot";
    statusDot.setAttribute("aria-hidden", "true");

    const statusText = document.createElement("span");
    statusBadge.append(statusDot, statusText);

    const switchLabel = document.createElement("label");
    switchLabel.className = "switch-label";

    const srLabel = document.createElement("span");
    srLabel.className = "sr-only";
    srLabel.textContent = `Toggle availability for ${member.name}`;

    const toggleInput = document.createElement("input");
    toggleInput.type = "checkbox";
    toggleInput.setAttribute("switch", "");
    toggleInput.setAttribute("role", "switch");
    toggleInput.className = "availability-toggle";
    toggleInput.checked = member.available;

    switchLabel.append(srLabel, toggleInput);
    footer.append(statusBadge, switchLabel);
    card.append(header, footer);

    // Set initial confirmed visual state
    applyCardState(card, statusText, toggleInput, member.available);

    // Handle availability toggle changes with server confirmation & rollback
    toggleInput.addEventListener("change", async () => {
      const requestedValue = toggleInput.checked;
      const previousValue = !requestedValue;

      // Prevent duplicate requests while waiting for server confirmation
      toggleInput.disabled = true;
      hideError();

      try {
        const response = await fetch(`/members/${member.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ available: requestedValue }),
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            payload.error || `Server returned status ${response.status}`
          );
        }

        // Update state and UI only after server confirms success
        const confirmedAvailable = Boolean(payload.available);
        member.available = confirmedAvailable;
        applyCardState(card, statusText, toggleInput, confirmedAvailable);
        updateSummaryCounters();
      } catch (error) {
        // Roll back toggle to previous confirmed value on any failure
        toggleInput.checked = previousValue;
        toggleInput.setAttribute("aria-checked", String(previousValue));
        showError(
          `Could not update ${member.name}'s availability: ${error.message}`
        );
      } finally {
        toggleInput.disabled = false;
      }
    });

    return card;
  }

  /**
   * Fetch all team members from the backend and render the dashboard.
   */
  async function loadMembers() {
    try {
      const response = await fetch("/members");
      if (!response.ok) {
        throw new Error(`Failed to fetch members (status ${response.status})`);
      }

      const members = await response.json();
      membersState = members;

      teamGrid.innerHTML = "";
      for (const member of membersState) {
        teamGrid.appendChild(createMemberCard(member));
      }

      updateSummaryCounters();
      loadingState.hidden = true;
    } catch (error) {
      loadingState.textContent = "Unable to load team members.";
      showError(`Error loading team data: ${error.message}`);
    }
  }

  loadMembers();
});
