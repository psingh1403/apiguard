import { Injectable, NotFoundException } from '@nestjs/common';
import { InventoryRepository } from '../repositories/inventory.repository';
import { ProductInventoryDto } from '@apiguard/shared-types';

@Injectable()
export class InventoryService {
  constructor(private readonly inventoryRepo: InventoryRepository) {}

  async getInventoryByProductId(productId: string): Promise<ProductInventoryDto> {
    const inv = await this.inventoryRepo.findByProductId(productId);
    if (!inv) {
      throw new NotFoundException(`Inventory for product ${productId} not found`);
    }
    return inv;
  }

  async reserveStock(items: Array<{ productId: string; quantity: number }>) {
    return this.inventoryRepo.reserveStock(items);
  }

  async releaseStock(items: Array<{ productId: string; quantity: number }>) {
    return this.inventoryRepo.releaseStock(items);
  }
}
