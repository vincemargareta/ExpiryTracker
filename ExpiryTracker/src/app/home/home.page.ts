import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ModalController } from '@ionic/angular';
import { DataService, Barang } from '../services/data';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false
})
export class HomePage implements OnInit {

  products: Barang[] = [];
  allProducts: Barang[] = [];
  selectedCategory: string = 'Semua';
  summary = { expired: 0, warning: 0, safe: 0 };
  searchQuery: string = '';
  notifications: any[] = [];
  unreadNotifCount: number = 0;

  constructor(
    private dataService: DataService,
    private router: Router,
    private modalCtrl: ModalController
  ) {}

  ngOnInit() {
    this.loadData();
  }

  ionViewWillEnter() {
    this.loadData();
  }

  async loadData() {
    this.allProducts = await this.dataService.getBarang();
    this.summary = await this.dataService.getSummaryCount();
    this.filterData(this.selectedCategory);
    this.generateNotifications();
  }

  async generateNotifications() {
    this.notifications = [];
    const dismissed = await this.dataService.getDismissedNotifs();
    const sorted = [...this.allProducts].sort((a, b) => new Date(a.tanggalExp).getTime() - new Date(b.tanggalExp).getTime());
    
    for (const item of sorted) {
      const notifIdDanger = `${item.id}-expired`;
      const notifIdWarning = `${item.id}-warning`;

      if (item.status === 'expired' && !dismissed.includes(notifIdDanger)) {
        this.notifications.push({
          id: notifIdDanger,
          title: '🚫 Barang Kedaluwarsa!',
          body: `${item.nama} sudah melewati tanggal kedaluwarsa. Jangan lupa dibuang.`,
          time: this.getDaysLeft(item.tanggalExp),
          type: 'danger'
        });
      } else if (item.status === 'warning' && !dismissed.includes(notifIdWarning)) {
        this.notifications.push({
          id: notifIdWarning,
          title: '⚠️ Segera Gunakan!',
          body: `${item.nama} akan segera kedaluwarsa.`,
          time: this.getDaysLeft(item.tanggalExp),
          type: 'warning'
        });
      }
    }
    this.unreadNotifCount = this.notifications.length;
  }

  async deleteNotif(notifId: string) {
    await this.dataService.dismissNotification(notifId);
    this.generateNotifications();
  }

  async clearAllNotifs() {
    const allIds = this.notifications.map(n => n.id);
    await this.dataService.clearAllNotifications(allIds);
    this.generateNotifications();
  }

  filterData(kategori: string) {
    this.selectedCategory = kategori;
    
    let filtered = this.allProducts;

    if (kategori !== 'Semua') {
      filtered = filtered.filter(item => item.kategori === kategori);
    }

    if (this.searchQuery && this.searchQuery.trim() !== '') {
      filtered = filtered.filter(item => item.nama.toLowerCase().includes(this.searchQuery.toLowerCase()));
    }

    // Sort by Expiry Date
    filtered.sort((a, b) => new Date(a.tanggalExp).getTime() - new Date(b.tanggalExp).getTime());

    this.products = filtered;
  }

  getDaysLeft(dateStr: string): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(dateStr);
    expDate.setHours(0, 0, 0, 0);

    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hari ini!';
    if (diffDays < 0) return `Lewat ${Math.abs(diffDays)} hari`;
    return `${diffDays} hari lagi`;
  }

  onSearchChange(event: any) {
    this.searchQuery = event.detail.value;
    this.filterData(this.selectedCategory);
  }

  async deleteItem(id: number) {
    await this.dataService.deleteBarang(id);
    this.loadData();
  }

  closeModal() {
    this.modalCtrl.dismiss();
  }

  goToDetail(item: Barang) {
    this.router.navigate(['/detail', { id: item.id }]);
  }

  goToAdd() {
    this.router.navigate(['/add-item']);
  }
}