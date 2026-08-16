// ---- Read the route from the URL (set by the homepage search form) ----
const params = new URLSearchParams(window.location.search);
const pickup = params.get('pickup') || 'Your pickup';
const destination = params.get('destination') || 'Your destination';

document.getElementById('pickup-text').textContent = pickup;
document.getElementById('destination-text').textContent = destination;

let realDistanceKm = null;
let realDurationText = null;

// ---- Step 1: geocode both places for free via OpenStreetMap's Nominatim ----
function geocode(placeName) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(placeName)}&limit=1`;
  return fetch(url)
    .then((res) => res.json())
    .then((data) => {
      if (data.length === 0) return null;
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
    });
}

// ---- Step 2: get a real driving route for free via OSRM's public demo server ----
function getRoute(origin, dest) {
  const url = `https://router.project-osrm.org/route/v1/driving/${origin.lon},${origin.lat};${dest.lon},${dest.lat}?overview=full&geometries=geojson`;
  return fetch(url).then((res) => res.json());
}

function formatDuration(totalSeconds) {
  const totalMinutes = Math.round(totalSeconds / 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

async function initMap() {
  const map = L.map('map');

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18,
  }).addTo(map);

  // Default view while we look things up.
  map.setView([22.5, 79], 5);

  const originPoint = await geocode(pickup);
  const destPoint = await geocode(destination);

  if (!originPoint || !destPoint) {
    document.getElementById('distance-value').textContent = 'Place not found';
    document.getElementById('duration-value').textContent = 'Place not found';
    render();
    return;
  }

  L.marker([originPoint.lat, originPoint.lon]).addTo(map).bindPopup(pickup);
  L.marker([destPoint.lat, destPoint.lon]).addTo(map).bindPopup(destination);

  try {
    const routeData = await getRoute(originPoint, destPoint);

    if (routeData.code === 'Ok' && routeData.routes.length > 0) {
      const route = routeData.routes[0];

      const routeLine = L.geoJSON(route.geometry, {
        style: { color: '#0f8c6c', weight: 4 },
      }).addTo(map);

      map.fitBounds(routeLine.getBounds(), { padding: [30, 30] });

      realDistanceKm = route.distance / 1000;
      realDurationText = formatDuration(route.duration);

      document.getElementById('distance-value').textContent = `${realDistanceKm.toFixed(1)} km`;
      document.getElementById('duration-value').textContent = realDurationText;
    } else {
      map.fitBounds([[originPoint.lat, originPoint.lon], [destPoint.lat, destPoint.lon]], { padding: [30, 30] });
      document.getElementById('distance-value').textContent = 'Unavailable';
      document.getElementById('duration-value').textContent = 'Unavailable';
    }
  } catch (e) {
    document.getElementById('distance-value').textContent = 'Unavailable';
    document.getElementById('duration-value').textContent = 'Unavailable';
  }

  render();
}

// ---- Cab providers ----
// Fare formulas are representative of typical published per-km pricing in
// India — real prices vary by operator, surge, and time of day, so these
// are transparent estimates, not live quotes.
//
// City ride-hailing (incl. bike taxis like Rapido) only operate within a
// city/short local range — they don't do 100+ km intercity trips. Long
// trips instead use "outstation" cab pricing (a different, real pricing
// model: driver allowance + per-km + the driver has to return).
const CITY_RANGE_KM = 30;

const cityProviders = [
  {
    name: 'Uber Go',
    baseFare: 60,
    perKm: 15,
    bookingUrl: (from, to) =>
      `https://m.uber.com/ul/?action=setPickup&pickup[formatted_address]=${encodeURIComponent(from)}&dropoff[formatted_address]=${encodeURIComponent(to)}`,
  },
  {
    name: 'Ola Prime Sedan',
    baseFare: 60,
    perKm: 15,
    bookingUrl: (from, to) =>
      `https://www.google.com/search?q=${encodeURIComponent('Ola cab booking ' + from + ' to ' + to)}`,
  },
  {
    name: 'Uber SUV',
    baseFare: 80,
    perKm: 20,
    bookingUrl: (from, to) =>
      `https://m.uber.com/ul/?action=setPickup&pickup[formatted_address]=${encodeURIComponent(from)}&dropoff[formatted_address]=${encodeURIComponent(to)}`,
  },
  {
    name: 'Rapido Bike Taxi',
    baseFare: 15,
    perKm: 6,
    bookingUrl: (from, to) =>
      `https://www.google.com/search?q=${encodeURIComponent('Rapido bike taxi booking ' + from + ' to ' + to)}`,
  },
];

