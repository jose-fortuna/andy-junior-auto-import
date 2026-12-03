import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { addIcons } from 'ionicons';

import {
  homeOutline,
  settingsOutline,
  cogOutline,
  constructOutline,
  cloudOfflineOutline
} from 'ionicons/icons';

import {
  IonApp,
  IonRouterOutlet,
  IonSplitPane,
  IonMenu,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonMenuToggle,
  IonItem,
  IonIcon,
  IonLabel
} from '@ionic/angular';

import { NetworkService } from './services/network';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [
    CommonModule,
    RouterLink,
    IonApp,
    IonRouterOutlet,
    IonSplitPane,
    IonMenu,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonMenuToggle,
    IonItem,
    IonIcon,
    IonLabel
  ],
})
export class AppComponent implements OnInit, OnDestroy {

  enLinea = false;
  mostrarEstado = true;

  private suscripcion?: Subscription;
  private temporizador?: ReturnType<typeof setTimeout>;

  constructor(private networkService: NetworkService) {
    addIcons({
      homeOutline,
      settingsOutline,
      cogOutline,
      constructOutline,
      cloudOfflineOutline
    });
  }

  ngOnInit() {
    this.suscripcion = this.networkService.conexion$.subscribe(estado => {

      this.enLinea = estado;
      this.mostrarEstado = true;

      if (this.temporizador) {
        clearTimeout(this.temporizador);
      }

      if (estado) {
        this.temporizador = setTimeout(() => {
          this.mostrarEstado = false;
        }, 3000);
      }
    });

    this.networkService.inicializarRed();
  }

  ngOnDestroy() {
    this.suscripcion?.unsubscribe();

    if (this.temporizador) {
      clearTimeout(this.temporizador);
    }
  }
}
