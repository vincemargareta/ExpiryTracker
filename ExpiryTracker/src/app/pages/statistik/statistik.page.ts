import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { DataService } from 'src/app/services/data';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-statistik',
  templateUrl: './statistik.page.html',
  styleUrls: ['./statistik.page.scss'],
  standalone: false
})
export class StatistikPage implements OnInit {

  @ViewChild('pieChart') pieChart!: ElementRef;
  chart: any;

  categoryStats: any[] = [];
  statusStats: any[] = [];
  totalBarang: number = 0;

  constructor(private dataService: DataService) { }

  ngOnInit() { }

  async ionViewWillEnter() {
    await this.calculateStats();
    // Use setTimeout to ensure view is updated and canvas exists
    setTimeout(() => {
      this.createChart();
    }, 100);
  }

  async calculateStats() {
    const barang = await this.dataService.getBarang();
    this.totalBarang = barang.length;

    const mCount = barang.filter(b => b.kategori === 'Makanan').length;
    const oCount = barang.filter(b => b.kategori === 'Obat').length;
    const sCount = barang.filter(b => b.kategori === 'Skincare').length;

    this.categoryStats = [
      { name: 'Makanan', count: mCount, percent: this.getPercent(mCount), colorClass: 'green' },
      { name: 'Obat', count: oCount, percent: this.getPercent(oCount), colorClass: 'orange' },
      { name: 'Skincare', count: sCount, percent: this.getPercent(sCount), colorClass: 'blue' }
    ];

    const exp = barang.filter(b => b.status === 'expired').length;
    const warn = barang.filter(b => b.status === 'warning').length;
    const safe = barang.filter(b => b.status === 'safe').length;

    this.statusStats = [
      { label: 'Expired', count: exp, percent: this.getPercent(exp), colorClass: 'red' },
      { label: 'Segera', count: warn, percent: this.getPercent(warn), colorClass: 'orange' },
      { label: 'Aman', count: safe, percent: this.getPercent(safe), colorClass: 'green' }
    ];
  }

  getPercent(count: number): number {
    if (this.totalBarang === 0) return 0;
    return Math.round((count / this.totalBarang) * 100);
  }

  createChart() {
    if (this.chart) {
      this.chart.destroy();
    }
    
    if (this.totalBarang === 0 || !this.pieChart) return;

    this.chart = new Chart(this.pieChart.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Makanan', 'Obat', 'Skincare'],
        datasets: [{
          data: [
            this.categoryStats[0].count,
            this.categoryStats[1].count,
            this.categoryStats[2].count
          ],
          backgroundColor: [
            '#2dd36f', // green
            '#ffc409', // orange
            '#3dc2ff'  // blue
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '75%',
        plugins: {
          legend: {
            display: false
          }
        }
      }
    });
  }
}