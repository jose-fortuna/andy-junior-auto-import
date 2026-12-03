
import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { NetworkService } from './network';

export interface SolicitudOffline {
  id: number;
  nombre: string;
  telefono: string;
  repuesto: string;
  fecha: string;
  sincronizado: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class OfflineService {

  private storageListo = false;
  private readonly CLAVE = 'solicitudes_pendientes';

  constructor(
    private storage: Storage,
    private networkService: NetworkService
  ) {}

  async inicializar(): Promise<void> {
    if (!this.storageListo) {
      await this.storage.create();
      this.storageListo = true;
    }
  }

  async guardarSolicitud(
    solicitud: Omit<SolicitudOffline, 'id' | 'fecha' | 'sincronizado'>
  ): Promise<string> {

    await this.inicializar();

    const solicitudes: SolicitudOffline[] =
      await this.storage.get(this.CLAVE) || [];

    const nuevaSolicitud: SolicitudOffline = {
      ...solicitud,
      id: Date.now(),
      fecha: new Date().toISOString(),
      sincronizado: false
    };

    solicitudes.push(nuevaSolicitud);

    await this.storage.set(this.CLAVE, solicitudes);

    if (this.networkService.estaConectado()) {
      return 'Solicitud guardada localmente. Pendiente de procesamiento.';
    }

    return 'Sin conexión. Solicitud guardada en el dispositivo para procesarla cuando vuelva Internet.';
  }

  async obtenerSolicitudes(): Promise<SolicitudOffline[]> {
    await this.inicializar();

    return await this.storage.get(this.CLAVE) || [];
  }

  async sincronizarSolicitudes(): Promise<void> {
    await this.inicializar();

    if (!this.networkService.estaConectado()) {
      return;
    }

    const solicitudes = await this.obtenerSolicitudes();

    let huboCambios = false;

    for (const solicitud of solicitudes) {
      if (!solicitud.sincronizado) {
        solicitud.sincronizado = true;
        huboCambios = true;
      }
    }

    if (huboCambios) {
      await this.storage.set(this.CLAVE, solicitudes);
      console.log('Solicitudes procesadas localmente.');
    }
  }
}
