import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import OpenAI, { toFile } from 'openai';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);
const maxUploadMb = Number(process.env.MAX_UPLOAD_MB || 15);
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' } }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) return cb(new Error('Dozwolone formaty: JPG, PNG i WEBP.'));
    cb(null, true);
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, configured: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/edit', upload.single('image'), async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: 'Brak klucza API. Skonfiguruj OPENAI_API_KEY w zmiennych środowiskowych serwera.' });
    }
    if (!req.file) return res.status(400).json({ error: 'Dodaj zdjęcie referencyjne.' });

    const {
      collection = 'Strój wieczorowy', cut = 'Sukienka', color = 'Czarny',
      material = 'Satyna', neck = 'V', sleeves = 'Bez rękawów',
      fit = 'Dopasowany', length = 'Midi', view = 'Przód',
      background = 'Zachowaj oryginalne', quality = 'high'
    } = req.body;

    const prompt = `Edytuj dostarczone zdjęcie, wykonując realistyczną wirtualną przymiarkę odzieży.
KOLEKCJA: ${collection}. FASON: ${cut}. KOLOR: ${color}. MATERIAŁ: ${material}.
DEKOLT: ${neck}. RĘKAWY: ${sleeves}. DOPASOWANIE: ${fit}. DŁUGOŚĆ: ${length}. UJĘCIE: ${view}.
TŁO: ${background}. Zmień wyłącznie ubiór zgodnie z konfiguracją. Zachowaj tę samą dorosłą osobę,
jej rozpoznawalną twarz i tożsamość, fryzurę, tatuaże, anatomię, naturalne proporcje, pozycję ciała,
gesty, oświetlenie i perspektywę. Nie zmieniaj kadru ani nie dodawaj innych osób. Jeśli wybrano
zachowanie oryginalnego tła, pozostaw je bez zmian. Ubranie ma być kompletne, nieprzezroczyste,
estetyczne i realistycznie dopasowane, z wiarygodną fakturą wskazanego materiału. Zachowaj
fotograficzny, studyjny charakter zdjęcia. Nie twórz kolażu ani planszy z wariantami; wygeneruj
jedno gotowe zdjęcie.`;

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const imageFile = await toFile(req.file.buffer, req.file.originalname, { type: req.file.mimetype });
    const result = await client.images.edit({
      model: process.env.IMAGE_MODEL || 'gpt-image-2.6-sunburst',
      image: imageFile,
      prompt,
      quality: ['low','medium','high','xhigh','max'].includes(quality) ? quality : 'high',
      size: 'auto',
      output_format: 'png'
    });

    const encoded = result.data?.[0]?.b64_json;
    if (!encoded) throw new Error('Silnik AI nie zwrócił obrazu. Spróbuj ponownie.');
    res.json({ image: `data:image/png;base64,${encoded}`, prompt, model: process.env.IMAGE_MODEL || 'gpt-image-2.6-sunburst' });
  } catch (error) {
    console.error('Image edit failed:', error?.message || error);
    const status = error?.status && error.status >= 400 && error.status < 600 ? error.status : 500;
    res.status(status).json({ error: error?.message || 'Nie udało się wygenerować przymiarki.' });
  }
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: `Zdjęcie jest za duże. Maksymalny rozmiar: ${maxUploadMb} MB.` });
  }
  res.status(400).json({ error: err.message || 'Nieprawidłowe żądanie.' });
});

app.listen(port, () => console.log(`AI Virtual Fitting Room działa na http://localhost:${port}`));
