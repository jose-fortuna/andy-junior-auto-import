import { Component, OnDestroy, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Capacitor } from '@capacitor/core';
import { addIcons } from 'ionicons';

import {
  bluetoothOutline,
  powerOutline,
  searchOutline,
  closeCircleOutline
} from 'ionicons/icons';

import {
  BleClient
} from '@capacitor-community/bluetooth-le';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonIcon,
  IonCard,
  IonCardContent,
  IonButton,
  IonBadge
} from '@ionic/angular';

interface DispositivoBLE {
  deviceId: string;
  name: string;
  rssi?: number;
}

@Component({
  selector: 'app-conectividad-bluetooth',
  templateUrl: './conectividad-bluetooth.page.html',
  styleUrls: ['./conectividad-bluetooth.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonIcon,
    IonCard,
    IonCardContent,
    IonButton,
    IonBadge
  ],
})
export class ConectividadBluetoothPage implements OnDestroy {

  dispositivos: DispositivoBLE[] = [];

  conectado = false;
  escaneando = false;
  inicializado = false;
  bluetoothActivo = false;

  dispositivoSeleccionado?: DispositivoBLE;

  mensaje = 'Bluetooth no inicializado';

  private temporizadorEscaneo?: ReturnType<typeof setTimeout>;

  constructor(private zone: NgZone) {
    addIcons({
      bluetoothOutline,
      powerOutline,
      searchOutline,
      closeCircleOutline
    });
  }

  async inicializarBluetooth() {
    try {
      this.mensaje = 'Inicializando Bluetooth...';

      await BleClient.initialize();

      this.inicializado = true;
      this.bluetoothActivo = await BleClient.isEnabled();

      if (!this.bluetoothActivo && Capacitor.getPlatform() === 'android') {
        await BleClient.requestEnable();
        this.bluetoothActivo = await BleClient.isEnabled();
      }

      this.mensaje = this.bluetoothActivo
        ? 'Bluetooth preparado correctamente'
        : 'Activa el Bluetooth del dispositivo';

    } catch (error) {
      console.error('Error al inicializar Bluetooth:', error);
      this.mensaje = 'No se pudo inicializar Bluetooth. Verifica los permisos.';
    }
  }

  async buscarDispositivos() {
    try {
      if (!this.inicializado) {
        await this.inicializarBluetooth();
      }

      if (!this.bluetoothActivo) {
        this.mensaje = 'Bluetooth está desactivado';
        return;
      }

      if (this.escaneando) {
        return;
      }

      this.dispositivos = [];
      this.escaneando = true;
      this.mensaje = 'Buscando dispositivos cercanos...';

      await BleClient.requestLEScan({}, (resultado) => {
        this.zone.run(() => {
          const dispositivo = resultado.device;

          const existe = this.dispositivos.some(
            d => d.deviceId === dispositivo.deviceId
          );

          if (!existe) {
            this.dispositivos.push({
              deviceId: dispositivo.deviceId,
              name: resultado.localName ||
                    dispositivo.name ||
                    'Dispositivo sin nombre',
              rssi: resultado.rssi
            });
          }
        });
      });

      this.temporizadorEscaneo = setTimeout(() => {
        this.detenerBusqueda();
      }, 10000);

    } catch (error) {
      console.error('Error al buscar dispositivos:', error);
      this.escaneando = false;
      this.mensaje = 'No se pudo realizar la búsqueda Bluetooth';
    }
  }

  async detenerBusqueda() {
    try {
      if (this.escaneando) {
        await BleClient.stopLEScan();
      }
    } catch (error) {
      console.error('Error al detener búsqueda:', error);
    }

    this.escaneando = false;

    if (this.temporizadorEscaneo) {
      clearTimeout(this.temporizadorEscaneo);
      this.temporizadorEscaneo = undefined;
    }

    this.mensaje = this.dispositivos.length > 0
      ? 'Búsqueda finalizada'
      : 'No se encontraron dispositivos BLE';
  }

  async conectar(dispositivo: DispositivoBLE) {
    try {
      await this.detenerBusqueda();

      this.mensaje = 'Conectando con ' + dispositivo.name + '...';

      await BleClient.connect(
        dispositivo.deviceId,
        () => {
          this.zone.run(() => {
            this.conectado = false;
            this.dispositivoSeleccionado = undefined;
            this.mensaje = 'Se perdió la conexión Bluetooth';
          });
        }
      );

      this.dispositivoSeleccionado = dispositivo;
      this.conectado = true;
      this.mensaje = 'Conectado correctamente';

    } catch (error) {
      console.error('Error al conectar:', error);
      this.conectado = false;
      this.mensaje = 'No se pudo conectar con el dispositivo';
    }
  }

  async desconectar() {
    if (!this.dispositivoSeleccionado) {
      return;
    }

    try {
      await BleClient.disconnect(
        this.dispositivoSeleccionado.deviceId
      );

      this.conectado = false;
      this.dispositivoSeleccionado = undefined;
      this.mensaje = 'Dispositivo desconectado';

    } catch (error) {
      console.error('Error al desconectar:', error);
      this.mensaje = 'No se pudo desconectar el dispositivo';
    }
  }

  ngOnDestroy() {
    if (this.temporizadorEscaneo) {
      clearTimeout(this.temporizadorEscaneo);
    }

    if (this.escaneando) {
      BleClient.stopLEScan().catch(console.error);
    }
  }
}
