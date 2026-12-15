const autofactura = {};

autofactura.createRequestToast = function (message) {
    let container = document.getElementById('autofactura-request-toasts');
    if (!container) {
        container = document.createElement('div');
        container.id = 'autofactura-request-toasts';
        container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast show autofactura-request-toast';
    toast.setAttribute('role', 'status');
    const body = document.createElement('div');
    body.className = 'toast-body';
    body.textContent = message;
    toast.append(body);
    container.append(toast);

    const belowViewport = () => {
        const restingTop = container.getBoundingClientRect().top + toast.offsetTop;
        return "translateY(" + (window.innerHeight - restingTop + 1) + "px)";
    };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const enter = reducedMotion.matches ? null : toast.animate(
        [{ opacity: 0.45, transform: belowViewport() }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 260, easing: 'ease-out' }
    );
    let dismissing = false;

    return {
        element: toast,
        dismiss() {
            if (dismissing) return;
            dismissing = true;
            if (reducedMotion.matches) {
                enter?.cancel();
                toast.remove();
                return;
            }
            const { opacity, transform } = getComputedStyle(toast);
            enter?.cancel();
            const exit = toast.animate(
                [{ opacity, transform }, { opacity: 0.45, transform: belowViewport() }],
                { duration: 220, easing: 'ease-in', fill: 'forwards' }
            );
            exit.onfinish = () => toast.remove();
        }
    };
};

async function updateTunnel() {
	 try {
			let gist = xover.manifest.session.gist;
			if (!gist) return;
			await fetch(gist)
				 .then(res => res.text())
				 .then(gist => {
						gist = xover.json.tryParse(gist);
						xover.session.server = gist["tunnel"] || gist;
				 })
			if (!xover.session.server) xover.session.server = prompt("Proporcione la dirección del túnel")
	 } catch (e) {
			console.error(e)
	 }
}


let currentCalendarFinish = null;

function openCalendar({ label, defaultDate, maxDate }) {
	 return new Promise(resolve => {
			let modal = top.document.querySelector('#calendarModal');
			let labelEl = modal.querySelector('label');
			let input = modal.querySelector('#rangePicker');
			let btnClear = modal.querySelector('#btnCalendarClear');
			let btnClose = modal.querySelector('#btnCalendarClose');

			labelEl.innerText = label || 'Filtrar por rango';

			// Limpiar estado previo
			rangeSeparator = " al ";
			input.value = '';
			if (input._flatpickr) {
				 input._flatpickr.destroy();
			}

			let finished = false;
			function finish(value) {
				 if (finished) return;
				 finished = true;

				 if (input._flatpickr) {
						input._flatpickr.destroy();
				 }

				 modal.style.display = 'none';
				 currentCalendarFinish = null;
				 resolve(value || {});
			}

			const fp = flatpickr(input, {
				 mode: "range",
				 dateFormat: "Y-m-d",
				 rangeSeparator,
				 defaultDate,
				 maxDate,

				 onClose(selectedDates, dateStr, instance) {
						if (window.event?.target?.closest?.('#btnCalendarClear, #btnCalendarClose')) return;
						// Solo cuando hay dos fechas cerramos y resolvemos
						if (selectedDates.length === 2) {
							 selectedDates = selectedDates.map(item => instance.formatDate(item, "Y-m-d"));
							 let [from, to] = selectedDates;
							 finish({
									selectedDates,
									dateStr,
									from,
									to
							 });
						}
						// Si se cierra sin rango completo, no cerramos el modal ni resolvemos
				 }
			});

			currentCalendarFinish = finish;

			// Borrar limpia el rango; cerrar conserva la selección anterior.
			if (btnClear) {
				 btnClear.onclick = function () {
					  fp.clear();
					  finish({ from: '', to: '' });
				 };
			}

			if (btnClose) {
				 btnClose.onclick = function () {
						finish({ cancelled: true });
				 };
			}

			modal.style.display = 'block';
			fp.open();
	 });
}

function closeCalendar() {
	 if (typeof currentCalendarFinish === 'function') {
			currentCalendarFinish({ cancelled: true });
	 } else {
			let modal = top.document.querySelector('#calendarModal');
			if (modal) modal.style.display = 'none';
	 }
}
