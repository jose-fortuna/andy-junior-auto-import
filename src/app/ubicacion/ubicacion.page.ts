import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar
} from '@ionic/angular';

import { Geolocation } from '@capacitor/geolocation';
import { Motion } from '@capacitor/motion';
import { PluginListenerHandle } from '@capacitor/core';

import * as L from 'leaflet';

@Component({
  selector: 'app-ubicacion',
  templateUrl: './ubicacion.page.html',
  styleUrls: ['./ubicacion.page.scss'],
  imports: [
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    CommonModule,
    FormsModule
  ],
})
export class UbicacionPage implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('map', { static: false })
  mapElement!: ElementRef<HTMLDivElement>;

  // Datos de ubicación
  latitud: number | null = null;
  longitud: number | null = null;
  precision: number | null = null;

  estadoGPS = 'Esperando ubicación';
  mensajeError = '';

  // Rastreo continuo
  rastreando = false;
  watchId: string | null = null;

  // Mapa Leaflet
  mapa!: L.Map;
  marcador!: L.Marker;
  circuloPrecision!: L.Circle;
  ruta!: L.Polyline;

  mapaInicializado = false;

  // Geofencing
  radioGeocerca = 500;
  latitudGeocerca: number | null = null;
  longitudGeocerca: number | null = null;

  distanciaGeocerca: number | null = null;
  dentroGeocerca = false;

  // Acelerómetro
  sensorActivo = false;
  sensorX = 0;
  sensorY = 0;
  sensorZ = 0;

  private sensorHandle?: PluginListenerHandle;

  private puntosRuta: L.LatLngExpression[] = [];

  constructor() {}

  ngOnInit() {}

  ngAfterViewInit() {
    this.inicializarMapa();
  }

  // =====================================
  // INICIALIZAR MAPA
  // =====================================

  inicializarMapa() {

    if (this.mapaInicializado || !this.mapElement) {
      return;
    }

    // Crear mapa centrado inicialmente en Santiago
    this.mapa = L.map(this.mapElement.nativeElement, {
      zoomControl: true
    }).setView([19.4517, -70.6970], 14);

    // Cargar mapa de OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.mapa);

    // Dibujar recorrido del usuario
    this.ruta = L.polyline([], {
      color: '#d62828',
      weight: 4
    }).addTo(this.mapa);

    this.mapaInicializado = true;

    // Corregir las dimensiones del mapa después de cargar Ionic
    setTimeout(() => {
      if (this.mapa) {
        this.mapa.invalidateSize();
      }
    }, 500);

  }

  // =====================================
  // OBTENER UBICACIÓN ACTUAL
  // =====================================

  async obtenerUbicacion() {

    this.mensajeError = '';
    this.estadoGPS = 'Obteniendo ubicación...';

    try {

      const permisos = await Geolocation.checkPermissions();

      if (permisos.location !== 'granted') {

        const resultado = await Geolocation.requestPermissions();

        if (resultado.location !== 'granted') {
          throw new Error('PERMISO_DENEGADO');
        }

      }

      const posicion = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0
      });

      this.actualizarUbicacion(
        posicion.coords.latitude,
        posicion.coords.longitude,
        posicion.coords.accuracy
      );

      this.estadoGPS = 'Ubicación obtenida correctamente';

    } catch (error: any) {

      this.manejarError(error);

    }

  }

  // =====================================
  // ACTUALIZAR COORDENADAS Y MAPA
  // =====================================

  actualizarUbicacion(
    latitud: number,
    longitud: number,
    precision: number
  ) {

    this.latitud = latitud;
    this.longitud = longitud;
    this.precision = precision;

    if (!this.mapaInicializado) {
      return;
    }

    const punto: L.LatLngExpression = [latitud, longitud];

    if (!this.marcador) {

      this.marcador = L.marker(punto)
        .addTo(this.mapa)
        .bindPopup('Mi ubicación actual');

      this.circuloPrecision = L.circle(punto, {
        radius: precision,
        color: '#d62828',
        fillColor: '#fcbf49',
        fillOpacity: 0.2
      }).addTo(this.mapa);

    } else {

      this.marcador.setLatLng(punto);
      this.circuloPrecision.setLatLng(punto);
      this.circuloPrecision.setRadius(precision);

    }

    this.mapa.setView(punto, 17);

    this.comprobarGeocerca(latitud, longitud);

  }

  // =====================================
  // INICIAR RASTREO CONTINUO
  // =====================================

  async iniciarRastreo() {

    if (this.rastreando) {
      return;
    }

    this.mensajeError = '';

    try {

      const permisos = await Geolocation.checkPermissions();

      if (permisos.location !== 'granted') {

        const resultado = await Geolocation.requestPermissions();

        if (resultado.location !== 'granted') {
          throw new Error('PERMISO_DENEGADO');
        }

      }

      this.rastreando = true;
      this.estadoGPS = 'Rastreando ubicación...';

      this.watchId = await Geolocation.watchPosition(
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0
        },
        (posicion, error) => {

          if (error) {
            this.manejarError(error);
            return;
          }

          if (posicion) {

            this.actualizarUbicacion(
              posicion.coords.latitude,
              posicion.coords.longitude,
              posicion.coords.accuracy
            );

            this.puntosRuta.push([
              posicion.coords.latitude,
              posicion.coords.longitude
            ]);

            this.ruta.setLatLngs(this.puntosRuta);

            this.estadoGPS = 'Rastreo activo';

          }

        }
      );

    } catch (error: any) {

      this.rastreando = false;
      this.manejarError(error);

    }

  }

  // =====================================
  // DETENER RASTREO
  // =====================================

  async detenerRastreo() {

    if (this.watchId) {

      await Geolocation.clearWatch({
        id: this.watchId
      });

      this.watchId = null;

    }

    this.rastreando = false;
    this.estadoGPS = 'Rastreo detenido';

  }

  // =====================================
  // ESTABLECER PUNTO DE GEOCERCA
  // =====================================

  establecerGeocerca() {

    if (this.latitud === null || this.longitud === null) {
      this.mensajeError = 'Primero debes obtener tu ubicación.';
      return;
    }

    this.latitudGeocerca = this.latitud;
    this.longitudGeocerca = this.longitud;

    this.comprobarGeocerca(
      this.latitud,
      this.longitud
    );

  }

  // =====================================
  // FÓRMULA DE HAVERSINE
  // =====================================

  calcularDistancia(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {

    const radioTierra = 6371000;

    const rad = (grados: number) =>
      grados * Math.PI / 180;

    const diferenciaLatitud = rad(lat2 - lat1);
    const diferenciaLongitud = rad(lon2 - lon1);

    const a =
      Math.sin(diferenciaLatitud / 2) ** 2 +
      Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(diferenciaLongitud / 2) ** 2;

    const c = 2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

    return radioTierra * c;

  }

  // =====================================
  // COMPROBAR GEOFENCING
  // =====================================

  comprobarGeocerca(
    latitud: number,
    longitud: number
  ) {

    if (
      this.latitudGeocerca === null ||
      this.longitudGeocerca === null
    ) {
      return;
    }

    this.distanciaGeocerca = this.calcularDistancia(
      this.latitudGeocerca,
      this.longitudGeocerca,
      latitud,
      longitud
    );

    this.dentroGeocerca =
      this.distanciaGeocerca <= this.radioGeocerca;

  }

  // =====================================
  // ACTIVAR ACELERÓMETRO
  // =====================================

  async iniciarSensor() {

    if (this.sensorActivo) {
      return;
    }

    try {

      const dispositivo = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<string>
      };

      if (typeof dispositivo.requestPermission === 'function') {

        const permiso = await dispositivo.requestPermission();

        if (permiso !== 'granted') {
          throw new Error('Permiso del sensor denegado.');
        }

      }

      this.sensorHandle = await Motion.addListener(
        'accel',
        (evento) => {

          this.sensorX =
            evento.accelerationIncludingGravity.x ?? 0;

          this.sensorY =
            evento.accelerationIncludingGravity.y ?? 0;

          this.sensorZ =
            evento.accelerationIncludingGravity.z ?? 0;

        }
      );

      this.sensorActivo = true;

    } catch (error: any) {

      this.mensajeError =
        error?.message || 'No fue posible activar el acelerómetro.';

    }

  }

  // =====================================
  // DETENER ACELERÓMETRO
  // =====================================

  async detenerSensor() {

    if (this.sensorHandle) {

      await this.sensorHandle.remove();
      this.sensorHandle = undefined;

    }

    this.sensorActivo = false;

  }

  // =====================================
  // MANEJO DE ERRORES
  // =====================================

  manejarError(error: any) {

    const codigo = String(error?.code ?? '');
    const mensaje = String(error?.message ?? error ?? '');

    this.rastreando = false;

    if (
      codigo.includes('0003') ||
      codigo.includes('0009') ||
      mensaje.includes('PERMISO_DENEGADO') ||
      mensaje.toLowerCase().includes('permission')
    ) {

      this.estadoGPS = 'Permiso denegado';
      this.mensajeError =
        'Debes permitir el acceso a la ubicación desde los permisos de la aplicación.';

    } else if (
      codigo.includes('0007') ||
      codigo.includes('0016') ||
      mensaje.toLowerCase().includes('location services')
    ) {

      this.estadoGPS = 'GPS desactivado';
      this.mensajeError =
        'Activa la ubicación o el GPS de tu dispositivo.';

    } else if (
      codigo.includes('0010') ||
      mensaje.toLowerCase().includes('timeout')
    ) {

      this.estadoGPS = 'Sin señal GPS';
      this.mensajeError =
        'No se pudo obtener la ubicación a tiempo. Intenta en un lugar abierto.';

    } else {

      this.estadoGPS = 'Error de ubicación';
      this.mensajeError =
        'No fue posible obtener la ubicación. Comprueba el GPS y vuelve a intentarlo.';

    }

  }

  // =====================================
  // LIBERAR RECURSOS
  // =====================================

  async ngOnDestroy() {

    await this.detenerRastreo();
    await this.detenerSensor();

    if (this.mapa) {
      this.mapa.remove();
    }

  }

}
