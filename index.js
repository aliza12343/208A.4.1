/**
 * index.js — Cat Breed Explorer (fetch version)
 *
 * Part 1 & 2 of the AJAX / Fetch & Axios Lab
 * Uses the native fetch() API throughout.
 */

const API_KEY = "live_YOUR_API_KEY_HERE"; // <-- Replace with your Cat API key
const BASE_URL = "https://api.thecatapi.com/v1";

const breedSelect = document.getElementById("breedSelect");
const carouselInner = document.getElementById("carouselInner");
const infoDump = document.getElementById("infoDump");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const getFavouritesBtn = document.getElementById("getFavouritesBtn");

let currentIndex = 0;
let carouselItems = [];

// ─── Carousel helpers ────────────────────────────────────────────────────────

/**
 * Show a specific slide by index.
 */
function showSlide(index) {
  carouselItems.forEach((item) => item.classList.remove("active"));
  if (carouselItems[index]) {
    carouselItems[index].classList.add("active");
  }
}

/**
 * Create a carousel item (slide) from a cat image object.
 * @param {Object} imgObj - { url, id }
 * @returns {HTMLElement}
 */
function createCarouselItem(imgObj) {
  const div = document.createElement("div");
  div.classList.add("carousel-item-custom");

  const img = document.createElement("img");
  img.src = imgObj.url;
  img.alt = "Cat image";
  img.loading = "lazy";

  const heartBtn = document.createElement("button");
  heartBtn.classList.add("heart-btn");
  heartBtn.innerHTML = "🤍";
  heartBtn.title = "Favourite this image";
  heartBtn.addEventListener("click", () => favourite(imgObj.id, heartBtn));

  div.appendChild(img);
  div.appendChild(heartBtn);
  return div;
}

/**
 * Build a carousel from an array of image objects.
 * Clears existing slides first.
 * @param {Array} images
 */
function buildCarousel(images) {
  carouselInner.innerHTML = "";
  carouselItems = [];
  currentIndex = 0;

  if (!images || images.length === 0) {
    carouselInner.innerHTML =
      '<div class="empty-carousel">No images available for this breed.</div>';
    return;
  }

  images.forEach((imgObj) => {
    const item = createCarouselItem(imgObj);
    carouselInner.appendChild(item);
    carouselItems.push(item);
  });

  showSlide(0);
}

// Carousel navigation
prevBtn.addEventListener("click", () => {
  currentIndex = (currentIndex - 1 + carouselItems.length) % carouselItems.length;
  showSlide(currentIndex);
});

nextBtn.addEventListener("click", () => {
  currentIndex = (currentIndex + 1) % carouselItems.length;
  showSlide(currentIndex);
});

// ─── Info Dump ────────────────────────────────────────────────────────────────

/**
 * Populate the infoDump section with breed details.
 * @param {Object} breed
 */
function renderBreedInfo(breed) {
  infoDump.innerHTML = "";

  const name = document.createElement("h2");
  name.classList.add("breed-name");
  name.textContent = breed.name;

  const origin = document.createElement("p");
  origin.classList.add("breed-origin");
  origin.textContent = `Origin: ${breed.origin || "Unknown"} · Temperament: ${breed.temperament || "N/A"}`;

  const desc = document.createElement("p");
  desc.classList.add("breed-desc");
  desc.textContent = breed.description || "No description available.";

  // Stat cards for numeric traits
  const statKeys = [
    { key: "adaptability", label: "Adaptability" },
    { key: "affection_level", label: "Affection" },
    { key: "child_friendly", label: "Child Friendly" },
    { key: "dog_friendly", label: "Dog Friendly" },
    { key: "energy_level", label: "Energy Level" },
    { key: "intelligence", label: "Intelligence" },
    { key: "social_needs", label: "Social Needs" },
    { key: "stranger_friendly", label: "Stranger Friendly" },
    { key: "vocalisation", label: "Vocalisation" },
    { key: "grooming", label: "Grooming" },
    { key: "health_issues", label: "Health Issues" },
    { key: "shedding_level", label: "Shedding" },
  ];

  const statsGrid = document.createElement("div");
  statsGrid.classList.add("breed-stats");

  statKeys.forEach(({ key, label }) => {
    if (breed[key] == null) return;
    const card = document.createElement("div");
    card.classList.add("stat-card");
    card.innerHTML = `
      <div class="stat-label">${label}</div>
      <div class="stat-value">${breed[key]} / 5</div>
      <div class="stat-bar-track">
        <div class="stat-bar-fill" style="width: ${(breed[key] / 5) * 100}%"></div>
      </div>`;
    statsGrid.appendChild(card);
  });

  // External links
  const links = document.createElement("div");
  links.classList.add("breed-links");
  if (breed.wikipedia_url) {
    const wikiLink = document.createElement("a");
    wikiLink.href = breed.wikipedia_url;
    wikiLink.target = "_blank";
    wikiLink.rel = "noopener";
    wikiLink.textContent = "📖 Wikipedia";
    wikiLink.classList.add("breed-link");
    links.appendChild(wikiLink);
  }
  if (breed.vcahospitals_url) {
    const vcaLink = document.createElement("a");
    vcaLink.href = breed.vcahospitals_url;
    vcaLink.target = "_blank";
    vcaLink.rel = "noopener";
    vcaLink.textContent = "🏥 VCA Hospitals";
    vcaLink.classList.add("breed-link");
    links.appendChild(vcaLink);
  }

  infoDump.append(name, origin, desc, statsGrid, links);
}

