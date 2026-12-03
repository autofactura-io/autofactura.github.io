(() => {
    const pageSize = 50;
    const historicalSalesAccess = 'historica_ventas';
    const historicalSalesRoute = '#ventas';

    function isHistoricalSalesOnly() {
        return xo.session.autofactura_access === historicalSalesAccess
            && xo.session.autofactura_access_user === xo.session.user_login;
    }

    function openHistoricalSales() {
        if (!isHistoricalSalesOnly()) return;
        const view = location.hash.split('?')[0];
        if (![historicalSalesRoute, '#login', '#logout'].includes(view)) {
            location.replace(historicalSalesRoute);
        }
    }

    function clearHistoricalSalesProfile() {
        delete xo.session.autofactura_access;
        delete xo.session.autofactura_access_user;
    }

    window.addEventListener('login', ({ detail }) => {
        const response = detail?.response;
        if (!response?.ok || !response.url) return;
        const endpoint = new URL(response.url);
        if (endpoint.origin !== 'https://server.autofactura.io' || endpoint.pathname !== '/login.asp') return;
        const user = detail.return_value?.user_login;
        if (!user || user !== xo.session.user_login || detail.return_value.autofactura_access !== historicalSalesAccess) {
            clearHistoricalSalesProfile();
            return;
        }
        xo.session.autofactura_access = historicalSalesAccess;
        xo.session.autofactura_access_user = user;
        window.setTimeout(openHistoricalSales, 0);
    });

    window.addEventListener('logout', clearHistoricalSalesProfile);
    window.addEventListener('hashchange', openHistoricalSales);
    const metadata = 'http://panax.io/metadata';
    const fields = ['tenant', 'sucursal', 'desde', 'hasta', 'estado', 'agrupacion', 'informe', 'borrados'];
    const routes = { ventas: '#ventas', facturas: '#consulta_facturas' };
    const pending = new WeakSet();
    const salesRequests = new WeakMap();
    const reportRequests = new WeakSet();
    const monthToasts = new WeakMap();
    const monthlyReports = new WeakMap();
    const monthKey = (profile, filters) => JSON.stringify([profile, ...fields.map(name => filters[name] ?? '')]);

    xo.listener.on('beforeFetch', ({ request, target }) => {
        const toast = monthToasts.get(target);
        if (!toast) return;
        request.trackers.add(toast.element);
        const detach = () => request.trackers.delete(toast.element);
        void request.fetching?.then(detach, detach);
    });

    const salesProfile = () => (isHistoricalSalesOnly() ? 'historica:' : 'general:') + String(xo.session.user_login ?? '').trim().toLowerCase();

    function storeFor(root) {
        const route = root?.localName === 'reporte' && routes[root.getAttribute('modulo')];
        if (!route) return;
        const store = xo.stores[route];
        if (store?.document?.documentElement === root) return store;
    }

    function readFilters(node) {
        return Object.fromEntries(fields.filter(name => node.hasAttribute(name))
            .map(name => [name, node.getAttribute(name).trim()]));
    }

    function queryXml(filters) {
        const query = xo.xml.createDocument('<query/>').documentElement;
        for (const [key, value] of Object.entries(filters)) {
            if (value) query.setAttribute(key, value);
        }
        return new XMLSerializer().serializeToString(query);
    }

    async function request(from, filters, page, trackerOwner) {
        const params = new URLSearchParams({ FROM: from, '@xml': queryXml(filters) });
        const headers = new Headers({ Accept: 'application/xml, text/xml' });
        if (page) {
            headers.set('X-Page-Size', pageSize);
            headers.set('X-Page-Index', page);
        }
        const context = xo.xml.createDocument('<model/>');
        reportRequests.add(context);
        const toast = trackerOwner && autofactura.createRequestToast('Cargando mes…');
        if (toast) {
            trackerOwner.toast = toast;
            monthToasts.set(context, toast);
        }
        try {
            return (await xo.server.request.call(context, params, headers, { cache: 'no-store' }))?.documentElement;
        } finally {
            if (toast) {
                monthToasts.delete(context);
                toast.dismiss();
            }
        }
    }

    function applyReport(root, report, filters, draftDates) {
        const draft = root.querySelector('filtros');
        root.querySelector('model, ventas, ventas-historica')?.remove();
        root.appendChild(report);
        for (const name of fields) root.setAttribute(name, filters[name] ?? '');
        for (const date of ['desde', 'hasta']) {
            const effective = report.getAttribute(date);
            if (!effective) continue;
            root.setAttribute(date, effective);
            if (draft.getAttribute(date) === draftDates[date]) draft.setAttribute(date, effective);
        }
        root.removeAttribute('error');
    }

    async function search(store, page, filters, changeMonth = false) {
        if (xo.stores.active !== store) return;
        const model = store.document;
        const root = model.documentElement;
        const draft = root.querySelector('filtros');
        const isVentas = root.getAttribute('modulo') === 'ventas';
        const historicalSalesOnly = isHistoricalSalesOnly();
        if (!isVentas && (historicalSalesOnly || pending.has(store))) return;
        if (historicalSalesOnly) {
            filters = { ...filters, tenant: 'historica', informe: filters.informe === 'conciliacion' ? 'conciliacion' : 'diario' };
        }
        if (filters.desde && filters.hasta && filters.desde > filters.hasta) {
            root.setAttribute('error', 'La fecha inicial debe ser anterior o igual a la final.');
            return store.render();
        }
        const profile = salesProfile();
        const key = monthKey(profile, filters);
        if (isVentas && pending.has(store) && salesRequests.get(store)?.key === key) return;
        const searchToken = { key };
        if (isVentas) {
            salesRequests.get(store)?.toast?.dismiss();
            salesRequests.set(store, searchToken);
        }
        const current = () => store.document === model && salesProfile() === profile &&
            (!isVentas || salesRequests.get(store) === searchToken);
        const draftDates = { desde: draft.getAttribute('desde'), hasta: draft.getAttribute('hasta') };
        const cached = changeMonth && monthlyReports.get(model)?.get(key);
        if (cached) {
            pending.delete(store);
            root.removeAttribute('consultando');
            root.removeAttribute('mes-cargando');
            applyReport(root, cached.cloneNode(true), filters, draftDates);
            return store.render();
        }
        pending.add(store);
        root.setAttribute('consultando', 'true');
        let queryingSales = false;
        try {
            if (changeMonth) {
                root.setAttribute('mes-cargando', filters.desde.slice(0, 7));
                await store.render();
                if (!current()) return;
            } else {
                root.removeAttribute('mes-cargando');
            }
            const mode = profile;
            if (root.getAttribute('catalogo-modo') !== mode || !root.querySelector('catalogo')) {
                const endpoint = historicalSalesOnly ? 'autofactura.portalVentasHistoricaCatalogo' : 'autofactura.portalTickets';
                const catalog = await request(endpoint, { catalogo: 'filtros' }, historicalSalesOnly ? undefined : 1);
                if (!current()) return;
                if (catalog?.localName !== 'catalogo') throw new Error('Catálogo no disponible.');
                root.querySelector('catalogo')?.remove();
                root.appendChild(model.importNode(catalog, true));
                root.setAttribute('catalogo-modo', mode);
                if (isVentas && !filters.tenant && catalog.querySelector('cliente[id="historica"]')) {
                    filters = { ...filters, tenant: 'historica' };
                    if (!draft.getAttribute('tenant')) draft.setAttribute('tenant', 'historica');
                }
            }
            if (historicalSalesOnly) {
                draft.setAttribute('tenant', filters.tenant);
                draft.setAttribute('informe', filters.informe);
            }
            const historicalSales = isVentas && filters.tenant === 'historica' && filters.informe !== 'resumen';
            const query = { ...filters };
            if (isVentas) query.periodo = 'mes';
            else if (!filters.desde && !filters.hasta) query.periodo = 'actual';
            if (!isVentas) query.order_by = '[@tkt]';
            queryingSales = isVentas;
            if (!historicalSales) {
                delete query.informe;
                delete query.borrados;
            }
            const endpoint = historicalSales ? 'autofactura.portalVentasHistorica'
                : isVentas ? 'autofactura.portalVentas' : 'autofactura.portalTickets';
            const result = await request(endpoint, query, !isVentas || historicalSales ? page : undefined, changeMonth ? searchToken : undefined);
            const resultTag = historicalSales ? 'ventas-historica' : isVentas ? 'ventas' : 'model';
            if (result?.localName !== resultTag || (!isVentas && Number(result.getAttributeNS(metadata, 'pageIndex')) !== page)) {
                throw new Error('La respuesta de la consulta no coincide.');
            }
            if (!current()) return;
            const report = model.importNode(result, true);
            if (isVentas) {
                const desde = report.getAttribute('desde');
                const hasta = report.getAttribute('hasta');
                if (!desde || !hasta || (filters.desde && filters.desde !== desde) || (filters.hasta && filters.hasta !== hasta)) {
                    throw new Error('El periodo de ventas recibido no coincide con el mes solicitado.');
                }
                filters = { ...filters, desde, hasta };
                report.removeAttributeNS('http://autofactura.io/filters', 'open');
                prepareSalesDays(report, filters, historicalSales);
            }
            if (historicalSales) {
                const periods = report.querySelector(':scope > periodos');
                root.querySelector('periodos')?.remove();
                if (periods) root.appendChild(periods);

                if (!monthlyReports.has(model)) monthlyReports.set(model, new Map());
                const cache = monthlyReports.get(model);
                const reportKey = monthKey(profile, filters);
                cache.delete(reportKey);
                cache.set(reportKey, report.cloneNode(true));
                if (cache.size > 24) cache.delete(cache.keys().next().value);
            }
            applyReport(root, report, filters, draftDates);
        } catch (error) {
            if (!current()) return;
            const salesUnavailable = queryingSales && Number(error?.status) === 404;
            const message = isVentas ? 'No se pudieron consultar las ventas. Vuelve a intentarlo.' : 'No se pudieron consultar los tickets. Vuelve a intentarlo.';
            root.setAttribute('error', salesUnavailable ? 'La consulta de ventas todavía no está disponible en el servidor.' : message);
            console.error('Autofactura:', error?.message || error?.status);
        } finally {
            if (!isVentas || salesRequests.get(store) === searchToken) {
                pending.delete(store);
                root.removeAttribute('consultando');
                root.removeAttribute('mes-cargando');
                if (xo.stores.active === store && store.document === model) await store.render();
            }
        }
    }

    function loadReport() {
        const store = xo.stores.active;
        const root = store?.document?.documentElement;
        const draft = root?.localName === 'reporte' && root.querySelector('filtros');
        const user = String(xo.session.user_login ?? '').trim().toLowerCase();
        if (!draft || !user || (isHistoricalSalesOnly() && root.getAttribute('modulo') !== 'ventas') || pending.has(store) || user === 'mayorga' || root.hasAttribute('error') || root.querySelector('model, ventas, ventas-historica')) return;
        void search(store, 1, readFilters(draft));
    }

    // A report already mounted by a different access profile must be reloaded.
    xo.listener.on('beforeRender::#ventas', function ({ document }) {
        const root = document?.documentElement;
        if (root?.localName !== 'reporte') return;
        const profile = salesProfile();
        if (root.getAttribute('perfil-ventas') !== profile) {
            root.setAttribute('perfil-ventas', profile);
            monthlyReports.delete(document);
            root.removeAttribute('mes-cargando');
            root.querySelector('catalogo')?.remove();
            root.querySelector('model, ventas, ventas-historica')?.remove();
            root.removeAttribute('error');
        }
    });

    // A cached report template may still request initialization explicitly.
    autofactura.operacion = { mount: loadReport };
    xo.listener.on('render', loadReport);
    xo.listener.on('portal:abrirFiltros', function ({ target }) {
        const root = target.closest('#portal-operacion')?.scope;
        if (storeFor(root) !== xo.stores.active) return;
        document.getElementById(`portal-${root.getAttribute('modulo')}-filters`)?.requestFiltersOpen(true);
    });
    xo.listener.on('portal:consultar', function ({ target }) {
        const draft = target.scope;
        const store = draft?.localName === 'filtros' && storeFor(draft.parentNode);
        if (store) return search(store, 1, readFilters(draft));
    });
    xo.listener.on('portal:actualizarVentas', async function ({ target }) {
        if (!target?.matches?.('px-refresh#ventas-refresh')) return;
        const root = xo.stores.active?.document?.documentElement;
        const store = storeFor(root);
        const draft = root?.querySelector('filtros');
        if (!store || root.getAttribute('modulo') !== 'ventas' || !draft || pending.has(store)) return;
        target.setAttribute('aria-busy', 'true');
        try {
            await search(store, 1, readFilters(draft));
        } finally {
            target.removeAttribute('aria-busy');
        }
    });
    xo.listener.on('portal:pagina', function ({ target }) {
        const root = target.closest('#portal-operacion')?.scope;
        const store = storeFor(root);
        const page = Number(target.dataset.portalPage);
        if (store && Number.isInteger(page) && page > 0) return search(store, page, readFilters(root));
    });
    function historicalStore(root) {
        const store = storeFor(root);
        if (store && store === xo.stores.active && root.querySelector('ventas-historica')) return store;
    }

    xo.listener.on('portal:informe', function ({ target }) {
        const store = xo.stores.active;
        const root = store?.document?.documentElement;
        if (!target?.matches('#shell button[data-portal-report]') || storeFor(root) !== store ||
            root?.getAttribute('modulo') !== 'ventas' ||
            !root.querySelector('catalogo > cliente[id="historica"]')) return;
        const informe = target.dataset.portalReport;
        if (![...root.querySelectorAll('formatos > formato')].some(format => format.getAttribute('id') === informe)) return;

        const draft = root.querySelector('filtros');
        const filters = readFilters(root);
        const sucursal = filters.tenant === 'historica' ? filters.sucursal : '';
        const next = { ...readFilters(draft), desde: '', hasta: '', ...filters, tenant: 'historica', sucursal, informe };
        for (const name of fields) {
            if (name in next && draft.getAttribute(name) !== next[name]) draft.setAttribute(name, next[name]);
        }
        return search(store, 1, next);
    });

    xo.listener.on('portal:cotejarDia', function ({ target }) {
        const root = target.closest('#portal-operacion')?.scope;
        const store = historicalStore(root);
        const report = root?.querySelector('ventas-historica');
        const fecha = target.dataset.cotejoFecha;
        const dia = [...(report?.querySelectorAll(':scope > dia') ?? [])].find(day => day.getAttribute('fecha') === fecha);
        const cuts = report?.querySelectorAll(':scope > corte');
        const sucursal = report?.getAttribute('sucursalCotejo') ||
            (cuts?.length === 1 ? cuts[0].getAttribute('sucursal') : '');
        const dialog = target.closest('.historica')?.querySelector('.historica-confirmar-cotejo');
        if (!store || !dia || !sucursal || !dialog || dialog.open) return;

        const candidates = [["efectivo","Efectivo después del rasurado"],["tarjeta","Tarjeta"],["propina","Propina"],["rasurado","Rasurado según respaldos"]];
        const amounts = candidates.flatMap(([field, label]) => {
            const value = dia.getAttribute(field);
            if (!value || dia.hasAttribute(field + 'Referencia') || dia.hasAttribute(field + 'Excel') ||
                field === 'rasurado' && dia.getAttribute('rasuradoFuente') !== 'respaldos') return [];
            return [{ field, label, value }];
        });
        if (!amounts.length) return;

        const format = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
        const list = dialog.querySelector('dl');
        const error = dialog.querySelector('[role="alert"]');
        const form = dialog.querySelector('form');
        const canConfirm = form.dataset.puedeCotejar === '1';
        let remaining = amounts;
        let saving = false;
        let saved = false;

        function showAmounts() {
            list.replaceChildren();
            for (const { field, label, value } of remaining) {
                const row = document.createElement('div');
                const name = document.createElement('dt');
                const amount = document.createElement('dd');
                name.textContent = label;
                amount.className = 'd-flex flex-wrap align-items-center justify-content-between gap-2 mb-3';
                const money = document.createElement('span');
                money.textContent = format.format(Number(value));
                amount.append(money);
                if (canConfirm) {
                    const button = document.createElement('button');
                    button.type = 'submit';
                    button.name = 'campo';
                    button.value = field;
                    button.className = 'btn btn-sm btn-outline-primary';
                    button.textContent = 'Confirmar';
                    button.setAttribute('aria-label', 'Confirmar ' + label);
                    amount.append(button);
                }
                row.append(name, amount);
                list.append(row);
            }
        }

        showAmounts();
        dialog.querySelector('[data-cotejo-dia]').textContent = sucursal + ' · ' + fecha;
        error.textContent = '';
        dialog.oncancel = event => {
            if (saving) event.preventDefault();
        };
        dialog.onclose = () => {
            if (saved && store === xo.stores.active && report === root.querySelector('ventas-historica')) {
                void search(store, 1, readFilters(root));
            }
        };
        form.onsubmit = async event => {
            event.preventDefault();
            if (!canConfirm || saving || store !== xo.stores.active ||
                report !== root.querySelector('ventas-historica')) return;

            const submitter = event.submitter;
            const field = submitter?.name === 'campo' ? submitter.value : '';
            const selected = field ? remaining.filter(item => item.field === field) : remaining;
            if (!selected.length || (!field && submitter?.value !== 'todos')) return;

            saving = true;
            error.textContent = '';
            const buttons = [...form.querySelectorAll('button')];
            buttons.forEach(button => { button.disabled = true; });
            try {
                const query = xo.xml.createDocument('<query/>').documentElement;
                query.setAttribute('fecha', fecha);
                query.setAttribute('sucursal', sucursal);
                query.setAttribute('informe', report.getAttribute('informe'));
                query.setAttribute('modo', field ? 'individual' : 'todos');
                for (const { field, value } of selected) {
                    const item = query.ownerDocument.createElement('campo');
                    item.setAttribute('campo', field);
                    item.setAttribute('importe', value);
                    query.appendChild(item);
                }
                const payload = new XMLSerializer().serializeToString(query);
                const result = await xo.server.guardarCotejo(new File([payload], '@xml', { type: 'text/xml' }));
                if (result?.documentElement?.localName !== 'cotejo' ||
                    result.documentElement.getAttribute('fecha') !== fecha ||
                    result.documentElement.getAttribute('sucursal') !== sucursal) {
                    throw new Error('El servidor no confirmó el cotejo.');
                }
                saved = true;
                monthlyReports.delete(store.document);
                remaining = remaining.filter(item => !selected.includes(item));
                if (remaining.length) {
                    showAmounts();
                    list.querySelector('button')?.focus();
                } else {
                    dialog.close();
                }
            } catch (failure) {
                error.textContent = 'No se pudo confirmar el cotejo. Actualiza el reporte y vuelve a intentarlo.';
                console.error('Autofactura cotejo:', failure?.status || failure?.message);
            } finally {
                saving = false;
                buttons.forEach(button => { button.disabled = false; });
            }
        };
        dialog.showModal();
    });

    xo.listener.on('portal:mes', function ({ target }) {
        const root = target.closest('.historica-meses')?.scope;
        const store = historicalStore(root);
        if (!store) return;
        const month = [...root.querySelectorAll('periodos > mes')]
            .find(item => item.getAttribute('id') === target.dataset.portalMonth);
        if (!month) return;
        const desde = month.getAttribute('desde');
        const hasta = month.getAttribute('hasta');
        const draft = root.querySelector('filtros');
        draft.setAttribute('desde', desde);
        draft.setAttribute('hasta', hasta);
        return search(store, 1, { ...readFilters(root), desde, hasta }, true);
    });

    xo.listener.on('portal:cambiarMes', function ({ target }) {
        const draft = target.closest('#portal-operacion-filtros')?.scope;
        if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(target.value) || draft?.parentNode?.getAttribute('modulo') !== 'ventas') return;
        draft.setAttribute('desde', target.value + '-01');
        draft.setAttribute('hasta', '');
    });

    function dayPage(detail, page) {
        const model = detail.ownerDocument;
        const slot = model.createElement('pagina');
        slot.setAttribute('indice', page);
        const url = detail.getAttribute('fuente');
        const args = new URLSearchParams(url.slice(url.indexOf('?') + 1));
        args.set('^X-Page-Index', page);
        // Literal double hyphens cannot be serialized inside an XML comment.
        slot.appendChild(model.createComment(url.split('?')[0] + '?' + args.toString().replace(/-/g, '%2D')));
        detail.appendChild(slot);
        return slot;
    }

    function prepareSalesDays(report, filters, historical) {
        // Older servers may include the first ticket page with the monthly totals.
        if (historical) report.querySelector(':scope > detalle')?.remove();
        else if (filters.agrupacion !== 'dia') return;
        for (const day of report.querySelectorAll(historical ? ':scope > dia' : ':scope > grupo')) {
            if (day.getAttribute('tieneDetalle') === '0') continue;
            const date = day.getAttribute(historical ? 'fecha' : 'nombre');
            if (!date || date < filters.desde || date > filters.hasta) continue;
            const query = historical
                ? { tenant: filters.tenant, sucursal: filters.sucursal, informe: filters.informe, borrados: filters.borrados }
                : { tenant: filters.tenant, sucursal: filters.sucursal, order_by: '[@tkt]' };
            const args = new URLSearchParams({ '@xml': queryXml({ ...query, desde: date, hasta: date }), '^X-Page-Size': pageSize });
            const detail = report.ownerDocument.createElement('detalle-dia');
            detail.setAttribute('fecha', date);
            detail.setAttribute('fuente', (historical ? '#ventas-dia-historica?' : '#ventas-dia-tickets?') + args);
            day.appendChild(detail);
            dayPage(detail, 1);
        }
    }

    xo.listener.on('portal:dia', async function ({ target }) {
        const root = target.closest('#portal-operacion')?.scope;
        const store = storeFor(root);
        if (!store || store !== xo.stores.active || pending.has(store)) return;
        const detail = [...root.querySelectorAll('dia > detalle-dia, grupo > detalle-dia')]
            .find(item => item.getAttribute('fecha') === target.dataset.portalDay);
        if (!detail) return;
        if (detail.hasAttribute('abierto') && !target.dataset.portalPage) {
            detail.removeAttribute('abierto');
            return store.render();
        }
        const date = detail.getAttribute('fecha');
        const page = Number(target.dataset.portalPage || detail.getAttribute('pagina') || 1);
        if (!Number.isInteger(page) || page < 1 || page > Number(detail.getAttribute('paginas') || 1)) return;
        detail.setAttribute('abierto', 'true');
        detail.setAttribute('pagina', page);
        const slot = [...detail.children].find(child => Number(child.getAttribute('indice')) === page) || dayPage(detail, page);
        const marker = [...slot.childNodes].find(node => node.nodeType === Node.COMMENT_NODE);
        if (!marker || slot.hasAttribute('consultando')) return store.render();
        const model = store.document;
        const searchToken = salesRequests.get(store);
        const current = () => store.document === model && root.contains(detail) && salesRequests.get(store) === searchToken;
        slot.removeAttribute('error');
        slot.setAttribute('consultando', 'true');
        let toast;
        try {
            await store.render();
            if (!current() || xo.stores.active !== store) return;
            toast = autofactura.createRequestToast('Consultando día…');
            const tracker = [...document.querySelectorAll('.portal-continuation-loading')]
                .find(element => element.dataset.portalDay === date);
            await xo.loadContinuation(marker, xml => {
                const result = xml.documentElement;
                const historical = detail.parentNode.localName === 'dia';
                const dayDetail = historical ? result.querySelector(':scope > detalle') : result;
                const pageNumber = historical ? dayDetail?.getAttribute('pagina') : result.getAttributeNS(metadata, 'pageIndex');
                if (!current() || result.localName !== (historical ? 'ventas-historica' : 'model') ||
                    result.getAttribute('desde') !== date || result.getAttribute('hasta') !== date || Number(pageNumber) !== page) {
                    throw new Error('La respuesta del detalle no coincide con el día o la página solicitados.');
                }
                const pages = historical ? Number(dayDetail.getAttribute('paginas')) :
                    Math.ceil(Number(result.getAttributeNS(metadata, 'totalCount')) / Number(result.getAttributeNS(metadata, 'pageSize')));
                if (!Number.isSafeInteger(pages) || pages < 0) throw new Error('Paginación inválida.');
                detail.setAttribute('paginas', Math.max(1, pages));
                const projection = model.createElement('pagina');
                projection.setAttribute('indice', page);
                const payload = model.importNode(dayDetail, true);
                if (historical) {
                    payload.setAttribute('mostrarBorrados', result.getAttribute('mostrarBorrados') || '');
                    const compare = result.querySelector(':scope > corte[comparado="1"]');
                    payload.setAttribute('comparado', compare ? '1' : '0');
                }
                projection.appendChild(payload);
                return projection;
            }, { merge: true, trackers: [tracker, toast.element].filter(Boolean) });
        } catch (error) {
            if (current()) slot.setAttribute('error', 'No se pudo consultar el detalle de este día.');
            console.error('Autofactura:', error?.message || error?.status);
        } finally {
            toast?.dismiss();
            slot.removeAttribute('consultando');
            if (current() && xo.stores.active === store) await store.render();
        }
    });

    xo.listener.on(fields.map(name => 'change::@' + name), function () {
        const draft = this.ownerElement;
        const store = draft?.localName === 'filtros' && storeFor(draft.parentNode);
        if (!store) return;
        this.inert = true;
        if (this.localName === 'tenant') draft.setAttribute('sucursal', '');
        else if (this.localName !== 'informe') return;
        const form = document.getElementById('portal-operacion-filtros');
        if (xo.stores.active === store && form?.scope === draft) void form.closest('.portal-filter-section')?.render();
    });
    xo.listener.on('failure', function ({ request, response, statusCodes }) {
        if (response?.status === 404 && reportRequests.has(request?.target)) statusCodes.ignored.push(404);
    }, { priority: 1 });
})();
