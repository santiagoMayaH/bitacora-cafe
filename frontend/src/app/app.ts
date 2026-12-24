import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';

interface Cafe {
  id: number;
  nombre: string;
  metodo: string;
  puntaje: number;
  region: string | null;
  proceso: string | null;
  tueste: string | null;
  molienda: string | null;
  gramos: number | null;
  agua_ml: number | null;
  temperatura: number | null;
  notas: string | null;
  fecha: string;
}

interface Grupo { nombre: string; catas: number; promedio: number; }

interface Estadisticas {
  total: number;
  distintos: number;
  promedio: number | null;
  metodos: Grupo[];
  procesos: Grupo[];
  regiones: Grupo[];
  meses: { mes: string; cafes: number }[];
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private http = inject(HttpClient);
    protected stats = signal<Estadisticas | null>(null);

  protected grupos = computed(() => {
    const s = this.stats();
    return s ? [
      { titulo: 'Método', datos: s.metodos },
      { titulo: 'Proceso', datos: s.procesos },
      { titulo: 'Región', datos: s.regiones }
    ] : [];
  });

  private cargarEstadisticas() {
    this.http.get<Estadisticas>('/api/estadisticas')
      .subscribe(s => this.stats.set(s));
  }

  protected favorito(datos: Grupo[]) {
    return datos.find(g => g.catas >= 2)?.nombre ?? 'Faltan catas';
  }

  protected colores = ['#3b82f6', '#f87171', '#fbbf24', '#34d399', '#a78bfa', '#f472b6', '#94a3b8'];

  protected porcentaje(d: Grupo, datos: Grupo[]) {
    const total = datos.reduce((suma, g) => suma + g.catas, 0);
    return Math.round(d.catas * 100 / total);
  }

  protected pastel(datos: Grupo[]) {
    const total = datos.reduce((suma, g) => suma + g.catas, 0);
    let acumulado = 0;
    const partes = datos.map((d, i) => {
      const inicio = acumulado;
      acumulado += d.catas * 100 / total;
      return `${this.colores[i]} ${inicio}% ${acumulado}%`;
    });
    return `conic-gradient(${partes.join(', ')})`;
  }

  protected nombreMes(mes: string) {
    return new Date(`${mes}-15`).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
  }
  protected cafes = signal<Cafe[]>([]);
  protected mostrarForm = signal(false);
  protected recientes = computed(() => [...this.cafes()].reverse());

  protected etiquetas(notas: string | null) {
    return (notas ?? '')
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
  }

  protected categorias = [
    {
      nombre: 'Frutal',
      color: '#ffc9c9',
      notas: ['Fresa', 'Mora', 'Naranja', 'Limón', 'Maracuyá', 'Piña', 'Manzana'],
    },
    { nombre: 'Floral', color: '#e5d4f5', notas: ['Jazmín', 'Rosa', 'Manzanilla'] },
    { nombre: 'Dulce', color: '#f3d2a2', notas: ['Panela', 'Caramelo', 'Miel', 'Vainilla'] },
    {
      nombre: 'Nueces y cacao',
      color: '#d9bfae',
      notas: ['Chocolate', 'Cacao', 'Almendra', 'Avellana', 'Maní'],
    },
    { nombre: 'Especias', color: '#f4b58a', notas: ['Canela', 'Clavo', 'Pimienta'] },
    { nombre: 'Tostado', color: '#c9a88a', notas: ['Cereal', 'Malta', 'Ahumado'] },
    { nombre: 'Vegetal', color: '#cfe6b0', notas: ['Herbal', 'Oliva'] },
    { nombre: 'Ácido o fermentado', color: '#f5ee9e', notas: ['Vinoso', 'Fermentado'] },
    { nombre: 'Otros', color: '#d5d5d5', notas: ['Papel', 'Caucho', 'Petróleo'] },
  ];

  protected color(nota: string) {
    const categoria = this.categorias.find((c) => c.nombre === nota || c.notas.includes(nota));
    return categoria?.color ?? '#e8e2dc';
  }

  protected receta(c: Cafe) {
    return [
      c.gramos && `${c.gramos} g`,
      c.agua_ml && `${c.agua_ml} ml`,
      c.gramos && c.agua_ml && `Proporción 1:${Math.round(c.agua_ml / c.gramos)}`,
      c.temperatura && `${c.temperatura} °C`,
      c.molienda && `Molienda ${c.molienda.toLowerCase()}`,
      c.tueste && `Tueste ${c.tueste.toLowerCase()}`,
    ]
      .filter((t): t is string => !!t)
      .join(' · ');
  }

    protected eliminar(cafe: Cafe) {
    const clave = prompt(`Para eliminar "${cafe.nombre}", escribe la clave:`);
    if (!clave) return;

    this.http.delete(`/api/cafes/${cafe.id}`, { headers: { 'x-clave': clave } })
      .subscribe({
        next: () => {
          this.cafes.update(lista => lista.filter(c => c.id !== cafe.id));
          this.cargarEstadisticas();
        },
        error: e => alert(e.status === 401 ? 'Clave incorrecta' : 'No se pudo eliminar')
      });
  }

  protected metodo = signal('');
  protected sugerencias: Record<string, string> = {
    V60: 'Proporción 1:15 a 1:17 · 90–94 °C · Molienda media',
    'Prensa francesa': 'Proporción 1:14 a 1:16 · 90–94 °C · Molienda gruesa',
    Aeropress: 'Proporción 1:12 a 1:16 · 80–95 °C · Molienda fina o media',
    Espresso: 'Proporción cercana a 1:2 · 90–96 °C · Molienda fina',
  };

  constructor() {
    this.http.get<Cafe[]>('/api/cafes').subscribe((datos) => this.cafes.set(datos));
    this.cargarEstadisticas();
  }

    protected guardar(form: HTMLFormElement) {
    const numericos = ['puntaje', 'gramos', 'agua_ml', 'temperatura'];
    const cafe = Object.fromEntries(
      [...new FormData(form)].map(([campo, valor]) => [
        campo,
        valor === '' ? null : numericos.includes(campo) ? Number(valor) : valor
      ])
    );
    cafe['notas'] = new FormData(form).getAll('notas').join(', ') || null;

    const clave = prompt('Escribe la clave para guardar:');
    if (!clave) return;

    this.http.post<Cafe>('/api/cafes', cafe, { headers: { 'x-clave': clave } })
      .subscribe({
        next: nuevo => {
          this.cafes.update(lista => [...lista, nuevo]);
          form.reset();
          this.cargarEstadisticas();
          this.mostrarForm.set(false);
        },
        error: e => alert(e.status === 401 ? 'Clave incorrecta' : 'No se pudo guardar')
      });
  }
}
