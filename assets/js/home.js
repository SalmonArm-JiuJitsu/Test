// Free Trial popup (index.html)
// Anything with data-trial-open opens it. The form sends in the background,
// so people never leave the page.

const TRIAL_ENDPOINT = 'https://formsubmit.co/ajax/5706783fd4c76300c52561682502228e';

document.addEventListener('DOMContentLoaded', () => {
	const dialog = document.getElementById('trialDialog');
	if (!dialog) return;

	const form = document.getElementById('trialForm');
	const done = dialog.querySelector('.trial-dialog-done');
	const error = dialog.querySelector('.trial-dialog-error');
	const submit = form.querySelector('button[type="submit"]');

	function openDialog() {
		form.reset();
		form.hidden = false;
		done.hidden = true;
		error.hidden = true;
		submit.disabled = false;
		submit.textContent = 'Request Free Trial';
		dialog.showModal();
	}

	// Open: hero button, Get Started button, FAQ link
	document.querySelectorAll('[data-trial-open]').forEach(el => {
		el.addEventListener('click', e => {
			e.preventDefault();
			openDialog();
		});
	});

	// Close: X, Done button, click on the dark backdrop (Escape works on its own)
	dialog.querySelectorAll('[data-trial-close]').forEach(btn => {
		btn.addEventListener('click', () => dialog.close());
	});
	dialog.addEventListener('click', e => {
		if (e.target === dialog) dialog.close();
	});

	// Send
	form.addEventListener('submit', async e => {
		e.preventDefault();
		error.hidden = true;
		submit.disabled = true;
		submit.textContent = 'Sending...';

		const data = Object.fromEntries(new FormData(form));

		try {
			const response = await fetch(TRIAL_ENDPOINT, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
				body: JSON.stringify(data)
			});
			const result = await response.json();

			if (!response.ok || String(result.success) !== 'true') {
				throw new Error(result.message || 'Request failed');
			}

			dialog.querySelector('.trial-dialog-name').textContent = data.first_name;
			form.hidden = true;
			done.hidden = false;

			// counts the request as a lead in Google Analytics
			if (typeof gtag === 'function') gtag('event', 'generate_lead', { program: data.program });
		}
		catch (err) {
			console.error(err);
			error.hidden = false;
			submit.disabled = false;
			submit.textContent = 'Request Free Trial';
		}
	});
});