const outstationProviders = [
  {
    name: 'Uber Outstation Sedan',
    baseFare: 300, // driver allowance
    perKm: 12,
    bookingUrl: (from, to) =>
      `https://www.google.com/search?q=${encodeURIComponent('Uber outstation cab booking ' + from + ' to ' + to)}`,
  },
  {
    name: 'Ola Outstation Sedan',
    baseFare: 300,
    perKm: 12,
    bookingUrl: (from, to) =>
      `https://www.google.com/search?q=${encodeURIComponent('Ola outstation cab booking ' + from + ' to ' + to)}`,
  },
  {
    name: 'Outstation SUV',
    baseFare: 400,
    perKm: 17,
    bookingUrl: (from, to) =>
      `https://www.google.com/search?q=${encodeURIComponent('outstation SUV taxi booking ' + from + ' to ' + to)}`,
  },
];

function buildCabResults() {
  if (!realDistanceKm) return [];

  const isCityTrip = realDistanceKm <= CITY_RANGE_KM;
  const providers = isCityTrip ? cityProviders : outstationProviders;

  return providers.map((p) => ({
    type: 'cab',
    operator: p.name,
    price: Math.round(p.baseFare + p.perKm * realDistanceKm),
    durationText: realDurationText || '—',
    distanceText: `${realDistanceKm.toFixed(1)} km`,
    bookingUrl: p.bookingUrl(pickup, destination),
    isOutstation: !isCityTrip,
  }));
}

// ---- Outbound search links for bus & train ----
// OpenStreetMap doesn't provide a transit-routing database the way Google
// does, so bus/train always link out to a live, real search instead of
// showing any estimated or fabricated schedule. Naming the booking sites
// directly in the query steers the search toward real listings rather
// than a generic AI-written summary.
function buildSearchLinks() {
  const route = `${pickup} to ${destination}`;
  return {
    bus: `https://www.google.com/search?q=${encodeURIComponent(route + ' bus tickets redbus OR abhibus OR HRTC')}`,
    train: `https://www.google.com/search?q=${encodeURIComponent(route + ' train irctc')}`,
  };
}

function renderFallbackSection(sectionType, link, dotColor) {
  const section = document.createElement('div');
  section.className = 'type-section';
  section.innerHTML = `
    <h2 class="type-section-title"><span class="type-dot" style="background:${dotColor}"></span>${sectionType === 'bus' ? 'Buses' : 'Trains'}</h2>
    <div class="result-card">
      <div class="result-info">
        <span class="result-operator">Check real ${sectionType} prices &amp; timings</span>
        <span class="result-meta"><span>&#8226; Opens a live search for this route</span></span>
      </div>
      <a href="${link}" target="_blank" rel="noopener" class="btn-book">Search ${sectionType}s</a>
    </div>
  `;
  return section;
}

