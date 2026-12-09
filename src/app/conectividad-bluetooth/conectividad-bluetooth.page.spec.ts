import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConectividadBluetoothPage } from './conectividad-bluetooth.page';

describe('ConectividadBluetoothPage', () => {
  let component: ConectividadBluetoothPage;
  let fixture: ComponentFixture<ConectividadBluetoothPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ConectividadBluetoothPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
