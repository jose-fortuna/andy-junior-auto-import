import { Injectable, NgZone } from '@angular/core';
import { Network, ConnectionStatus } from '@capacitor/network';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class NetworkService {

  private estadoConexion = new BehaviorSubject<boolean>(navigator.onLine);
  conexion$ = this.estadoConexion.asObservable();

  private inicializado = false;

  constructor(private zone: NgZone) {}

  async inicializarRed() {
    if (this.inicializado) return;

    this.inicializado = true;

    // Comprobar el estado inicial del navegador.
    this.actualizarEstado(navigator.onLine);

    // Escuchar cuando el navegador recupera Internet o lo pierde.
    window.addEventListener('online', () => {
      this.zone.run(() => this.actualizarEstado(true));
    });

    window.addEventListener('offline', () => {
      this.zone.run(() => this.actualizarEstado(false));
    });

    try {
      const estado: ConnectionStatus = await Network.getStatus();

      this.zone.run(() => {
        this.actualizarEstado(estado.connected || navigator.onLine);
      });

      await Network.addListener('networkStatusChange', (status) => {
        this.zone.run(() => {
          this.actualizarEstado(status.connected || navigator.onLine);
        });
      });

    } catch (error) {
      console.error('Error al detectar la red:', error);
    }
  }

  private actualizarEstado(conectado: boolean) {
    this.estadoConexion.next(conectado);
    console.log(conectado ? 'En linea' : 'Sin conexion');
  }

  estaConectado(): boolean {
    return this.estadoConexion.value;
  }
}
