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

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private http = inject(HttpClient);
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
    if (!confirm(`¿Eliminar "${cafe.nombre}"?`)) return;
    this.http.delete(`/api/cafes/${cafe.id}`).subscribe(() => {
      this.cafes.update(lista => lista.filter(c => c.id !== cafe.id));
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
  }

  protected guardar(form: HTMLFormElement) {
    const numericos = ['puntaje', 'gramos', 'agua_ml', 'temperatura'];
    const cafe = Object.fromEntries(
      [...new FormData(form)].map(([campo, valor]) => [
        campo,
        valor === '' ? null : numericos.includes(campo) ? Number(valor) : valor,
      ]),
    );

    cafe['notas'] = new FormData(form).getAll('notas').join(', ') || null;

    this.http.post<Cafe>('/api/cafes', cafe).subscribe((nuevo) => {
      this.cafes.update((lista) => [...lista, nuevo]);
      form.reset();
      this.metodo.set('');
      this.mostrarForm.set(false);
    });
  }
}
