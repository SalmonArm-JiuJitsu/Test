// ==========================================================
// BOOKING (shared by index.html and schedule.html)
//
// CONTENTS
//   1. Config + programs
//   2. Schedule data
//   3. Helpers
//   4. Class picker (home page: choose a program, then a day)
//   5. Booking popup (the form)
//
// Load order on a page: script.js, booking.js, then the page's own file
// (home.js or schedule.js).
// ==========================================================


// ---------- 1. Config + programs ----------

const BOOKING_WINDOW_DAYS = 14;

// Each program defines its styling and who can book it.
// Program ids double as the filter values used by the schedule dropdown (data-filter).

const PROGRAMS = {
	'no-gi-6-13': {
		title: 'No-Gi (Ages 6-13)',
		color: '#00d5ff',
		textColor: '#131313',
		allowSelf: false
	},
	'no-gi-14+': {
		title: 'No-Gi (Ages 14+)',
		color: '#4a0391',
		textColor: '#eee'
	},
	'mma-14+': {
		title: 'MMA (Ages 14+)',
		color: '#252525',
		textColor: '#eee'
	},
	'open-mat': {
		title: 'Open Mat',
		color: '#7c4dff'
	}
};

const PROGRAM_OPTIONS = Object.entries(PROGRAMS)
	.map(([id, program]) => `<option value="${id}">${program.title}</option>`)
	.join('');


// ---------- 2. Schedule data ----------

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const WEEKDAY_CLASSES = [
	{ time: '5:00 PM - 6:00 PM', program: 'no-gi-6-13' },
	{ time: '6:00 PM - 7:15 PM', program: 'no-gi-14+' },
	{ time: '7:15 PM - 8:15 PM', program: 'mma-14+' }
];

const weeklySchedule = [
	...WEEKDAYS.flatMap(day =>
		WEEKDAY_CLASSES.map(c => ({ day, ...c }))
	),
	{ day: 'Sat', time: '10:30 AM - 11:30 AM', program: 'open-mat' },
	{ day: 'Sun', time: '10:30 AM - 11:30 AM', program: 'open-mat' }
];


// ---------- 3. Helpers ----------

function createEl(tag, className, text) {
	const el = document.createElement(tag);
	if (className) el.className = className;
	if (text) el.textContent = text;
	return el;
}

function addDays(date, days) {
	const d = new Date(date);
	d.setDate(d.getDate() + days);
	return d;
}

