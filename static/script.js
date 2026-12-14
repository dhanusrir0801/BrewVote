/**
 * BrewVote Frontend Application Logic
 * Communicates with Flask REST API (/items and /items/<id>/vote)
 * Uses safe DOM creation methods (createElement / textContent) exclusively.
 */

// Curated specialty coffee metadata (photography, roast notes, flavor tags)
const COFFEE_METADATA = {
  "Caramel Latte": {
    tag: "Sweet & Velvety",
    description:
      "Rich double-shot espresso folded into silky steamed microfoam and finished with buttery golden caramel drizzle.",
    image:
      "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80",
  },
  Cappuccino: {
    tag: "Classic Italian",
    description:
      "Equal parts bold espresso, warm milk, and airy cloud-like foam dusted lightly with dark cocoa.",
    image:
      "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=800&q=80",
  },
  Mocha: {
    tag: "Chocolate Indulgence",
    description:
      "Full-bodied Arabica roast blended with artisanal dark ganache and topped with velvety steamed milk.",
    image:
      "https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?auto=format&fit=crop&w=800&q=80",
  },
  Espresso: {
    tag: "Pure & Bold",
    description:
      "Intense, syrupy extraction crowned with a thick hazelnut crema—unapologetically pure coffee craftsmanship.",
    image:
      "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=800&q=80",
  },
  "Cold Brew": {
    tag: "Smooth & Crisp",
    description:
      "Steeped slowly for 18 hours in cold filtered water for naturally sweet, low-acid chocolatey clarity.",
    image:
      "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
  },
  "Vanilla Latte": {
    tag: "Aromatic Comfort",
    description:
      "Madagascar vanilla bean infusion paired with smooth espresso and creamy steamed milk.",
    image:
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
  },
};

const DEFAULT_COFFEE_META = {
  tag: "House Roast",
  description:
    "Small-batch roasted specialty coffee crafted for balanced aroma and rich body.",
  image:
    "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80",
};

// Application State
let coffeeItems = [];
const pendingVotes = new Set(); // Tracks in-flight vote requests by coffee ID

// DOM Elements
const coffeeGrid = document.getElementById("coffee-grid");
const podiumContainer = document.getElementById("podium-container");
const leaderboardList = document.getElementById("leaderboard-list");
const loadingState = document.getElementById("loading-state");
const errorBanner = document.getElementById("error-banner");
const errorBannerText = document.getElementById("error-banner-text");
const retryFetchBtn = document.getElementById("retry-fetch-btn");
const totalVotesHero = document.getElementById("total-votes-hero");
const toastContainer = document.getElementById("toast-container");
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const navLinks = document.getElementById("nav-links");

/**
 * Show a temporary toast notification safely using DOM APIs.
 */
function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = isError ? "toast error" : "toast";

  const textSpan = document.createElement("span");
  textSpan.textContent = message;
  toast.appendChild(textSpan);

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    toast.style.transition = "all 0.25s ease";
    setTimeout(() => toast.remove(), 260);
  }, 3200);
}

/**
 * Compute standard competition rankings (1, 1, 3) so tied vote counts
 * share the exact same rank position cleanly.
 */
function computeRankedItems(items) {
  const sorted = [...items].sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    return a.id - b.id;
  });

  let currentRank = 1;
  return sorted.map((item, index) => {
    if (index > 0 && item.votes < sorted[index - 1].votes) {
      currentRank = index + 1;
    }
    return { ...item, rank: currentRank };
  });
}

/**
 * Fetch all coffee items from Flask backend (GET /items).
 */
async function fetchCoffees() {
  loadingState.classList.remove("hidden");
  errorBanner.classList.add("hidden");

  try {
    const response = await fetch("/items");
    if (!response.ok) {
      throw new Error(`Server returned status ${response.status}`);
    }

    const data = await response.json();
    coffeeItems = data;

    renderCoffeeCards();
    renderLeaderboard();
  } catch (error) {
    errorBannerText.textContent =
      "Could not connect to the BrewVote server. Please try again.";
    errorBanner.classList.remove("hidden");
    showToast("Failed to load coffee menu.", true);
  } finally {
    loadingState.classList.add("hidden");
  }
}

