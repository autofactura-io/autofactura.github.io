(() => {
    const href = document.currentScript.dataset.stylesheet;
    const pending = new Map();
    let host;
    let timer;

    function update() {
        const seed = xo.stores.seed?.document;
        for (const [request, target] of pending) {
            if (target === seed) continue;
            request.trackers.delete(host);
            pending.delete(request);
        }
        if (pending.size) return;
        clearTimeout(timer);
        timer = undefined;
        host?.remove();
        host = undefined;
    }

    function finish(request) {
        if (!pending.delete(request)) return;
        request.trackers.delete(host);
        update();
    }

    xo.listener.on('beforeFetch', function ({ request, target }) {
        if (!href || !document.body || !target || target !== xo.stores.seed?.document || pending.has(request)) return;

        pending.set(request, target);
        const cleanup = () => finish(request);
        void request.fetching?.then(cleanup, cleanup);
        if (host) request.trackers.add(host);
        if (host || timer !== undefined) return;

        timer = setTimeout(async () => {
            timer = undefined;
            update();
            if (!pending.size) return;

            const container = document.createElement('div');
            container.className = 'xo-seed-loading';
            const mount = container.appendChild(document.createElement('div'));
            host = document.body.appendChild(container);
            for (const tracked of pending.keys()) tracked.trackers.add(container);
            try {
                await xo.xml.createDocument('<loading/>').render({ href, target: mount });
            } catch (error) {
                for (const tracked of pending.keys()) tracked.trackers.delete(container);
                container.remove();
                if (host === container) host = undefined;
                console.error('Autofactura loading:', error);
            }
        }, 150);
    });

    xo.listener.on(['success', 'failure', 'abort'], ({ request }) => finish(request));
    xo.listener.on(['hashchange', 'popstate', 'beforeRender'], () => {
        if (pending.size) update();
    });
})();
