import { HealthController } from './controllers/health.controller';
import { DatabaseService } from './database/database.service';

describe('Product Service HealthController', () => {
  let healthController: HealthController;
  let mockDbService: Partial<DatabaseService>;

  beforeEach(() => {
    mockDbService = {
      healthCheck: jest.fn().mockResolvedValue(true),
    };
    healthController = new HealthController(mockDbService as DatabaseService);
  });

  it('should return healthy status', () => {
    const res = healthController.health();
    expect(res.service).toBe('product-service');
    expect(res.status).toBe('healthy');
  });
});
