
import { Component, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ProductCarouselComponent } from '@products/components/product-carousel/product-carousel.component';
import { ProductsService } from '@products/services/products.service';

@Component({
  selector: 'app-product-page',
  imports: [ProductCarouselComponent],
  templateUrl: './product-page.component.html',
})
export class ProductPageComponent {
  produtsServices = inject(ProductsService);
  activatedRoute = inject(ActivatedRoute);
  // productIdSlug = toSignal(
  //   inject(ActivatedRoute).params.pipe(map((params) => params['idSlug']))
  // );

  productIdSlug = this.activatedRoute.snapshot.params['idSlug'];

  productResource = rxResource({
    params: () => ({ idSlug: this.productIdSlug }),
    stream: ({ params }) => {
      return this.produtsServices.getProductByIdSlug(params.idSlug);
    },
  });
}
