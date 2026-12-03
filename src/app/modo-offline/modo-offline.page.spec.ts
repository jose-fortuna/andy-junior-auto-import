import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModoOfflinePage } from './modo-offline.page';

describe('ModoOfflinePage', () => {
  let component: ModoOfflinePage;
  let fixture: ComponentFixture<ModoOfflinePage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ModoOfflinePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
