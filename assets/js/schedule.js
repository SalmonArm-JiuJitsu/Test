// ==========================================================
// SCHEDULE PAGE (schedule.html)
// Draws the weekly schedule. The class data and the booking popup
// live in booking.js, which must load first.
// ==========================================================

// Open Mat stays visible when one of these filters is active

const OPEN_MAT_FILTERS = ['no-gi-14+', 'mma-14+'];

// ---------- State ----------

let currentOffset = 0;
let activeFilter = 'all';

// ---------- Helpers ----------

function formatShortDate(date) {
	return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateRange(startDate) {
	const options = { month: 'short', day: 'numeric' };
	const start = startDate.toLocaleDateString('en-US', options);
	const end = addDays(startDate, 6).toLocaleDateString('en-US', options);
	return `${start} - ${end}`;
}

function matchesFilter(entry, filter) {
	if (filter === 'all') return true;

	if (entry.program === 'open-mat') return OPEN_MAT_FILTERS.includes(filter);

	return entry.program === filter;
}

// ---------- Rendering ----------

function createControls(startOfWeek) {
	const controls = createEl('div', 'controls');

	const makeNavButton = (icon, offsetChange) => {
		const btn = document.createElement('button');
		btn.innerHTML = `<i class="fa-regular fa-${icon}"></i>`;
		btn.onclick = () => changeWeek(offsetChange);
		return btn;
	};

	controls.append(
		makeNavButton('arrow-left', -1),
		createEl('div', 'week-label', formatDateRange(startOfWeek)),
		makeNavButton('arrow-right', 1)
	);

	return controls;
}

function createActionElement(entry, startTime) {
	const now = new Date();
	if (startTime <= now) return null;

	const cutoff = addDays(now, BOOKING_WINDOW_DAYS);
	if (startTime > cutoff) {
		return createEl('div', 'no-booking-yet', 'Booking not available yet');
	}

	const btn = createEl('a', 'schedule-button button-book', 'Book Free Trial');
	btn.href = '#';
	btn.setAttribute('role', 'button');
	btn.onclick = e => {
		e.preventDefault();
		openBookingModal(entry, startTime);
	};
	return btn;
}

function createClassBlock(entry, date) {
	const block = createEl('div', 'class-block');

	const program = PROGRAMS[entry.program];
	block.style.background = program.color || '#1e1e1e';
	block.style.color = program.textColor || '#fff';

	block.appendChild(createEl('div', 'class-time', entry.time));
	block.appendChild(createEl('div', 'class-title', program.title));

	const action = createActionElement(entry, getStartDateTime(date, entry.time));
	if (action) block.appendChild(action);

	return block;
}

function createDayColumn(date) {
	const dayName = formatDayName(date);
	const col = createEl('div', 'day-column');

	const header = createEl('h3', 'day-header');
	header.append(
		createEl('span', 'day-name', dayName),
		createEl('span', 'day-date', formatShortDate(date))
	);
	col.appendChild(header);

	const dayClasses = weeklySchedule.filter(
		c => c.day === dayName && matchesFilter(c, activeFilter)
	);

	if (dayClasses.length === 0) {
		col.appendChild(createEl('p', '', 'No classes'));
	} else {
		dayClasses.forEach(c => col.appendChild(createClassBlock(c, date)));
	}

	return col;
}

function renderWeek() {
	const startOfWeek = addDays(new Date(), currentOffset * 7);
	const container = document.getElementById('scheduleApp');
	container.innerHTML = '';

	container.appendChild(createControls(startOfWeek));

	const row = createEl('div', 'week-row');
	for (let i = 0; i < 7; i++) {
		row.appendChild(createDayColumn(addDays(startOfWeek, i)));
	}
	container.appendChild(row);
}

function changeWeek(offsetChange) {
	currentOffset += offsetChange;
	renderWeek();
}

// ---------- Filter dropdown ----------

function initFilters() {
	const toggle = document.getElementById('filterToggle');
	const menu = document.getElementById('filterMenu');
	if (!toggle || !menu) return;

	toggle.onclick = () => menu.classList.toggle('hidden');

	menu.querySelectorAll('[data-filter]').forEach(opt => {
		opt.onclick = () => {
			activeFilter = opt.dataset.filter;
			menu.classList.add('hidden');
			renderWeek();
		};
	});

	// Close the menu on outside click
	document.addEventListener('click', e => {
		if (!menu.contains(e.target) && !toggle.contains(e.target)) {
			menu.classList.add('hidden');
		}
	});
}

// ---------- Init ----------

document.addEventListener('DOMContentLoaded', () => {
	initFilters();
	renderWeek();
});
