import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  activateOnServer,
  disconnectOnServer,
  generatePosBatchOnServer,
  purchaseOnServer,
  readVouchers,
} from './server/voucherStore.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'mashanet-portal' });
  });

  app.get('/api/vouchers', (_req, res) => {
    const vouchers = readVouchers();
    res.json({ vouchers });
  });

  app.post('/api/vouchers/activate', (req, res) => {
    const { codeOrPayload, device } = req.body ?? {};
    if (typeof codeOrPayload !== 'string' || !device || typeof device.deviceId !== 'string') {
      res.status(400).json({
        ok: false,
        errorCode: 'INVALID_CODE',
        message: 'بيانات الطلب غير مكتملة.',
        vouchers: readVouchers(),
      });
      return;
    }

    const result = activateOnServer(codeOrPayload, device);
    res.status(result.ok ? 200 : 409).json(result);
  });

  app.post('/api/vouchers/disconnect', (req, res) => {
    const { deviceId } = req.body ?? {};
    if (typeof deviceId !== 'string') {
      res.status(400).json({ error: 'deviceId required' });
      return;
    }
    const vouchers = disconnectOnServer(deviceId);
    res.json({ ok: true, vouchers });
  });

  app.post('/api/vouchers/purchase', (req, res) => {
    const { pkg, city, wallet, activateNow, recipientPhone, device } = req.body ?? {};
    if (!pkg || !city || !wallet || !device?.deviceId) {
      res.status(400).json({ error: 'Invalid purchase payload' });
      return;
    }
    const result = purchaseOnServer({
      pkg,
      city,
      wallet,
      activateNow: Boolean(activateNow),
      recipientPhone,
      device,
    });
    res.status(201).json(result);
  });

  app.post('/api/vouchers/pos-batch', (req, res) => {
    const { outlet, pkg, count } = req.body ?? {};
    if (!outlet || !pkg || typeof count !== 'number') {
      res.status(400).json({ error: 'Invalid POS batch payload' });
      return;
    }
    const result = generatePosBatchOnServer({ outlet, pkg, count });
    res.status(201).json(result);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MashaNet server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MashaNet server:', err);
  process.exit(1);
});