// ─── Part 2, Task 1: initialLoad ─────────────────────────────────────────────

/**
 * Fetch all breeds and populate the breedSelect dropdown.
 * Then trigger the first breed's carousel.
 */
async function initialLoad() {
  try {
    const response = await fetch(`${BASE_URL}/breeds`, {
      headers: { "x-api-key": API_KEY },
    });
    const breeds = await response.json();

    breeds.forEach((breed) => {
      const option = document.createElement("option");
      option.value = breed.id;
      option.textContent = breed.name;
      breedSelect.appendChild(option);
    });

    // Trigger the first breed automatically
    if (breedSelect.options.length > 1) {
      breedSelect.selectedIndex = 1;
      await loadBreed(breedSelect.value);
    }
  } catch (error) {
    console.error("Error loading breeds:", error);
  }
}

// ─── Part 2, Task 2: breedSelect event handler ───────────────────────────────

/**
 * Load images and info for a given breed ID.
 * @param {string} breedId
 */
async function loadBreed(breedId) {
  if (!breedId) return;

  // Show a loading state
  carouselInner.innerHTML = '<div class="loading-placeholder"><div class="spinner"></div> Loading...</div>';
  infoDump.innerHTML = "";

  try {
    // Fetch multiple images for the breed (limit 8)
    const response = await fetch(
      `${BASE_URL}/images/search?breed_ids=${breedId}&limit=8`,
      { headers: { "x-api-key": API_KEY } }
    );
    const images = await response.json();

    // Handle breeds with no images (e.g. Malayan)
    if (!images || images.length === 0) {
      carouselInner.innerHTML =
        '<div class="empty-carousel">No images found for this breed.</div>';
      return;
    }

    buildCarousel(images);

    // The breed info is nested inside the first image object
    const breed = images[0]?.breeds?.[0];
    if (breed) {
      renderBreedInfo(breed);
    } else {
      infoDump.innerHTML = "<p style='color:var(--muted)'>No detailed info available.</p>";
    }
  } catch (error) {
    console.error("Error loading breed data:", error);
    carouselInner.innerHTML =
      '<div class="empty-carousel">Error loading images. Please try again.</div>';
  }
}

breedSelect.addEventListener("change", () => loadBreed(breedSelect.value));

// ─── Part 2, Task 6: Favourites ──────────────────────────────────────────────

/**
 * Toggle favourite status for an image.
 * POSTs to the favourites endpoint if not favourited;
 * DELETEs if already favourited.
 * @param {string} imageId
 * @param {HTMLElement} btnEl - the heart button element
 */
export async function favourite(imageId, btnEl) {
  try {
    // Check if already favourited
    const res = await fetch(`${BASE_URL}/favourites?image_id=${imageId}`, {
      headers: { "x-api-key": API_KEY },
    });
    const existing = await res.json();

    if (existing && existing.length > 0) {
      // Already favourited → DELETE it
      const favId = existing[0].id;
      await fetch(`${BASE_URL}/favourites/${favId}`, {
        method: "DELETE",
        headers: { "x-api-key": API_KEY },
      });
      if (btnEl) {
        btnEl.innerHTML = "🤍";
        btnEl.classList.remove("favourited");
      }
      console.log(`Removed favourite: ${favId}`);
    } else {
      // Not favourited → POST it
      const postRes = await fetch(`${BASE_URL}/favourites`, {
        method: "POST",
        headers: {
          "x-api-key": API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image_id: imageId }),
      });
      const data = await postRes.json();
      if (btnEl) {
        btnEl.innerHTML = "❤️";
        btnEl.classList.add("favourited");
      }
      console.log(`Added favourite: ${data.id}`);
    }
  } catch (error) {
    console.error("Error toggling favourite:", error);
  }
}

// ─── Part 2, Task 7: getFavourites ───────────────────────────────────────────

/**
 * Fetch all favourited images and display them in the carousel.
 */
async function getFavourites() {
  carouselInner.innerHTML =
    '<div class="loading-placeholder"><div class="spinner"></div> Loading favourites...</div>';
  infoDump.innerHTML = "";

  try {
    const res = await fetch(`${BASE_URL}/favourites`, {
      headers: { "x-api-key": API_KEY },
    });
    const favourites = await res.json();

    if (!favourites || favourites.length === 0) {
      carouselInner.innerHTML =
        '<div class="empty-carousel">You have no favourited images yet.</div>';
      return;
    }

    // Map favourites to the same image object shape buildCarousel expects
    const images = favourites.map((fav) => ({
      id: fav.image_id,
      url: fav.image?.url || "",
    }));

    buildCarousel(images);

    // Mark all hearts as active
    carouselItems.forEach((item) => {
      const btn = item.querySelector(".heart-btn");
      if (btn) {
        btn.innerHTML = "❤️";
        btn.classList.add("favourited");
      }
    });

    infoDump.innerHTML = `<h2 class="breed-name">Your Favourites</h2><p class="breed-desc">${favourites.length} image(s) favourited.</p>`;
  } catch (error) {
    console.error("Error loading favourites:", error);
  }
}

getFavouritesBtn.addEventListener("click", getFavourites);

// ─── Kick everything off ──────────────────────────────────────────────────────
initialLoad();