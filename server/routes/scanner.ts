import { Router, Request, Response } from 'express';
import { runPublicScan } from '../services/monitor.js';
import { scanRateLimit } from '../middleware/rateLimit.js';

const router = Router();

router.post('/', scanRateLimit, async (req: Request, res: Response) => {
  const { url } = req.body;

  if (!url || typeof url !== 'string' || url.trim().length < 4) {
    return res.status(400).json({ error: 'Please provide a valid website URL' });
  }

  try {
    const result = await runPublicScan(url.trim());
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Scan failed' });
  }
});

export default router;
