/**
 * axios.js — Cat Breed Explorer (Axios version)
 *
 * Parts 3–7 of the AJAX / Fetch & Axios Lab.
 * Converts all fetch() calls to Axios, adds:
 *   - Default base URL and API key header
 *   - Request/response interceptors (timing + cursor)
 *   - Progress bar via onDownloadProgress
 *   - Favourite toggle (POST / DELETE)
 *   - getFavourites button handler
 */

const API_KEY = "live_YOUR_API_KEY_HERE"; // <-- Replace with your Cat API key

// ─── Axios defaults ───────────────────────────────────────────────────────────
axios.defaults.baseURL = "https://api.thecatapi.com/v1";
axios.defaults.headers.common["x-api-key"] = API_KEY;

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const breedSelect       = document.getElementById("breedSelect");
const carouselInner     = document.getElementById("carouselInner");
const infoDump          = document.getElementById("infoDump");
const prevBtn           = document.getElementById("prevBtn");
const nextBtn           = document.getElementById("nextBtn");
const getFavouritesBtn  = document.getElementById("getFavouritesBtn");
const progressBar       = document.getElementById("progressBar");

let currentIndex  = 0;
let carouselItems = [];

// ─── Interceptors ────────────────────────────────────────────────────────────

axios.interceptors.request.use((config) => {
  console.log(`[Axios] Request started: ${config.method?.toUpperCase()} ${config.url}`);
  config.metadata = { startTime: Date.now() };

  // Reset progress bar and set cursor
  progressBar.style.width = "0%";
  document.body.style.cursor = "progress";

  return config;
});

axios.interceptors.response.use(
  (response) => {
    const elapsed = Date.now() - (response.config.metadata?.startTime || Date.now());
    console.log(`[Axios] Response received in ${elapsed}ms — ${response.config.url}`);
    document.body.style.cursor = "default";
    progressBar.style.width = "100%";
    // Fade progress bar back to 0 after a short delay for UX
    setTimeout(() => { progressBar.style.width = "0%"; }, 600);
    return response;
  },
  (error) => {
    document.body.style.cursor = "default";
    console.error("[Axios] Request error:", error);
    return Promise.reject(error);
  }
);

// ─── Progress bar helper ──────────────────────────────────────────────────────

/**
 * Update the progress bar width based on a ProgressEvent.
 * @param {ProgressEvent} progressEvent
 */
function updateProgress(progressEvent) {
  console.log("[onDownloadProgress]", progressEvent);
  if (progressEvent.lengthComputable) {
    const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100);
    progressBar.style.width = `${pct}%`;
  } else {
    // If length is not computable, show a partial fill to indicate activity
    progressBar.style.width = "70%";
  }
}

// ─── Carousel helpers ─────────────────────────────────────────────────────────

function showSlide(index) {
  carouselItems.forEach((item) => item.classList.remove("active"));
  if (carouselItems[index]) carouselItems[index].classList.add("active");
}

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

prevBtn.addEventListener("click", () => {
  currentIndex = (currentIndex - 1 + carouselItems.length) % carouselItems.length;
  showSlide(currentIndex);
});

nextBtn.addEventListener("click", () => {
  currentIndex = (currentIndex + 1) % carouselItems.length;
  showSlide(currentIndex);
});

// ─── Info Dump ────────────────────────────────────────────────────────────────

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

  const statKeys = [
    { key: "adaptability",      label: "Adaptability" },
    { key: "affection_level",   label: "Affection" },
    { key: "child_friendly",    label: "Child Friendly" },
    { key: "dog_friendly",      label: "Dog Friendly" },
    { key: "energy_level",      label: "Energy Level" },
    { key: "intelligence",      label: "Intelligence" },
    { key: "social_needs",      label: "Social Needs" },
    { key: "stranger_friendly", label: "Stranger Friendly" },
    { key: "vocalisation",      label: "Vocalisation" },
    { key: "grooming",          label: "Grooming" },
    { key: "health_issues",     label: "Health Issues" },
    { key: "shedding_level",    label: "Shedding" },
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

  const links = document.createElement("div");
  links.classList.add("breed-links");

  if (breed.wikipedia_url) {
    const a = document.createElement("a");
    a.href = breed.wikipedia_url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "📖 Wikipedia";
    a.classList.add("breed-link");
    links.appendChild(a);
  }
  if (breed.vcahospitals_url) {
    const a = document.createElement("a");
    a.href = breed.vcahospitals_url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "🏥 VCA Hospitals";
    a.classList.add("breed-link");
    links.appendChild(a);
  }

  infoDump.append(name, origin, desc, statsGrid, links);
}

