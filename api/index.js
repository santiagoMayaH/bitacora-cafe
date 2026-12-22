import express from 'express';
import pg from 'pg';

const app = express();
app.use(express.json());

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

app.get('/api/cafes', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM cafes ORDER BY id');
  res.json(rows);
});

const columnas = ['nombre', 'metodo', 'puntaje', 'region', 'proceso',
  'tueste', 'molienda', 'gramos', 'agua_ml', 'temperatura', 'notas'];

app.post('/api/cafes', async (req, res) => {
  const cafe = req.body ?? {};
  const { nombre, metodo, puntaje, gramos, agua_ml, temperatura } = cafe;

  const positivo = v => v == null || (typeof v === 'number' && v > 0);

  if (!nombre || !metodo || !Number.isInteger(puntaje) || puntaje < 1 || puntaje > 5 ||
      !positivo(gramos) || !positivo(agua_ml) || !positivo(temperatura) || temperatura > 100) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  const valores = columnas.map(c => cafe[c] ?? null);
  const marcadores = columnas.map((_, i) => `$${i + 1}`);

  const { rows } = await db.query(
    `INSERT INTO cafes (${columnas.join(', ')})
     VALUES (${marcadores.join(', ')}) RETURNING *`,
    valores
  );
  res.status(201).json(rows[0]);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API en el puerto ${PORT}`));