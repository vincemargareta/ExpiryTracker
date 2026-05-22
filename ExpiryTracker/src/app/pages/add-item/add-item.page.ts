import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { DataService, Barang } from 'src/app/services/data'; 
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
declare var Swal: any;

@Component({
  selector: 'app-add-item',
  templateUrl: './add-item.page.html',
  styleUrls: ['./add-item.page.scss'],
  standalone: false
})
export class AddItemPage implements OnInit {
  namaBarang: string = '';
  kategoriDipilih: string = 'Makanan';
  lokasiSimpan: string = '';
  tanggalExp: string = '';
  fotoUrl: string = '';
  
  isEdit: boolean = false;
  editingId: number | null = null;
  lokasiList: string[] = [];

  constructor(
    private dataService: DataService, 
    private router: Router,
    private route: ActivatedRoute
  ) {}

  async ngOnInit() {
    this.lokasiList = await this.dataService.getLocations();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.isEdit = true;
      this.editingId = Number(idParam);
      const item = await this.dataService.getBarangById(this.editingId);
      if (item) {
        this.namaBarang = item.nama;
        this.kategoriDipilih = item.kategori;
        this.lokasiSimpan = item.lokasi;
        this.tanggalExp = item.tanggalExp;
        this.fotoUrl = item.foto || '';
      }
    }
  }

  async tambahLokasi() {
    Swal.fire({
      title: 'Tambah Lokasi',
      input: 'text',
      inputLabel: 'Nama tempat penyimpanan baru',
      inputPlaceholder: 'Misal: Gudang, Meja Belajar...',
      showCancelButton: true,
      confirmButtonText: 'Simpan',
      confirmButtonColor: '#005d4b',
      cancelButtonText: 'Batal',
      heightAuto: false,
      inputValidator: (value: string) => {
        if (!value) {
          return 'Nama lokasi tidak boleh kosong!';
        }
        return null;
      }
    }).then(async (result: any) => {
      if (result.isConfirmed && result.value) {
        await this.dataService.addLocation(result.value);
        this.lokasiList = await this.dataService.getLocations();
        this.lokasiSimpan = result.value;
      }
    });
  }

  pilihKategori(kategori: string) {
    this.kategoriDipilih = kategori;
  }

  async ambilFoto() {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });
      this.fotoUrl = image.dataUrl || '';
    } catch (e) {
      console.log('User cancelled photo', e);
    }
  }

  async simpan() {
    if (!this.namaBarang || !this.tanggalExp || !this.lokasiSimpan) {
      Swal.fire({
        title: 'Data Belum Lengkap',
        text: 'Mohon isi semua data yang bertanda bintang (*)',
        icon: 'warning',
        confirmButtonColor: '#005d4b',
        heightAuto: false
      });
      return;
    }

    const baru: Barang = {
      id: this.isEdit && this.editingId ? this.editingId : Date.now(),
      nama: this.namaBarang,
      kategori: this.kategoriDipilih,
      lokasi: this.lokasiSimpan,
      tanggalExp: this.tanggalExp,
      status: 'safe',
      foto: this.fotoUrl
    };

    if (this.isEdit) {
      await this.dataService.updateBarang(baru);
      Swal.fire({
        title: 'Berhasil!',
        text: 'Data barang telah diperbarui',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
        heightAuto: false
      });
    } else {
      await this.dataService.addBarang(baru);
      Swal.fire({
        title: 'Berhasil!',
        text: 'Barang baru telah ditambahkan',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false,
        heightAuto: false
      });
    }
    
    // reset
    this.namaBarang = '';
    this.kategoriDipilih = 'Makanan';
    this.lokasiSimpan = '';
    this.tanggalExp = '';
    this.fotoUrl = '';

    this.router.navigate(['/home']);
  }
}