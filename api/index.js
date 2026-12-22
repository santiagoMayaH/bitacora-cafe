import express from 'express';

const app = express();
app.use(express.json()); // lee el JSON que llega

const cafes = [
  { id: 1, nombre: 'Huila', metodo: 'V60', puntaje: 4 }
];

// Listar cafés
app.get('/api/cafes', (req, res) => {
  res.json(cafes);
});

// Crear un café
app.post('/api/cafes', (req, res) => {
  const { nombre, metodo, puntaje } = req.body ?? {};
  if (!nombre || !metodo || !(puntaje >= 1 && puntaje <= 5)) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }
  const cafe = { id: cafes.length + 1, nombre, metodo, puntaje };
  cafes.push(cafe);
  res.status(201).json(cafe);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API en el puerto ${PORT}`));