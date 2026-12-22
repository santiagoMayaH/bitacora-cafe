import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';

interface Cafe {
  id: number;
  nombre: string;
  metodo: string;
  puntaje: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private http = inject(HttpClient);
  protected cafes = signal<Cafe[]>([]);

  constructor() {
    this.http.get<Cafe[]>('/api/cafes')
      .subscribe(datos => this.cafes.set(datos));
  }
  
    protected guardar(nombre: string, metodo: string, puntaje: string, form: HTMLFormElement) {
    const cafe = { nombre, metodo, puntaje: Number(puntaje) };
    this.http.post<Cafe>('/api/cafes', cafe).subscribe(nuevo => {
      this.cafes.update(lista => [...lista, nuevo]);
      form.reset();
    });
  }
}