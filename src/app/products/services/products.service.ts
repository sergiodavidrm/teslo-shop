import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  Gender,
  Product,
  ProductsResponse,
} from '../interfaces/product.interface';
import {
  catchError,
  count,
  forkJoin,
  map,
  Observable,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { environment } from 'src/environments/environment';
import { User } from '@auth/interfaces/user.interface';
import { observableToBeFn } from 'rxjs/internal/testing/TestScheduler';
const baseUrl = environment.baseUrl;

interface Options {
  limit?: number;
  offset?: number;
  gender?: string;
}

const emptyProduct: Product = {
  id: 'new',
  title: '',
  price: 0,
  description: '',
  slug: '',
  stock: 0,
  sizes: [],
  gender: Gender.Men,
  tags: [],
  images: [],
  user: {} as User,
};

@Injectable({
  providedIn: 'root',
})
export class ProductsService {
  private http = inject(HttpClient);
  private productsChache = new Map<string, ProductsResponse>();
  private productChache = new Map<string, Product>();
  constructor() {}

  getProducts(options: Options): Observable<ProductsResponse> {
    const { limit = 9, offset = 0, gender = '' } = options;
    const key = `${limit}-${offset}-${gender}`;
    if (this.productsChache.has(key)) {
      return of(this.productsChache.get(key)!);
      // return of({
      //   count: 52,
      //   pages: 6,
      //   products: [],
      // });
    }

    return this.http
      .get<ProductsResponse>(`${baseUrl}/products`, {
        params: { limit, offset, gender },
      })
      .pipe(
        tap((resp) => console.log(resp)),
        tap((resp) => this.productsChache.set(key, resp))
      );
  }

  getProductByIdSlug(idSlug: string): Observable<Product> {
    if (this.productChache.has(idSlug)) {
      return of(this.productChache.get(idSlug)!);
    }
    return this.http.get<Product>(`${baseUrl}/products/${idSlug}`).pipe(
      tap((resp) => console.log(resp)),
      tap((resp) => this.productChache.set(idSlug, resp))
    );
  }

  getProductById(id: string): Observable<Product> {
    if (id === 'new') {
      return of(emptyProduct);
    }

    if (this.productChache.has(id)) {
      return of(this.productChache.get(id)!);
    }
    return this.http.get<Product>(`${baseUrl}/products/${id}`).pipe(
      tap((resp) => console.log(resp)),
      tap((resp) => this.productChache.set(id, resp))
    );
  }

  updateProduct(
    id: string,
    productLike: Partial<Product>,
    imageFileList?: FileList
  ): Observable<Product> {
    console.log('imageFileList', imageFileList);
    const currentImages = productLike.images ?? [];
    return this.uploadImages(imageFileList).pipe(
      map((imageNames) => ({
        ...productLike,
        images: [...currentImages, ...imageNames],
      })),
      switchMap((updatedProduct) => {
        console.log('updatedProduct', updatedProduct);
        return this.http
          .patch<Product>(`${baseUrl}/products/${id}`, updatedProduct)
          .pipe(tap((product) => this.updateProductCache(product)));
      })
    );

    // return this.http
    //   .patch<Product>(`${baseUrl}/products/${id}`, productLike)
    //   .pipe(tap((product) => this.updateProductCache(product)));
  }

  updateProductCache(product: Product) {
    const productId = product.id;
    this.productChache.set(productId, product);

    this.productsChache.forEach((productResponse) => {
      productResponse.products = productResponse.products.map(
        (currentProduct) => {
          return currentProduct.id === productId ? product : currentProduct;
        }
      );
    });
    console.log('Cache actualizado');
  }

  createProduct(
    productLike: Partial<Product>,
    imageFileList?: FileList
  ): Observable<Product> {
    console.log('imageFileList', imageFileList);
    const currentImages = productLike.images ?? [];
    return this.uploadImages(imageFileList).pipe(
      map((imageNames) => ({
        ...productLike,
        images: [...currentImages, ...imageNames],
      })),
      switchMap((createdProduct) => {
        return this.http
          .post<Product>(`${baseUrl}/products`, createdProduct)
          .pipe(tap((product) => this.updateProductCache(product)));
      })
    );
  }

  uploadImages(images?: FileList): Observable<string[]> {
    if (!images) return of([]);
    const uploadObservables = Array.from(images).map((imageFile) =>
      this.uploadImage(imageFile)
    );

    return forkJoin(uploadObservables).pipe(
      map(
        (results) => results.filter((r) => r.success).map((r) => r.fileName) // Only return the file names of successful uploads// remove empty string, null, or undefined
      ),
      tap((validImageNames) => console.log({ validImageNames }))
    );
  }

  uploadImage(
    imageFile: File
  ): Observable<{ fileName: string; success: boolean }> {
    const formData = new FormData();
    formData.append('file', imageFile);
    return this.http
      .post<{ fileName: string }>(`${baseUrl}/files/product`, formData)
      .pipe(
        map((resp) => ({ fileName: resp.fileName, success: true })),
        catchError((error) => {
          console.error('Upload failed for', imageFile.name, error);
          return of({ fileName: imageFile.name, success: false }); // or return of(null); depending on how you want to handle failures
        })
      );
  }
}