/**
 * Render the 6 coffee cards in the Explore section using safe DOM manipulation.
 * Keeps display order stable by ID so cards don't jump unexpectedly when voting.
 */
function renderCoffeeCards() {
  coffeeGrid.replaceChildren();

  const displayOrder = [...coffeeItems].sort((a, b) => a.id - b.id);

  displayOrder.forEach((coffee) => {
    const meta = COFFEE_METADATA[coffee.name] || DEFAULT_COFFEE_META;

    const card = document.createElement("article");
    card.className = "coffee-card";
    card.dataset.id = String(coffee.id);

    // Image wrapper
    const imgWrapper = document.createElement("div");
    imgWrapper.className = "card-image-wrapper";

    const img = document.createElement("img");
    img.className = "card-image";
    img.src = meta.image;
    img.alt = coffee.name;
    img.loading = "lazy";

    const tag = document.createElement("span");
    tag.className = "card-tag";
    tag.textContent = meta.tag;

    imgWrapper.appendChild(img);
    imgWrapper.appendChild(tag);

    // Card body
    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = coffee.name;

    const desc = document.createElement("p");
    desc.className = "card-description";
    desc.textContent = meta.description;

    // Card footer with vote count & button
    const footer = document.createElement("div");
    footer.className = "card-footer";

    const voteCounter = document.createElement("div");
    voteCounter.className = "vote-counter";

    const voteNumber = document.createElement("span");
    voteNumber.className = "vote-count-number";
    voteNumber.id = `vote-count-${coffee.id}`;
    voteNumber.textContent = String(coffee.votes);

    const voteLabel = document.createElement("span");
    voteLabel.className = "vote-count-label";
    voteLabel.id = `vote-label-${coffee.id}`;
    voteLabel.textContent = coffee.votes === 1 ? "Vote" : "Votes";

    voteCounter.appendChild(voteNumber);
    voteCounter.appendChild(voteLabel);

    const voteBtn = document.createElement("button");
    voteBtn.type = "button";
    voteBtn.className = "vote-btn";
    voteBtn.id = `vote-btn-${coffee.id}`;
    voteBtn.textContent = "Vote Now";

    voteBtn.addEventListener("click", () => handleVote(coffee.id, voteBtn));

    footer.appendChild(voteCounter);
    footer.appendChild(voteBtn);

    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(footer);

    card.appendChild(imgWrapper);
    card.appendChild(body);

    coffeeGrid.appendChild(card);
  });
}

/**
 * Send POST /items/<id>/vote when Vote Now is clicked.
 * Prevents duplicate clicks while in flight and updates UI from server response.
 */
