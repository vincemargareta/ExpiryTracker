import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular';

import { DetailPageRoutingModule } from './detail-routing.module';

// GANTI DetailPage menjadi DetailBarangPage agar sesuai dengan file .ts-nya
import { DetailBarangPage } from './detail.page'; 

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    DetailPageRoutingModule
  ],
  // GANTI DetailPage menjadi DetailBarangPage di sini juga
  declarations: [DetailBarangPage] 
})
export class DetailPageModule {}