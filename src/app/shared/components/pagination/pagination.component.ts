import {
  Component,
  computed,
  input,
  signal,
  AfterViewInit,
  linkedSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-pagination',
  imports: [RouterLink],
  templateUrl: './pagination.component.html',
})
export class PaginationComponent implements AfterViewInit {
  pages = input(0);

  currentPage = input<number>(1);
  activePage = linkedSignal(this.currentPage);

  getPagesList = computed(() => {
    return Array.from({ length: this.pages() }, (_, i) => i + 1);
  });

  ngAfterViewInit() {
    console.log(`${this.currentPage()}`);
  }
}
