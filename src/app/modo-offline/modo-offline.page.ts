import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonItem,
  IonLabel,
  IonInput,
  IonList,
  IonBadge,
  IonIcon
} from '@ionic/angular';

import { addIcons } from 'ionicons';

import {
  saveOutline,
  cloudOfflineOutline,
  refreshOutline,
  personOutline,
  callOutline,
  constructOutline
} from 'ionicons/icons';

import {
  OfflineService,
  SolicitudOffline
} from '../services/offline';

import { NetworkService } from '../services/network';

@Component({
  selector: 'app-modo-offline',
  templateUrl: './modo-offline.page.html',
  styleUrls: ['./modo-offline.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonItem,
    IonLabel,
    IonInput,
    IonList,
    IonBadge,
    IonIcon
  ],
})
export class ModoOfflinePage implements OnInit {

  nombre = '';
  telefono = '';
  repuesto = '';

  solicitudes: SolicitudOffline[] = [];

  enLinea = false;
  mensaje = '';

  constructor(
    private offlineService: OfflineService,
    private networkService: NetworkService
  ) {
    addIcons({
      saveOutline,
      cloudOfflineOutline,
      refreshOutline,
      personOutline,
      callOutline,
      constructOutline
    });
  }

  async ngOnInit() {

    this.enLinea = this.networkService.estaConectado();

    this.networkService.conexion$.subscribe(async estado => {

      this.enLinea = estado;

      if (estado) {
        await this.offlineService.sincronizarSolicitudes();
        await this.cargarSolicitudes();
      }

    });

    await this.cargarSolicitudes();
  }

  async guardar() {

    if (
      !this.nombre.trim() ||
      !this.telefono.trim() ||
      !this.repuesto.trim()
    ) {
      this.mensaje = 'Completa todos los campos antes de guardar.';
      return;
    }

    try {

      this.mensaje = await this.offlineService.guardarSolicitud({
        nombre: this.nombre.trim(),
        telefono: this.telefono.trim(),
        repuesto: this.repuesto.trim()
      });

      this.nombre = '';
      this.telefono = '';
      this.repuesto = '';

      await this.cargarSolicitudes();

    } catch (error) {

      console.error('Error guardando solicitud:', error);

      this.mensaje =
        'No se pudo guardar la solicitud. Intenta nuevamente.';

    }
  }

  async cargarSolicitudes() {

    this.solicitudes =
      await this.offlineService.obtenerSolicitudes();

  }

  async sincronizar() {

    await this.offlineService.sincronizarSolicitudes();

    await this.cargarSolicitudes();

    this.mensaje = this.enLinea
      ? 'Se revisaron las solicitudes pendientes.'
      : 'No hay conexión. Las solicitudes siguen guardadas en el dispositivo.';

  }

}