// ─── Task 1: initialLoad ──────────────────────────────────────────────────────

async function initialLoad() {
  try {
    const { data: breeds } = await axios.get("/breeds", {
      onDownloadProgress: updateProgress,
    });

    breeds.forEach((breed) => {
      const option = document.createElement("option");
      option.value = breed.id;
      option.textContent = breed.name;
      breedSelect.appendChild(option);
    });

    if (breedSelect.options.length > 1) {
      breedSelect.selectedIndex = 1;
      await loadBreed(breedSelect.value);
    }
  } catch (err) {
    console.error("Error in initialLoad:", err);
  }
}

// ─── Task 2: loadBreed ────────────────────────────────────────────────────────

async function loadBreed(breedId) {
  if (!breedId) return;

  carouselInner.innerHTML =
    '<div class="loading-placeholder"><div class="spinner"></div> Loading...</div>';
  infoDump.innerHTML = "";

  try {
    const { data: images } = await axios.get("/images/search", {
      params: { breed_ids: breedId, limit: 8 },
      onDownloadProgress: updateProgress,
    });

    if (!images || images.length === 0) {
      carouselInner.innerHTML =
        '<div class="empty-carousel">No images found for this breed.</div>';
      return;
    }

    buildCarousel(images);

    const breed = images[0]?.breeds?.[0];
    if (breed) {
      renderBreedInfo(breed);
    } else {
      infoDump.innerHTML =
        "<p style='color:var(--muted)'>No detailed info available for this breed.</p>";
    }
  } catch (err) {
    console.error("Error in loadBreed:", err);
    carouselInner.innerHTML =
      '<div class="empty-carousel">Error loading images. Please try again.</div>';
  }
}

breedSelect.addEventListener("change", () => loadBreed(breedSelect.value));

// ─── Task 6: favourite (toggle) ───────────────────────────────────────────────

/**
 * Toggle favourite for an image using Axios.
 * Exported so Carousel.js (if used separately) can import it.
 * @param {string} imageId
 * @param {HTMLElement} btnEl
 */
export async function favourite(imageId, btnEl) {
  try {
    // Check current favourites for this image
    const { data: existing } = await axios.get("/favourites", {
      params: { image_id: imageId },
    });

    if (existing && existing.length > 0) {
      // Already favourited → DELETE
      const favId = existing[0].id;
      await axios.delete(`/favourites/${favId}`);
      if (btnEl) {
        btnEl.innerHTML = "🤍";
        btnEl.classList.remove("favourited");
      }
      console.log(`[favourite] Removed favourite id=${favId}`);
    } else {
      // Not favourited → POST
      const { data } = await axios.post("/favourites", { image_id: imageId });
      if (btnEl) {
        btnEl.innerHTML = "❤️";
        btnEl.classList.add("favourited");
      }
      console.log(`[favourite] Added favourite id=${data.id}`);
    }
  } catch (err) {
    console.error("[favourite] Error:", err);
  }
}

// ─── Task 7: getFavourites ────────────────────────────────────────────────────

async function getFavourites() {
  carouselInner.innerHTML =
    '<div class="loading-placeholder"><div class="spinner"></div> Loading favourites...</div>';
  infoDump.innerHTML = "";

  try {
    const { data: favourites } = await axios.get("/favourites", {
      onDownloadProgress: updateProgress,
    });

    if (!favourites || favourites.length === 0) {
      carouselInner.innerHTML =
        '<div class="empty-carousel">You have no favourited images yet.</div>';
      return;
    }

    const images = favourites.map((fav) => ({
      id: fav.image_id,
      url: fav.image?.url || "",
    }));

    buildCarousel(images);

    // Mark all hearts as active since these are all favourited
    carouselItems.forEach((item) => {
      const btn = item.querySelector(".heart-btn");
      if (btn) {
        btn.innerHTML = "❤️";
        btn.classList.add("favourited");
      }
    });

    infoDump.innerHTML = `
      <h2 class="breed-name">Your Favourites</h2>
      <p class="breed-desc">${favourites.length} image(s) in your collection. Click a heart to remove.</p>`;
  } catch (err) {
    console.error("[getFavourites] Error:", err);
    carouselInner.innerHTML =
      '<div class="empty-carousel">Error loading favourites. Please try again.</div>';
  }
}

getFavouritesBtn.addEventListener("click", getFavourites);

// ─── Boot ─────────────────────────────────────────────────────────────────────
initialLoad();