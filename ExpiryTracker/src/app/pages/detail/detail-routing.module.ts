import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

// GANTI DetailPage menjadi DetailBarangPage
import { DetailBarangPage } from './detail.page'; 

const routes: Routes = [
  {
    path: '',
    // GANTI DetailPage menjadi DetailBarangPage
    component: DetailBarangPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DetailPageRoutingModule {}