import type { Request, Response } from 'express';

export default async function handler(req: Request, res: Response): Promise<void> {
  const rawUrl = (req.query.url as string) || '';

  if (!rawUrl || (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://'))) {
    res.status(400).send('URL de imagem inválida');
    return;
  }

  try {
    const imageRes = await fetch(rawUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
      },
    });

    if (!imageRes.ok) {
      res.status(imageRes.status).send('Erro ao carregar imagem remota');
      return;
    }

    const contentType = imageRes.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await imageRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.send(buffer);
  } catch (err: any) {
    res.status(500).send('Erro ao repassar avatar');
  }
}
