// ==========================================================
// HOME PAGE (index.html)
// Every button or link marked data-trial-open opens the class picker
// from booking.js (choose a program, pick a day, fill in the form).
// ==========================================================

document.addEventListener('DOMContentLoaded', () => {
	document.querySelectorAll('[data-trial-open]').forEach(el => {
		el.addEventListener('click', e => {
			e.preventDefault();
			openClassPicker();
		});
	});
});
