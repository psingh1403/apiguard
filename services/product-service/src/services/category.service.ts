import { Injectable, NotFoundException } from '@nestjs/common';
import { CategoryRepository } from '../repositories/category.repository';
import { CategoryDto } from '@apiguard/shared-types';

@Injectable()
export class CategoryService {
  constructor(private readonly categoryRepo: CategoryRepository) {}

  async getAllCategories(): Promise<CategoryDto[]> {
    return this.categoryRepo.findAll();
  }

  async getCategoryById(id: string): Promise<CategoryDto> {
    const cat = await this.categoryRepo.findById(id);
    if (!cat) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
    return cat;
  }

  async createCategory(name: string, slug?: string): Promise<CategoryDto> {
    const generatedSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return this.categoryRepo.create(name, generatedSlug);
  }
}
