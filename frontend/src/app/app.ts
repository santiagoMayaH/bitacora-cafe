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
  styleUrl: './app.css'
})
export class App {
  private http = inject(HttpClient);
  protected cafes = signal<Cafe[]>([]);
    protected mostrarForm = signal(false);
  protected recientes = computed(() => [...this.cafes()].reverse());

  protected etiquetas(notas: string | null) {
    return (notas ?? '').split(',').map(n => n.trim()).filter(Boolean);
  }

  protected color(nota: string) {
    const colores: Record<string, string> = {
      chocolate: '#d9bfae', caramelo: '#f3d2a2', 'maracuyá': '#ffe58a',
      frutal: '#ffc9c9', floral: '#e5d4f5', 'cítrico': '#e4f2a1'
    };
    return colores[nota.toLowerCase()] ?? '#e8e2dc';
  }

  constructor() {
    this.http.get<Cafe[]>('/api/cafes')
      .subscribe(datos => this.cafes.set(datos));
  }

  protected guardar(form: HTMLFormElement) {
    const numericos = ['puntaje', 'gramos', 'agua_ml', 'temperatura'];
    const cafe = Object.fromEntries(
      [...new FormData(form)].map(([campo, valor]) => [
        campo,
        valor === '' ? null : numericos.includes(campo) ? Number(valor) : valor
      ])
    );

    this.http.post<Cafe>('/api/cafes', cafe).subscribe(nuevo => {
      this.cafes.update(lista => [...lista, nuevo]);
      form.reset();
            this.mostrarForm.set(false);
    });
  }
}