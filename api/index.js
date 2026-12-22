import express from 'express';
import pg from 'pg';

const app = express();
app.use(express.json());

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

app.get('/api/cafes', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM cafes ORDER BY id');
  res.json(rows);
});

app.post('/api/cafes', async (req, res) => {
  const { nombre, metodo, puntaje } = req.body ?? {};
  if (!nombre || !metodo || !Number.isInteger(puntaje) || puntaje < 1 || puntaje > 5) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }
  const { rows } = await db.query(
    'INSERT INTO cafes (nombre, metodo, puntaje) VALUES ($1, $2, $3) RETURNING *',
    [nombre, metodo, puntaje]
  );
  res.status(201).json(rows[0]);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API en el puerto ${PORT}`));