function formatDayName(date) {
	return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function formatLongDate(date) {
	const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
	const month = date.toLocaleDateString('en-US', { month: 'short' });
	return `${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()}`;
}

// Turns "5:00 PM - 6:00 PM" on a given date into a Date for the start time
function getStartDateTime(date, timeRange) {
	const [startTime] = timeRange.split(' - ');
	const [time, period] = startTime.trim().split(' ');
	let [hours, minutes] = time.split(':').map(Number);

	if (period === 'PM' && hours !== 12) hours += 12;
	if (period === 'AM' && hours === 12) hours = 0;

	const start = new Date(date);
	start.setHours(hours, minutes, 0, 0);
	return start;
}

// Every class of one program that can be booked right now:
// still in the future, and inside the booking window
function upcomingSessions(programId, now = new Date()) {
	const cutoff = addDays(now, BOOKING_WINDOW_DAYS);
	const sessions = [];

	for (let i = 0; i <= BOOKING_WINDOW_DAYS; i++) {
		const date = addDays(now, i);

		weeklySchedule
			.filter(c => c.day === formatDayName(date) && c.program === programId)
			.forEach(entry => {
				const start = getStartDateTime(date, entry.time);
				if (start > now && start <= cutoff) sessions.push({ entry, start });
			});
	}

	return sessions;
}


// ---------- 4. Class picker (home page) ----------

// Opens the popup on the "choose a class" step
function openClassPicker() {
	if (!bookingModal) bookingModal = buildBookingModal();

	bookingModal.querySelector('#pickProgram').selectedIndex = 0;
	bookingModal.querySelector('.booking-picker-days').hidden = true;
	setBookingStep('pick');

	bookingModal.hidden = false;
	document.body.style.overflow = 'hidden';
}

// Lists the bookable days for the chosen program
function renderPickerDays(programId) {
	const wrap = bookingModal.querySelector('.booking-picker-days');
	const list = bookingModal.querySelector('.booking-picker-list');
	list.innerHTML = '';

	const sessions = upcomingSessions(programId);

	sessions.forEach(({ entry, start }) => {
		const btn = createEl('button');
		btn.type = 'button';

		const dayText = start.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
		btn.append(
			createEl('span', 'booking-day-date', dayText),
			createEl('span', 'booking-day-time', entry.time)
		);

		btn.onclick = () => openBookingModal(entry, start, true);
		list.appendChild(btn);
	});

	if (sessions.length === 0) {
		list.appendChild(createEl('p', 'booking-picker-empty', 'No classes are open for booking right now. Send us a message and we will find you a spot.'));
	}

	wrap.hidden = false;
}

// Switches the popup between "choose a class" and "fill in the form"
function setBookingStep(step) {
	const picking = step === 'pick';

	bookingModal.querySelector('.booking-picker').hidden = !picking;
	bookingModal.querySelector('.booking-form-step').hidden = picking;
	bookingModal.querySelector('#bookingTitle').textContent = picking ? 'Pick a class' : 'Book a class';
	bookingModal.querySelector('.booking-modal').scrollTop = 0;
}


// ---------- 5. Booking popup ----------

// TODO: swap for PowerForm later. Using the same endpoint as the contact form for now.
const BOOKING_ENDPOINT = 'https://formsubmit.co/5706783fd4c76300c52561682502228e';

// Where people land after the FormSubmit captcha (needs a full https:// URL)
const TRIAL_URL = 'https://salmonarmjiujitsu.ca/trial.html';

// Google Sheet (Apps Script web app)
const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzGxX4lWJe1r8sgzVuwML_K7wnbdtApFHobdWF8wcYGe6FNS3jwsKgOhdqJuGLk8VVGLQ/exec';

const ADULT_AGE = 19;
const MIN_AGE = 6;

let bookingModal = null;

const GENDER_OPTIONS = `
	<option value="" disabled selected>Select gender</option>
	<option>Male</option>
	<option>Female</option>`;

// Saves a short recap so trial.html can show it after the redirect
function saveBookingRecap(form) {
	try {
		sessionStorage.setItem('lastBooking', JSON.stringify({
			program: form.querySelector('.js-program').value,
			date: form.querySelector('.js-date').value,
			time: form.querySelector('.js-time').value,
			name: form.querySelector('[name="participant_first_name"]').value,
			forChild: form.dataset.for === 'child'
		}));
	} catch (e) {}
}

// Sends a copy of the booking to the Google Sheet and waits (max 4 seconds)
// so the page doesn't navigate away before the request goes through
function sendToSheet(form) {
	if (!SHEET_ENDPOINT.startsWith('https://')) return Promise.resolve();
	const data = new URLSearchParams(new FormData(form));
	const request = fetch(SHEET_ENDPOINT, { method: 'POST', mode: 'no-cors', body: data }).catch(() => {});
	const timeout = new Promise(resolve => setTimeout(resolve, 4000));
	return Promise.race([request, timeout]);
}

function field(id, name, label, type = 'text', extra = '') {
	return `
		<div class="bk-field">
			<label for="${id}">${label}</label>
			<input id="${id}" name="${name}" type="${type}" required ${extra}>
		</div>`;
}

function genderField(id) {
	return `
		<div class="bk-field">
			<label for="${id}">Gender</label>
			<select id="${id}" name="gender" required>${GENDER_OPTIONS}</select>
		</div>`;
}

function cardHead(step, title, subtitle) {
	return `
		<div class="booking-card-head">
			${step ? `<span class="booking-step">${step}</span>` : ''}
			<div>
				<h4>${title}</h4>
				<p class="booking-sub">${subtitle}</p>
			</div>
		</div>`;
}

const PHONE_ATTRS = 'inputmode="numeric" maxlength="10" pattern="[0-9]{10}" title="10 digits, numbers only" autocomplete="tel"';

// Hidden inputs that carry the class info with the submission
const CLASS_HIDDEN = `
	<input type="hidden" name="class_program" class="js-program">
	<input type="hidden" name="class_date" class="js-date">
	<input type="hidden" name="class_time" class="js-time">
	<input type="hidden" name="_subject" value="New free trial booking">
	<input type="hidden" name="_next" value="${TRIAL_URL}">
	<input type="hidden" name="email" class="js-email">`;

function buildBookingModal() {
	const overlay = createEl('div', 'booking-overlay');
	overlay.hidden = true;

	overlay.innerHTML = `
		<div class="booking-modal" role="dialog" aria-modal="true" aria-labelledby="bookingTitle">
			<h2 id="bookingTitle" class="booking-title">Book a class</h2>
			<button type="button" class="booking-close" aria-label="Close">&times;</button>

			<!-- STEP 1: choose a class (home page) -->
			<div class="booking-picker" hidden>
				<div class="booking-picker-field">
					<label for="pickProgram">Which program?</label>
					<select id="pickProgram">
						<option value="" disabled selected>Select a program</option>
						${PROGRAM_OPTIONS}
					</select>
				</div>

				<div class="booking-picker-days" hidden>
					<h4>Pick a day</h4>
					<div class="booking-picker-list"></div>
				</div>

				<a class="booking-picker-help" href="#footer">Have a question first? Send us a message</a>
			</div>

			<!-- STEP 2: the booking form -->
			<div class="booking-form-step">

				<div class="booking-change" hidden>
					<button type="button">&larr; Choose a different class</button>
				</div>

				<div class="booking-summary">
					<div class="booking-program-row">
						<h3 class="booking-program-name"></h3>
						<span class="booking-program-ages"></span>
					</div>
					<div class="booking-meta"><i class="fa-regular fa-calendar"></i><span class="js-date-text"></span></div>
					<div class="booking-meta"><i class="fa-regular fa-clock"></i><span class="js-time-text"></span></div>
				</div>

				<div class="booking-who">
					<h4>Who are you booking for?</h4>
					<div class="booking-toggle">
						<button type="button" data-mode="self" aria-pressed="false">Myself</button>
						<button type="button" data-mode="child" aria-pressed="false">My child</button>
					</div>
				</div>

				<!-- MYSELF (19+) -->
				<form class="booking-form" data-for="self" method="post" action="${BOOKING_ENDPOINT}" hidden>
					<fieldset disabled>
						<input type="hidden" name="booking_for" value="Myself">
						${CLASS_HIDDEN}

						<div class="booking-card">
							${cardHead(null, 'Participant', 'Who is taking the class')}
							<div class="bk-row">
								${field('selfFirst', 'participant_first_name', 'First name', 'text', 'autocomplete="given-name"')}
								${field('selfLast', 'participant_last_name', 'Last name', 'text', 'autocomplete="family-name"')}
							</div>
							${field('selfDob', 'participant_dob', 'Date of birth', 'date', 'class="js-dob" data-rule="adult"')}
							${genderField('selfGender')}
							${field('selfEmail', 'participant_email', 'Email', 'email', 'autocomplete="email"')}
							${field('selfPhone', 'participant_phone', 'Phone number', 'tel', PHONE_ATTRS)}
						</div>

						<button type="submit" class="booking-submit">Book Class</button>
					</fieldset>
				</form>

				<!-- MY CHILD (under 19) -->
				<form class="booking-form" data-for="child" method="post" action="${BOOKING_ENDPOINT}" hidden>
					<fieldset disabled>
						<input type="hidden" name="booking_for" value="Child">
						${CLASS_HIDDEN}

						<div class="booking-card">
							${cardHead(1, 'Child', 'Your child\'s details')}
							<div class="bk-row">
								${field('childFirst', 'participant_first_name', 'First name')}
								${field('childLast', 'participant_last_name', 'Last name')}
							</div>
							${field('childDob', 'participant_dob', `Date of birth (ages ${MIN_AGE} and up)`, 'date', 'class="js-dob" data-rule="minor"')}
							${genderField('childGender')}
						</div>

						<div class="booking-card">
							${cardHead(2, 'Parent / Legal Guardian', 'Parent or guardian who will sign the waiver')}
							<div class="booking-alert">
								<i class="fa-regular fa-triangle-exclamation"></i>
								<span>Anyone under ${ADULT_AGE} needs a parent or legal guardian to sign their waiver, so we need the parent or guardian's contact info below.</span>
							</div>
							<div class="bk-row">
								${field('parentFirst', 'parent_first_name', 'First name', 'text', 'autocomplete="given-name"')}
								${field('parentLast', 'parent_last_name', 'Last name', 'text', 'autocomplete="family-name"')}
							</div>
							${field('parentEmail', 'parent_email', 'Email', 'email', 'autocomplete="email"')}
							${field('parentPhone', 'parent_phone', 'Phone number', 'tel', PHONE_ATTRS)}
						</div>

						<button type="submit" class="booking-submit">Book Class</button>
					</fieldset>
				</form>

			</div>
		</div>`;

	document.body.appendChild(overlay);

	// Close: X button, backdrop click, Escape
	overlay.querySelector('.booking-close').onclick = closeBookingModal;
	overlay.addEventListener('click', e => { if (e.target === overlay) closeBookingModal(); });
	document.addEventListener('keydown', e => {
		if (e.key === 'Escape' && !overlay.hidden) closeBookingModal();
	});

	// Class picker: program dropdown, "question" link, "choose a different class"
	overlay.querySelector('#pickProgram').addEventListener('change', e => renderPickerDays(e.target.value));
	overlay.querySelector('.booking-picker-help').addEventListener('click', closeBookingModal);
	overlay.querySelector('.booking-change button').addEventListener('click', () => setBookingStep('pick'));

	// Myself / My child toggle
	overlay.querySelectorAll('.booking-toggle button').forEach(btn => {
		btn.onclick = () => setBookingMode(btn.dataset.mode);
	});

	// DOB rules: "Myself" must be 19+, "My child" must be under 19
	const today = new Date().toISOString().split('T')[0];
	overlay.querySelectorAll('.js-dob').forEach(input => {
		input.max = today;
		input.addEventListener('input', () => validateDob(input));
	});

	// Log each booking to the Google Sheet first, then send to FormSubmit
	// (this only runs after the browser's validation passes)
	overlay.querySelectorAll('.booking-form').forEach(form => {
		form.addEventListener('submit', async e => {
			e.preventDefault();
			const btn = form.querySelector('.booking-submit');
			btn.disabled = true;
			btn.textContent = 'Booking...';

			form.querySelector('.js-email').value = form.querySelector('input[type="email"]').value;

			saveBookingRecap(form);
			await sendToSheet(form);
			form.submit();
		});
	});

	return overlay;
}

function ageFromDob(value) {
	const dob = new Date(value + 'T00:00:00');
	const now = new Date();
	let age = now.getFullYear() - dob.getFullYear();
	const m = now.getMonth() - dob.getMonth();
	if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
	return age;
}

function validateDob(input) {
	input.setCustomValidity('');
	if (!input.value) return;

	const age = ageFromDob(input.value);
	if (age < MIN_AGE) {
		input.setCustomValidity(`Our classes are for ages ${MIN_AGE} and up. Visit our Programs page for more info, or contact us with any questions.`);
		return;
	}
	if (input.dataset.rule === 'adult' && age < ADULT_AGE) {
		input.setCustomValidity(`Participants under ${ADULT_AGE} need a parent or guardian to book. Please choose "My child".`);
	}
	if (input.dataset.rule === 'minor' && age >= ADULT_AGE) {
		input.setCustomValidity(`Participants ${ADULT_AGE} or older book for themselves. Please choose "Myself".`);
	}
}

// Shows one form and disables the other so its required fields can't block submission
function setBookingMode(mode) {
	bookingModal.querySelectorAll('.booking-form').forEach(form => {
		const active = form.dataset.for === mode;
		form.hidden = !active;
		form.querySelector('fieldset').disabled = !active;
	});

	bookingModal.querySelectorAll('.booking-toggle button').forEach(btn => {
		const on = btn.dataset.mode === mode;
		btn.classList.toggle('active', on);
		btn.setAttribute('aria-pressed', on);
	});
}

// Opens the form for one class.
// fromPicker is true on the home page, which adds the "choose a different class" link.
function openBookingModal(entry, startTime, fromPicker = false) {
	if (!bookingModal) bookingModal = buildBookingModal();

	const program = PROGRAMS[entry.program];
	const dateText = formatLongDate(startTime);

	// "No-Gi (Ages 6-13)" -> "No-Gi" + "Ages 6-13"
	const parts = program.title.match(/^(.*?)\s*\((.*)\)$/);
	const programName = parts ? parts[1] : program.title;
	const programAges = parts ? parts[2] : '';

	// Summary at the top of the form
	bookingModal.querySelector('.booking-program-name').textContent = programName;
	bookingModal.querySelector('.booking-program-ages').textContent = programAges;
	bookingModal.querySelector('.js-date-text').textContent = dateText;
	bookingModal.querySelector('.js-time-text').textContent = entry.time;

	// Class info that gets submitted with the form
	bookingModal.querySelectorAll('.js-program').forEach(el => el.value = program.title);
	bookingModal.querySelectorAll('.js-date').forEach(el => el.value = dateText);
	bookingModal.querySelectorAll('.js-time').forEach(el => el.value = entry.time);

	// Reset any previous entries
	bookingModal.querySelectorAll('.booking-form').forEach(f => f.reset());
	bookingModal.querySelectorAll('.js-dob').forEach(i => i.setCustomValidity(''));
	bookingModal.querySelectorAll('.booking-submit').forEach(b => {
		b.disabled = false;
		b.textContent = 'Book Class';
	});

	// Youth-only classes skip the toggle
	const allowSelf = program.allowSelf !== false;
	bookingModal.querySelector('.booking-who').hidden = !allowSelf;
	setBookingMode(allowSelf ? null : 'child');

	bookingModal.querySelector('.booking-change').hidden = !fromPicker;
	setBookingStep('form');

	bookingModal.hidden = false;
	document.body.style.overflow = 'hidden';
}

function closeBookingModal() {
	bookingModal.hidden = true;
	document.body.style.overflow = '';
}
