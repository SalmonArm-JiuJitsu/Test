// Booking recap popup
// schedule.js saves the booking; this shows it once when the person lands here

document.addEventListener('DOMContentLoaded', () => {
	let booking = null;

	try {
		booking = JSON.parse(sessionStorage.getItem('lastBooking'));
		sessionStorage.removeItem('lastBooking');
	} catch (e) {
		return;
	}

	if (booking) showRecap(booking);
});

function showRecap(booking) {
	const overlay = document.createElement('div');
	overlay.className = 'recap-overlay';

	overlay.innerHTML = `
		<div class="recap-modal" role="dialog" aria-modal="true" aria-labelledby="recapTitle">
			<i class="recap-icon fa-solid fa-circle-check"></i>
			<h2 id="recapTitle" class="recap-title">You're booked!</h2>
			<p class="recap-intro"></p>

			<div class="recap-summary">
				<div class="recap-program"></div>
				<div class="recap-row"><i class="fa-regular fa-calendar"></i><span class="recap-date"></span></div>
				<div class="recap-row"><i class="fa-regular fa-clock"></i><span class="recap-time"></span></div>
				<div class="recap-row"><i class="fa-regular fa-user"></i><span class="recap-name"></span></div>
			</div>

			<button type="button" class="recap-close">Got it</button>
		</div>`;

	// text is filled in with textContent so nothing is treated as HTML
	const who = booking.forChild ? `${booking.name}'s` : 'your';
	overlay.querySelector('.recap-intro').textContent = `Here are the details for ${who} free trial class. Scroll down to see what to bring and wear.`;
	overlay.querySelector('.recap-program').textContent = booking.program;
	overlay.querySelector('.recap-date').textContent = booking.date;
	overlay.querySelector('.recap-time').textContent = booking.time;
	overlay.querySelector('.recap-name').textContent = booking.name;

	const close = () => {
		overlay.remove();
		document.body.style.overflow = '';
	};

	overlay.querySelector('.recap-close').onclick = close;
	overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
	document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

	document.body.appendChild(overlay);
	document.body.style.overflow = 'hidden';
}