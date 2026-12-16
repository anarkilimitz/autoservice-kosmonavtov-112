import { FormValidator } from './validator.js';

export function initForm() {
	const form = document.querySelector('#contactForm');
	if (!form) return;

	const btn = form.querySelector('button[type="submit"]');
	if (!btn) return;

	const btnTextEl = btn.querySelector('.btn-text');
	const defaultBtnText = btnTextEl ? btnTextEl.textContent : btn.textContent;

	// валидация
	const validator = new FormValidator(form, {
		firstName: [
			{
				validator: (v) => /^[a-zA-Zа-яА-ЯёЁ-]+$/.test(v),
				message: 'Только буквы без пробелов',
			},
			{
				validator: (v) => v.length >= 2,
				message: 'Минимум 2 символа',
			},
		],

		phone: [
			{
				validator: (v) => {
					const onlyDigits = v.replace(/\D/g, '');
					return onlyDigits.length >= 11;
				},
				message: 'Введите корректный номер',
			},
		],

		message: [
			{
				validator: (v) => v.length >= 10,
				message: 'Минимум 10 символов',
			},
		],

		agree: [
			{
				validator: (v) => v === true,
				message: 'Необходимо согласие',
			},
		],
	});

	// отправка формы
	form.addEventListener('submit', async (e) => {
		e.preventDefault();

		if (!validator.validateForm()) return;

		// Визуальное состояние загрузки
		btn.classList.add('loading');
		btn.disabled = true;
		btnTextEl.textContent = 'Отправка...';

		try {
			// Получение reCAPTCHA v3 token
			const recaptchaToken = await new Promise((resolve, reject) => {
				let attempts = 0;

				const waitForRecaptcha = () => {
					if (window.grecaptcha?.ready) {
						window.grecaptcha.ready(async () => {
							try {
								const token = await window.grecaptcha.execute(
									'6LfkHkkuAAAAANxnckbJdcDi83DH7vrNW-IoTEK7',
									{ action: 'contact_form' }
								);

								resolve(token);
							} catch (error) {
								reject(error);
							}
						});

						return;
					}

					if (attempts >= 50) {
						reject(new Error('Не удалось загрузить защиту reCAPTCHA'));
						return;
					}

					attempts++;
					setTimeout(waitForRecaptcha, 100);
				};

				waitForRecaptcha();
			});

			if (!recaptchaToken) {
				throw new Error('Не удалось проверить reCAPTCHA');
			}

			// Сбор данных формы
			const formData = new FormData(form);
			formData.append('recaptchaToken', recaptchaToken);

			// Отправка на сервер
			const response = await fetch('mail.php', {
				method: 'POST',
				body: formData,
			});

			const result = await response.json();

			if (response.ok && result.status === 'success') {
				btnTextEl.textContent = 'Отправлено!';
				form.reset();
				validator.reset();

				setTimeout(() => {
					btn.classList.remove('loading');
					btn.disabled = false;
					btnTextEl.textContent = defaultBtnText;
				}, 3000);
			} else {
				throw new Error(result.message || 'Ошибка сервера');
			}
		} catch (error) {
			console.error(error);
			btnTextEl.textContent = 'Ошибка!';
			btn.style.backgroundColor = '#ff4d4d';

			setTimeout(() => {
				btn.classList.remove('loading');
				btn.disabled = false;
				btn.style.backgroundColor = '';
				btnTextEl.textContent = defaultBtnText;
			}, 2000);
		}
	});
}