async function handleVote(coffeeId, buttonEl) {
  if (pendingVotes.has(coffeeId)) {
    return; // Prevent duplicate clicks while request is processing
  }

  pendingVotes.add(coffeeId);
  buttonEl.disabled = true;

  // Show loading indicator inside button
  buttonEl.replaceChildren();
  const spinner = document.createElement("span");
  spinner.className = "btn-spinner";
  const loadingText = document.createElement("span");
  loadingText.textContent = "Voting...";
  buttonEl.appendChild(spinner);
  buttonEl.appendChild(loadingText);

  try {
    const response = await fetch(`/items/${coffeeId}/vote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to submit vote.");
    }

    // Update local state from authoritative server response
    const target = coffeeItems.find((item) => item.id === data.id);
    if (target) {
      target.votes = data.votes;
    }

    // Update card counter immediately with subtle animation
    const countEl = document.getElementById(`vote-count-${data.id}`);
    const labelEl = document.getElementById(`vote-label-${data.id}`);
    if (countEl && labelEl) {
      countEl.textContent = String(data.votes);
      labelEl.textContent = data.votes === 1 ? "Vote" : "Votes";
      countEl.classList.add("pulse");
      setTimeout(() => countEl.classList.remove("pulse"), 300);
    }

    // Refresh leaderboard and hero totals immediately
    renderLeaderboard();
    showToast(`Voted for ${data.name}! Total: ${data.votes}`);
  } catch (error) {
    showToast(error.message || "Error recording vote. Please try again.", true);
  } finally {
    pendingVotes.delete(coffeeId);
    buttonEl.disabled = false;
    buttonEl.replaceChildren();
    buttonEl.textContent = "Vote Now";
  }
}

/**
 * Render the top-3 podium and complete ranked leaderboard table.
 * Properly handles tied ranks and highlights the Winner(s).
 */
function renderLeaderboard() {
  const rankedItems = computeRankedItems(coffeeItems);
  const totalVotes = rankedItems.reduce((sum, item) => sum + item.votes, 0);

  // Update Hero metric counter
  if (totalVotesHero) {
    totalVotesHero.textContent = String(totalVotes);
  }

  // 1. Render Top 3 Podium Cards
  podiumContainer.replaceChildren();
  const topThree = rankedItems.slice(0, 3);

  topThree.forEach((item) => {
    const podiumCard = document.createElement("div");
    podiumCard.className = `podium-card rank-${item.rank}`;

    // Show Winner badge for rank #1 (only if at least 1 vote has been cast)
    if (item.rank === 1 && item.votes > 0) {
      const winnerBadge = document.createElement("div");
      winnerBadge.className = "winner-badge";
      winnerBadge.textContent = "★ Winner";
      podiumCard.appendChild(winnerBadge);
    }

    const rankPill = document.createElement("div");
    rankPill.className = "podium-rank-pill";
    rankPill.textContent = `#${item.rank}`;

    const nameEl = document.createElement("h3");
    nameEl.className = "podium-name";
    nameEl.textContent = item.name;

    const votesEl = document.createElement("div");
    votesEl.className = "podium-votes";
    votesEl.textContent = `${item.votes} `;

    const votesUnit = document.createElement("span");
    votesUnit.textContent = item.votes === 1 ? "vote" : "votes";
    votesEl.appendChild(votesUnit);

    podiumCard.appendChild(rankPill);
    podiumCard.appendChild(nameEl);
    podiumCard.appendChild(votesEl);

    podiumContainer.appendChild(podiumCard);
  });

  // 2. Render Full Leaderboard Rows
  leaderboardList.replaceChildren();

  rankedItems.forEach((item) => {
    const percentage =
      totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;

    const row = document.createElement("div");
    row.className = "leaderboard-row";

    // Column 1: Rank
    const rankCol = document.createElement("div");
    const rankBadge = document.createElement("span");
    rankBadge.className =
      item.rank === 1 && item.votes > 0 ? "rank-badge top-rank" : "rank-badge";
    rankBadge.textContent = `#${item.rank}`;
    rankCol.appendChild(rankBadge);

    // Column 2: Coffee Name + Winner tag
    const nameCol = document.createElement("div");
    nameCol.className = "row-coffee-info";
    const nameText = document.createElement("span");
    nameText.textContent = item.name;
    nameCol.appendChild(nameText);

    if (item.rank === 1 && item.votes > 0) {
      const winnerTag = document.createElement("span");
      winnerTag.className = "row-winner-tag";
      winnerTag.textContent = "Winner";
      nameCol.appendChild(winnerTag);
    }

    // Column 3: Share Bar
    const progressCol = document.createElement("div");
    progressCol.className = "progress-wrapper";

    const track = document.createElement("div");
    track.className = "progress-track";

    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = `${percentage}%`;

    const percentLabel = document.createElement("span");
    percentLabel.className = "progress-percent";
    percentLabel.textContent = `${percentage}%`;

    track.appendChild(fill);
    progressCol.appendChild(track);
    progressCol.appendChild(percentLabel);

    // Column 4: Vote Total
    const votesCol = document.createElement("div");
    votesCol.className = "row-votes";
    votesCol.textContent = String(item.votes);

    row.appendChild(rankCol);
    row.appendChild(nameCol);
    row.appendChild(progressCol);
    row.appendChild(votesCol);

    leaderboardList.appendChild(row);
  });
}

// Mobile Navigation Toggle
mobileMenuBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
});

// Close mobile menu when clicking a link
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  });
});

// Retry button handler
retryFetchBtn.addEventListener("click", fetchCoffees);

// Initialize Lucide icons and load initial coffee data on DOM ready
document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide) {
    window.lucide.createIcons();
  }
  fetchCoffees();
});