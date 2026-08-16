const form = document.getElementById('search-form');
const pickupInput = document.getElementById('pickup');
const destinationInput = document.getElementById('destination');
const pickupError = document.getElementById('pickup-error');
const destinationError = document.getElementById('destination-error');
const pickupList = document.getElementById('pickup-list');
const destinationList = document.getElementById('destination-list');

function setupAutocomplete(input, listEl) {
  let debounceTimer;
  let currentResults = [];

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();

    if (query.length < 3) {
      listEl.classList.remove('visible');
      listEl.innerHTML = '';
      return;
    }

    debounceTimer = setTimeout(() => fetchSuggestions(query), 400);
  });

  function fetchSuggestions(query) {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=in&limit=6`;

    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        currentResults = data;
        renderList(data);
      })
      .catch(() => {
        listEl.innerHTML = '<div class="autocomplete-empty">Could not load suggestions right now.</div>';
        listEl.classList.add('visible');
      });
  }

  function renderList(results) {
    listEl.innerHTML = '';

    if (results.length === 0) {
      listEl.innerHTML = '<div class="autocomplete-empty">No matching places found.</div>';
      listEl.classList.add('visible');
      return;
    }

    results.forEach((place) => {
      const item = document.createElement('div');
      item.className = 'autocomplete-item';
      item.textContent = place.display_name;
      item.addEventListener('click', () => {
        input.value = place.display_name;
        input.dataset.lat = place.lat;
        input.dataset.lon = place.lon;
        listEl.classList.remove('visible');
        listEl.innerHTML = '';
      });
      listEl.appendChild(item);
    });

    listEl.classList.add('visible');
  }

  document.addEventListener('click', (e) => {
    if (e.target !== input) {
      listEl.classList.remove('visible');
    }
  });
}

setupAutocomplete(pickupInput, pickupList);
setupAutocomplete(destinationInput, destinationList);


function showError(input, errorEl, message) {
  input.classList.add('invalid');
  errorEl.textContent = message;
  errorEl.classList.add('visible');
}

function clearError(input, errorEl) {
  input.classList.remove('invalid');
  errorEl.textContent = '';
  errorEl.classList.remove('visible');
}

function validateField(input, errorEl, label) {
  const value = input.value.trim();
  if (!value) {
    showError(input, errorEl, `Enter a ${label}`);
    return false;
  }
  clearError(input, errorEl);
  return true;
}

pickupInput.addEventListener('input', () => clearError(pickupInput, pickupError));
destinationInput.addEventListener('input', () => clearError(destinationInput, destinationError));

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const isPickupValid = validateField(pickupInput, pickupError, 'pickup location');
  const isDestinationValid = validateField(destinationInput, destinationError, 'destination');

  if (!isPickupValid || !isDestinationValid) {
    return;
  }

  const pickup = pickupInput.value.trim();
  const destination = destinationInput.value.trim();

  const params = new URLSearchParams({ pickup, destination });
  window.location.href = `results.html?${params.toString()}`;
});