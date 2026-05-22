import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { DataService, Barang } from 'src/app/services/data';
declare var Swal: any;

@Component({
  selector: 'app-detail',
  templateUrl: './detail.page.html', // Menunjuk ke file yang benar
  styleUrls: ['./detail.page.scss'],
  standalone: false
})
export class DetailBarangPage implements OnInit {

  item?: Barang;
  daysDifference: number = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private dataService: DataService
  ) { }

  ngOnInit() {
    this.loadData();
  }

  ionViewWillEnter() {
    this.loadData();
  }

  async loadData() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.item = await this.dataService.getBarangById(Number(idParam));
      if (this.item) {
        this.calculateDiff();
      } else {
        this.router.navigate(['/home']);
      }
    }
  }

  calculateDiff() {
    if (!this.item) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(this.item.tanggalExp);
    expDate.setHours(0, 0, 0, 0);

    const diffTime = expDate.getTime() - today.getTime();
    this.daysDifference = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  async editItem() {
    if (this.item) {
      this.router.navigate(['/add-item', { id: this.item.id }]);
    }
  }

  async deleteItem() {
    if (!this.item) return;

    Swal.fire({
      title: 'Hapus Barang?',
      text: `Apakah Anda yakin ingin menghapus "${this.item.nama}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#005d4b',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal',
      heightAuto: false
    }).then(async (result: any) => {
      if (result.isConfirmed) {
        await this.dataService.deleteBarang(this.item!.id);
        
        Swal.fire({
          title: 'Terhapus!',
          text: 'Barang telah berhasil dihapus.',
          icon: 'success',
          timer: 1500,
          showConfirmButton: false,
          heightAuto: false
        });

        this.router.navigate(['/home']);
      }
    });
  }
}