function formatMinutes(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// Renders a real multi-leg Himachal bus journey (from our own verified
// route dataset), e.g. Hamirpur -> Mandi -> Dharamshala -> McLeodganj,
// with per-leg price and duration, plus a total.
function renderHpJourneySection(journey) {
  const section = document.createElement('div');
  section.className = 'type-section';

  const legsToShow = journey.cheapest || journey.fastest;
  const totalPrice = legsToShow.reduce((sum, leg) => sum + leg.edge.price, 0);
  const totalDuration = legsToShow.reduce((sum, leg) => sum + leg.edge.duration, 0);

  let legsHtml = '';
  legsToShow.forEach((leg, i) => {
    const isLocal = leg.edge.route.type === 'local';
    const legBookingUrl = `https://www.google.com/search?q=${encodeURIComponent(leg.from + ' to ' + leg.to + ' bus tickets redbus OR abhibus OR HRTC')}`;

    legsHtml += `
      <div class="result-card">
        <div class="result-info">
          <span class="result-operator">${i + 1}. ${leg.from} &rarr; ${leg.to}${isLocal ? ' (local bus)' : ''}</span>
          <span class="result-meta">
            <span>&#8226; ~${formatMinutes(leg.edge.duration)}</span>
            <span>&#8226; ~&#8377;${leg.edge.price}</span>
          </span>
        </div>
        ${
          isLocal
            ? `<span class="result-meta" style="font-size: 13px;">Pay on board — no online booking for local buses</span>`
            : `<a href="${legBookingUrl}" target="_blank" rel="noopener" class="btn-book">Book</a>`
        }
      </div>`;
  });

  section.innerHTML = `
    <h2 class="type-section-title"><span class="type-dot" style="background:var(--amber)"></span>Buses — real route (${legsToShow.length} leg${legsToShow.length !== 1 ? 's' : ''})</h2>
    <p style="color: var(--muted); font-size: 13.5px; margin: -6px 0 12px;">
      Based on real HRTC route data, verified ${typeof hpBusRoutesLastUpdated !== 'undefined' ? hpBusRoutesLastUpdated : 'recently'} — total ~&#8377;${totalPrice}, ~${formatMinutes(totalDuration)}. Always confirm exact timings at the bus stand, as schedules can change.
    </p>
    ${legsHtml}
  `;
  return section;
}

const container = document.getElementById('results-container');
const noResultsEl = document.getElementById('no-results');
const filterButtons = document.querySelectorAll('.filter-btn');
const sortSelect = document.getElementById('sort-select');

let activeFilter = 'all';

function render() {
  container.innerHTML = '';
  let renderedAny = false;

  const sortKey = sortSelect.value;
  const links = buildSearchLinks();

  // Cabs
  if (activeFilter === 'all' || activeFilter === 'cab') {
    const cabResults = buildCabResults().sort((a, b) =>
      sortKey === 'price' ? a.price - b.price : 0
    );
    if (cabResults.length > 0) {
      renderedAny = true;
      const heading = cabResults[0].isOutstation
        ? 'Cabs (estimated outstation fare)'
        : 'Cabs (estimated fare)';
      const section = document.createElement('div');
      section.className = 'type-section';
      section.innerHTML = `<h2 class="type-section-title"><span class="type-dot" style="background:var(--teal)"></span>${heading}</h2>`;
      if (cabResults[0].isOutstation) {
        const note = document.createElement('p');
        note.style.cssText = 'color: var(--muted); font-size: 13.5px; margin: -6px 0 12px;';
        note.textContent = 'This trip is too far for local ride-hailing (like Rapido or in-city cabs) — showing outstation cab pricing instead, which includes a driver allowance since the driver returns after the trip.';
        section.appendChild(note);
      }
      cabResults.forEach((r) => {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
          <div class="result-info">
            <span class="result-operator">${r.operator}</span>
            <span class="result-meta">
              <span>&#8226; ~${r.durationText}</span>
              <span>&#8226; ${r.distanceText}</span>
            </span>
          </div>
          <div class="result-info" style="gap: 16px;">
            <span class="result-price">~&#8377;${r.price}</span>
            <a href="${r.bookingUrl}" target="_blank" rel="noopener" class="btn-book">Book</a>
          </div>
        `;
        section.appendChild(card);
      });
      container.appendChild(section);
    }
  }

  // Buses
  if (activeFilter === 'all' || activeFilter === 'bus') {
    renderedAny = true;
    const journey = typeof findHpBusJourney === 'function' ? findHpBusJourney(pickup, destination) : null;
    if (journey) {
      container.appendChild(renderHpJourneySection(journey));
    } else {
      container.appendChild(renderFallbackSection('bus', links.bus, 'var(--amber)'));
    }
  }

  // Trains
  if (activeFilter === 'all' || activeFilter === 'train') {
    renderedAny = true;
    container.appendChild(renderFallbackSection('train', links.train, 'var(--coral)'));
  }

  noResultsEl.hidden = renderedAny;
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    render();
  });
});

sortSelect.addEventListener('change', render);

// Kick things off
initMap();
render();