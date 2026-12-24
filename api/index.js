import express from 'express';
import pg from 'pg';

const app = express();
app.use(express.json());
app.use(express.static('public')); // sirve la pantalla de Angular

const db = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const requiereClave = (req, res, next) => {
  if (!process.env.CLAVE || req.get('x-clave') !== process.env.CLAVE) {
    return res.status(401).json({ error: 'Clave incorrecta' });
  }
  next();
};

app.get('/api/cafes', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM cafes ORDER BY id');
  res.json(rows);
});

const columnas = ['nombre', 'metodo', 'puntaje', 'region', 'proceso',
  'tueste', 'molienda', 'gramos', 'agua_ml', 'temperatura', 'notas'];

app.post('/api/cafes', requiereClave, async (req, res) => {
  const cafe = req.body ?? {};
  const { nombre, metodo, puntaje, gramos, agua_ml, temperatura } = cafe;

  const enRango = (v, min, max) =>
    v == null || (typeof v === 'number' && v >= min && v <= max);

  if (!nombre || !metodo || !Number.isInteger(puntaje) || puntaje < 1 || puntaje > 5 ||
      !enRango(gramos, 5, 100) || !enRango(agua_ml, 20, 2000) ||
      !enRango(temperatura, 70, 100)) {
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

app.delete('/api/cafes/:id', requiereClave, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Id inválido' });
  }
  const { rowCount } = await db.query('DELETE FROM cafes WHERE id = $1', [id]);
  if (!rowCount) {
    return res.status(404).json({ error: 'No existe' });
  }
  res.status(204).end();
});

app.get('/api/estadisticas', async (req, res) => {
  const resumen = await db.query(`
    SELECT COUNT(*)::int AS total,
           COUNT(DISTINCT LOWER(nombre))::int AS distintos,
           ROUND(AVG(puntaje), 1)::float AS promedio
    FROM cafes`);

  const agrupar = async columna => (await db.query(`
    SELECT ${columna} AS nombre, COUNT(*)::int AS catas,
           ROUND(AVG(puntaje), 1)::float AS promedio
    FROM cafes WHERE ${columna} IS NOT NULL
    GROUP BY ${columna} ORDER BY promedio DESC, catas DESC`)).rows;

  const meses = await db.query(`
    SELECT to_char(fecha AT TIME ZONE 'America/Bogota', 'YYYY-MM') AS mes,
           COUNT(DISTINCT LOWER(nombre))::int AS cafes
    FROM cafes GROUP BY mes ORDER BY mes`);

  res.json({
    ...resumen.rows[0],
    metodos: await agrupar('metodo'),
    procesos: await agrupar('proceso'),
    regiones: await agrupar('region'),
    meses: meses.rows
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API en el puerto ${PORT}`));