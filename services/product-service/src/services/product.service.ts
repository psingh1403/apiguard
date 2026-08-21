import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { ProductRepository } from '../repositories/product.repository';
import { ProductDto, ProductStatus } from '@apiguard/shared-types';

@Injectable()
export class ProductService {
  constructor(private readonly productRepo: ProductRepository) {}

  async getAllProducts(categorySlug?: string, status?: ProductStatus): Promise<ProductDto[]> {
    return this.productRepo.findAll(categorySlug, status);
  }

  async getProductById(id: string): Promise<ProductDto> {
    const product = await this.productRepo.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return product;
  }

  async getProductBySku(sku: string): Promise<ProductDto> {
    const product = await this.productRepo.findBySku(sku);
    if (!product) {
      throw new NotFoundException(`Product with SKU ${sku} not found`);
    }
    return product;
  }

  async createProduct(data: {
    name: string;
    slug?: string;
    description?: string;
    sku: string;
    categoryId: string;
    price: number;
    currency?: string;
    initialStock?: number;
  }): Promise<ProductDto> {
    const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const existing = await this.productRepo.findBySku(data.sku);
    if (existing) {
      throw new ConflictException(`Product with SKU ${data.sku} already exists`);
    }

    return this.productRepo.create({
      name: data.name,
      slug,
      description: data.description,
      sku: data.sku,
      categoryId: data.categoryId,
      price: data.price,
      currency: data.currency,
      initialStock: data.initialStock,
    });
  }

  async updateProduct(
    id: string,
    data: { name?: string; description?: string; price?: number; status?: ProductStatus }
  ): Promise<ProductDto> {
    const updated = await this.productRepo.update(id, data);
    if (!updated) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return updated;
  }
}
