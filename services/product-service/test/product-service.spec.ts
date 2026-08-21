import { ProductService } from '../src/services/product.service';
import { ProductRepository } from '../src/repositories/product.repository';
import { ProductDto } from '@apiguard/shared-types';

describe('ProductService Unit Tests', () => {
  let productService: ProductService;
  let mockProductRepo: Partial<ProductRepository>;

  const sampleProduct: ProductDto = {
    id: 'f0000000-0000-0000-0000-000000000001',
    name: 'APIGuard Security Gateway Appliance',
    slug: 'apiguard-security-gateway-appliance',
    description: 'High performance edge appliance',
    sku: 'APG-HW-001',
    categoryId: '22222222-2222-2222-2222-222222222201',
    categoryName: 'Hardware Appliances',
    price: 2499.0,
    currency: 'USD',
    status: 'active',
    inventory: {
      availableQty: 50,
      reservedQty: 0,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockProductRepo = {
      findAll: jest.fn().mockResolvedValue([sampleProduct]),
      findById: jest.fn().mockImplementation((id: string) => {
        if (id === sampleProduct.id) return Promise.resolve(sampleProduct);
        return Promise.resolve(null);
      }),
      findBySku: jest.fn().mockImplementation((sku: string) => {
        if (sku === sampleProduct.sku) return Promise.resolve(sampleProduct);
        return Promise.resolve(null);
      }),
      create: jest.fn().mockImplementation((data: any) => {
        return Promise.resolve({
          ...sampleProduct,
          ...data,
        });
      }),
      update: jest.fn().mockImplementation((id: string, data: any) => {
        return Promise.resolve({
          ...sampleProduct,
          ...data,
        });
      }),
    };

    productService = new ProductService(mockProductRepo as ProductRepository);
  });

  it('should list all products', async () => {
    const products = await productService.getAllProducts();
    expect(products).toHaveLength(1);
    expect(products[0].sku).toBe('APG-HW-001');
    expect(products[0].price).toBe(2499.0);
  });

  it('should find product by id', async () => {
    const product = await productService.getProductById('f0000000-0000-0000-0000-000000000001');
    expect(product.name).toBe('APIGuard Security Gateway Appliance');
  });

  it('should throw NotFoundException for non-existent product', async () => {
    await expect(productService.getProductById('non-existent-id')).rejects.toThrow();
  });

  it('should prevent creating duplicate SKU', async () => {
    await expect(
      productService.createProduct({
        name: 'Duplicate',
        sku: 'APG-HW-001',
        categoryId: '22222222-2222-2222-2222-222222222201',
        price: 100,
      })
    ).rejects.toThrow();
  });
});
