import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { describe, it } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import keepAlive from '../services/keepAlive.js';

const listen = async (server) => {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    return `http://127.0.0.1:${server.address().port}/ping`;
};

describe('keep-alive', () => {
    it('keeps requesting the address until it is stopped', async () => {
        const requests = [];
        const server = createServer((req, res) => {
            requests.push(`${req.method} ${req.url}`);
            res.end('Pong');
        });
        const url = await listen(server);

        const stop = keepAlive(url, { intervalMs: 20 });
        await sleep(300);
        stop();
        await sleep(100); // one request may still be on its way
        const sent = requests.length;
        await sleep(200);
        server.closeAllConnections();
        server.close();

        assert.ok(sent >= 3, `only ${sent} requests`);
        assert.equal(requests.length, sent, 'requests continued after stopping');
        assert.deepEqual([...new Set(requests)], ['GET /ping']);
    });

    it('only warns when the address cannot be reached', async (t) => {
        const warnings = [];
        t.mock.method(console, 'warn', (message) => warnings.push(message));
        const server = createServer();
        const url = await listen(server);
        await new Promise((resolve) => server.close(resolve)); // nothing listens there now

        const stop = keepAlive(url, { intervalMs: 20 });
        await sleep(300);
        stop();

        assert.ok(warnings.length >= 1);
        assert.match(warnings[0], /did not answer/);
    });
});
