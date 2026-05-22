import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

declare var Swal: any;

export interface Barang {
  id: number;
  nama: string;
  kategori: string;
  lokasi: string;
  tanggalExp: string;
  status: 'expired' | 'warning' | 'safe';
  foto?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private _storage: Storage | null = null;
  private listBarang: Barang[] = [];
  private locations: string[] = ['Kulkas', 'Lemari Obat', 'Meja Rias'];
  private dismissedNotifs: string[] = [];
  private initPromise: Promise<void>;

  constructor(private storage: Storage) {
    this.initPromise = this.init();
  }

  async init() {
    const storage = await this.storage.create();
    this._storage = storage;
    await this.loadData();
    this.requestPermissions();
  }

  async requestPermissions() {
    try {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display === 'granted') {
        // Buat channel hanya untuk Android agar ada suara/getaran
        if (Capacitor.getPlatform() === 'android') {
          await LocalNotifications.createChannel({
            id: 'expiry-alerts',
            name: 'Peringatan Kedaluwarsa',
            description: 'Notifikasi untuk barang yang akan atau sudah kedaluwarsa',
            importance: 5,
            visibility: 1,
            sound: 'beep.wav',
            vibration: true
          });
        }
      }
    } catch (e) {
      console.log('Push notification perm error:', e);
    }
  }

  async loadData() {
    const data = await this._storage?.get('barang');
    if (data) {
      this.listBarang = data;
      this.updateAllStatus();
    }
    const locs = await this._storage?.get('locations');
    if (locs) {
      this.locations = locs;
    }
    const dismissed = await this._storage?.get('dismissedNotifs');
    if (dismissed) {
      this.dismissedNotifs = dismissed;
    }
  }

  async getLocations(): Promise<string[]> {
    await this.initPromise;
    return this.locations;
  }

  async addLocation(loc: string) {
    await this.initPromise;
    if (!this.locations.includes(loc)) {
      this.locations.push(loc);
      await this._storage?.set('locations', this.locations);
    }
  }

  async saveData() {
    await this._storage?.set('barang', this.listBarang);
  }

  async getDismissedNotifs(): Promise<string[]> {
    await this.initPromise;
    return this.dismissedNotifs;
  }

  async dismissNotification(notifId: string) {
    await this.initPromise;
    if (!this.dismissedNotifs.includes(notifId)) {
      this.dismissedNotifs.push(notifId);
      await this._storage?.set('dismissedNotifs', this.dismissedNotifs);
    }
  }

  async clearAllNotifications(notifIds: string[]) {
    await this.initPromise;
    for (const id of notifIds) {
      if (!this.dismissedNotifs.includes(id)) {
        this.dismissedNotifs.push(id);
      }
    }
    await this._storage?.set('dismissedNotifs', this.dismissedNotifs);
  }

  async getBarang(): Promise<Barang[]> {
    await this.initPromise;
    this.updateAllStatus();
    return this.listBarang;
  }
  
  async getBarangById(id: number): Promise<Barang | undefined> {
    await this.initPromise;
    return this.listBarang.find(b => b.id === id);
  }

  async addBarang(barang: Barang) {
    await this.initPromise;
    this.updateStatus(barang);
    this.listBarang.push(barang);
    await this.saveData();
    this.scheduleNotification(barang);
  }

  async updateBarang(barang: Barang) {
    await this.initPromise;
    const index = this.listBarang.findIndex(b => b.id === barang.id);
    if (index !== -1) {
      this.updateStatus(barang);
      this.listBarang[index] = barang;
      await this.saveData();
      // reschedule
      await LocalNotifications.cancel({ notifications: [{ id: barang.id }] });
      this.scheduleNotification(barang);
    }
  }

  async deleteBarang(id: number) {
    await this.initPromise;
    this.listBarang = this.listBarang.filter(b => b.id !== id);
    await this.saveData();
    await this.cancelNotification(id);
  }

  private getBaseId(barangId: number): number {
    // Android butuh ID int32, kita ambil 7 digit terakhir dari timestamp
    return Math.floor((barangId % 10000000) * 10);
  }

  async cancelNotification(barangId: number) {
    const baseId = this.getBaseId(barangId);
    try {
      await LocalNotifications.cancel({
        notifications: [
          { id: baseId + 1 },
          { id: baseId + 2 },
          { id: baseId + 3 }
        ]
      });
    } catch (e) {
      console.error('Gagal menghapus notifikasi:', e);
    }
  }

  updateAllStatus() {
    this.listBarang.forEach(b => this.updateStatus(b));
    this.saveData();
  }

  updateStatus(barang: Barang) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(barang.tanggalExp);
    expDate.setHours(0, 0, 0, 0);

    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      barang.status = 'expired';
    } else if (diffDays <= 7) {
      barang.status = 'warning';
    } else {
      barang.status = 'safe';
    }
  }

  async getSummaryCount() {
    await this.initPromise;
    return {
      expired: this.listBarang.filter(b => b.status === 'expired').length,
      warning: this.listBarang.filter(b => b.status === 'warning').length,
      safe: this.listBarang.filter(b => b.status === 'safe').length
    };
  }

  async scheduleNotification(barang: Barang) {
    // 1. Bersihkan notifikasi lama agar tidak tumpang tindih
    await this.cancelNotification(barang.id);

    const baseId = this.getBaseId(barang.id);
    const notifications: any[] = [];
    const now = new Date().getTime();
    
    // Set jam notifikasi ke 08:00 pagi
    const expDate = new Date(barang.tanggalExp);
    expDate.setHours(8, 0, 0, 0);

    // --- NOTIF 1: H-3 (Peringatan) ---
    const warningDate = new Date(expDate);
    warningDate.setDate(warningDate.getDate() - 3);
    if (warningDate.getTime() > now) {
      notifications.push({
        id: baseId + 1,
        title: '⚠️ Segera Gunakan!',
        body: `${barang.nama} akan kedaluwarsa dalam 3 hari.`,
        schedule: { at: warningDate },
        channelId: 'expiry-alerts',
        extra: { barangId: barang.id }
      });
    }

    // --- NOTIF 2: Hari-H (Sudah Expired) ---
    // Jika expired hari ini dan jam 8 pagi sudah lewat, kirim notif 5 detik lagi untuk testing
    let scheduleAt = expDate;
    if (expDate.toDateString() === new Date().toDateString() && expDate.getTime() <= now) {
      scheduleAt = new Date(now + 5000); // 5 detik dari sekarang
    }

    if (scheduleAt.getTime() > now) {
      notifications.push({
        id: baseId + 2,
        title: '🚫 Barang Kedaluwarsa!',
        body: `Hari ini ${barang.nama} sudah mencapai tanggal kedaluwarsa.`,
        schedule: { at: scheduleAt },
        channelId: 'expiry-alerts',
        extra: { barangId: barang.id }
      });
    }

    // --- NOTIF 3: H+1 (Pengingat Buang) ---
    const overdueDate = new Date(expDate);
    overdueDate.setDate(overdueDate.getDate() + 1);
    if (overdueDate.getTime() > now) {
      notifications.push({
        id: baseId + 3,
        title: '🧹 Waktunya Bersih-bersih!',
        body: `${barang.nama} sudah lewat tanggal expired. Jangan lupa dibuang ya.`,
        schedule: { at: overdueDate },
        channelId: 'expiry-alerts',
        extra: { barangId: barang.id }
      });
    }

    if (notifications.length > 0) {
      console.log('Mencoba menjadwalkan notifikasi:', notifications);
      
      try {
        await LocalNotifications.schedule({ notifications });
        console.log('Notifikasi sistem berhasil dijadwalkan.');
      } catch (err) {
        console.warn('Notifikasi sistem gagal (ini normal di browser):', err);
      }

      // Fallback tetap dijalankan meskipun notif sistem gagal
      if (Capacitor.getPlatform() === 'web') {
        notifications.forEach(n => {
          const diff = n.schedule.at.getTime() - new Date().getTime();
          if (diff > 0 && diff < 60000) {
            console.log(`Menyiapkan pop-up cadangan dalam ${diff/1000} detik...`);
            setTimeout(() => {
              Swal.fire({
                title: n.title,
                text: n.body,
                icon: n.title.includes('🚫') ? 'error' : 'warning',
                toast: true,
                position: 'top-end',
                timer: 5000,
                showConfirmButton: false,
                heightAuto: false
              });
            }, diff);
          }
        });
      }
    }
  }
}